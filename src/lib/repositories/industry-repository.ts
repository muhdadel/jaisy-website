import type { Prisma, PublicationStatus } from "@prisma/client";
import { getDb, withTransaction } from "@/lib/db/prisma";

const industryInclude = {
  iconMedia: true,
  _count: { select: { projects: true } },
} satisfies Prisma.IndustryInclude;

export async function listIndustries(status?: PublicationStatus) {
  return getDb().industry.findMany({
    where: status ? { status } : undefined,
    include: industryInclude,
    orderBy: { order: "asc" },
  });
}

export async function findIndustryById(id: string) {
  return getDb().industry.findUnique({
    where: { id },
    include: industryInclude,
  });
}

export async function findIndustryBySlug(slug: string) {
  return getDb().industry.findUnique({ where: { slug } });
}

export async function findIndustriesByIds(ids: readonly string[]) {
  if (ids.length === 0) return [];
  return getDb().industry.findMany({
    where: { id: { in: [...new Set(ids)] } },
    select: { id: true },
  });
}

export async function createIndustry(data: Prisma.IndustryCreateInput) {
  return getDb().industry.create({ data, include: industryInclude });
}

export async function updateIndustry(
  id: string,
  data: Prisma.IndustryUpdateInput,
) {
  return getDb().industry.update({
    where: { id },
    data,
    include: industryInclude,
  });
}

export async function deleteIndustry(id: string): Promise<void> {
  await getDb().industry.delete({ where: { id } });
}

export async function countIndustries(): Promise<number> {
  return getDb().industry.count();
}

export async function countIndustryProjects(id: string): Promise<number> {
  return getDb().projectIndustry.count({ where: { industryId: id } });
}

export async function reassignIndustryProjects(
  fromId: string,
  toId: string,
): Promise<void> {
  await withTransaction(async () => {
    const db = getDb();
    const links = await db.projectIndustry.findMany({
      where: { industryId: fromId },
    });
    await db.projectIndustry.createMany({
      data: links.map((link) => ({ projectId: link.projectId, industryId: toId })),
      skipDuplicates: true,
    });
    await db.projectIndustry.deleteMany({ where: { industryId: fromId } });
  });
}

export async function detachIndustryProjects(id: string): Promise<void> {
  await getDb().projectIndustry.deleteMany({ where: { industryId: id } });
}

export async function reorderIndustries(ids: string[]): Promise<void> {
  await withTransaction(async () => {
    for (const [index, id] of ids.entries()) {
      await getDb().industry.update({ where: { id }, data: { order: index + 1 } });
    }
  });
}

export async function nextIndustryOrder(): Promise<number> {
  const last = await getDb().industry.findFirst({
    orderBy: { order: "desc" },
    select: { order: true },
  });
  return (last?.order ?? 0) + 1;
}
