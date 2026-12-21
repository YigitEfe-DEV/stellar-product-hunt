"use client";

import Link from "next/link";
import { useI18n } from "@/i18n/client";
import { localizePath } from "@/i18n/config";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties, MouseEvent, PointerEvent } from "react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ProjectMark } from "@/components/ui/ProjectMark";
import { StellarMarkFlat } from "@/components/ui/StellarMedal";
import type { ProjectImage, ProjectStatus } from "@/lib/projects/types";

export type OrbitProject = {
  slug: string;
  name: string;
  shortDescription: string;
  logo?: ProjectImage;
  status: ProjectStatus;
  categoryLabel: string;
  tags: string[];
};

type OrbitSystemProps = {
  projects: OrbitProject[];
  /** Where the Stellar mark at the center leads. */
  centerHref: string;
};

// Three rings: diameter as a share of the stage, and one full turn in seconds.
// Slow on purpose: the motion should read as ambient, not as something to chase.
const rings = [
  { size: 48, duration: 70 },
  { size: 72, duration: 105 },
  { size: 95, duration: 150 },
];
// Fill the middle ring first, then the outer, then the inner (7 projects -> 2/3/2).
const ringOrder = [1, 2, 0];

function placeOnRings(projects: OrbitProject[]) {
  const perRing: OrbitProject[][] = rings.map(() => []);
  projects.forEach((project, i) => perRing[ringOrder[i % ringOrder.length]].push(project));
  return perRing.flatMap((members, ring) =>
    members.map((project, i) => ({
      project,
      ring,
      // Spread evenly; offset each ring so planets don't line up.
      angle: Math.round((360 / members.length) * i + ring * 47),
    })),
  );
}

type Active = { slug: string; x: number; y: number };

const CARD_GAP = 14;
const EDGE = 8;

export function OrbitSystem({ projects, centerHref }: OrbitSystemProps) {
  const { lang, dict } = useI18n();
  const stageRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<number | null>(null);
  const pointerType = useRef<string>("mouse");
  // Whether this planet's preview was already open when the current tap began
  // (focus opens it during the tap, so the click alone can't tell).
  const openAtPointerDown = useRef(false);
  const [active, setActive] = useState<Active | null>(null);
  const [cardPosition, setCardPosition] = useState<{ left: number; top: number } | null>(null);

  const placed = placeOnRings(projects);
  const activeProject = active ? projects.find((p) => p.slug === active.slug) : undefined;

  const cancelClose = () => {
    if (closeTimer.current !== null) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  };

  const close = useCallback(() => {
    cancelClose();
    setActive(null);
    setCardPosition(null);
  }, []);

  const scheduleClose = () => {
    cancelClose();
    closeTimer.current = window.setTimeout(close, 160);
  };

  const open = (slug: string, planet: HTMLElement) => {
    const stage = stageRef.current;
    if (!stage) return;
    cancelClose();
    const s = stage.getBoundingClientRect();
    const p = planet.getBoundingClientRect();
    setActive({ slug, x: p.left + p.width / 2 - s.left, y: p.top + p.height / 2 - s.top });
  };

  // Place the card beside the planet, on the side with more room, and keep it
  // inside the stage. Runs after the card renders so its real size is known.
  useLayoutEffect(() => {
    if (!active || !cardRef.current || !stageRef.current) return;
    const stage = stageRef.current.getBoundingClientRect();
    const card = cardRef.current.getBoundingClientRect();
    const planetRadius = 26;
    const clamp = (value: number, max: number) => Math.min(Math.max(value, EDGE), max - EDGE);

    let left: number;
    let top: number;
    const fitsSide = card.width + planetRadius + CARD_GAP + EDGE;
    if (active.x + fitsSide <= stage.width) {
      left = active.x + planetRadius + CARD_GAP;
      top = active.y - card.height / 2;
    } else if (active.x - fitsSide >= 0) {
      left = active.x - planetRadius - CARD_GAP - card.width;
      top = active.y - card.height / 2;
    } else {
      // Narrow screens: above or below the planet.
      left = active.x - card.width / 2;
      top =
        active.y > stage.height / 2
          ? active.y - planetRadius - CARD_GAP - card.height
          : active.y + planetRadius + CARD_GAP;
    }
    setCardPosition({
      left: clamp(left, stage.width - card.width),
      top: clamp(top, stage.height - card.height),
    });
  }, [active]);

  useEffect(() => {
    if (!active) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, close]);

  useEffect(() => cancelClose, []);

  const onPlanetClick = (event: MouseEvent<HTMLAnchorElement>, slug: string) => {
    // Touch and pen have no hover: the first tap opens the preview, a second
    // tap (or a tap on the card) opens the project. Keyboard (detail 0) and
    // mouse clicks navigate straight away.
    if (event.detail !== 0 && pointerType.current !== "mouse" && !openAtPointerDown.current) {
      event.preventDefault();
      open(slug, event.currentTarget);
    }
  };

  return (
    <div
      ref={stageRef}
      className="orbit-stage"
      data-paused={active ? "true" : undefined}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      {rings.map((ring, i) => (
        <div
          key={i}
          className="orbit-ring"
          style={{ "--ring-size": `${ring.size}%` } as CSSProperties}
          aria-hidden="true"
        />
      ))}

      <Link href={centerHref} className="orbit-core" aria-label={dict.landing.enterLabel}>
        <StellarMarkFlat />
        <span className="orbit-core-label" aria-hidden="true">
          {dict.landing.enterWord}
        </span>
      </Link>

      <ul className="orbit-planets" aria-label={dict.landing.orbitList}>
        {placed.map(({ project, ring, angle }) => {
          const style = {
            "--ring-size": `${rings[ring].size}%`,
            "--angle": `${angle}deg`,
            "--duration": `${rings[ring].duration}s`,
          } as CSSProperties;
          const isActive = active?.slug === project.slug;
          return (
            <li key={project.slug} className="orbit-arm" style={style}>
              <Link
                href={localizePath(lang, `/projects/${project.slug}`)}
                className={isActive ? "orbit-planet is-active" : "orbit-planet"}
                aria-label={project.name}
                aria-describedby={isActive ? "orbit-card" : undefined}
                onPointerDown={(event: PointerEvent) => {
                  pointerType.current = event.pointerType;
                  openAtPointerDown.current = active?.slug === project.slug;
                }}
                onPointerEnter={(event) => {
                  pointerType.current = event.pointerType;
                  if (event.pointerType === "mouse") open(project.slug, event.currentTarget);
                }}
                onPointerLeave={(event) => {
                  if (event.pointerType === "mouse") scheduleClose();
                }}
                onFocus={(event) => open(project.slug, event.currentTarget)}
                onBlur={(event) => {
                  if (!cardRef.current?.contains(event.relatedTarget as Node | null)) close();
                }}
                onClick={(event) => onPlanetClick(event, project.slug)}
              >
                <ProjectMark name={project.name} logo={project.logo} />
                <span className="orbit-planet-name" aria-hidden="true">
                  {project.name}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>

      {activeProject ? (
        <div
          ref={cardRef}
          id="orbit-card"
          role="tooltip"
          className="orbit-card"
          data-ready={cardPosition ? "true" : undefined}
          style={cardPosition ?? { left: 0, top: 0 }}
          onPointerEnter={cancelClose}
          onPointerLeave={(event) => {
            if (event.pointerType === "mouse") scheduleClose();
          }}
        >
          <div className="orbit-card-head">
            <ProjectMark name={activeProject.name} logo={activeProject.logo} />
            <div>
              <p className="orbit-card-name">{activeProject.name}</p>
              <div className="orbit-card-meta">
                <StatusBadge status={activeProject.status} />
                <span>{activeProject.categoryLabel}</span>
              </div>
            </div>
          </div>
          <p className="orbit-card-description">{activeProject.shortDescription}</p>
          {activeProject.tags.length ? (
            <p className="orbit-card-tags">
              {activeProject.tags.slice(0, 3).map((tag) => (
                <span key={tag}>#{tag}</span>
              ))}
            </p>
          ) : null}
          <Link href={localizePath(lang, `/projects/${activeProject.slug}`)} className="orbit-card-link" tabIndex={-1}>
            {dict.landing.viewProject} <span aria-hidden="true">→</span>
          </Link>
        </div>
      ) : null}
    </div>
  );
}
