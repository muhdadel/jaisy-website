import type { User, UserRole } from "@prisma/client";
import { getDb } from "@/lib/db/prisma";

export async function countUsers(): Promise<number> {
  return getDb().user.count();
}

export async function findUserByEmail(email: string): Promise<User | null> {
  return getDb().user.findUnique({ where: { email: email.toLowerCase() } });
}

export async function findUserById(id: string): Promise<User | null> {
  return getDb().user.findUnique({ where: { id } });
}

export async function listUsers(): Promise<User[]> {
  return getDb().user.findMany({ orderBy: { createdAt: "asc" } });
}

export async function createUser(data: {
  email: string;
  name: string;
  hashedPassword: string;
  role: UserRole;
}): Promise<User> {
  return getDb().user.create({
    data: {
      email: data.email.toLowerCase(),
      name: data.name,
      hashedPassword: data.hashedPassword,
      role: data.role,
    },
  });
}

export async function updateUser(
  id: string,
  data: {
    name?: string;
    role?: UserRole;
    hashedPassword?: string;
  },
): Promise<User> {
  return getDb().user.update({ where: { id }, data });
}

export async function deleteUser(id: string): Promise<void> {
  await getDb().user.delete({ where: { id } });
}

export async function countSuperAdmins(): Promise<number> {
  return getDb().user.count({ where: { role: "SUPER_ADMIN" } });
}
