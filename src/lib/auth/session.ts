import { cookies } from "next/headers";
import { ApiError } from "@/lib/api/response";
import type { AdminActor } from "@/lib/auth/actor";
import { can, type Permission } from "@/lib/auth/permissions";
import { SESSION_COOKIE, SESSION_TTL_MS } from "@/lib/cms/constants";
import { env } from "@/lib/env";
import {
  createSession,
  deleteExpiredSessions,
  deleteSession,
  findSessionByTokenHash,
} from "@/lib/repositories/session-repository";
import { createSessionToken, hashSessionToken } from "./session-token";

const COOKIE_OPTIONS = {
  name: SESSION_COOKIE,
  httpOnly: true,
  sameSite: "lax" as const,
  secure: env.NODE_ENV === "production",
  path: "/",
  maxAge: SESSION_TTL_MS / 1000,
};

export async function issueSession(input: {
  userId: string;
  ip: string | null;
  userAgent: string | null;
}): Promise<string> {
  await deleteExpiredSessions();
  const token = createSessionToken();
  await createSession({
    userId: input.userId,
    tokenHash: hashSessionToken(token),
    expiresAt: new Date(Date.now() + SESSION_TTL_MS),
    ip: input.ip,
    userAgent: input.userAgent,
  });

  const store = await cookies();
  store.set({ ...COOKIE_OPTIONS, value: token });
  return token;
}

export async function destroyCurrentSession(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  store.delete(SESSION_COOKIE);
  if (!token) return;
  const row = await findSessionByTokenHash(hashSessionToken(token));
  if (row) await deleteSession(row.id);
}

export async function getCurrentActor(): Promise<AdminActor | null> {
  if (!env.cmsEnabled) return null;

  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const row = await findSessionByTokenHash(hashSessionToken(token));
  if (!row || row.expiresAt.getTime() <= Date.now()) {
    if (row) await deleteSession(row.id);
    return null;
  }

  return {
    id: row.user.id,
    email: row.user.email,
    name: row.user.name,
    role: row.user.role,
    sessionId: row.id,
  };
}

export async function requireActor(
  permission?: Permission,
): Promise<AdminActor> {
  const actor = await getCurrentActor();
  if (!actor) {
    throw new ApiError("UNAUTHORIZED", "Please sign in to continue.", 401);
  }
  if (permission && !can(actor.role, permission)) {
    throw new ApiError(
      "FORBIDDEN",
      "You do not have permission to do that.",
      403,
    );
  }
  return actor;
}
