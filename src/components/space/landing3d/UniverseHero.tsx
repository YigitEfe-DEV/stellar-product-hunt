"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { StellarMarkFlat } from "@/components/ui/StellarMedal";
import { useI18n } from "@/i18n/client";

// The landing hero below the intro: the Stellar mark in a universe, and the
// link over it into the directory. The link is part of the server HTML; the
// 3D scene (three.js) loads only in the browser, after the page is
// interactive, and fills the landing section behind it. Before that, and
// without WebGL, a still nebula made of gradients and the flat mark stand in.
const UniverseScene = dynamic(() => import("./UniverseScene"), {
  ssr: false,
  loading: () => <div className="universe-still" aria-hidden="true" />,
});

function hasWebGL() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

export function UniverseHero({ centerHref }: { centerHref: string }) {
  const { dict } = useI18n();
  const [mode, setMode] = useState<"pending" | "3d" | "flat">("pending");
  const [coreActive, setCoreActive] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const coreRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    // Decided after mount: the server cannot know whether WebGL is available.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMode(hasWebGL() ? "3d" : "flat");
  }, []);

  return (
    <>
      {mode === "3d" ? (
        <UniverseScene stage={stageRef} core={coreRef} coreActive={coreActive} />
      ) : (
        <div className="universe-still" aria-hidden="true" />
      )}
      <div ref={stageRef} className="universe-stage" data-mode={mode}>
        <Link
          href={centerHref}
          ref={coreRef}
          className="universe-core"
          aria-label={dict.landing.enterLabel}
          // A drag that starts on the mark turns the view; it must not pick
          // up the link instead.
          draggable={false}
          onPointerEnter={() => setCoreActive(true)}
          onPointerLeave={() => setCoreActive(false)}
          onFocus={() => setCoreActive(true)}
          onBlur={() => setCoreActive(false)}
        >
          {mode === "3d" ? null : <StellarMarkFlat />}
          <span className="universe-pulse" aria-hidden="true" />
          <span className="universe-pulse universe-pulse-late" aria-hidden="true" />
          <span className="universe-enter" aria-hidden="true">
            <span className="universe-enter-word">{dict.landing.enterWord}</span>
            <span className="universe-enter-sub">
              {dict.landing.enterSub} <span className="universe-enter-arrow">→</span>
            </span>
          </span>
        </Link>
      </div>
    </>
  );
}
