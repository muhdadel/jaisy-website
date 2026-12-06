import { ApiError } from "@/lib/api/response";
import type { AdminActor } from "@/lib/auth/actor";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { can } from "@/lib/auth/permissions";
import {
  destroyCurrentSession,
  issueSession,
} from "@/lib/auth/session";
import {
  LOGIN_MAX_ATTEMPTS,
  LOGIN_MAX_ATTEMPTS_PER_IP,
  LOGIN_WINDOW_MS,
  MAX_SESSIONS_PER_USER,
} from "@/lib/cms/constants";
import { env } from "@/lib/env";
import {
  countRecentFailedLogins,
  recordLoginAttempt,
} from "@/lib/repositories/login-attempt-repository";
import {
  deleteSessionsForUser,
  pruneUserSessions,
} from "@/lib/repositories/session-repository";
import {
  countSuperAdmins,
  countUsers,
  createUser,
  deleteUser,
  findUserByEmail,
  findUserById,
  listUsers,
  updateUser,
} from "@/lib/repositories/user-repository";
import type { LoginInput } from "@/lib/validation/auth";
import { createUserSchema, updateUserSchema } from "@/lib/validation/auth";

const GENERIC_LOGIN_ERROR = "Invalid email or password.";

let dummyHashPromise: Promise<string> | null = null;
function dummyHash(): Promise<string> {
  dummyHashPromise ??= hashPassword(crypto.randomUUID());
  return dummyHashPromise;
}

export async function login(
  input: LoginInput,
  context: { ip: string; userAgent: string | null },
): Promise<AdminActor> {
  if (!env.cmsEnabled) {
    throw new ApiError(
      "INTERNAL_ERROR",
      "The CMS is not configured.",
      503,
    );
  }

  const email = input.email.toLowerCase();
  const failed = await countRecentFailedLogins({
    email,
    ip: context.ip,
    since: new Date(Date.now() - LOGIN_WINDOW_MS),
  });

  if (failed.forPair >= LOGIN_MAX_ATTEMPTS || failed.forIp >= LOGIN_MAX_ATTEMPTS_PER_IP) {
    throw new ApiError(
      "RATE_LIMITED",
      "Too many sign-in attempts. Please wait 15 minutes and try again.",
      429,
    );
  }

  const user = await findUserByEmail(email);
  // Always run bcrypt so response time doesn't reveal which emails exist.
  const matches = await verifyPassword(
    input.password,
    user?.hashedPassword ?? (await dummyHash()),
  );

  if (!user || !matches) {
    await recordLoginAttempt({ email, ip: context.ip, success: false });
    throw new ApiError("UNAUTHORIZED", GENERIC_LOGIN_ERROR, 401);
  }

  await recordLoginAttempt({ email, ip: context.ip, success: true });
  await pruneUserSessions(user.id, MAX_SESSIONS_PER_USER - 1);
  await issueSession({
    userId: user.id,
    ip: context.ip,
    userAgent: context.userAgent,
  });

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    sessionId: "",
  };
}

export async function logout(): Promise<void> {
  await destroyCurrentSession();
}

export async function listAdminUsers(actor: AdminActor) {
  if (!can(actor.role, "users:manage")) {
    throw new ApiError("FORBIDDEN", "You cannot manage administrator accounts.", 403);
  }
  const users = await listUsers();
  return users.map((user) => ({
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    createdAt: user.createdAt.toISOString(),
  }));
}

export async function createAdminUser(actor: AdminActor, raw: unknown) {
  if (!can(actor.role, "users:manage")) {
    throw new ApiError("FORBIDDEN", "You cannot manage administrator accounts.", 403);
  }
  const parsed = createUserSchema.parse(raw);
  const existing = await findUserByEmail(parsed.email);
  if (existing) {
    throw new ApiError("CONFLICT", "An account with that email already exists.", 409);
  }
  const user = await createUser({
    email: parsed.email,
    name: parsed.name,
    hashedPassword: await hashPassword(parsed.password),
    role: parsed.role,
  });
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
  };
}

export async function updateAdminUser(
  actor: AdminActor,
  id: string,
  raw: unknown,
) {
  if (!can(actor.role, "users:manage")) {
    throw new ApiError("FORBIDDEN", "You cannot manage administrator accounts.", 403);
  }
  const parsed = updateUserSchema.parse(raw);
  const user = await findUserById(id);
  if (!user) throw new ApiError("NOT_FOUND", "Administrator not found.", 404);

  if (
    user.role === "SUPER_ADMIN" &&
    parsed.role === "EDITOR" &&
    (await countSuperAdmins()) <= 1
  ) {
    throw new ApiError(
      "CONFLICT",
      "At least one Super Admin account must remain.",
      409,
    );
  }

  const updated = await updateUser(id, {
    name: parsed.name,
    role: parsed.role,
    hashedPassword: parsed.password
      ? await hashPassword(parsed.password)
      : undefined,
  });

  const roleChanged = parsed.role !== undefined && parsed.role !== user.role;
  if (parsed.password || roleChanged) {
    await deleteSessionsForUser(id, actor.id === id ? actor.sessionId : undefined);
  }

  return {
    id: updated.id,
    email: updated.email,
    name: updated.name,
    role: updated.role,
  };
}

export async function deleteAdminUser(actor: AdminActor, id: string) {
  if (!can(actor.role, "users:manage")) {
    throw new ApiError("FORBIDDEN", "You cannot manage administrator accounts.", 403);
  }
  if (actor.id === id) {
    throw new ApiError("CONFLICT", "You cannot delete your own account.", 409);
  }
  const user = await findUserById(id);
  if (!user) throw new ApiError("NOT_FOUND", "Administrator not found.", 404);
  if (user.role === "SUPER_ADMIN" && (await countSuperAdmins()) <= 1) {
    throw new ApiError(
      "CONFLICT",
      "At least one Super Admin account must remain.",
      409,
    );
  }
  await deleteUser(id);
}

export async function bootstrapIfEmpty(): Promise<number> {
  return countUsers();
}
