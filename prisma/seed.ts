import { PrismaClient, type BrandAccent, type PlatformKey, type Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import { PROJECT_INDUSTRY } from "../src/lib/concepts";
import { aboutContent, visionMissionContent } from "../src/lib/content/about";
import { clients, industries, platformLinks } from "../src/lib/content/directory";
import { portfolioItems } from "../src/lib/content/portfolio";
import { services, whyPoints } from "../src/lib/content/services";
import {
  ctaBandContent,
  clientsIntro,
  contactIntro,
  heroContent,
  industriesIntro,
  navItems,
  portfolioIntro,
  servicesIntro,
  siteSettings,
  whyIntro,
} from "../src/lib/content/site";
import { LATEST_WORK_IDS } from "../src/lib/latest-work";

const prisma = new PrismaClient();

function accent(value: string): BrandAccent {
  return value.toUpperCase() as BrandAccent;
}

function platform(value: string): PlatformKey {
  return value.toUpperCase() as PlatformKey;
}

async function main() {
  const adminEmail = process.env.INITIAL_ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.INITIAL_ADMIN_PASSWORD;

  if ((await prisma.user.count()) === 0) {
    if (!adminEmail || !adminPassword) {
      throw new Error(
        "Set INITIAL_ADMIN_EMAIL and INITIAL_ADMIN_PASSWORD (min 12 chars) to create the first Super Admin.",
      );
    }
    if (adminPassword.length < 12) {
      throw new Error("INITIAL_ADMIN_PASSWORD must be at least 12 characters.");
    }
    await prisma.user.create({
      data: {
        email: adminEmail,
        name: "Super Admin",
        hashedPassword: await bcrypt.hash(adminPassword, 12),
        role: "SUPER_ADMIN",
      },
    });
    console.log(`Created Super Admin ${adminEmail}`);
  } else {
    console.log("Admin users already exist — skipping account creation.");
  }

  await prisma.siteSettings.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      name: siteSettings.name,
      tagline: siteSettings.tagline,
      footerTagline: siteSettings.footerTagline,
      description: siteSettings.description,
      url: siteSettings.url,
      primaryCtaLabel: siteSettings.primaryCtaLabel,
      phones: siteSettings.phones,
      addressLines: siteSettings.addressLines,
      mapQuery: siteSettings.mapQuery,
      closingLine: siteSettings.closingLine,
      seoTitle: siteSettings.seo.title,
      seoTitleTemplate: siteSettings.seo.titleTemplate,
      seoDescription: siteSettings.seo.description,
      seoKeywords: siteSettings.seo.keywords,
    },
  });

  for (const [index, item] of navItems.entries()) {
    await prisma.navItem.upsert({
      where: { id: `nav-header-${item.sectionId}` },
      update: { label: item.label, href: item.href, order: index + 1 },
      create: {
        id: `nav-header-${item.sectionId}`,
        location: "HEADER",
        label: item.label,
        href: item.href,
        sectionId: item.sectionId,
        order: index + 1,
      },
    });
  }

  for (const service of services) {
    const bullets = service.bullets.map((text, index) => ({ text, order: index + 1 }));
    await prisma.service.upsert({
      where: { id: service.id },
      update: {
        title: service.title,
        slug: service.slug,
        summary: service.summary,
        intro: service.intro,
        iconKey: service.iconKey,
        accent: accent(service.accent),
        order: service.order,
        bullets: { deleteMany: {}, create: bullets },
      },
      create: {
        id: service.id,
        slug: service.slug,
        title: service.title,
        summary: service.summary,
        intro: service.intro,
        iconKey: service.iconKey,
        accent: accent(service.accent),
        order: service.order,
        bullets: { create: bullets },
      },
    });
  }

  for (const industry of industries) {
    await prisma.industry.upsert({
      where: { id: industry.id },
      update: { name: industry.name, order: industry.order },
      create: {
        id: industry.id,
        slug: industry.id.replace(/^ind-/, ""),
        name: industry.name,
        order: industry.order,
      },
    });
  }

  for (const point of whyPoints) {
    await prisma.whyPoint.upsert({
      where: { id: point.id },
      update: {
        title: point.title,
        description: point.description,
        iconKey: point.iconKey,
        accent: accent(point.accent),
        order: point.order,
      },
      create: {
        id: point.id,
        title: point.title,
        description: point.description,
        iconKey: point.iconKey,
        accent: accent(point.accent),
        order: point.order,
      },
    });
  }

  for (const client of clients) {
    let logoMediaId: string | undefined;
    if (client.logoUrl) {
      const key = `seed${client.logoUrl}`;
      const media = await prisma.mediaAsset.upsert({
        where: { storageKey: key },
        update: { url: client.logoUrl },
        create: {
          id: `media-${client.id}`,
          filename: client.logoUrl.split("/").at(-1) ?? `${client.id}.png`,
          originalName: client.logoUrl.split("/").at(-1) ?? `${client.id}.png`,
          url: client.logoUrl,
          storageKey: key,
          kind: "IMAGE",
          mimeType: "image/png",
          sizeBytes: 0,
          alt: client.name,
        },
      });
      logoMediaId = media.id;
    }

    await prisma.client.upsert({
      where: { id: client.id },
      update: { name: client.name, order: client.order, logoMediaId },
      create: {
        id: client.id,
        name: client.name,
        order: client.order,
        logoMediaId,
      },
    });
  }

  for (const link of platformLinks) {
    await prisma.platformLink.upsert({
      where: { id: link.id },
      update: {
        platform: platform(link.platform),
        label: link.label,
        url: link.url,
        visible: link.visible,
        order: link.order,
      },
      create: {
        id: link.id,
        platform: platform(link.platform),
        label: link.label,
        url: link.url,
        visible: link.visible,
        order: link.order,
      },
    });
  }

  const industryByName = new Map(industries.map((item) => [item.name, item]));

  for (const item of portfolioItems) {
    const asset = item.suggestedAsset;
    const url = item.imageUrl ?? (asset ? `/work/${asset}` : null);
    let coverId: string | undefined;

    if (url && asset) {
      const media = await prisma.mediaAsset.upsert({
        where: { storageKey: `seed/work/${asset}` },
        update: { url },
        create: {
          id: `media-${item.id}`,
          filename: asset,
          originalName: asset,
          url,
          storageKey: `seed/work/${asset}`,
          kind: "IMAGE",
          mimeType: "image/jpeg",
          sizeBytes: 0,
          alt: item.caption,
          caption: item.caption,
        },
      });
      coverId = media.id;
    }

    const service = services.find((entry) => entry.slug === item.category);
    const industryName = PROJECT_INDUSTRY[item.id];
    const industry = industryName ? industryByName.get(industryName) : undefined;

    await prisma.project.upsert({
      where: { id: item.id },
      update: {
        name: item.title,
        shortDescription: item.caption,
        order: item.order,
        status: item.published ? "PUBLISHED" : "DRAFT",
        suggestedAsset: asset,
        coverMediaId: coverId,
      },
      create: {
        id: item.id,
        slug: item.id.replace(/^pf-/, ""),
        name: item.title,
        shortDescription: item.caption,
        fullDescription: item.caption,
        order: item.order,
        status: item.published ? "PUBLISHED" : "DRAFT",
        suggestedAsset: asset,
        coverMediaId: coverId,
        services: service
          ? { create: { serviceId: service.id } }
          : undefined,
        industries: industry
          ? { create: { industryId: industry.id } }
          : undefined,
        media: coverId
          ? {
              create: {
                mediaId: coverId,
                caption: item.caption,
                alt: item.caption,
                order: 1,
                isCover: true,
              },
            }
          : undefined,
      },
    });

    if (coverId) {
      await prisma.mediaUsage.upsert({
        where: {
          mediaId_entity_entityId_field: {
            mediaId: coverId,
            entity: "PROJECT_COVER",
            entityId: item.id,
            field: "cover",
          },
        },
        update: {},
        create: {
          mediaId: coverId,
          entity: "PROJECT_COVER",
          entityId: item.id,
          field: "cover",
        },
      });
    }
  }

  const homeSections = [
    { key: "hero", label: "Hero Section", order: 1, payload: heroContent },
    { key: "about", label: "About Us", order: 2, payload: aboutContent },
    { key: "vision", label: "Vision & Mission", order: 3, payload: visionMissionContent },
    { key: "services", label: "Our Services", order: 4, payload: servicesIntro },
    { key: "work", label: "Our Work", order: 5, payload: portfolioIntro },
    {
      key: "industries",
      label: "Serving Brands Across Industries",
      order: 6,
      payload: industriesIntro,
    },
    {
      key: "latest-work",
      label: "Latest Work",
      order: 7,
      payload: { eyebrow: "Latest", heading: "Latest Work" },
    },
    { key: "why", label: "Why Brands Choose Jaisy", order: 8, payload: whyIntro },
    { key: "clients", label: "Trusted By Leading Brands", order: 9, payload: clientsIntro },
    { key: "cta", label: "Call to Action", order: 10, payload: ctaBandContent },
    { key: "contact", label: "Contact Section", order: 11, payload: contactIntro },
  ];

  await prisma.page.upsert({
    where: { slug: "home" },
    update: { title: "Home" },
    create: {
      id: "page-home",
      slug: "home",
      title: "Home",
      seoTitle: siteSettings.seo.title,
      seoDescription: siteSettings.seo.description,
      status: "PUBLISHED",
      sections: {
        create: homeSections.map((section) => ({
          id: `section-home-${section.key}`,
          key: section.key,
          label: section.label,
          order: section.order,
          publishedPayload: JSON.parse(JSON.stringify(section.payload)) as Prisma.InputJsonValue,
        })),
      },
    },
  });

  await prisma.latestWorkSettings.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      enabled: true,
      position: "right",
      label: "Latest Work",
      popupTitle: "Latest Work",
      popupBody: "Recent production from the Jaisy studio.",
    },
  });

  const latestWorkCount = await prisma.latestWorkItem.count({
    where: { settingsId: "default" },
  });
  if (latestWorkCount === 0) {
    await prisma.latestWorkItem.createMany({
      data: LATEST_WORK_IDS.map((projectId, index) => ({
        settingsId: "default",
        projectId,
        order: index + 1,
      })),
    });
  }

  console.log("Seeded existing website content into Postgres.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
