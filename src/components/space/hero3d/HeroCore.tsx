"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { StellarMarkFlat } from "@/components/ui/StellarMedal";

// The center of the directory hero's orbits: the 3D Stellar mark in a gold
// glow. three.js loads only on wide screens with WebGL (the orbits are hidden
// below 760px); otherwise the flat mark stands in.
const HeroMarkScene = dynamic(() => import("./HeroMarkScene"), {
  ssr: false,
  loading: () => <StellarMarkFlat className="hero-core-flat" />,
});

function canRender3d() {
  if (!window.matchMedia("(min-width: 761px)").matches) return false;
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    // Release the probe context: browsers cap how many can be live.
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return Boolean(gl);
  } catch {
    return false;
  }
}

export function HeroCore() {
  const [mode, setMode] = useState<"flat" | "3d">("flat");
  useEffect(() => {
    // Decided after mount: the server cannot know the screen or WebGL support.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (canRender3d()) setMode("3d");
  }, []);
  return (
    <span className="hero-orbit-core">
      {mode === "3d" ? <HeroMarkScene /> : <StellarMarkFlat className="hero-core-flat" />}
    </span>
  );
}
