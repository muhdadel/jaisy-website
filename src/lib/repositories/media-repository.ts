import type {
  MediaAsset,
  MediaKind,
  MediaUsage,
  MediaUsageEntity,
  Prisma,
} from "@prisma/client";
import { getDb, withTransaction } from "@/lib/db/prisma";

export type MediaListFilters = {
  q?: string;
  kind?: MediaKind;
  skip: number;
  take: number;
};

export async function createMediaAsset(
  data: Prisma.MediaAssetCreateInput,
): Promise<MediaAsset> {
  return getDb().mediaAsset.create({ data });
}

export async function findMediaById(id: string): Promise<MediaAsset | null> {
  return getDb().mediaAsset.findUnique({
    where: { id },
    include: { usages: true },
  });
}

export async function listMedia(filters: MediaListFilters): Promise<{
  items: MediaAsset[];
  total: number;
}> {
  const where: Prisma.MediaAssetWhereInput = {
    ...(filters.kind ? { kind: filters.kind } : {}),
    ...(filters.q
      ? {
          OR: [
            { originalName: { contains: filters.q, mode: "insensitive" } },
            { filename: { contains: filters.q, mode: "insensitive" } },
            { alt: { contains: filters.q, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    getDb().mediaAsset.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: filters.skip,
      take: filters.take,
    }),
    getDb().mediaAsset.count({ where }),
  ]);

  return { items, total };
}

export async function updateMediaAsset(
  id: string,
  data: Prisma.MediaAssetUpdateInput,
): Promise<MediaAsset> {
  return getDb().mediaAsset.update({ where: { id }, data });
}

export async function deleteMediaAsset(id: string): Promise<MediaAsset> {
  return getDb().mediaAsset.delete({ where: { id } });
}

export async function listMediaUsages(mediaId: string): Promise<MediaUsage[]> {
  return getDb().mediaUsage.findMany({ where: { mediaId } });
}

export async function replaceMediaUsages(input: {
  entity: MediaUsageEntity;
  entityId: string;
  field: string;
  mediaIds: string[];
}): Promise<void> {
  await withTransaction(async () => {
    const db = getDb();
    await db.mediaUsage.deleteMany({
      where: {
        entity: input.entity,
        entityId: input.entityId,
        field: input.field,
      },
    });
    const mediaIds = [...new Set(input.mediaIds)];
    if (mediaIds.length === 0) return;
    await db.mediaUsage.createMany({
      data: mediaIds.map((mediaId) => ({
        mediaId,
        entity: input.entity,
        entityId: input.entityId,
        field: input.field,
      })),
    });
  });
}

/** Clears every usage row an entity owns, regardless of field. */
export async function clearEntityMediaUsages(
  entities: readonly MediaUsageEntity[],
  entityId: string,
): Promise<void> {
  await getDb().mediaUsage.deleteMany({
    where: { entity: { in: [...entities] }, entityId },
  });
}

export async function findExistingMediaIds(ids: readonly string[]): Promise<string[]> {
  if (ids.length === 0) return [];
  const rows = await getDb().mediaAsset.findMany({
    where: { id: { in: [...new Set(ids)] } },
    select: { id: true },
  });
  return rows.map((row) => row.id);
}

export async function countMedia(): Promise<number> {
  return getDb().mediaAsset.count();
}
