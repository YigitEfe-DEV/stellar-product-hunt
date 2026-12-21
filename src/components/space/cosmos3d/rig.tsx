"use client";

/* eslint-disable react-hooks/immutability --
   The camera and the shared control ref are updated imperatively every frame
   inside useFrame and in pointer handlers. That is how React Three Fiber is
   meant to be used and keeps the render loop free of React updates. */

// Camera and render-loop helpers shared by the auth black hole scene and the
// landing universe. Imports three.js: lazily loaded scenes only.

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, useState, type MutableRefObject, type RefObject } from "react";
import * as THREE from "three";

export type RigControl = {
  yaw: number;
  pitch: number;
  yawVelocity: number;
  pitchVelocity: number;
  dragging: boolean;
  // Pointer travel (px) since the last press; tells a drag from a click.
  dragDistance: number;
  pointer: THREE.Vector2;
  // Scene time in seconds; advances only while motion is allowed.
  time: number;
};

export function createRigControl(time: number): RigControl {
  return {
    yaw: 0,
    pitch: 0,
    yawVelocity: 0,
    pitchVelocity: 0,
    dragging: false,
    dragDistance: 0,
    pointer: new THREE.Vector2(),
    time,
  };
}

// A press that moved more than this (px) was a drag, not a click.
export const DRAG_CLICK_THRESHOLD = 6;

type DragCameraRigProps = {
  control: MutableRefObject<RigControl>;
  animate: boolean;
  // Camera distance from the center; a ref, so framing can change it.
  distance: MutableRefObject<number>;
  // Element that takes the drag; the canvas when not given.
  target?: RefObject<HTMLElement | null>;
  // How far the view may be turned sideways (radians); unlimited if unset.
  yawLimit?: number;
  pitchRange?: [number, number];
  // Resting elevation of the camera (radians).
  elevation?: number;
  // Follow the mouse anywhere on the page for parallax (measured against the
  // target), instead of only over the target.
  windowParallax?: boolean;
};

// Turns the camera around the center of the scene: pointer parallax, and
// drag with inertia that eases back to the resting view. The page still
// scrolls vertically on touch (touch-action: pan-y in CSS); once the browser
// takes a touch for scrolling, the drag ends (pointercancel).
export function DragCameraRig({
  control,
  animate,
  distance,
  target,
  yawLimit,
  pitchRange = [-0.55, 0.75],
  elevation = 0,
  windowParallax = false,
}: DragCameraRigProps) {
  const { camera, gl, invalidate } = useThree();
  const parallax = useRef({ x: 0, y: 0 });
  const [pitchMin, pitchMax] = pitchRange;

  useEffect(() => {
    const el = target?.current ?? gl.domElement;
    let lastX = 0;
    let lastY = 0;
    let lastT = 0;
    const clampYaw = (value: number) =>
      yawLimit === undefined ? value : THREE.MathUtils.clamp(value, -yawLimit, yawLimit);
    const setPointer = (event: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      control.current.pointer.set(
        THREE.MathUtils.clamp(((event.clientX - rect.left) / rect.width) * 2 - 1, -1, 1),
        THREE.MathUtils.clamp(((event.clientY - rect.top) / rect.height) * 2 - 1, -1, 1),
      );
    };
    const onHover = (event: PointerEvent) => {
      if (control.current.dragging) return;
      if (windowParallax && event.pointerType !== "mouse") return;
      setPointer(event);
      if (!animate) invalidate();
    };
    const onDrag = (event: PointerEvent) => {
      const c = control.current;
      if (!c.dragging) return;
      setPointer(event);
      const dx = event.clientX - lastX;
      const dy = event.clientY - lastY;
      const now = performance.now();
      const dt = Math.max(1, now - lastT) / 1000;
      c.dragDistance += Math.abs(dx) + Math.abs(dy);
      const yawStep = -dx * 0.006;
      const pitchStep = dy * 0.004;
      c.yaw = clampYaw(c.yaw + yawStep);
      c.pitch = THREE.MathUtils.clamp(c.pitch + pitchStep, pitchMin, pitchMax);
      c.yawVelocity = animate ? yawStep / dt : 0;
      c.pitchVelocity = animate ? pitchStep / dt : 0;
      lastX = event.clientX;
      lastY = event.clientY;
      lastT = now;
      invalidate();
    };
    const onUp = () => {
      control.current.dragging = false;
      delete el.dataset.dragging;
      window.removeEventListener("pointermove", onDrag);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
    const onDown = (event: PointerEvent) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      const c = control.current;
      c.dragging = true;
      c.dragDistance = 0;
      lastX = event.clientX;
      lastY = event.clientY;
      lastT = performance.now();
      el.dataset.dragging = "true";
      // Followed on the window, so the drag continues past the element's edge.
      window.addEventListener("pointermove", onDrag);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onUp);
    };
    const hoverTarget: HTMLElement | Window = windowParallax ? window : el;
    el.addEventListener("pointerdown", onDown);
    hoverTarget.addEventListener("pointermove", onHover as EventListener, { passive: true });
    return () => {
      onUp();
      el.removeEventListener("pointerdown", onDown);
      hoverTarget.removeEventListener("pointermove", onHover as EventListener);
    };
  }, [gl, control, animate, invalidate, target, yawLimit, pitchMin, pitchMax, windowParallax]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const c = control.current;
    if (animate) {
      c.time += delta;
      if (!c.dragging) {
        c.yaw += c.yawVelocity * delta;
        if (yawLimit !== undefined && Math.abs(c.yaw) > yawLimit) {
          c.yaw = Math.sign(c.yaw) * yawLimit;
          c.yawVelocity = 0;
        }
        c.pitch = THREE.MathUtils.clamp(c.pitch + c.pitchVelocity * delta, pitchMin, pitchMax);
        c.yawVelocity = THREE.MathUtils.damp(c.yawVelocity, 0, 2.2, delta);
        c.pitchVelocity = THREE.MathUtils.damp(c.pitchVelocity, 0, 2.2, delta);
        // Ease back to the resting view, facing the center. Yaw returns to
        // the nearest full turn.
        const home = Math.round(c.yaw / (Math.PI * 2)) * Math.PI * 2;
        c.yaw = THREE.MathUtils.damp(c.yaw, home, 0.6, delta);
        c.pitch = THREE.MathUtils.damp(c.pitch, 0, 0.6, delta);
      }
      parallax.current.x = THREE.MathUtils.damp(parallax.current.x, c.pointer.x, 2, delta);
      parallax.current.y = THREE.MathUtils.damp(parallax.current.y, c.pointer.y, 2, delta);
    }

    const d = distance.current;
    const yaw = c.yaw + parallax.current.x * 0.06;
    const pitch = elevation + c.pitch - parallax.current.y * 0.04;
    camera.position.set(Math.sin(yaw) * Math.cos(pitch) * d, Math.sin(pitch) * d, Math.cos(yaw) * Math.cos(pitch) * d);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
  });
  return null;
}

// Steps resolution down on slower GPUs (and tells the scene, which may lower
// its own quality too), so motion stays smooth. Never steps back up, which
// would make quality flicker.
export function AdaptiveQuality({ minDpr, onDowngrade }: { minDpr: number; onDowngrade?: () => void }) {
  const setDpr = useThree((state) => state.setDpr);
  const dpr = useThree((state) => state.viewport.dpr);
  const frames = useRef(0);
  const elapsed = useRef(0);
  const downgrades = useRef(0);
  useFrame((_, delta) => {
    if (downgrades.current >= 3) return;
    frames.current += 1;
    // Skip the first frames: shader compilation and texture uploads.
    if (frames.current < 30) return;
    elapsed.current += delta;
    if (frames.current < 120) return;
    const average = elapsed.current / 90;
    frames.current = 0;
    elapsed.current = 0;
    if (average > 1 / 45) {
      downgrades.current += 1;
      if (dpr > minDpr) setDpr(Math.max(minDpr, dpr * 0.75));
      onDowngrade?.();
    }
  });
  return null;
}

// When to render: never while the stage is scrolled out of view or the tab
// is hidden; on demand only (no animation) with reduced motion. This hook
// only runs in the browser (the scenes load with ssr: false).
export function useSceneActivity(stage: RefObject<HTMLElement | null>) {
  const [reducedMotion, setReducedMotion] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [visible, setVisible] = useState(true);
  const [pageVisible, setPageVisible] = useState(() => document.visibilityState === "visible");

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(query.matches);
    query.addEventListener("change", update);
    const onVisibility = () => setPageVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      query.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), {
      rootMargin: "100px",
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [stage]);

  const animate = !reducedMotion;
  const frameloop: "never" | "always" | "demand" = !visible || !pageVisible ? "never" : animate ? "always" : "demand";
  return { animate, frameloop };
}
