import type { Prisma } from "@prisma/client";
import { getDb } from "@/lib/db/prisma";

export async function getSiteSettingsRow() {
  return getDb().siteSettings.findUnique({
    where: { id: "default" },
    include: {
      logoMedia: true,
      faviconMedia: true,
      ogImageMedia: true,
    },
  });
}

export async function updateSiteSettings(data: Prisma.SiteSettingsUpdateInput) {
  return getDb().siteSettings.update({
    where: { id: "default" },
    data,
    include: {
      logoMedia: true,
      faviconMedia: true,
      ogImageMedia: true,
    },
  });
}
