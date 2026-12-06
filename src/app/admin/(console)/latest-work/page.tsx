import { getLatestWorkRecord } from "@/lib/services/latest-work-service";
import { listProjectRecords } from "@/lib/services/project-service";
import { LatestWorkManager } from "@/components/admin/latest-work-manager";

export default async function AdminLatestWorkPage() {
  const [settings, projects] = await Promise.all([
    getLatestWorkRecord(),
    listProjectRecords(),
  ]);
  const published = projects.filter((project) => project.status === "PUBLISHED");
  const publishedIds = new Set(published.map((project) => project.id));

  return (
    <LatestWorkManager
      settings={{
        enabled: settings.enabled,
        position: settings.position,
        label: settings.label,
        accent: settings.accent,
        showDesktop: settings.showDesktop,
        showMobile: settings.showMobile,
        galleryEnabled: settings.galleryEnabled,
        popupTitle: settings.popupTitle,
        popupBody: settings.popupBody,
        projectIds: settings.items
          .map((item) => item.projectId)
          .filter((id) => publishedIds.has(id)),
      }}
      projects={published.map((project) => ({
        id: project.id,
        name: project.name,
      }))}
    />
  );
}
