import { revalidatePath } from "next/cache";
import { ApiError } from "@/lib/api/response";
import { withTransaction } from "@/lib/db/prisma";
import {
  getSiteSettingsRow,
  updateSiteSettings,
} from "@/lib/repositories/site-settings-repository";
import { replaceMediaUsages } from "@/lib/repositories/media-repository";
import { assertMediaExist } from "@/lib/services/media-refs";
import { siteSettingsSchema } from "@/lib/validation/cms";

export async function getSettingsRecord() {
  const row = await getSiteSettingsRow();
  if (!row) throw new ApiError("NOT_FOUND", "Site settings are missing. Run the database seed.", 404);
  return row;
}

export async function updateSettingsRecord(raw: unknown) {
  const input = siteSettingsSchema.parse(raw);
  await assertMediaExist([input.logoMediaId, input.faviconMediaId, input.ogImageMediaId]);
  const updated = await withTransaction(async () => {
    const row = await updateSiteSettings({
      name: input.name,
      tagline: input.tagline,
      footerTagline: input.footerTagline,
      description: input.description,
      url: input.url,
      primaryCtaLabel: input.primaryCtaLabel,
      phones: input.phones,
      addressLines: input.addressLines,
      mapQuery: input.mapQuery,
      closingLine: input.closingLine,
      seoTitle: input.seoTitle,
      seoTitleTemplate: input.seoTitleTemplate,
      seoDescription: input.seoDescription,
      seoKeywords: input.seoKeywords,
      brandBlue: input.brandBlue,
      brandPink: input.brandPink,
      brandYellow: input.brandYellow,
      ink950: input.ink950,
      logoMedia: connectOrDisconnect(input.logoMediaId),
      faviconMedia: connectOrDisconnect(input.faviconMediaId),
      ogImageMedia: connectOrDisconnect(input.ogImageMediaId),
    });
    await syncSettingMedia("SITE_LOGO", "logo", input.logoMediaId);
    await syncSettingMedia("SITE_FAVICON", "favicon", input.faviconMediaId);
    await syncSettingMedia("SITE_OG", "og", input.ogImageMediaId);
    return row;
  });
  revalidatePath("/");
  return updated;
}

function connectOrDisconnect(id: string | null | undefined) {
  if (id === undefined) return undefined;
  if (id === null) return { disconnect: true } as const;
  return { connect: { id } } as const;
}

async function syncSettingMedia(
  entity: "SITE_LOGO" | "SITE_FAVICON" | "SITE_OG",
  field: string,
  mediaId: string | null | undefined,
) {
  if (mediaId === undefined) return;
  await replaceMediaUsages({
    entity,
    entityId: "default",
    field,
    mediaIds: mediaId ? [mediaId] : [],
  });
}
