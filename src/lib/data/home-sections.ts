import { HOME_SECTION_KEYS, type HomeSectionKey } from "@/lib/cms/constants";

export type HomeSectionVisibility = Record<HomeSectionKey, boolean>;

export const ALL_HOME_SECTIONS_VISIBLE: HomeSectionVisibility = Object.fromEntries(
  HOME_SECTION_KEYS.map((key) => [key, true]),
) as HomeSectionVisibility;

/** Sections missing from the CMS stay visible so a partial seed never blanks the page. */
export function resolveHomeVisibility(
  sections: readonly { key: string; visible: boolean }[],
): HomeSectionVisibility {
  const visibility = { ...ALL_HOME_SECTIONS_VISIBLE };
  for (const section of sections) {
    if ((HOME_SECTION_KEYS as readonly string[]).includes(section.key)) {
      visibility[section.key as HomeSectionKey] = section.visible;
    }
  }
  return visibility;
}

/** Services, work and industries render together as the capability map. */
export function showCapabilityMap(visibility: HomeSectionVisibility): boolean {
  return visibility.services || visibility.work || visibility.industries;
}

const ANCHOR_SECTIONS: Record<string, readonly HomeSectionKey[]> = {
  about: ["about"],
  vision: ["vision"],
  services: ["services", "work", "industries"],
  work: ["services", "work", "industries"],
  industries: ["services", "work", "industries"],
  why: ["why"],
  clients: ["clients"],
  contact: ["contact"],
};

export function isAnchorVisible(
  sectionId: string | null | undefined,
  visibility: HomeSectionVisibility,
): boolean {
  if (!sectionId) return true;
  const keys = ANCHOR_SECTIONS[sectionId];
  if (!keys) return true;
  return keys.some((key) => visibility[key]);
}
