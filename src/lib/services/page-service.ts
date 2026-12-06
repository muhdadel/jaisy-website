import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { ApiError } from "@/lib/api/response";
import { asRecord } from "@/lib/cms/mappers";
import { HOME_PAGE_SLUG } from "@/lib/cms/constants";
import { withTransaction } from "@/lib/db/prisma";
import { assertCompleteOrdering } from "@/lib/services/ordering";
import {
  createSection,
  deleteSection,
  findPageById,
  findPageBySlug,
  findSectionById,
  listPages,
  reorderSections,
  updatePage,
  updateSection,
} from "@/lib/repositories/page-repository";
import {
  pageUpdateSchema,
  sectionUpdateSchema,
} from "@/lib/validation/cms";

export async function listPageRecords() {
  return listPages();
}

export async function getPageRecord(id: string) {
  const page = await findPageById(id);
  if (!page) throw new ApiError("NOT_FOUND", "Page not found.", 404);
  return page;
}

export async function updatePageRecord(id: string, raw: unknown) {
  await getPageRecord(id);
  const input = pageUpdateSchema.parse(raw);
  if (input.slug) {
    const clash = await findPageBySlug(input.slug);
    if (clash && clash.id !== id) {
      throw new ApiError("CONFLICT", "That page slug is already in use.", 409);
    }
  }
  const page = await updatePage(id, input);
  if (page.status === "PUBLISHED") revalidatePath("/");
  return page;
}

export async function saveSectionRecord(
  pageId: string,
  sectionId: string,
  raw: unknown,
) {
  const page = await getPageRecord(pageId);
  const section = await findSectionById(sectionId);
  if (!section || section.pageId !== page.id) {
    throw new ApiError("NOT_FOUND", "Section not found.", 404);
  }
  const input = sectionUpdateSchema.parse(raw);
  const saveAsDraft = input.saveAsDraft !== false;
  const payload = input.payload
    ? (input.payload as Prisma.InputJsonValue)
    : undefined;

  const updated = await updateSection(sectionId, {
    label: input.label,
    visible: input.visible,
    draftPayload: saveAsDraft ? payload : undefined,
    publishedPayload: saveAsDraft ? undefined : payload,
  });

  if (!saveAsDraft) revalidatePath("/");
  return updated;
}

export async function publishSectionRecord(pageId: string, sectionId: string) {
  const page = await getPageRecord(pageId);
  const section = await findSectionById(sectionId);
  if (!section || section.pageId !== page.id) {
    throw new ApiError("NOT_FOUND", "Section not found.", 404);
  }
  const draft = section.draftPayload ?? section.publishedPayload;
  const updated = await updateSection(sectionId, {
    publishedPayload: draft as Prisma.InputJsonValue,
    draftPayload: Prisma.DbNull,
  });
  revalidatePath("/");
  return updated;
}

export async function publishPageRecord(id: string) {
  const page = await getPageRecord(id);
  const updated = await withTransaction(async () => {
    for (const section of page.sections) {
      const draft = section.draftPayload ?? section.publishedPayload;
      await updateSection(section.id, {
        publishedPayload: draft as Prisma.InputJsonValue,
        draftPayload: Prisma.DbNull,
      });
    }
    return updatePage(id, { status: "PUBLISHED" });
  });
  revalidatePath("/");
  return updated;
}

export async function unpublishPageRecord(id: string) {
  const existing = await getPageRecord(id);
  if (existing.slug === HOME_PAGE_SLUG) {
    throw new ApiError(
      "CONFLICT",
      "The home page is always live. Hide individual sections instead.",
      409,
    );
  }
  const page = await updatePage(id, { status: "DRAFT" });
  revalidatePath("/");
  return page;
}

export async function duplicateSectionRecord(pageId: string, sectionId: string) {
  const page = await getPageRecord(pageId);
  const section = await findSectionById(sectionId);
  if (!section || section.pageId !== page.id) {
    throw new ApiError("NOT_FOUND", "Section not found.", 404);
  }
  const key = `${section.key}-copy-${Date.now().toString(36)}`;
  return createSection({
    page: { connect: { id: pageId } },
    key,
    label: `${section.label} copy`,
    visible: false,
    order: page.sections.length + 1,
    publishedPayload: section.publishedPayload as Prisma.InputJsonValue,
    draftPayload: (section.draftPayload ?? Prisma.DbNull) as Prisma.InputJsonValue,
  });
}

export async function deleteSectionRecord(pageId: string, sectionId: string) {
  const page = await getPageRecord(pageId);
  const section = await findSectionById(sectionId);
  if (!section || section.pageId !== page.id) {
    throw new ApiError("NOT_FOUND", "Section not found.", 404);
  }
  await deleteSection(sectionId);
  revalidatePath("/");
}

export async function reorderSectionRecords(pageId: string, ids: string[]) {
  const page = await getPageRecord(pageId);
  assertCompleteOrdering(ids, page.sections.map((section) => section.id));
  await reorderSections(pageId, ids);
  revalidatePath("/");
}

export function previewSectionPayload(section: {
  publishedPayload: unknown;
  draftPayload: unknown;
}) {
  return asRecord(section.draftPayload ?? section.publishedPayload);
}
