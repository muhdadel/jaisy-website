import { createHmac, randomBytes } from "node:crypto";
import { env } from "@/lib/env";

export function createSessionToken(): string {
  return randomBytes(32).toString("base64url");
}

/** Keyed with AUTH_SECRET, so rotating the secret revokes every session. */
export function hashSessionToken(token: string): string {
  if (!env.AUTH_SECRET) {
    throw new Error("AUTH_SECRET is required to issue or verify sessions.");
  }
  return createHmac("sha256", env.AUTH_SECRET).update(token).digest("hex");
}
