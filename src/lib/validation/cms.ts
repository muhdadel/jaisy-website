import { z } from "zod";
import { ICON_KEYS } from "@/lib/content/types";
import {
  brandAccentSchema,
  publicationStatusSchema,
  slugSchema,
} from "./shared";

export const projectMediaInputSchema = z.object({
  mediaId: z.string().min(1),
  caption: z.string().max(500).optional(),
  alt: z.string().max(200).optional(),
  isCover: z.boolean().optional(),
});

export const createProjectSchema = z.object({
  name: z.string().trim().min(1).max(160),
  slug: slugSchema.optional(),
  shortDescription: z.string().trim().min(1).max(500),
  fullDescription: z.string().max(8000).optional(),
  clientName: z.string().max(160).optional(),
  projectDate: z.coerce.date().optional().nullable(),
  serviceIds: z.array(z.string().min(1)).min(1),
  industryIds: z.array(z.string().min(1)).default([]),
  featured: z.boolean().optional(),
  status: publicationStatusSchema.optional(),
  seoTitle: z.string().max(70).optional().nullable(),
  seoDescription: z.string().max(200).optional().nullable(),
  media: z.array(projectMediaInputSchema).default([]),
  coverMediaId: z.string().min(1).optional().nullable(),
  thumbnailMediaId: z.string().min(1).optional().nullable(),
});

export const updateProjectSchema = createProjectSchema.partial().extend({
  serviceIds: z.array(z.string().min(1)).optional(),
  industryIds: z.array(z.string().min(1)).optional(),
  media: z.array(projectMediaInputSchema).optional(),
});

export const createServiceSchema = z.object({
  title: z.string().trim().min(1).max(120),
  slug: slugSchema.optional(),
  summary: z.string().trim().min(1).max(400),
  intro: z.string().trim().min(1).max(2000),
  bullets: z.array(z.string().trim().min(1).max(200)).default([]),
  iconKey: z.enum(ICON_KEYS),
  accent: brandAccentSchema,
  iconMediaId: z.string().min(1).optional().nullable(),
  ctaLabel: z.string().max(80).optional(),
  ctaHref: z.string().max(300).optional(),
  includedLabel: z.string().max(80).optional(),
  visible: z.boolean().optional(),
  status: publicationStatusSchema.optional(),
});

export const updateServiceSchema = createServiceSchema.partial();

export const createIndustrySchema = z.object({
  name: z.string().trim().min(1).max(80),
  slug: slugSchema.optional(),
  description: z.string().max(500).optional(),
  iconMediaId: z.string().min(1).optional().nullable(),
  visible: z.boolean().optional(),
  status: publicationStatusSchema.optional(),
  reassignProjectIdsTo: z.string().min(1).optional(),
});

export const updateIndustrySchema = createIndustrySchema.partial();

export const latestWorkUpdateSchema = z.object({
  enabled: z.boolean().optional(),
  position: z.enum(["left", "right"]).optional(),
  label: z.string().trim().min(1).max(40).optional(),
  accent: brandAccentSchema.optional(),
  showDesktop: z.boolean().optional(),
  showMobile: z.boolean().optional(),
  galleryEnabled: z.boolean().optional(),
  popupTitle: z.string().trim().min(1).max(80).optional(),
  popupBody: z.string().max(400).optional(),
  projectIds: z.array(z.string().min(1)).max(3).optional(),
});

export const navItemSchema = z.object({
  location: z.enum(["HEADER", "FOOTER", "CTA"]),
  label: z.string().trim().min(1).max(80),
  href: z.string().trim().min(1).max(500),
  sectionId: z.string().max(80).optional(),
  parentId: z.string().min(1).optional().nullable(),
  openInNewTab: z.boolean().optional(),
  visible: z.boolean().optional(),
  iconKey: z.string().max(40).optional().nullable(),
});

export const updateNavItemSchema = navItemSchema.partial();

export const platformLinkSchema = z.object({
  platform: z.enum([
    "WEBSITE",
    "FACEBOOK",
    "INSTAGRAM",
    "LINKEDIN",
    "TIKTOK",
    "WHATSAPP",
    "BEHANCE",
    "OTHER",
  ]),
  label: z.string().trim().min(1).max(80),
  url: z.string().max(500),
  visible: z.boolean().optional(),
});

export const updatePlatformLinkSchema = platformLinkSchema.partial();

export const whyPointSchema = z.object({
  title: z.string().trim().min(1).max(80),
  description: z.string().trim().min(1).max(400),
  iconKey: z.enum(ICON_KEYS),
  accent: brandAccentSchema,
  visible: z.boolean().optional(),
});

export const updateWhyPointSchema = whyPointSchema.partial();

export const clientSchema = z.object({
  name: z.string().trim().min(1).max(160),
  logoMediaId: z.string().min(1).optional().nullable(),
  visible: z.boolean().optional(),
});

export const updateClientSchema = clientSchema.partial();

export const siteSettingsSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  tagline: z.string().trim().min(1).max(120).optional(),
  footerTagline: z.string().trim().min(1).max(200).optional(),
  description: z.string().trim().min(1).max(500).optional(),
  url: z.string().url().optional(),
  primaryCtaLabel: z.string().trim().min(1).max(60).optional(),
  logoMediaId: z.string().min(1).optional().nullable(),
  faviconMediaId: z.string().min(1).optional().nullable(),
  ogImageMediaId: z.string().min(1).optional().nullable(),
  phones: z.array(z.string().trim().min(5).max(30)).optional(),
  addressLines: z.array(z.string().trim().min(1).max(160)).optional(),
  mapQuery: z.string().max(200).optional(),
  closingLine: z.string().max(80).optional(),
  seoTitle: z.string().trim().min(1).max(70).optional(),
  seoTitleTemplate: z.string().trim().min(1).max(80).optional(),
  seoDescription: z.string().trim().min(1).max(200).optional(),
  seoKeywords: z.array(z.string().trim().min(1).max(60)).optional(),
  brandBlue: z.string().regex(/^#([0-9a-fA-F]{6})$/).optional(),
  brandPink: z.string().regex(/^#([0-9a-fA-F]{6})$/).optional(),
  brandYellow: z.string().regex(/^#([0-9a-fA-F]{6})$/).optional(),
  ink950: z.string().regex(/^#([0-9a-fA-F]{6})$/).optional(),
});

export const pageUpdateSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  slug: slugSchema.optional(),
  seoTitle: z.string().max(70).optional().nullable(),
  seoDescription: z.string().max(200).optional().nullable(),
  status: publicationStatusSchema.optional(),
});

export const sectionUpdateSchema = z.object({
  label: z.string().trim().min(1).max(80).optional(),
  visible: z.boolean().optional(),
  payload: z.record(z.unknown()).optional(),
  saveAsDraft: z.boolean().optional(),
});

export const inquiryUpdateSchema = z.object({
  status: z.enum(["NEW", "IN_PROGRESS", "CLOSED"]).optional(),
  notes: z.string().max(4000).optional(),
});
