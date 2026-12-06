import type { Prisma, PublicationStatus } from "@prisma/client";
import { getDb, withTransaction } from "@/lib/db/prisma";

const serviceInclude = {
  bullets: { orderBy: { order: "asc" as const } },
  iconMedia: true,
  _count: { select: { projects: true } },
} satisfies Prisma.ServiceInclude;

export type ServiceRecord = Prisma.ServiceGetPayload<{
  include: typeof serviceInclude;
}>;

export async function listServices(status?: PublicationStatus) {
  return getDb().service.findMany({
    where: status ? { status } : undefined,
    include: serviceInclude,
    orderBy: { order: "asc" },
  });
}

export async function findServiceById(id: string) {
  return getDb().service.findUnique({
    where: { id },
    include: serviceInclude,
  });
}

export async function findServiceBySlug(slug: string) {
  return getDb().service.findUnique({
    where: { slug },
    include: serviceInclude,
  });
}

export async function findServicesByIds(ids: readonly string[]) {
  if (ids.length === 0) return [];
  return getDb().service.findMany({
    where: { id: { in: [...new Set(ids)] } },
    select: { id: true },
  });
}

export async function createService(data: Prisma.ServiceCreateInput) {
  return getDb().service.create({ data, include: serviceInclude });
}

export async function updateService(
  id: string,
  data: Prisma.ServiceUpdateInput,
) {
  return getDb().service.update({
    where: { id },
    data,
    include: serviceInclude,
  });
}

export async function deleteService(id: string): Promise<void> {
  await getDb().service.delete({ where: { id } });
}

export async function countServices(): Promise<number> {
  return getDb().service.count();
}

export async function countServiceProjects(id: string): Promise<number> {
  return getDb().projectService.count({ where: { serviceId: id } });
}

export async function reorderServices(ids: string[]): Promise<void> {
  await withTransaction(async () => {
    for (const [index, id] of ids.entries()) {
      await getDb().service.update({ where: { id }, data: { order: index + 1 } });
    }
  });
}

export async function nextServiceOrder(): Promise<number> {
  const last = await getDb().service.findFirst({
    orderBy: { order: "desc" },
    select: { order: true },
  });
  return (last?.order ?? 0) + 1;
}
