import { revalidatePath } from "next/cache";
import type { Prisma } from "@prisma/client";
import { ApiError } from "@/lib/api/response";
import { slugify } from "@/lib/cms/mappers";
import { withTransaction } from "@/lib/db/prisma";
import {
  createProject,
  deleteProject,
  findProjectById,
  findProjectBySlug,
  listProjects,
  nextProjectOrder,
  reorderProjects,
  updateProject,
} from "@/lib/repositories/project-repository";
import { findServicesByIds } from "@/lib/repositories/service-repository";
import { findIndustriesByIds } from "@/lib/repositories/industry-repository";
import {
  clearEntityMediaUsages,
  replaceMediaUsages,
} from "@/lib/repositories/media-repository";
import { assertMediaExist } from "@/lib/services/media-refs";
import { assertCompleteOrdering } from "@/lib/services/ordering";
import {
  createProjectSchema,
  updateProjectSchema,
} from "@/lib/validation/cms";

const PROJECT_USAGE_ENTITIES = ["PROJECT", "PROJECT_COVER", "PROJECT_THUMBNAIL"] as const;

async function assertServices(ids: readonly string[]) {
  const unique = [...new Set(ids)];
  const found = await findServicesByIds(unique);
  if (found.length !== unique.length) {
    throw new ApiError("VALIDATION_ERROR", "One or more services were not found.", 422);
  }
}

async function assertIndustries(ids: readonly string[]) {
  const unique = [...new Set(ids)];
  const found = await findIndustriesByIds(unique);
  if (found.length !== unique.length) {
    throw new ApiError("VALIDATION_ERROR", "One or more industries were not found.", 422);
  }
}

async function uniqueSlug(base: string, ignoreId?: string) {
  let slug = slugify(base);
  if (!slug) slug = `project-${Date.now()}`;
  let candidate = slug;
  let n = 2;
  while (true) {
    const existing = await findProjectBySlug(candidate);
    if (!existing || existing.id === ignoreId) return candidate;
    candidate = `${slug}-${n}`;
    n += 1;
  }
}

function mediaRows(
  media: { mediaId: string; caption?: string; alt?: string; isCover?: boolean }[],
) {
  return media.map((item, index) => ({
    mediaId: item.mediaId,
    caption: item.caption ?? "",
    alt: item.alt ?? "",
    isCover: item.isCover ?? false,
    order: index + 1,
  }));
}

function mediaRelation(id: string | null | undefined) {
  if (id === undefined) return undefined;
  if (id === null) return { disconnect: true } as const;
  return { connect: { id } } as const;
}

export async function listProjectRecords() {
  return listProjects();
}

export async function getProjectRecord(id: string) {
  const project = await findProjectById(id);
  if (!project) throw new ApiError("NOT_FOUND", "Project not found.", 404);
  return project;
}

export async function createProjectRecord(raw: unknown) {
  const input = createProjectSchema.parse(raw);
  await assertServices(input.serviceIds);
  await assertIndustries(input.industryIds);
  await assertMediaExist([
    input.coverMediaId,
    input.thumbnailMediaId,
    ...input.media.map((item) => item.mediaId),
  ]);

  const project = await withTransaction(async () => {
    const created = await createProject({
      name: input.name,
      slug: await uniqueSlug(input.slug ?? input.name),
      shortDescription: input.shortDescription,
      fullDescription: input.fullDescription ?? "",
      clientName: input.clientName ?? "",
      projectDate: input.projectDate,
      featured: input.featured ?? false,
      status: input.status ?? "DRAFT",
      seoTitle: input.seoTitle,
      seoDescription: input.seoDescription,
      coverMedia: mediaRelation(input.coverMediaId ?? undefined),
      thumbnailMedia: mediaRelation(input.thumbnailMediaId ?? undefined),
      order: await nextProjectOrder(),
      services: {
        create: input.serviceIds.map((serviceId) => ({
          service: { connect: { id: serviceId } },
        })),
      },
      industries: {
        create: input.industryIds.map((industryId) => ({
          industry: { connect: { id: industryId } },
        })),
      },
      media: input.media.length ? { create: mediaRows(input.media) } : undefined,
    });
    await syncProjectMediaUsage(created.id, input);
    return created;
  });

  if (project.status === "PUBLISHED") revalidatePath("/");
  return project;
}

export async function updateProjectRecord(id: string, raw: unknown) {
  const existing = await getProjectRecord(id);
  const input = updateProjectSchema.parse(raw);
  if (input.serviceIds) await assertServices(input.serviceIds);
  if (input.industryIds) await assertIndustries(input.industryIds);
  await assertMediaExist([
    input.coverMediaId,
    input.thumbnailMediaId,
    ...(input.media ?? []).map((item) => item.mediaId),
  ]);

  const data: Prisma.ProjectUpdateInput = {
    name: input.name,
    shortDescription: input.shortDescription,
    fullDescription: input.fullDescription,
    clientName: input.clientName,
    projectDate: input.projectDate,
    featured: input.featured,
    status: input.status,
    seoTitle: input.seoTitle,
    seoDescription: input.seoDescription,
    coverMedia: mediaRelation(input.coverMediaId),
    thumbnailMedia: mediaRelation(input.thumbnailMediaId),
    slug: input.slug ? await uniqueSlug(input.slug, existing.id) : undefined,
    services: input.serviceIds
      ? {
          deleteMany: {},
          create: input.serviceIds.map((serviceId) => ({
            service: { connect: { id: serviceId } },
          })),
        }
      : undefined,
    industries: input.industryIds
      ? {
          deleteMany: {},
          create: input.industryIds.map((industryId) => ({
            industry: { connect: { id: industryId } },
          })),
        }
      : undefined,
    media: input.media
      ? { deleteMany: {}, create: mediaRows(input.media) }
      : undefined,
  };

  const project = await withTransaction(async () => {
    const updated = await updateProject(id, data);
    await syncProjectMediaUsage(id, {
      media: input.media ?? existing.media,
      coverMediaId: input.coverMediaId === undefined
        ? existing.coverMediaId
        : input.coverMediaId,
      thumbnailMediaId: input.thumbnailMediaId === undefined
        ? existing.thumbnailMediaId
        : input.thumbnailMediaId,
    });
    return updated;
  });
  revalidatePath("/");
  return project;
}

export async function deleteProjectRecord(id: string) {
  await getProjectRecord(id);
  await withTransaction(async () => {
    await clearEntityMediaUsages(PROJECT_USAGE_ENTITIES, id);
    await deleteProject(id);
  });
  revalidatePath("/");
}

export async function reorderProjectRecords(ids: string[]) {
  const rows = await listProjects();
  assertCompleteOrdering(ids, rows.map((row) => row.id));
  await reorderProjects(ids);
  revalidatePath("/");
}

async function syncProjectMediaUsage(
  projectId: string,
  input: {
    media?: { mediaId: string }[];
    coverMediaId?: string | null;
    thumbnailMediaId?: string | null;
  },
) {
  await replaceMediaUsages({
    entity: "PROJECT",
    entityId: projectId,
    field: "gallery",
    mediaIds: input.media?.map((item) => item.mediaId) ?? [],
  });
  await replaceMediaUsages({
    entity: "PROJECT_COVER",
    entityId: projectId,
    field: "cover",
    mediaIds: input.coverMediaId ? [input.coverMediaId] : [],
  });
  await replaceMediaUsages({
    entity: "PROJECT_THUMBNAIL",
    entityId: projectId,
    field: "thumbnail",
    mediaIds: input.thumbnailMediaId ? [input.thumbnailMediaId] : [],
  });
}
