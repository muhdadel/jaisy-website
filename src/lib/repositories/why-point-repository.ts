import type { Prisma } from "@prisma/client";
import { getDb, withTransaction } from "@/lib/db/prisma";

export async function listWhyPoints() {
  return getDb().whyPoint.findMany({ orderBy: { order: "asc" } });
}

export async function findWhyPointById(id: string) {
  return getDb().whyPoint.findUnique({ where: { id } });
}

export async function createWhyPoint(data: Prisma.WhyPointCreateInput) {
  return getDb().whyPoint.create({ data });
}

export async function updateWhyPoint(
  id: string,
  data: Prisma.WhyPointUpdateInput,
) {
  return getDb().whyPoint.update({ where: { id }, data });
}

export async function deleteWhyPoint(id: string): Promise<void> {
  await getDb().whyPoint.delete({ where: { id } });
}

export async function reorderWhyPoints(ids: string[]): Promise<void> {
  await withTransaction(async () => {
    for (const [index, id] of ids.entries()) {
      await getDb().whyPoint.update({ where: { id }, data: { order: index + 1 } });
    }
  });
}

export async function nextWhyPointOrder(): Promise<number> {
  const last = await getDb().whyPoint.findFirst({
    orderBy: { order: "desc" },
    select: { order: true },
  });
  return (last?.order ?? 0) + 1;
}
