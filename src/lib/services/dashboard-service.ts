import { countInquiries } from "@/lib/repositories/inquiry-repository";
import { countIndustries } from "@/lib/repositories/industry-repository";
import { countMedia } from "@/lib/repositories/media-repository";
import { listRecentlyUpdated } from "@/lib/repositories/page-repository";
import { countProjects } from "@/lib/repositories/project-repository";
import { countServices } from "@/lib/repositories/service-repository";

export async function getDashboardOverview() {
  const [
    totalProjects,
    publishedProjects,
    draftProjects,
    archivedProjects,
    totalServices,
    totalIndustries,
    totalMedia,
    totalInquiries,
    recentSections,
  ] = await Promise.all([
    countProjects(),
    countProjects("PUBLISHED"),
    countProjects("DRAFT"),
    countProjects("ARCHIVED"),
    countServices(),
    countIndustries(),
    countMedia(),
    countInquiries(),
    listRecentlyUpdated(8),
  ]);

  return {
    totals: {
      projects: totalProjects,
      publishedProjects,
      draftProjects,
      archivedProjects,
      services: totalServices,
      industries: totalIndustries,
      media: totalMedia,
      inquiries: totalInquiries,
    },
    recentlyUpdated: recentSections.map((section) => ({
      id: section.id,
      label: section.label,
      pageTitle: section.page.title,
      pageSlug: section.page.slug,
      updatedAt: section.updatedAt.toISOString(),
    })),
  };
}
