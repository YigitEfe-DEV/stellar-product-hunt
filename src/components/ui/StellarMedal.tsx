// Leaderboard medal: the Stellar mark in gold, silver or bronze for the top
// three projects by upvotes. The outline is traced from the official logo in
// public/brand/stellar-logo-white.png and is not altered. Decorative: the rank
// is announced by the row's text. The same outline, plain, is StellarMarkFlat.

export type MedalTier = "gold" | "silver" | "bronze";

export const STELLAR_MARK_PATH =
  "M322 599 c-2 -1 -11 -2 -18 -3 -132 -20 -234 -129 -248 -263 -1 -11 -2 -47 -1 -53 1 -5 -2 -19 -5 -27 -7 -14 -15 -21 -38 -32 l-12 -6 0 -28 c0 -24 0 -27 2 -27 0 0 7 3 13 6 7 4 33 17 58 29 24 13 47 25 51 27 3 1 24 12 48 24 23 12 49 25 58 29 8 5 31 17 51 26 19 10 44 23 56 29 11 6 34 17 50 25 52 27 83 43 107 55 12 6 37 19 56 29 18 9 40 20 49 24 8 5 34 18 58 30 23 12 42 22 43 23 1 2 2 53 0 54 -1 0 -70 -34 -101 -51 -5 -3 -28 -14 -51 -26 -24 -12 -50 -25 -58 -30 -9 -4 -31 -15 -49 -25 -19 -9 -44 -22 -57 -29 -26 -13 -60 -30 -106 -53 -16 -9 -39 -20 -50 -26 -12 -6 -38 -19 -58 -30 -21 -10 -43 -21 -49 -24 -14 -7 -15 -7 -15 -1 -5 33 0 79 13 113 50 137 209 201 340 137 l11 -5 24 12 c14 7 25 13 25 13 2 1 -2 4 -16 12 -36 22 -70 34 -115 41 -13 2 -58 2 -66 1z M667 424 c-17 -8 -48 -24 -70 -35 -22 -11 -48 -24 -57 -30 -10 -5 -32 -16 -49 -24 -40 -21 -79 -40 -106 -55 -13 -6 -37 -18 -55 -28 -19 -9 -42 -21 -52 -26 -11 -5 -36 -18 -56 -29 -21 -10 -44 -22 -52 -26 -9 -4 -33 -17 -54 -28 -22 -10 -45 -22 -51 -25 -7 -4 -24 -13 -39 -20 l-26 -13 0 -28 c0 -19 0 -27 1 -27 1 0 7 3 13 6 7 4 29 15 49 25 19 10 45 23 58 29 12 7 35 19 52 27 28 14 46 24 105 54 14 7 39 20 56 28 16 8 39 20 52 27 12 6 36 18 54 27 17 9 40 21 51 26 69 36 102 52 103 51 2 -1 3 -26 3 -42 -1 -30 -7 -57 -17 -83 -54 -133 -208 -193 -336 -131 l-13 6 -24 -12 c-13 -6 -25 -12 -25 -13 -1 -1 2 -4 15 -12 73 -44 162 -55 244 -28 102 32 178 118 199 222 5 22 6 36 6 67 0 35 1 39 10 53 7 8 13 13 29 21 8 4 14 7 15 8 2 3 1 53 -1 54 -1 0 -15 -7 -32 -16z";

export function StellarMedal({ tier, size = 28 }: { tier: MedalTier; size?: number }) {
  return (
    <svg
      className={`stellar-medal stellar-medal-${tier}`}
      viewBox="0 0 704 600"
      width={size}
      height={Math.round((size * 600) / 704)}
      aria-hidden="true"
      focusable="false"
    >
      <g transform="translate(0 600) scale(1 -1)">
        <path d={STELLAR_MARK_PATH} fill="currentColor" />
      </g>
    </svg>
  );
}

// The Stellar mark on its own, in currentColor (off-white #EEEEEE by
// default in CSS). Used at the landing center while the 3D scene loads and
// where WebGL is not available. Decorative.
export function StellarMarkFlat({ className }: { className?: string }) {
  return (
    <svg
      className={["stellar-mark-flat", className].filter(Boolean).join(" ")}
      viewBox="0 0 704 600"
      aria-hidden="true"
      focusable="false"
    >
      <g transform="translate(0 600) scale(1 -1)">
        <path d={STELLAR_MARK_PATH} fill="currentColor" />
      </g>
    </svg>
  );
}

export function medalForRank(rank: number | undefined): MedalTier | null {
  if (rank === 1) return "gold";
  if (rank === 2) return "silver";
  if (rank === 3) return "bronze";
  return null;
}
