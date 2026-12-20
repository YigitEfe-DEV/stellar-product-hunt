// Black hole illustration in the brand palette: a dark core, a thin photon
// ring and a tilted accretion disk in the accent yellow. The back half of the
// disk is drawn behind the core and the front half over it. Decorative.
// Colors outside the four brand colors are derived from them:
// #07090c (core, darker than #222831) and #FFE9B0 (lighter #FFD369).

export function BlackHole({ className }: { className?: string }) {
  return (
    <svg
      className={["black-hole", className].filter(Boolean).join(" ")}
      viewBox="-100 -100 200 200"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <radialGradient id="bh-glow">
          <stop offset="0%" stopColor="#FFD369" stopOpacity="0" />
          <stop offset="30%" stopColor="#FFD369" stopOpacity="0" />
          <stop offset="36%" stopColor="#FFD369" stopOpacity="0.34" />
          <stop offset="52%" stopColor="#FFD369" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#FFD369" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="bh-disk" x1="-1" y1="0" x2="1" y2="0" gradientUnits="objectBoundingBox">
          <stop offset="0%" stopColor="#FFD369" stopOpacity="0.05" />
          <stop offset="30%" stopColor="#FFE9B0" stopOpacity="0.95" />
          <stop offset="62%" stopColor="#FFD369" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#FFD369" stopOpacity="0.08" />
        </linearGradient>
        <filter id="bh-blur" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2.4" />
        </filter>
        <clipPath id="bh-back">
          <rect x="-100" y="-100" width="200" height="100" />
        </clipPath>
        <clipPath id="bh-front">
          <rect x="-100" y="0" width="200" height="100" />
        </clipPath>
      </defs>

      <circle r="98" fill="url(#bh-glow)" className="bh-glow" />

      <g transform="rotate(-14)">
        <g clipPath="url(#bh-back)">
          <ellipse rx="82" ry="16" fill="none" stroke="url(#bh-disk)" strokeWidth="7" filter="url(#bh-blur)" />
          <ellipse rx="82" ry="16" fill="none" stroke="url(#bh-disk)" strokeWidth="1.6" />
          <ellipse className="bh-swirl" rx="82" ry="16" fill="none" stroke="#FFE9B0" strokeWidth="0.8" strokeDasharray="5 24" />
        </g>

        <circle r="36.5" fill="none" stroke="#FFD369" strokeOpacity="0.6" strokeWidth="4" filter="url(#bh-blur)" />
        <circle r="34.6" fill="none" stroke="#FFE9B0" strokeWidth="1.1" />
        <circle r="33.4" fill="#07090c" />

        <g clipPath="url(#bh-front)">
          <ellipse rx="82" ry="16" fill="none" stroke="url(#bh-disk)" strokeWidth="7" filter="url(#bh-blur)" />
          <ellipse rx="82" ry="16" fill="none" stroke="url(#bh-disk)" strokeWidth="1.6" />
          <ellipse className="bh-swirl" rx="82" ry="16" fill="none" stroke="#FFE9B0" strokeWidth="0.8" strokeDasharray="5 24" />
        </g>
      </g>
    </svg>
  );
}
