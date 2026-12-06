import { getDb, withTransaction } from "@/lib/db/prisma";
import type { BrandAccent } from "@prisma/client";

export async function getLatestWorkSettings() {
  return getDb().latestWorkSettings.findUnique({
    where: { id: "default" },
    include: {
      items: {
        orderBy: { order: "asc" },
        include: {
          project: {
            include: {
              coverMedia: true,
              media: { include: { media: true }, orderBy: { order: "asc" } },
              services: { include: { service: true } },
              industries: { include: { industry: true } },
            },
          },
        },
      },
    },
  });
}

export async function updateLatestWorkSettings(data: {
  enabled?: boolean;
  position?: string;
  label?: string;
  accent?: BrandAccent;
  showDesktop?: boolean;
  showMobile?: boolean;
  galleryEnabled?: boolean;
  popupTitle?: string;
  popupBody?: string;
  projectIds?: string[];
}) {
  const { projectIds, ...settings } = data;

  return withTransaction(async () => {
    const tx = getDb();
    const row = await tx.latestWorkSettings.update({
      where: { id: "default" },
      data: settings,
    });

    if (projectIds !== undefined) {
      await tx.latestWorkItem.deleteMany({ where: { settingsId: "default" } });
      if (projectIds.length > 0) {
        await tx.latestWorkItem.createMany({
          data: projectIds.map((projectId, index) => ({
            settingsId: "default",
            projectId,
            order: index + 1,
          })),
        });
      }
    }

    return row;
  });
}
