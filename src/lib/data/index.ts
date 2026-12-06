/**
 * Data-access indirection layer (PROMPT.md §8.1).
 *
 * Pages and section components import from this file only.
 * When DATABASE_URL is set, reads go to Postgres. Otherwise the original
 * static content modules are used (GitHub Pages / first-run without CMS).
 */
import * as content from "@/lib/content";
import type {
  AboutContent,
  Client,
  CtaBandContent,
  HeroContent,
  Industry,
  NavItem,
  PlatformLink,
  PortfolioItem,
  SectionIntro,
  Service,
  ServiceSlug,
  SiteSettings,
  VisionMissionContent,
  WhyPoint,
} from "@/lib/content/types";
import { env } from "@/lib/env";
import {
  ALL_HOME_SECTIONS_VISIBLE,
  type HomeSectionVisibility,
} from "@/lib/data/home-sections";

const byOrder = <T extends { order: number }>(a: T, b: T) => a.order - b.order;

async function fromCms<T>(load: () => Promise<T>, fallback: T): Promise<T> {
  if (!env.cmsEnabled) return fallback;
  return load();
}

export async function getSiteSettings(): Promise<SiteSettings> {
  return fromCms(
    async () => (await import("./cms-source")).cmsSiteSettings(),
    content.siteSettings,
  );
}

export async function getHomeSectionVisibility(): Promise<HomeSectionVisibility> {
  return fromCms(
    async () => (await import("./cms-source")).cmsHomeSectionVisibility(),
    ALL_HOME_SECTIONS_VISIBLE,
  );
}

export async function getNavItems(): Promise<NavItem[]> {
  return fromCms(async () => (await import("./cms-source")).cmsNavItems(), content.navItems);
}

export async function getHeroContent(): Promise<HeroContent> {
  return fromCms(async () => (await import("./cms-source")).cmsHero(), content.heroContent);
}

export async function getAboutContent(): Promise<AboutContent> {
  return fromCms(async () => (await import("./cms-source")).cmsAbout(), content.aboutContent);
}

export async function getVisionMissionContent(): Promise<VisionMissionContent> {
  return fromCms(
    async () => (await import("./cms-source")).cmsVision(),
    content.visionMissionContent,
  );
}

export async function getServices(): Promise<Service[]> {
  return fromCms(async () => (await import("./cms-source")).cmsServices(), [
    ...content.services,
  ].sort(byOrder));
}

export async function getWhyPoints(): Promise<WhyPoint[]> {
  return fromCms(async () => (await import("./cms-source")).cmsWhyPoints(), [
    ...content.whyPoints,
  ].sort(byOrder));
}

export async function getPortfolioItems(
  category?: ServiceSlug,
): Promise<PortfolioItem[]> {
  return fromCms(
    async () => (await import("./cms-source")).cmsPortfolio(category),
    content.portfolioItems
      .filter((item) => item.published)
      .filter((item) => !category || item.category === category)
      .sort(byOrder),
  );
}

export async function getIndustries(): Promise<Industry[]> {
  return fromCms(async () => (await import("./cms-source")).cmsIndustries(), [
    ...content.industries,
  ].sort(byOrder));
}

export async function getClients(): Promise<Client[]> {
  return fromCms(async () => (await import("./cms-source")).cmsClients(), [
    ...content.clients,
  ].sort(byOrder));
}

/** Only links an admin has actually filled in are ever exposed. */
export async function getPlatformLinks(): Promise<PlatformLink[]> {
  return fromCms(async () => (await import("./cms-source")).cmsPlatformLinks(), content.platformLinks
    .filter((link) => link.visible && link.url.trim().length > 0)
    .sort(byOrder));
}

export async function getSectionCopy(): Promise<{
  services: SectionIntro;
  why: SectionIntro;
  portfolio: SectionIntro;
  industries: SectionIntro;
  clients: SectionIntro;
  contact: SectionIntro;
  ctaBand: CtaBandContent;
}> {
  return fromCms(async () => (await import("./cms-source")).cmsSectionCopy(), {
    services: content.servicesIntro,
    why: content.whyIntro,
    portfolio: content.portfolioIntro,
    industries: content.industriesIntro,
    clients: content.clientsIntro,
    contact: content.contactIntro,
    ctaBand: content.ctaBandContent,
  });
}

export async function getPrimaryCtaLabel(): Promise<string> {
  const settings = await getSiteSettings();
  return settings.primaryCtaLabel;
}
