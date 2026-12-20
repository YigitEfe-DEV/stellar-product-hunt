"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { useI18n } from "@/i18n/client";
import {
  LOCALE_COOKIE,
  LOCALE_COOKIE_MAX_AGE,
  localeNames,
  locales,
  localizePath,
  stripLocale,
} from "@/i18n/config";

// "EN / TR": links to the same page in each language, keeping the query
// string, and remembers the choice in the NEXT_LOCALE cookie. Plain <a>
// elements (full page loads) on purpose: a prefetched client navigation
// could reuse a response from before the cookie changed.
function Links({ path, query }: { path: string; query: string }) {
  const { lang, dict } = useI18n();
  return (
    <div className="lang-switch" role="group" aria-label={dict.language.label}>
      {locales.map((locale, index) => (
        <span key={locale} className="lang-switch-item">
          {index > 0 ? (
            <span className="lang-switch-sep" aria-hidden="true">
              /
            </span>
          ) : null}
          <a
            href={`${localizePath(locale, path)}${query ? `?${query}` : ""}`}
            hrefLang={locale}
            lang={locale}
            aria-label={localeNames[locale]}
            aria-current={locale === lang ? "true" : undefined}
            onClick={() => {
              document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=${LOCALE_COOKIE_MAX_AGE}; samesite=lax`;
            }}
          >
            {locale.toLocaleUpperCase(locale)}
          </a>
        </span>
      ))}
    </div>
  );
}

// The current path without its locale prefix. Works for the browser URL
// (/discover, /tr/discover) and the internal one (/en/discover).
function WithPath() {
  const path = stripLocale(usePathname() ?? "/");
  return (
    <Suspense fallback={<Links path={path} query="" />}>
      <WithQuery path={path} />
    </Suspense>
  );
}

function WithQuery({ path }: { path: string }) {
  const query = useSearchParams().toString();
  return <Links path={path} query={query} />;
}

// Reading the URL can suspend while a page is prerendered; until then the
// links point at each language's home page.
export function LanguageSwitcher() {
  return (
    <Suspense fallback={<Links path="/" query="" />}>
      <WithPath />
    </Suspense>
  );
}
