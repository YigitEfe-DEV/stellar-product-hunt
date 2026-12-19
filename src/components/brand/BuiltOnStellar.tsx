import Image from "next/image";

type BuiltOnStellarProps = {
  /** Visual size of the official logo. "sm" for the header, "md" elsewhere. */
  size?: "sm" | "md";
  className?: string;
};

// Official Stellar logo (white, RGB) from the Stellar press kit, used unaltered.
// Brand policy: keep it apart from our own wordmark and less prominent than it,
// and never make it part of this product's name.
const LOGO_RATIO = 4; // 1200 x 300 source

const heights = { sm: 14, md: 18 } as const;

export function BuiltOnStellar({ size = "md", className }: BuiltOnStellarProps) {
  const height = heights[size];
  return (
    <a
      className={["built-on-stellar", `built-on-stellar-${size}`, className].filter(Boolean).join(" ")}
      href="https://stellar.org"
      target="_blank"
      rel="noopener noreferrer"
    >
      <span className="built-on-stellar-label">Built on</span>
      <Image
        src="/brand/stellar-logo-white.png"
        alt="Stellar"
        width={height * LOGO_RATIO}
        height={height}
        unoptimized
      />
      <span className="visually-hidden"> (opens stellar.org in a new tab)</span>
    </a>
  );
}

export const independenceDisclaimer =
  "This is an independent project, not affiliated with, sponsored or endorsed by the Stellar Development Foundation.";
