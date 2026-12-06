import type { Metadata, Viewport } from "next";
import { SiteReadyProvider } from "@/components/layout/site-ready-provider";
import { getSiteSettings } from "@/lib/data";
import { bodyFont, displayFont } from "@/lib/fonts";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? settings.url;

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: settings.seo.title,
      template: settings.seo.titleTemplate,
    },
    description: settings.seo.description,
    keywords: settings.seo.keywords,
    applicationName: settings.name,
    authors: [{ name: settings.name }],
    creator: settings.name,
    alternates: { canonical: "/" },
    openGraph: {
      type: "website",
      url: siteUrl,
      siteName: settings.name,
      title: settings.seo.title,
      description: settings.seo.description,
      locale: "en_US",
    },
    twitter: {
      card: "summary_large_image",
      title: settings.seo.title,
      description: settings.seo.description,
    },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, "max-image-preview": "large" },
    },
  };
}

export const viewport: Viewport = {
  themeColor: "#0a0a0c",
  colorScheme: "dark",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const settings = await getSiteSettings();

  const organizationJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: settings.name,
    description: settings.description,
    url: settings.url,
    slogan: settings.footerTagline,
    telephone: settings.phones,
    address: {
      "@type": "PostalAddress",
      streetAddress: settings.addressLines[0],
      addressLocality: "Cairo",
      addressCountry: "EG",
    },
  };

  return (
    <html lang="en" className={`${displayFont.variable} ${bodyFont.variable}`}>
      <body className="antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(organizationJsonLd),
          }}
        />
        <SiteReadyProvider>{children}</SiteReadyProvider>
      </body>
    </html>
  );
}
