"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

// The three.js scene loads only in the browser, on wide screens with WebGL.
// Elsewhere a still nebula made of gradients takes its place (and on narrow
// screens, where the form comes first, nothing is shown).
const CosmosScene = dynamic(() => import("./CosmosScene"), {
  ssr: false,
  loading: () => <div className="auth-cosmos-still" />,
});

const WIDE_QUERY = "(min-width: 961px)";

function hasWebGL() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

export function AuthCosmos() {
  const [mode, setMode] = useState<"pending" | "3d" | "still">("pending");

  useEffect(() => {
    const query = window.matchMedia(WIDE_QUERY);
    const webgl = hasWebGL();
    const update = () => setMode(query.matches && webgl ? "3d" : "still");
    // Decided after mount: the server cannot know the screen or WebGL support.
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  return (
    <div className="auth-cosmos" aria-hidden="true">
      {mode === "3d" ? <CosmosScene /> : <div className="auth-cosmos-still" />}
    </div>
  );
}
