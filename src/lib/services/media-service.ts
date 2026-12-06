import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { ApiError } from "@/lib/api/response";
import {
  createStorageKey,
  UPLOAD_SNIFF_BYTES,
  validateUpload,
  type ValidatedUpload,
} from "@/lib/storage/validate-upload";
import { getStorage } from "@/lib/storage";
import {
  countMedia,
  createMediaAsset,
  deleteMediaAsset,
  findMediaById,
  listMedia,
  listMediaUsages,
  updateMediaAsset,
} from "@/lib/repositories/media-repository";
import type { MediaListQuery } from "@/lib/validation/media";
import { updateMediaSchema } from "@/lib/validation/media";

interface PreparedUpload {
  validated: ValidatedUpload;
  body: Buffer;
}

async function prepareUpload(file: File): Promise<PreparedUpload> {
  const body = Buffer.from(await file.arrayBuffer());
  const validated = validateUpload(
    { name: file.name, type: file.type, size: file.size },
    body.subarray(0, UPLOAD_SNIFF_BYTES),
  );
  return { validated, body };
}

function assetFields(validated: ValidatedUpload, stored: { key: string; url: string }) {
  return {
    filename: stored.key.split("/").at(-1) ?? stored.key,
    originalName: validated.originalName,
    url: stored.url,
    storageKey: stored.key,
    kind: validated.kind,
    mimeType: validated.mimeType,
    sizeBytes: validated.sizeBytes,
  };
}

function inUseError(details?: Record<string, string>): ApiError {
  return new ApiError(
    "CONFLICT",
    "This file is still used on the website. Remove it from those places first.",
    409,
    details,
  );
}

export async function listMediaLibrary(query: MediaListQuery) {
  const skip = (query.page - 1) * query.pageSize;
  const { items, total } = await listMedia({
    q: query.q,
    kind: query.kind,
    skip,
    take: query.pageSize,
  });

  return {
    items,
    total,
    page: query.page,
    pageSize: query.pageSize,
    pageCount: Math.ceil(total / query.pageSize),
  };
}

export async function uploadMediaFiles(files: File[]) {
  if (files.length === 0) {
    throw new ApiError("VALIDATION_ERROR", "Choose at least one file to upload.", 422);
  }

  const prepared = await Promise.all(files.map(prepareUpload));
  const storage = await getStorage();
  const created = [];

  for (const { validated, body } of prepared) {
    const stored = await storage.put({
      key: createStorageKey(validated.extension),
      body,
      contentType: validated.mimeType,
    });
    try {
      created.push(await createMediaAsset(assetFields(validated, stored)));
    } catch (error) {
      await storage.delete(stored.key).catch(() => undefined);
      throw error;
    }
  }

  return created;
}

export async function updateMedia(id: string, raw: unknown) {
  const parsed = updateMediaSchema.parse(raw);
  const existing = await findMediaById(id);
  if (!existing) throw new ApiError("NOT_FOUND", "Media file not found.", 404);
  return updateMediaAsset(id, parsed);
}

export async function replaceMediaFile(id: string, file: File) {
  const existing = await findMediaById(id);
  if (!existing) throw new ApiError("NOT_FOUND", "Media file not found.", 404);

  const { validated, body } = await prepareUpload(file);
  const storage = await getStorage();
  const stored = await storage.put({
    key: createStorageKey(validated.extension),
    body,
    contentType: validated.mimeType,
  });

  let updated;
  try {
    updated = await updateMediaAsset(id, assetFields(validated, stored));
  } catch (error) {
    await storage.delete(stored.key).catch(() => undefined);
    throw error;
  }

  await storage.delete(existing.storageKey).catch(() => undefined);
  revalidatePath("/");
  return updated;
}

export async function deleteMedia(id: string) {
  const existing = await findMediaById(id);
  if (!existing) throw new ApiError("NOT_FOUND", "Media file not found.", 404);

  const usages = await listMediaUsages(id);
  if (usages.length > 0) {
    throw inUseError(
      Object.fromEntries(
        usages.map((usage, index) => [
          `usage_${index}`,
          `${usage.entity} ${usage.entityId} (${usage.field})`,
        ]),
      ),
    );
  }

  try {
    await deleteMediaAsset(id);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003") {
      throw inUseError();
    }
    throw error;
  }

  const storage = await getStorage();
  await storage.delete(existing.storageKey).catch(() => undefined);
}

export async function getMediaUsage(id: string) {
  const existing = await findMediaById(id);
  if (!existing) throw new ApiError("NOT_FOUND", "Media file not found.", 404);
  return listMediaUsages(id);
}

export { countMedia };
