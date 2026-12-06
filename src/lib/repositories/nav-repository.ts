import type { NavLocation, Prisma } from "@prisma/client";
import { getDb, withTransaction } from "@/lib/db/prisma";

export async function listNavItems(location?: NavLocation) {
  return getDb().navItem.findMany({
    where: location ? { location } : undefined,
    orderBy: [{ location: "asc" }, { order: "asc" }],
  });
}

export async function findNavItemById(id: string) {
  return getDb().navItem.findUnique({ where: { id } });
}

export async function createNavItem(data: Prisma.NavItemCreateInput) {
  return getDb().navItem.create({ data });
}

export async function updateNavItem(id: string, data: Prisma.NavItemUpdateInput) {
  return getDb().navItem.update({ where: { id }, data });
}

export async function deleteNavItem(id: string): Promise<void> {
  await getDb().navItem.delete({ where: { id } });
}

export async function reorderNavItems(ids: string[]): Promise<void> {
  await withTransaction(async () => {
    for (const [index, id] of ids.entries()) {
      await getDb().navItem.update({ where: { id }, data: { order: index + 1 } });
    }
  });
}

export async function nextNavOrder(location: NavLocation): Promise<number> {
  const last = await getDb().navItem.findFirst({
    where: { location },
    orderBy: { order: "desc" },
    select: { order: true },
  });
  return (last?.order ?? 0) + 1;
}
