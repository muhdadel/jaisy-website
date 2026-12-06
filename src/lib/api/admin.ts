import { NextRequest } from "next/server";
import { ZodSchema } from "zod";
import { ApiError } from "@/lib/api/response";
import type { AdminActor } from "@/lib/auth/actor";
import { requireActor } from "@/lib/auth/session";
import type { Permission } from "@/lib/auth/permissions";
import { env } from "@/lib/env";

export function assertCmsEnabled(): void {
  if (!env.cmsEnabled) {
    throw new ApiError(
      "INTERNAL_ERROR",
      "The CMS is not configured. Set DATABASE_URL and AUTH_SECRET.",
      503,
    );
  }
}

function hostOf(value: string | null): string | null {
  if (!value) return null;
  try {
    return new URL(value).host;
  } catch {
    return null;
  }
}

/**
 * Mutations must come from this site: the browser's Origin (or Referer) host
 * has to match the configured site URL or the Host the request was sent to.
 */
export function assertSameOrigin(request: NextRequest): void {
  if (request.method === "GET" || request.method === "HEAD") return;

  const source =
    hostOf(request.headers.get("origin")) ?? hostOf(request.headers.get("referer"));
  const allowed = new Set(
    [
      hostOf(env.AUTH_URL ?? env.NEXT_PUBLIC_SITE_URL),
      request.headers.get("x-forwarded-host"),
      request.headers.get("host"),
    ].filter((host): host is string => Boolean(host)),
  );

  if (!source || !allowed.has(source)) {
    throw new ApiError("FORBIDDEN", "Invalid request origin.", 403);
  }
}

export async function parseJson<T>(
  request: NextRequest,
  schema: ZodSchema<T>,
): Promise<T> {
  const body: unknown = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path.join(".") || "form";
      if (!fields[key]) fields[key] = issue.message;
    }
    throw new ApiError(
      "VALIDATION_ERROR",
      "Please check the highlighted fields and try again.",
      422,
      fields,
    );
  }
  return parsed.data;
}

export async function requireAdminRequest(
  request: NextRequest,
  permission?: Permission,
): Promise<AdminActor> {
  assertCmsEnabled();
  assertSameOrigin(request);
  return requireActor(permission);
}
