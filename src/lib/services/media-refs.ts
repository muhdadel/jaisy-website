import { ApiError } from "@/lib/api/response";
import { findExistingMediaIds } from "@/lib/repositories/media-repository";

/** Rejects unknown media ids with a 422 instead of letting Prisma `connect` throw a 500. */
export async function assertMediaExist(
  ids: readonly (string | null | undefined)[],
): Promise<void> {
  const wanted = [...new Set(ids.filter((id): id is string => Boolean(id)))];
  if (wanted.length === 0) return;
  const found = await findExistingMediaIds(wanted);
  if (found.length !== wanted.length) {
    throw new ApiError("VALIDATION_ERROR", "One or more media files were not found.", 422);
  }
}
