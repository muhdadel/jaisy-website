import { notFound } from "next/navigation";
import { getProjectRecord } from "@/lib/services/project-service";
import { listMediaLibrary } from "@/lib/services/media-service";
import { catalogQueries } from "@/lib/services/catalog-service";
import { ProjectEditor } from "@/components/admin/project-editor";

export default async function AdminProjectEditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  try {
    const [project, library, services, industries] = await Promise.all([
      getProjectRecord(id),
      listMediaLibrary({ page: 1, pageSize: 100 }),
      catalogQueries.services(),
      catalogQueries.industries(),
    ]);

    return (
      <ProjectEditor
        project={{
          id: project.id,
          name: project.name,
          slug: project.slug,
          shortDescription: project.shortDescription,
          coverMediaId: project.coverMediaId,
          serviceIds: project.services.map((link) => link.serviceId),
          industryIds: project.industries.map((link) => link.industryId),
          media: project.media.map((item) => ({
            mediaId: item.mediaId,
            caption: item.caption,
            alt: item.alt,
            isCover: item.isCover,
            url: item.media.url,
            kind: item.media.kind,
            originalName: item.media.originalName,
          })),
        }}
        library={library.items.map((item) => ({
          id: item.id,
          url: item.url,
          kind: item.kind,
          originalName: item.originalName,
        }))}
        services={services.map((service) => ({ id: service.id, title: service.title }))}
        industries={industries.map((industry) => ({ id: industry.id, name: industry.name }))}
      />
    );
  } catch {
    notFound();
  }
}
