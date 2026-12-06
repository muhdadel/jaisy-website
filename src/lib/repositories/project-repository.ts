import type { Prisma, PublicationStatus } from "@prisma/client";
import { getDb, withTransaction } from "@/lib/db/prisma";

const projectInclude = {
  media: { include: { media: true }, orderBy: { order: "asc" as const } },
  services: { include: { service: { include: { bullets: true } } } },
  industries: { include: { industry: true } },
  coverMedia: true,
  thumbnailMedia: true,
} satisfies Prisma.ProjectInclude;

export type ProjectRecord = Prisma.ProjectGetPayload<{
  include: typeof projectInclude;
}>;

export async function listProjects(status?: PublicationStatus) {
  return getDb().project.findMany({
    where: status ? { status } : undefined,
    include: projectInclude,
    orderBy: { order: "asc" },
  });
}

export async function findProjectById(id: string): Promise<ProjectRecord | null> {
  return getDb().project.findUnique({
    where: { id },
    include: projectInclude,
  });
}

export async function findProjectBySlug(slug: string) {
  return getDb().project.findUnique({
    where: { slug },
    include: projectInclude,
  });
}

export async function createProject(data: Prisma.ProjectCreateInput) {
  return getDb().project.create({ data, include: projectInclude });
}

export async function updateProject(
  id: string,
  data: Prisma.ProjectUpdateInput,
) {
  return getDb().project.update({
    where: { id },
    data,
    include: projectInclude,
  });
}

export async function deleteProject(id: string): Promise<void> {
  await getDb().project.delete({ where: { id } });
}

export async function countProjects(status?: PublicationStatus): Promise<number> {
  return getDb().project.count({
    where: status ? { status } : undefined,
  });
}

export async function reorderProjects(ids: string[]): Promise<void> {
  await withTransaction(async () => {
    for (const [index, id] of ids.entries()) {
      await getDb().project.update({ where: { id }, data: { order: index + 1 } });
    }
  });
}

export async function nextProjectOrder(): Promise<number> {
  const last = await getDb().project.findFirst({
    orderBy: { order: "desc" },
    select: { order: true },
  });
  return (last?.order ?? 0) + 1;
}

export async function findPublishedProjectIds(ids: readonly string[]): Promise<string[]> {
  if (ids.length === 0) return [];
  const rows = await getDb().project.findMany({
    where: { id: { in: [...ids] }, status: "PUBLISHED" },
    select: { id: true },
  });
  return rows.map((row) => row.id);
}

export async function findProjectsByIds(ids: string[]) {
  if (ids.length === 0) return [];
  const rows = await getDb().project.findMany({
    where: { id: { in: ids } },
    include: projectInclude,
  });
  const byId = new Map(rows.map((row) => [row.id, row]));
  return ids.flatMap((id) => {
    const row = byId.get(id);
    return row ? [row] : [];
  });
}
