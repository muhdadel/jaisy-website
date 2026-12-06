import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";
import { Preloader } from "@/components/layout/preloader";
import { TaglineBar } from "@/components/layout/tagline-bar";
import {
  getHeroContent,
  getNavItems,
  getPlatformLinks,
  getPrimaryCtaLabel,
  getSiteSettings,
} from "@/lib/data";

export async function PublicChrome({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const [settings, navItems, platformLinks, hero, ctaLabel] = await Promise.all([
    getSiteSettings(),
    getNavItems(),
    getPlatformLinks(),
    getHeroContent(),
    getPrimaryCtaLabel(),
  ]);

  return (
    <div className="pb-9">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[110] focus:rounded-full focus:bg-fg focus:px-5 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-ink-950"
      >
        Skip to content
      </a>
      <Preloader />
      <Navbar
        items={navItems}
        ctaLabel={ctaLabel}
        platformLinks={platformLinks}
      />
      <main id="main">{children}</main>
      <Footer
        settings={settings}
        navItems={navItems}
        platformLinks={platformLinks}
      />
      <TaglineBar tagline={hero.eyebrow} />
    </div>
  );
}
