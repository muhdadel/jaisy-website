import { AboutSection } from "@/components/sections/about/about-section";
import { CapabilityMapSection } from "@/components/sections/capability-map/capability-map-section";
import { ClientsSection } from "@/components/sections/clients/clients-section";
import { ContactSection } from "@/components/sections/contact/contact-section";
import { CtaSection } from "@/components/sections/cta/cta-section";
import { HeroSection } from "@/components/sections/hero/hero-section";
import { VisionMissionSection } from "@/components/sections/vision/vision-mission-section";
import { WhySection } from "@/components/sections/why/why-section";
import { LatestWorkOrb } from "@/components/latest-work/latest-work-orb";
import { conceptPageDataFrom } from "@/lib/concepts/load";
import { showCapabilityMap } from "@/lib/data/home-sections";
import { loadLatestWork } from "@/lib/latest-work";
import {
  getAboutContent,
  getClients,
  getHeroContent,
  getHomeSectionVisibility,
  getIndustries,
  getPlatformLinks,
  getPortfolioItems,
  getPrimaryCtaLabel,
  getSectionCopy,
  getServices,
  getSiteSettings,
  getVisionMissionContent,
  getWhyPoints,
} from "@/lib/data";

export const revalidate = 60;

/**
 * The only place the data layer is called. Every section below is a purely
 * presentational component that receives typed props — which is what keeps the
 * Phase 2 static-to-database swap contained to `@/lib/data`.
 */
export default async function HomePage() {
  const [
    settings,
    hero,
    about,
    visionMission,
    services,
    whyPoints,
    portfolioItems,
    industries,
    clients,
    platformLinks,
    copy,
    latestWork,
    ctaLabel,
    visible,
  ] = await Promise.all([
    getSiteSettings(),
    getHeroContent(),
    getAboutContent(),
    getVisionMissionContent(),
    getServices(),
    getWhyPoints(),
    getPortfolioItems(),
    getIndustries(),
    getClients(),
    getPlatformLinks(),
    getSectionCopy(),
    loadLatestWork(),
    getPrimaryCtaLabel(),
    getHomeSectionVisibility(),
  ]);

  const stats = [
    { label: "Core service lines", value: services.length },
    { label: "Industries served", value: industries.length },
    { label: "Brands delivered for", value: clients.length, suffix: "+" },
  ];

  const capabilityMap = conceptPageDataFrom(
    services,
    industries,
    portfolioItems,
    copy,
  );

  return (
    <>
      {visible.hero ? <HeroSection content={hero} services={services} /> : null}
      {visible.about ? <AboutSection content={about} /> : null}
      {visible.vision ? <VisionMissionSection content={visionMission} /> : null}
      {showCapabilityMap(visible) ? <CapabilityMapSection data={capabilityMap} /> : null}
      {visible.why ? <WhySection copy={copy.why} points={whyPoints} stats={stats} /> : null}
      {visible.clients ? <ClientsSection copy={copy.clients} clients={clients} /> : null}
      {visible.cta ? <CtaSection content={copy.ctaBand} /> : null}
      {visible.contact ? (
        <ContactSection
          copy={copy.contact}
          settings={settings}
          platformLinks={platformLinks}
          submitLabel={ctaLabel}
        />
      ) : null}
      {visible["latest-work"] ? <LatestWorkOrb projects={latestWork} /> : null}
    </>
  );
}
