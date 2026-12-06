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
  SiteSettings,
  VisionMissionContent,
  WhyPoint,
} from "@/lib/content/types";
import { cache } from "react";
import { asRecord, asString, toPublicAccent, toPublicPlatform } from "@/lib/cms/mappers";
import { listClients } from "@/lib/repositories/client-repository";
import { listIndustries } from "@/lib/repositories/industry-repository";
import { getLatestWorkSettings } from "@/lib/repositories/latest-work-repository";
import { listNavItems } from "@/lib/repositories/nav-repository";
import { findPageBySlug } from "@/lib/repositories/page-repository";
import { listPlatformLinks } from "@/lib/repositories/platform-link-repository";
import { listProjects, type ProjectRecord } from "@/lib/repositories/project-repository";
import { listServices } from "@/lib/repositories/service-repository";
import { getSiteSettingsRow } from "@/lib/repositories/site-settings-repository";
import { listWhyPoints } from "@/lib/repositories/why-point-repository";
import { HOME_PAGE_SLUG } from "@/lib/cms/constants";
import {
  isAnchorVisible,
  resolveHomeVisibility,
  type HomeSectionVisibility,
} from "@/lib/data/home-sections";

const loadHomePage = cache(() => findPageBySlug(HOME_PAGE_SLUG));

function payload(section: { publishedPayload: unknown } | undefined) {
  return asRecord(section?.publishedPayload);
}

function introFrom(section: { publishedPayload: unknown } | undefined): SectionIntro {
  const data = payload(section);
  return {
    eyebrow: asString(data.eyebrow),
    heading: asString(data.heading),
    intro: asString(data.intro) || undefined,
  };
}

export async function cmsSiteSettings(): Promise<SiteSettings> {
  const row = await getSiteSettingsRow();
  if (!row) throw new Error("Site settings missing");
  return {
    name: row.name,
    tagline: row.tagline,
    footerTagline: row.footerTagline,
    description: row.description,
    url: row.url,
    logoUrl: row.logoMedia?.url ?? null,
    faviconUrl: row.faviconMedia?.url ?? null,
    phones: row.phones,
    addressLines: row.addressLines,
    mapQuery: row.mapQuery,
    closingLine: row.closingLine,
    primaryCtaLabel: row.primaryCtaLabel,
    seo: {
      title: row.seoTitle,
      titleTemplate: row.seoTitleTemplate,
      description: row.seoDescription,
      keywords: row.seoKeywords,
    },
  };
}

export async function cmsHomeSectionVisibility(): Promise<HomeSectionVisibility> {
  const page = await loadHomePage();
  return resolveHomeVisibility(page?.sections ?? []);
}

export async function cmsNavItems(): Promise<NavItem[]> {
  const [items, visibility] = await Promise.all([
    listNavItems("HEADER"),
    cmsHomeSectionVisibility(),
  ]);
  return items
    .filter((item) => item.visible && isAnchorVisible(item.sectionId, visibility))
    .sort((a, b) => a.order - b.order)
    .map((item) => ({
      label: item.label,
      href: item.href,
      sectionId: item.sectionId,
    }));
}

export async function cmsHero(): Promise<HeroContent> {
  const page = await loadHomePage();
  const data = payload(page?.sections.find((section) => section.key === "hero"));
  const primary = asRecord(data.primaryCta);
  const secondary = asRecord(data.secondaryCta);
  return {
    eyebrow: asString(data.eyebrow),
    headline: asString(data.headline),
    subheadline: asString(data.subheadline),
    primaryCta: {
      label: asString(primary.label, "View Our Projects"),
      href: asString(primary.href, "#work"),
    },
    secondaryCta: {
      label: asString(secondary.label, "Contact Us"),
      href: asString(secondary.href, "#contact"),
    },
  };
}

export async function cmsAbout(): Promise<AboutContent> {
  const page = await loadHomePage();
  const data = payload(page?.sections.find((section) => section.key === "about"));
  const badges = Array.isArray(data.badges) ? data.badges : [];
  const paragraphs = Array.isArray(data.paragraphs)
    ? data.paragraphs.filter((item): item is string => typeof item === "string")
    : [];
  return {
    eyebrow: asString(data.eyebrow),
    heading: asString(data.heading),
    paragraphs,
    badges: badges.flatMap((badge) => {
      const row = asRecord(badge);
      const accent = asString(row.accent, "blue");
      if (accent !== "blue" && accent !== "pink" && accent !== "yellow") return [];
      return [
        {
          label: asString(row.label),
          description: asString(row.description),
          accent,
        },
      ];
    }),
  };
}

export async function cmsVision(): Promise<VisionMissionContent> {
  const page = await loadHomePage();
  const data = payload(page?.sections.find((section) => section.key === "vision"));
  const vision = asRecord(data.vision);
  const mission = asRecord(data.mission);
  const whatWeDo = asRecord(data.whatWeDo);
  return {
    eyebrow: asString(data.eyebrow),
    heading: asString(data.heading),
    vision: { title: asString(vision.title), body: asString(vision.body) },
    mission: { title: asString(mission.title), body: asString(mission.body) },
    whatWeDo: { title: asString(whatWeDo.title), body: asString(whatWeDo.body) },
  };
}

export async function cmsServices(): Promise<Service[]> {
  const rows = await listServices("PUBLISHED");
  return rows
    .filter((row) => row.visible)
    .map((row) => ({
      id: row.id,
      slug: row.slug,
      title: row.title,
      summary: row.summary,
      intro: row.intro,
      bullets: row.bullets.map((bullet) => bullet.text),
      iconKey: row.iconKey as Service["iconKey"],
      accent: toPublicAccent(row.accent),
      order: row.order,
      ctaLabel: row.ctaLabel,
      includedLabel: row.includedLabel,
    }));
}

export async function cmsWhyPoints(): Promise<WhyPoint[]> {
  const rows = await listWhyPoints();
  return rows
    .filter((row) => row.visible)
    .map((row) => ({
      id: row.id,
      title: row.title,
      description: row.description,
      iconKey: row.iconKey as WhyPoint["iconKey"],
      accent: toPublicAccent(row.accent),
      order: row.order,
    }));
}

export async function cmsPortfolio(category?: string): Promise<PortfolioItem[]> {
  const rows = await listProjects("PUBLISHED");
  return rows
    .filter((row) => !category || row.services.some((link) => link.service.slug === category))
    .map(toPortfolioItem);
}

function firstMediaUrl(row: ProjectRecord): string | null {
  if (row.coverMedia?.url) return row.coverMedia.url;
  const first = row.media[0]?.media;
  return first?.url ?? null;
}

function toPortfolioItem(row: ProjectRecord): PortfolioItem {
  const primaryService = row.services[0]?.service;
  const primaryIndustry = row.industries[0]?.industry;
  return {
    id: row.id,
    title: row.name,
    caption: row.shortDescription,
    category: primaryService?.slug ?? "",
    imageUrl: firstMediaUrl(row),
    suggestedAsset: row.suggestedAsset ?? "",
    order: row.order,
    published: row.status === "PUBLISHED",
    industryId: primaryIndustry?.id,
    industryName: primaryIndustry?.name,
    media: row.media.map((item) => ({
      url: item.media.url,
      kind: item.media.kind === "VIDEO" ? "video" : "image",
      caption: item.caption || item.media.caption,
      alt: item.alt || item.media.alt,
    })),
  };
}

export async function cmsIndustries(): Promise<Industry[]> {
  const rows = await listIndustries("PUBLISHED");
  return rows
    .filter((row) => row.visible)
    .map((row) => ({
      id: row.id,
      name: row.name,
      order: row.order,
    }));
}

export async function cmsClients(): Promise<Client[]> {
  const rows = await listClients();
  return rows
    .filter((row) => row.visible)
    .map((row) => ({
      id: row.id,
      name: row.name,
      logoUrl: row.logoMedia?.url ?? null,
      order: row.order,
    }));
}

export async function cmsPlatformLinks(): Promise<PlatformLink[]> {
  const rows = await listPlatformLinks();
  return rows
    .filter((row) => row.visible && row.url.trim().length > 0)
    .map((row) => ({
      id: row.id,
      platform: toPublicPlatform(row.platform),
      label: row.label,
      url: row.url,
      visible: row.visible,
      order: row.order,
    }));
}

export async function cmsSectionCopy() {
  const page = await loadHomePage();
  const byKey = new Map((page?.sections ?? []).map((section) => [section.key, section]));
  const cta = payload(byKey.get("cta"));
  const button = asRecord(cta.button);
  return {
    services: introFrom(byKey.get("services")),
    why: introFrom(byKey.get("why")),
    portfolio: introFrom(byKey.get("work")),
    industries: introFrom(byKey.get("industries")),
    clients: introFrom(byKey.get("clients")),
    contact: introFrom(byKey.get("contact")),
    ctaBand: {
      eyebrow: asString(cta.eyebrow),
      heading: asString(cta.heading),
      body: asString(cta.body),
      buttonLabel: asString(button.label, asString(cta.buttonLabel)),
      buttonHref: asString(button.href, asString(cta.buttonHref, "#contact")),
    } satisfies CtaBandContent,
  };
}

export async function cmsLatestWorkIds(): Promise<string[]> {
  const settings = await getLatestWorkSettings();
  if (!settings?.enabled) return [];
  return settings.items.map((item) => item.projectId);
}

export async function cmsLatestWorkSettings() {
  return getLatestWorkSettings();
}
