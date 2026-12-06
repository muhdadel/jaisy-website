import {
  createNavItem,
  deleteNavItem,
  findNavItemById,
  listNavItems,
  nextNavOrder,
  reorderNavItems,
  updateNavItem,
} from "@/lib/repositories/nav-repository";
import { ApiError } from "@/lib/api/response";
import { navItemSchema, updateNavItemSchema } from "@/lib/validation/cms";
import { revalidatePath } from "next/cache";
import { assertCompleteOrdering } from "@/lib/services/ordering";

export async function listNavRecords() {
  return listNavItems();
}

export async function createNavRecord(raw: unknown) {
  const input = navItemSchema.parse(raw);
  if (input.parentId) {
    const parent = await findNavItemById(input.parentId);
    if (!parent) throw new ApiError("VALIDATION_ERROR", "Parent item was not found.", 422);
  }
  const item = await createNavItem({
    location: input.location,
    label: input.label,
    href: input.href,
    sectionId: input.sectionId ?? "",
    openInNewTab: input.openInNewTab ?? false,
    visible: input.visible ?? true,
    iconKey: input.iconKey,
    parent: input.parentId ? { connect: { id: input.parentId } } : undefined,
    order: await nextNavOrder(input.location),
  });
  revalidatePath("/");
  return item;
}

export async function updateNavRecord(id: string, raw: unknown) {
  const existing = await findNavItemById(id);
  if (!existing) throw new ApiError("NOT_FOUND", "Navigation item not found.", 404);
  const input = updateNavItemSchema.parse(raw);
  if (input.parentId === id) {
    throw new ApiError("VALIDATION_ERROR", "An item cannot be its own parent.", 422);
  }
  const item = await updateNavItem(id, {
    location: input.location,
    label: input.label,
    href: input.href,
    sectionId: input.sectionId,
    openInNewTab: input.openInNewTab,
    visible: input.visible,
    iconKey: input.iconKey,
    parent: input.parentId
      ? { connect: { id: input.parentId } }
      : input.parentId === null
        ? { disconnect: true }
        : undefined,
  });
  revalidatePath("/");
  return item;
}

export async function deleteNavRecord(id: string) {
  const existing = await findNavItemById(id);
  if (!existing) throw new ApiError("NOT_FOUND", "Navigation item not found.", 404);
  await deleteNavItem(id);
  revalidatePath("/");
}

export async function reorderNavRecords(ids: string[]) {
  const first = ids[0] ? await findNavItemById(ids[0]) : null;
  if (!first) throw new ApiError("VALIDATION_ERROR", "Reorder must include every item exactly once.", 422);
  const siblings = await listNavItems(first.location);
  assertCompleteOrdering(ids, siblings.map((item) => item.id));
  await reorderNavItems(ids);
  revalidatePath("/");
}
