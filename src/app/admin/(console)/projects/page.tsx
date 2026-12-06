import { listProjectRecords } from "@/lib/services/project-service";
import { catalogQueries } from "@/lib/services/catalog-service";
import { ProjectsManager } from "@/components/admin/projects-manager";

export default async function AdminProjectsPage() {
  const [projects, services, industries] = await Promise.all([
    listProjectRecords(),
    catalogQueries.services(),
    catalogQueries.industries(),
  ]);

  return (
    <ProjectsManager
      projects={projects}
      services={services.map((service) => ({ id: service.id, title: service.title }))}
      industries={industries.map((industry) => ({ id: industry.id, name: industry.name }))}
    />
  );
}
