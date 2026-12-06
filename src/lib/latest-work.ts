import { buildConceptData, type ConceptProject } from "@/lib/concepts";
import {
  getIndustries,
  getPortfolioItems,
  getServices,
} from "@/lib/data";
import { env } from "@/lib/env";

/**
 * Fallback featured IDs used only when the CMS is not connected.
 * Once seeded, Latest Work is driven by LatestWorkItem rows.
 */
export const LATEST_WORK_IDS = [
  "pf-robot-egypt-booth",
  "pf-dermactive-outdoor-stage",
  "pf-wtf-neon-sign",
] as const;

export type LatestWorkProject = ConceptProject;

export function pickLatestWork(
  projects: ConceptProject[],
  ids: readonly string[] = LATEST_WORK_IDS,
): LatestWorkProject[] {
  return ids.flatMap((id) => {
    const project = projects.find((item) => item.id === id);
    return project ? [project] : [];
  });
}

export async function loadLatestWork(): Promise<LatestWorkProject[]> {
  const [services, industries, items] = await Promise.all([
    getServices(),
    getIndustries(),
    getPortfolioItems(),
  ]);
  const projects = buildConceptData(services, industries, items).projects;

  if (!env.cmsEnabled) return pickLatestWork(projects);

  const { cmsLatestWorkIds, cmsLatestWorkSettings } = await import(
    "@/lib/data/cms-source"
  );
  const settings = await cmsLatestWorkSettings();
  if (!settings?.enabled) return [];
  const ids = await cmsLatestWorkIds();
  return pickLatestWork(projects, ids);
}
