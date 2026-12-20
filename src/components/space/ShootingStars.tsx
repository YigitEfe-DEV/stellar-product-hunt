// Rare, short shooting stars. Each streak is visible for under a second per
// cycle, so they add life without pulling focus. CSS only; turned off when
// the visitor prefers reduced motion.

type Streak = { top: string; left: string; angle: number; duration: number; delay: number };

const defaultStreaks: Streak[] = [
  { top: "12%", left: "8%", angle: 24, duration: 13, delay: 2 },
  { top: "6%", left: "52%", angle: 32, duration: 17, delay: 8 },
  { top: "30%", left: "70%", angle: 20, duration: 21, delay: 14 },
];

export function ShootingStars({ streaks = defaultStreaks }: { streaks?: Streak[] }) {
  return (
    <div className="shooting-stars" aria-hidden="true">
      {streaks.map((streak, i) => (
        <span
          key={i}
          className="shooting-star"
          style={
            {
              top: streak.top,
              left: streak.left,
              "--angle": `${streak.angle}deg`,
              animationDuration: `${streak.duration}s`,
              animationDelay: `${streak.delay}s`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
