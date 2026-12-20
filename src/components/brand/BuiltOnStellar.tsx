"use client";

import Image from "next/image";
import { useI18n } from "@/i18n/client";

type BuiltOnStellarProps = {
  /** Visual size of the official logo. "sm" for the header, "md" elsewhere. */
  size?: "sm" | "md";
  className?: string;
};

// Official Stellar logo (white, RGB) from the Stellar press kit, used unaltered.
// Brand policy: keep it apart from our own wordmark and less prominent than it,
// and never make it part of this product's name. The independence disclaimer
// lives in the dictionaries (footer.disclaimer).
const LOGO_RATIO = 4; // 1200 x 300 source

const heights = { sm: 14, md: 18 } as const;

export function BuiltOnStellar({ size = "md", className }: BuiltOnStellarProps) {
  const { dict } = useI18n();
  const height = heights[size];
  // Word order differs by language: "Built on [logo]", "[logo] ile geliştirildi".
  const { before, after, newTab } = dict.builtOn;
  return (
    <a
      className={["built-on-stellar", `built-on-stellar-${size}`, className].filter(Boolean).join(" ")}
      href="https://stellar.org"
      target="_blank"
      rel="noopener noreferrer"
    >
      {before ? <span className="built-on-stellar-label">{before}</span> : null}
      <Image
        src="/brand/stellar-logo-white.png"
        alt="Stellar"
        width={height * LOGO_RATIO}
        height={height}
        unoptimized
      />
      {after ? <span className="built-on-stellar-label">{after}</span> : null}
      <span className="visually-hidden">{newTab}</span>
    </a>
  );
}
