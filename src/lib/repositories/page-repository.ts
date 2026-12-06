import type { Prisma } from "@prisma/client";
import { getDb, withTransaction } from "@/lib/db/prisma";

const pageInclude = {
  sections: { orderBy: { order: "asc" as const } },
} satisfies Prisma.PageInclude;

export async function listPages() {
  return getDb().page.findMany({
    include: pageInclude,
    orderBy: { slug: "asc" },
  });
}

export async function findPageById(id: string) {
  return getDb().page.findUnique({
    where: { id },
    include: pageInclude,
  });
}

export async function findPageBySlug(slug: string) {
  return getDb().page.findUnique({
    where: { slug },
    include: pageInclude,
  });
}

export async function updatePage(id: string, data: Prisma.PageUpdateInput) {
  return getDb().page.update({
    where: { id },
    data,
    include: pageInclude,
  });
}

export async function findSectionById(id: string) {
  return getDb().pageSection.findUnique({
    where: { id },
    include: { page: true },
  });
}

export async function updateSection(
  id: string,
  data: Prisma.PageSectionUpdateInput,
) {
  return getDb().pageSection.update({ where: { id }, data });
}

export async function createSection(data: Prisma.PageSectionCreateInput) {
  return getDb().pageSection.create({ data });
}

export async function deleteSection(id: string): Promise<void> {
  await getDb().pageSection.delete({ where: { id } });
}

export async function reorderSections(
  pageId: string,
  ids: string[],
): Promise<void> {
  await withTransaction(async () => {
    for (const [index, id] of ids.entries()) {
      await getDb().pageSection.update({
        where: { id, pageId },
        data: { order: index + 1 },
      });
    }
  });
}

export async function listRecentlyUpdated(take = 8) {
  return getDb().pageSection.findMany({
    orderBy: { updatedAt: "desc" },
    take,
    include: { page: { select: { title: true, slug: true } } },
  });
}
