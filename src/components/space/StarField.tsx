// Decorative star field. Positions come from a seeded generator so the server
// and the browser render the same stars (no hydration mismatch). A few stars
// twinkle; the rest are static. Hidden from assistive technology.

type StarFieldProps = {
  count?: number;
  seed?: number;
  className?: string;
};

function seededRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function StarField({ count = 90, seed = 7, className }: StarFieldProps) {
  const random = seededRandom(seed);
  const stars = Array.from({ length: count }, (_, i) => {
    const x = random() * 1000;
    const y = random() * 1000;
    const size = random();
    return {
      x: Math.round(x * 10) / 10,
      y: Math.round(y * 10) / 10,
      r: size > 0.92 ? 1.6 : size > 0.6 ? 1.1 : 0.7,
      opacity: Math.round((0.25 + random() * 0.5) * 100) / 100,
      accent: i % 23 === 0,
      twinkle: i % 7 === 0,
      delay: Math.round(random() * 60) / 10,
    };
  });

  return (
    <svg
      className={["star-field", className].filter(Boolean).join(" ")}
      viewBox="0 0 1000 1000"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      {stars.map((star, i) => (
        <circle
          key={i}
          cx={star.x}
          cy={star.y}
          r={star.r}
          className={star.twinkle ? "star star-twinkle" : "star"}
          fill={star.accent ? "#FFD369" : "#EEEEEE"}
          style={{ opacity: star.opacity, animationDelay: `${star.delay}s` }}
        />
      ))}
    </svg>
  );
}
