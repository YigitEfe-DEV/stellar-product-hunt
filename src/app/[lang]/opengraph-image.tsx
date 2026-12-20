import { ImageResponse } from "next/og";
import { hasLocale, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { productName } from "@/lib/brand";

const size = { width: 1200, height: 630 };

type ImageParams = { lang: string };

function localeOf(params: ImageParams | undefined): Locale {
  return hasLocale(params?.lang) ? params.lang : "en";
}

// One image per locale, so the alt text and headline follow the page language.
// Served at /en/opengraph-image/default and /tr/opengraph-image/default
// (the proxy matcher skips these paths).
export async function generateImageMetadata({ params }: { params: ImageParams | Promise<ImageParams> }) {
  const dict = getDictionary(localeOf(await params));
  return [
    { id: "default", alt: `${productName} — ${dict.meta.tagline}`, size, contentType: "image/png" },
  ];
}

export default async function OpengraphImage({ params }: { params: Promise<ImageParams> }) {
  const dict = getDictionary(localeOf(await params));
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          background: "#222831",
          color: "#EEEEEE",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 34 }}>
          <div style={{ width: 22, height: 22, background: "#FFD369", transform: "rotate(45deg)" }} />
          <span>stellar</span>
          <span style={{ color: "#b4b8be", marginLeft: -16 }}>/hunt</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 76, lineHeight: 1.05, maxWidth: 900 }}>{dict.meta.ogHeadline}</div>
          <div style={{ fontSize: 30, color: "#b4b8be" }}>{dict.meta.ogSubline}</div>
        </div>
        <div style={{ height: 6, width: 160, background: "#FFD369" }} />
      </div>
    ),
    size,
  );
}
