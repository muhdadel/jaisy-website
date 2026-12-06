import { revalidatePath } from "next/cache";
import { ApiError } from "@/lib/api/response";
import {
  getLatestWorkSettings,
  updateLatestWorkSettings,
} from "@/lib/repositories/latest-work-repository";
import { findPublishedProjectIds } from "@/lib/repositories/project-repository";
import { latestWorkUpdateSchema } from "@/lib/validation/cms";

export async function getLatestWorkRecord() {
  const row = await getLatestWorkSettings();
  if (!row) {
    throw new ApiError(
      "NOT_FOUND",
      "Latest Work settings are missing. Run the database seed.",
      404,
    );
  }
  return row;
}

export async function updateLatestWorkRecord(raw: unknown) {
  const input = latestWorkUpdateSchema.parse(raw);
  if (input.projectIds) {
    if (input.projectIds.length > 3) {
      throw new ApiError(
        "VALIDATION_ERROR",
        "Latest Work can feature at most 3 projects.",
        422,
      );
    }
    const unique = [...new Set(input.projectIds)];
    const published = await findPublishedProjectIds(unique);
    if (unique.length !== input.projectIds.length || published.length !== unique.length) {
      throw new ApiError(
        "VALIDATION_ERROR",
        "Latest Work can only feature published projects, each once.",
        422,
      );
    }
  }

  await updateLatestWorkSettings(input);
  revalidatePath("/");
  revalidatePath("/", "layout");
  return getLatestWorkRecord();
}
