import { ImageResponse } from "next/og";
import { productName, productTagline } from "@/lib/brand";

export const alt = `${productName} — ${productTagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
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
          <div style={{ fontSize: 76, lineHeight: 1.05, maxWidth: 900 }}>
            Find what’s being built on Stellar.
          </div>
          <div style={{ fontSize: 30, color: "#b4b8be" }}>
            Community directory of Stellar projects and builders
          </div>
        </div>
        <div style={{ height: 6, width: 160, background: "#FFD369" }} />
      </div>
    ),
    size,
  );
}
