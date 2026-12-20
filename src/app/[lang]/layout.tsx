import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Geist, Newsreader } from "next/font/google";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { VoteHydratorServer } from "@/components/projects/VoteHydratorServer";
import { I18nProvider } from "@/i18n/client";
import { locales, ogLocales, localizePath } from "@/i18n/config";
import { getI18n } from "@/i18n/server";
import { siteConfig } from "@/lib/site";
import "../globals.css";
import "../styles/brand.css";
import "../styles/space.css";
import "../styles/showcase.css";
import "../styles/submit.css";

// latin-ext carries the Turkish letters (ı, İ, ş, ğ).
const sans = Geist({
  subsets: ["latin", "latin-ext"],
  variable: "--font-geist",
  weight: ["400", "500", "600"],
});
const serif = Newsreader({
  subsets: ["latin", "latin-ext"],
  variable: "--font-newsreader",
  weight: ["400", "500"],
  style: ["normal", "italic"],
});

// Both locales are prerendered; the proxy only ever routes to these two.
export async function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata(): Promise<Metadata> {
  const { lang, dict } = await getI18n();
  const title = `${siteConfig.name} — ${dict.meta.tagline}`;
  return {
    metadataBase: new URL(siteConfig.url),
    title: { default: title, template: `%s · ${siteConfig.name}` },
    description: dict.meta.description,
    applicationName: siteConfig.name,
    robots: siteConfig.indexable ? undefined : { index: false, follow: false },
    // Canonical and hreflang links are set per page (localeAlternates).
    openGraph: {
      type: "website",
      siteName: siteConfig.name,
      title,
      description: dict.meta.description,
      url: localizePath(lang, "/"),
      locale: ogLocales[lang],
      alternateLocale: locales.filter((other) => other !== lang).map((other) => ogLocales[other]),
    },
    twitter: { card: "summary_large_image", title, description: dict.meta.description },
  };
}

export const viewport: Viewport = {
  themeColor: "#222831",
  colorScheme: "dark",
};

// Root layout. <html lang> follows the route, so CSS text-transform and
// screen readers use Turkish rules on /tr pages (i -> İ).
export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const { lang, dict } = await getI18n();
  return (
    <html lang={lang} className={`${sans.variable} ${serif.variable}`}>
      <body>
        <I18nProvider lang={lang} dict={dict}>
          <Suspense fallback={null}>
            <VoteHydratorServer />
          </Suspense>
          <Header />
          <main id="main" tabIndex={-1}>
            {children}
          </main>
          <Footer />
        </I18nProvider>
      </body>
    </html>
  );
}
