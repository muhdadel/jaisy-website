import { revalidatePath } from "next/cache";
import { ApiError } from "@/lib/api/response";
import { slugify } from "@/lib/cms/mappers";
import { withTransaction } from "@/lib/db/prisma";
import {
  countServiceProjects,
  createService,
  deleteService,
  findServiceById,
  findServiceBySlug,
  listServices,
  nextServiceOrder,
  reorderServices,
  updateService,
} from "@/lib/repositories/service-repository";
import {
  countIndustryProjects,
  createIndustry,
  deleteIndustry,
  detachIndustryProjects,
  findIndustryById,
  findIndustryBySlug,
  listIndustries,
  nextIndustryOrder,
  reassignIndustryProjects,
  reorderIndustries,
  updateIndustry,
} from "@/lib/repositories/industry-repository";
import {
  createClient,
  deleteClient,
  findClientById,
  listClients,
  nextClientOrder,
  reorderClients,
  updateClient,
} from "@/lib/repositories/client-repository";
import {
  createWhyPoint,
  deleteWhyPoint,
  findWhyPointById,
  listWhyPoints,
  nextWhyPointOrder,
  reorderWhyPoints,
  updateWhyPoint,
} from "@/lib/repositories/why-point-repository";
import {
  createPlatformLink,
  deletePlatformLink,
  findPlatformLinkById,
  listPlatformLinks,
  nextPlatformLinkOrder,
  reorderPlatformLinks,
  updatePlatformLink,
} from "@/lib/repositories/platform-link-repository";
import { replaceMediaUsages } from "@/lib/repositories/media-repository";
import { assertMediaExist } from "@/lib/services/media-refs";
import { assertCompleteOrdering } from "@/lib/services/ordering";
import {
  createIndustrySchema,
  createServiceSchema,
  clientSchema,
  platformLinkSchema,
  updateClientSchema,
  updateIndustrySchema,
  updatePlatformLinkSchema,
  updateServiceSchema,
  updateWhyPointSchema,
  whyPointSchema,
} from "@/lib/validation/cms";

function notFound(entity: string): never {
  throw new ApiError("NOT_FOUND", `${entity} not found.`, 404);
}

function mediaRelation(id: string | null | undefined) {
  if (id === undefined) return undefined;
  if (id === null) return { disconnect: true } as const;
  return { connect: { id } } as const;
}

export const catalogQueries = {
  services: listServices,
  industries: listIndustries,
  clients: listClients,
  whyPoints: listWhyPoints,
  platformLinks: listPlatformLinks,
};

async function assertServiceSlugFree(slug: string, ignoreId?: string) {
  const clash = await findServiceBySlug(slug);
  if (clash && clash.id !== ignoreId) {
    throw new ApiError("CONFLICT", "That service slug is already in use.", 409);
  }
}

async function assertIndustrySlugFree(slug: string, ignoreId?: string) {
  const clash = await findIndustryBySlug(slug);
  if (clash && clash.id !== ignoreId) {
    throw new ApiError("CONFLICT", "An industry with that name or slug already exists.", 409);
  }
}

export async function createServiceRecord(raw: unknown) {
  const input = createServiceSchema.parse(raw);
  const slug = input.slug ?? slugify(input.title);
  await assertServiceSlugFree(slug);
  await assertMediaExist([input.iconMediaId]);

  const service = await withTransaction(async () => {
    const created = await createService({
      title: input.title,
      slug,
      summary: input.summary,
      intro: input.intro,
      iconKey: input.iconKey,
      accent: input.accent,
      ctaLabel: input.ctaLabel,
      ctaHref: input.ctaHref,
      includedLabel: input.includedLabel,
      visible: input.visible ?? true,
      status: input.status ?? "PUBLISHED",
      order: await nextServiceOrder(),
      iconMedia: mediaRelation(input.iconMediaId ?? undefined),
      bullets: {
        create: input.bullets.map((text, index) => ({ text, order: index + 1 })),
      },
    });
    if (input.iconMediaId) {
      await replaceMediaUsages({
        entity: "SERVICE",
        entityId: created.id,
        field: "icon",
        mediaIds: [input.iconMediaId],
      });
    }
    return created;
  });
  revalidatePath("/");
  return service;
}

export async function updateServiceRecord(id: string, raw: unknown) {
  const existing = await findServiceById(id);
  if (!existing) notFound("Service");
  const input = updateServiceSchema.parse(raw);
  if (input.slug) await assertServiceSlugFree(input.slug, id);
  await assertMediaExist([input.iconMediaId]);

  const service = await withTransaction(async () => {
    const updated = await updateService(id, {
      title: input.title,
      slug: input.slug,
      summary: input.summary,
      intro: input.intro,
      iconKey: input.iconKey,
      accent: input.accent,
      ctaLabel: input.ctaLabel,
      ctaHref: input.ctaHref,
      includedLabel: input.includedLabel,
      visible: input.visible,
      status: input.status,
      iconMedia: mediaRelation(input.iconMediaId),
      bullets: input.bullets
        ? {
            deleteMany: {},
            create: input.bullets.map((text, index) => ({ text, order: index + 1 })),
          }
        : undefined,
    });
    if (input.iconMediaId !== undefined) {
      await replaceMediaUsages({
        entity: "SERVICE",
        entityId: id,
        field: "icon",
        mediaIds: input.iconMediaId ? [input.iconMediaId] : [],
      });
    }
    return updated;
  });
  revalidatePath("/");
  return service;
}

export async function deleteServiceRecord(id: string) {
  const existing = await findServiceById(id);
  if (!existing) notFound("Service");
  const linked = await countServiceProjects(id);
  if (linked > 0) {
    throw new ApiError(
      "CONFLICT",
      `This service is used by ${linked} project${linked === 1 ? "" : "s"}. Reassign those projects first.`,
      409,
    );
  }
  await withTransaction(async () => {
    await replaceMediaUsages({ entity: "SERVICE", entityId: id, field: "icon", mediaIds: [] });
    await deleteService(id);
  });
  revalidatePath("/");
}

export async function reorderServiceRecords(ids: string[]) {
  const rows = await listServices();
  assertCompleteOrdering(ids, rows.map((row) => row.id));
  await reorderServices(ids);
  revalidatePath("/");
}

export async function createIndustryRecord(raw: unknown) {
  const input = createIndustrySchema.parse(raw);
  const slug = input.slug ?? slugify(input.name);
  await assertIndustrySlugFree(slug);
  await assertMediaExist([input.iconMediaId]);

  const industry = await withTransaction(async () => {
    const created = await createIndustry({
      name: input.name,
      slug,
      description: input.description ?? "",
      visible: input.visible ?? true,
      status: input.status ?? "PUBLISHED",
      order: await nextIndustryOrder(),
      iconMedia: mediaRelation(input.iconMediaId ?? undefined),
    });
    if (input.iconMediaId) {
      await replaceMediaUsages({
        entity: "INDUSTRY",
        entityId: created.id,
        field: "icon",
        mediaIds: [input.iconMediaId],
      });
    }
    return created;
  });
  revalidatePath("/");
  return industry;
}

export async function updateIndustryRecord(id: string, raw: unknown) {
  const existing = await findIndustryById(id);
  if (!existing) notFound("Industry");
  const input = updateIndustrySchema.parse(raw);
  if (input.slug) await assertIndustrySlugFree(input.slug, id);
  await assertMediaExist([input.iconMediaId]);

  const industry = await withTransaction(async () => {
    const updated = await updateIndustry(id, {
      name: input.name,
      slug: input.slug,
      description: input.description,
      visible: input.visible,
      status: input.status,
      iconMedia: mediaRelation(input.iconMediaId),
    });
    if (input.iconMediaId !== undefined) {
      await replaceMediaUsages({
        entity: "INDUSTRY",
        entityId: id,
        field: "icon",
        mediaIds: input.iconMediaId ? [input.iconMediaId] : [],
      });
    }
    return updated;
  });
  revalidatePath("/");
  return industry;
}

export async function deleteIndustryRecord(
  id: string,
  options: { reassignToId?: string; detach?: boolean } = {},
) {
  const existing = await findIndustryById(id);
  if (!existing) notFound("Industry");
  if (options.reassignToId === id) {
    throw new ApiError("VALIDATION_ERROR", "Choose a different industry to reassign to.", 422);
  }
  const linked = await countIndustryProjects(id);
  if (linked > 0 && !options.reassignToId && !options.detach) {
    throw new ApiError(
      "CONFLICT",
      `This industry is used by ${linked} project${linked === 1 ? "" : "s"}. Reassign or detach them before deleting.`,
      409,
    );
  }
  if (options.reassignToId) {
    const target = await findIndustryById(options.reassignToId);
    if (!target) notFound("Target industry");
  }
  await withTransaction(async () => {
    if (options.reassignToId) {
      await reassignIndustryProjects(id, options.reassignToId);
    } else if (options.detach) {
      await detachIndustryProjects(id);
    }
    await replaceMediaUsages({ entity: "INDUSTRY", entityId: id, field: "icon", mediaIds: [] });
    await deleteIndustry(id);
  });
  revalidatePath("/");
}

export async function reorderIndustryRecords(ids: string[]) {
  const rows = await listIndustries();
  assertCompleteOrdering(ids, rows.map((row) => row.id));
  await reorderIndustries(ids);
  revalidatePath("/");
}

export async function createClientRecord(raw: unknown) {
  const input = clientSchema.parse(raw);
  await assertMediaExist([input.logoMediaId]);
  const client = await withTransaction(async () => {
    const created = await createClient({
      name: input.name,
      visible: input.visible ?? true,
      order: await nextClientOrder(),
      logoMedia: mediaRelation(input.logoMediaId ?? undefined),
    });
    if (input.logoMediaId) {
      await replaceMediaUsages({
        entity: "CLIENT",
        entityId: created.id,
        field: "logo",
        mediaIds: [input.logoMediaId],
      });
    }
    return created;
  });
  revalidatePath("/");
  return client;
}

export async function updateClientRecord(id: string, raw: unknown) {
  const existing = await findClientById(id);
  if (!existing) notFound("Client");
  const input = updateClientSchema.parse(raw);
  await assertMediaExist([input.logoMediaId]);
  const client = await withTransaction(async () => {
    const updated = await updateClient(id, {
      name: input.name,
      visible: input.visible,
      logoMedia: mediaRelation(input.logoMediaId),
    });
    if (input.logoMediaId !== undefined) {
      await replaceMediaUsages({
        entity: "CLIENT",
        entityId: id,
        field: "logo",
        mediaIds: input.logoMediaId ? [input.logoMediaId] : [],
      });
    }
    return updated;
  });
  revalidatePath("/");
  return client;
}

export async function deleteClientRecord(id: string) {
  const existing = await findClientById(id);
  if (!existing) notFound("Client");
  await withTransaction(async () => {
    await replaceMediaUsages({ entity: "CLIENT", entityId: id, field: "logo", mediaIds: [] });
    await deleteClient(id);
  });
  revalidatePath("/");
}

export async function reorderClientRecords(ids: string[]) {
  const rows = await listClients();
  assertCompleteOrdering(ids, rows.map((row) => row.id));
  await reorderClients(ids);
  revalidatePath("/");
}

export async function createWhyPointRecord(raw: unknown) {
  const input = whyPointSchema.parse(raw);
  const point = await createWhyPoint({
    ...input,
    visible: input.visible ?? true,
    order: await nextWhyPointOrder(),
  });
  revalidatePath("/");
  return point;
}

export async function updateWhyPointRecord(id: string, raw: unknown) {
  const existing = await findWhyPointById(id);
  if (!existing) notFound("Point");
  const point = await updateWhyPoint(id, updateWhyPointSchema.parse(raw));
  revalidatePath("/");
  return point;
}

export async function deleteWhyPointRecord(id: string) {
  const existing = await findWhyPointById(id);
  if (!existing) notFound("Point");
  await deleteWhyPoint(id);
  revalidatePath("/");
}

export async function reorderWhyPointRecords(ids: string[]) {
  const rows = await listWhyPoints();
  assertCompleteOrdering(ids, rows.map((row) => row.id));
  await reorderWhyPoints(ids);
  revalidatePath("/");
}

export async function createPlatformLinkRecord(raw: unknown) {
  const input = platformLinkSchema.parse(raw);
  const link = await createPlatformLink({
    ...input,
    visible: input.visible ?? true,
    order: await nextPlatformLinkOrder(),
  });
  revalidatePath("/");
  return link;
}

export async function updatePlatformLinkRecord(id: string, raw: unknown) {
  const existing = await findPlatformLinkById(id);
  if (!existing) notFound("Link");
  const link = await updatePlatformLink(id, updatePlatformLinkSchema.parse(raw));
  revalidatePath("/");
  return link;
}

export async function deletePlatformLinkRecord(id: string) {
  const existing = await findPlatformLinkById(id);
  if (!existing) notFound("Link");
  await deletePlatformLink(id);
  revalidatePath("/");
}

export async function reorderPlatformLinkRecords(ids: string[]) {
  const rows = await listPlatformLinks();
  assertCompleteOrdering(ids, rows.map((row) => row.id));
  await reorderPlatformLinks(ids);
  revalidatePath("/");
}
