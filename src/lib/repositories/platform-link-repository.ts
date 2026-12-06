import type { Prisma } from "@prisma/client";
import { getDb, withTransaction } from "@/lib/db/prisma";

export async function listPlatformLinks() {
  return getDb().platformLink.findMany({ orderBy: { order: "asc" } });
}

export async function findPlatformLinkById(id: string) {
  return getDb().platformLink.findUnique({ where: { id } });
}

export async function createPlatformLink(data: Prisma.PlatformLinkCreateInput) {
  return getDb().platformLink.create({ data });
}

export async function updatePlatformLink(
  id: string,
  data: Prisma.PlatformLinkUpdateInput,
) {
  return getDb().platformLink.update({ where: { id }, data });
}

export async function deletePlatformLink(id: string): Promise<void> {
  await getDb().platformLink.delete({ where: { id } });
}

export async function reorderPlatformLinks(ids: string[]): Promise<void> {
  await withTransaction(async () => {
    for (const [index, id] of ids.entries()) {
      await getDb().platformLink.update({ where: { id }, data: { order: index + 1 } });
    }
  });
}

export async function nextPlatformLinkOrder(): Promise<number> {
  const last = await getDb().platformLink.findFirst({
    orderBy: { order: "desc" },
    select: { order: true },
  });
  return (last?.order ?? 0) + 1;
}
