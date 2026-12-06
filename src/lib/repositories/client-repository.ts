import type { Prisma } from "@prisma/client";
import { getDb, withTransaction } from "@/lib/db/prisma";

export async function listClients() {
  return getDb().client.findMany({
    include: { logoMedia: true },
    orderBy: { order: "asc" },
  });
}

export async function findClientById(id: string) {
  return getDb().client.findUnique({
    where: { id },
    include: { logoMedia: true },
  });
}

export async function createClient(data: Prisma.ClientCreateInput) {
  return getDb().client.create({
    data,
    include: { logoMedia: true },
  });
}

export async function updateClient(id: string, data: Prisma.ClientUpdateInput) {
  return getDb().client.update({
    where: { id },
    data,
    include: { logoMedia: true },
  });
}

export async function deleteClient(id: string): Promise<void> {
  await getDb().client.delete({ where: { id } });
}

export async function reorderClients(ids: string[]): Promise<void> {
  await withTransaction(async () => {
    for (const [index, id] of ids.entries()) {
      await getDb().client.update({ where: { id }, data: { order: index + 1 } });
    }
  });
}

export async function nextClientOrder(): Promise<number> {
  const last = await getDb().client.findFirst({
    orderBy: { order: "desc" },
    select: { order: true },
  });
  return (last?.order ?? 0) + 1;
}
