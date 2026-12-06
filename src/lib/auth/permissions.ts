import type { UserRole } from "@prisma/client";

export type Permission =
  | "content:read"
  | "content:write"
  | "media:write"
  | "settings:write"
  | "users:manage"
  | "security:manage";

const EDITOR_PERMISSIONS: readonly Permission[] = [
  "content:read",
  "content:write",
  "media:write",
];

const SUPER_ADMIN_PERMISSIONS: readonly Permission[] = [
  ...EDITOR_PERMISSIONS,
  "settings:write",
  "users:manage",
  "security:manage",
];

export function permissionsFor(role: UserRole): readonly Permission[] {
  return role === "SUPER_ADMIN" ? SUPER_ADMIN_PERMISSIONS : EDITOR_PERMISSIONS;
}

export function can(role: UserRole, permission: Permission): boolean {
  return permissionsFor(role).includes(permission);
}
