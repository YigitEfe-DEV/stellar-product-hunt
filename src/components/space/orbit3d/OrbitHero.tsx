"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useI18n } from "@/i18n/client";
import { localizePath } from "@/i18n/config";
import { useEffect, useState } from "react";
import { OrbitSystem, type OrbitProject } from "../OrbitSystem";
import { CROWDED_COUNT } from "./layout";

// The 3D scene (three.js) loads only in the browser, after the page is
// interactive. Without WebGL the flat orbit illustration is used instead.
const OrbitScene = dynamic(() => import("./OrbitScene"), {
  ssr: false,
  loading: () => <div className="orbit3d-stage orbit3d-loading" aria-hidden="true" />,
});

function hasWebGL() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

type OrbitHeroProps = { projects: OrbitProject[]; centerHref: string };

export function OrbitHero({ projects, centerHref }: OrbitHeroProps) {
  const { lang, dict } = useI18n();
  const [mode, setMode] = useState<"pending" | "3d" | "flat">("pending");

  useEffect(() => {
    // Decided after mount: the server cannot know whether WebGL is available.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMode(hasWebGL() ? "3d" : "flat");
  }, []);

  // Set from the project count alone, so the server-rendered placeholder
  // already has the final height; the CSS applies it only on small screens.
  const crowded = projects.length > CROWDED_COUNT ? "true" : undefined;

  let content;
  if (mode === "3d") {
    content = <OrbitScene projects={projects} centerHref={centerHref} />;
  } else if (mode === "flat") {
    content = <OrbitSystem projects={projects} centerHref={centerHref} />;
  } else {
    // Server render and first paint: reserve the space; links for crawlers
    // and for visitors whose scripts have not run yet.
    content = (
      <div className="orbit3d-stage orbit3d-loading">
        <ul className="visually-hidden" aria-label={dict.landing.orbitList}>
          <li>
            <Link href={centerHref}>{dict.landing.enterLabel}</Link>
          </li>
          {projects.map((project) => (
            <li key={project.slug}>
              <Link href={localizePath(lang, `/projects/${project.slug}`)}>{project.name}</Link>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div className="orbit3d-wrap" data-crowded={crowded}>
      {content}
    </div>
  );
}
