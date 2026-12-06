import { ApiError } from "@/lib/api/response";

/** A reorder must list every row of the collection exactly once, or orders drift. */
export function assertCompleteOrdering(
  ids: readonly string[],
  existingIds: readonly string[],
): void {
  const requested = new Set(ids);
  const existing = new Set(existingIds);
  const complete =
    requested.size === ids.length &&
    requested.size === existing.size &&
    [...requested].every((id) => existing.has(id));
  if (!complete) {
    throw new ApiError(
      "VALIDATION_ERROR",
      "Reorder must include every item exactly once.",
      422,
    );
  }
}
