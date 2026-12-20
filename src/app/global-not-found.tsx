import type { Metadata } from "next";
import { Geist, Newsreader } from "next/font/google";
import { locales, localizePath } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { productName } from "@/lib/brand";
import "./globals.css";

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

export const metadata: Metadata = {
  title: `${getDictionary("en").notFound.metaTitle} · ${productName}`,
  description: getDictionary("en").notFound.body,
  openGraph: {
    type: "website",
    title: `${getDictionary("en").notFound.metaTitle} · ${productName}`,
    description: getDictionary("en").notFound.body,
  },
  twitter: {
    card: "summary_large_image",
    title: `${getDictionary("en").notFound.metaTitle} · ${productName}`,
    description: getDictionary("en").notFound.body,
  },
  robots: { index: false, follow: true },
};

// 404 document for unknown URLs and for notFound() in the initial HTML.
// The root layout lives under app/[lang], so this page renders outside it
// and cannot know the visitor's language: it shows the message in English
// and Turkish, each block marked with its own lang attribute.
export default function GlobalNotFound() {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable}`}>
      <body>
        <main id="main" className="container error-page global-not-found">
          {locales.map((lang) => {
            const copy = getDictionary(lang).notFound;
            return (
              <section key={lang} lang={lang} aria-labelledby={`not-found-${lang}`}>
                <h1 id={`not-found-${lang}`}>{copy.title}</h1>
                <p className="lede">{copy.body}</p>
                <div className="submit-actions">
                  <a href={localizePath(lang, "/discover")} className="button">
                    {copy.browse}
                  </a>
                  <a href={localizePath(lang, "/")} className="button-secondary">
                    {copy.home}
                  </a>
                </div>
              </section>
            );
          })}
        </main>
      </body>
    </html>
  );
}
