"use client";

/* eslint-disable react-hooks/immutability --
   three.js materials, the camera and the shared control ref are updated
   imperatively every frame inside useFrame and in pointer handlers. That is
   how React Three Fiber is meant to be used and keeps the render loop free of
   React updates. */

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { blackHoleFragmentShader, blackHoleVertexShader } from "../blackHoleShader";
import {
  glowFragmentShader,
  glowVertexShader,
  nebulaFragmentShader,
  nebulaVertexShader,
  pointsFragmentShader,
  pointsVertexShader,
} from "./shaders";

// Decorative space scene for the auth pages: a nebula sky, a ray-traced
// black hole with its golden disk, a moon, a distant spiral galaxy, a sun and
// a star field. Drag to turn the view (it eases back to face the hole); click
// the hole to make its disk flash.

// Event horizon radius in world units (the shader works in horizon radii).
// The disk then spans 2.6 to 7.6 units: large and centered at this distance.
const HOLE_SCALE = 1.05;
// Apparent radius of the shadow, in world units.
const SHADOW_RADIUS = 2.6 * HOLE_SCALE;
// Outer edge of the disk, in world units (R_OUT in the shader).
const DISK_OUTER = 7.6 * HOLE_SCALE;
// The disk is tipped toward the camera (seen from a little above) and rolled
// slightly, so it reads as a disk at rest instead of a line.
const HOLE_TILT = new THREE.Euler(0.17, 0, -0.16);
// Ray-march steps at full quality (the shader caps them at 180).
const MAX_STEPS = 150;
const SUN_DIR = new THREE.Vector3(-0.62, 0.42, 0.66).normalize();
const CAMERA_DISTANCE = 23;

type Control = {
  yaw: number;
  pitch: number;
  yawVelocity: number;
  pitchVelocity: number;
  dragging: boolean;
  dragDistance: number;
  pointer: THREE.Vector2;
  hover: number;
  hoverTarget: number;
  pulse: number;
  spin: number;
  time: number;
  // Ray-march steps for the black hole; lowered by AdaptiveQuality.
  steps: number;
};

// Deterministic random numbers, so the sky is the same on every visit.
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function usePointsMaterial(twinkle: number) {
  const pixelRatio = useThree((state) => state.viewport.dpr);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: pointsVertexShader,
        fragmentShader: pointsFragmentShader,
        uniforms: {
          uTime: { value: 0 },
          uPixelRatio: { value: 1 },
          uTwinkle: { value: twinkle },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [twinkle],
  );
  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => {
    material.uniforms.uPixelRatio.value = pixelRatio;
  }, [material, pixelRatio]);
  return material;
}

function buildGeometry(positions: number[], colors: number[], sizes: number[], phases: number[]) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("aColor", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute("aSize", new THREE.Float32BufferAttribute(sizes, 1));
  geometry.setAttribute("aPhase", new THREE.Float32BufferAttribute(phases, 1));
  return geometry;
}

function Nebula({ control }: { control: MutableRefObject<Control> }) {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: nebulaVertexShader,
        fragmentShader: nebulaFragmentShader,
        uniforms: {
          uInvView: { value: new THREE.Matrix4() },
          uInvProj: { value: new THREE.Matrix4() },
          uTime: { value: 0 },
        },
        depthWrite: false,
        transparent: true,
        premultipliedAlpha: true,
      }),
    [],
  );
  useEffect(() => () => material.dispose(), [material]);
  useFrame(({ camera }) => {
    material.uniforms.uInvView.value.copy(camera.matrixWorld);
    material.uniforms.uInvProj.value.copy(camera.projectionMatrixInverse);
    material.uniforms.uTime.value = control.current.time;
  });
  return (
    <mesh renderOrder={-2} frustumCulled={false} material={material}>
      <planeGeometry args={[2, 2]} />
    </mesh>
  );
}

function Stars({ control, twinkle }: { control: MutableRefObject<Control>; twinkle: boolean }) {
  const material = usePointsMaterial(twinkle ? 1 : 0);
  const geometry = useMemo(() => {
    const random = seeded(7);
    const positions: number[] = [];
    const colors: number[] = [];
    const sizes: number[] = [];
    const phases: number[] = [];
    for (let i = 0; i < 1400; i++) {
      // Uniform on a sphere, at varied depth for parallax.
      const u = random() * 2 - 1;
      const a = random() * Math.PI * 2;
      const r = 60 + random() * 80;
      const s = Math.sqrt(1 - u * u);
      positions.push(Math.cos(a) * s * r, u * r, Math.sin(a) * s * r);
      const warm = random();
      const tone = warm > 0.86 ? [1, 0.83, 0.41] : warm > 0.7 ? [0.85, 0.88, 0.95] : [0.93, 0.93, 0.93];
      const bright = 0.7 + random() * 0.3;
      colors.push(tone[0] * bright, tone[1] * bright, tone[2] * bright);
      sizes.push(random() > 0.96 ? 7 + random() * 4 : 2.6 + random() * 3);
      phases.push(random());
    }
    return buildGeometry(positions, colors, sizes, phases);
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useFrame(() => {
    material.uniforms.uTime.value = control.current.time;
  });
  return <points geometry={geometry} material={material} renderOrder={-1} frustumCulled={false} />;
}

// A two-armed spiral galaxy far behind the black hole.
function Galaxy({ control }: { control: MutableRefObject<Control> }) {
  const material = usePointsMaterial(0);
  const group = useRef<THREE.Group>(null);
  const geometry = useMemo(() => {
    const random = seeded(23);
    const positions: number[] = [];
    const colors: number[] = [];
    const sizes: number[] = [];
    const phases: number[] = [];
    const count = 5200;
    for (let i = 0; i < count; i++) {
      const core = i < count * 0.18;
      const radius = core ? Math.pow(random(), 2) * 2.2 : 1.2 + Math.pow(random(), 0.8) * 9;
      const arm = (i % 2) * Math.PI;
      const angle = core ? random() * Math.PI * 2 : arm + radius * 0.62 + (random() - 0.5) * (1.4 / (1 + radius * 0.2));
      const spread = core ? 0.5 : 0.35 + radius * 0.06;
      positions.push(
        Math.cos(angle) * radius + (random() - 0.5) * spread,
        (random() - 0.5) * (core ? 0.9 : 0.35),
        Math.sin(angle) * radius + (random() - 0.5) * spread,
      );
      const mixT = Math.min(1, radius / 9);
      // Gold core fading to cool blue-gray arms.
      colors.push(1 - mixT * 0.45, 0.83 - mixT * 0.2, 0.45 + mixT * 0.45);
      sizes.push(core ? 3.2 + random() * 2 : 1.8 + random() * 1.8);
      phases.push(random());
    }
    return buildGeometry(positions, colors, sizes, phases);
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useFrame(() => {
    if (group.current) group.current.rotation.y = control.current.time * 0.015;
  });
  return (
    <group position={[-30, 11, -80]} rotation={[0.9, 0.3, -0.4]} scale={1.7}>
      <group ref={group}>
        <points geometry={geometry} material={material} renderOrder={-1} frustumCulled={false} />
      </group>
    </group>
  );
}

function Sun() {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: glowVertexShader,
        fragmentShader: glowFragmentShader,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );
  useEffect(() => () => material.dispose(), [material]);
  const position = SUN_DIR.clone().multiplyScalar(95);
  return (
    <mesh position={position} scale={16} material={material} renderOrder={-1} frustumCulled={false}>
      <planeGeometry args={[2, 2]} />
    </mesh>
  );
}

// The black hole at the center: the ray-traced shader on a full-screen quad.
// Its frame is tipped toward the camera and rolled a little, so the disk
// reads at rest. An invisible sphere over the shadow takes the pointer:
// hover lifts the photon ring, a click flashes the disk.
function BlackHole({ control, animate }: { control: MutableRefObject<Control>; animate: boolean }) {
  const canvas = useThree((state) => state.gl.domElement);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: blackHoleVertexShader,
        fragmentShader: blackHoleFragmentShader,
        uniforms: {
          uCamPos: { value: new THREE.Vector3() },
          uInvView: { value: new THREE.Matrix4() },
          uInvProj: { value: new THREE.Matrix4() },
          uTime: { value: 0 },
          uHover: { value: 0 },
          uFlash: { value: 0 },
          uScale: { value: HOLE_SCALE },
          uHoleRot: { value: new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationFromEuler(HOLE_TILT).invert()) },
          // The nebula and the star field sit behind the hole already: a
          // softer lensed field and halo keep the sky from looking doubled.
          uStars: { value: 0.45 },
          uHalo: { value: 0.55 },
          uSteps: { value: MAX_STEPS },
        },
        transparent: true,
        depthWrite: false,
        premultipliedAlpha: true,
      }),
    [],
  );
  useEffect(() => () => material.dispose(), [material]);

  useFrame(({ camera }) => {
    const c = control.current;
    const u = material.uniforms;
    u.uCamPos.value.copy(camera.position);
    u.uInvView.value.copy(camera.matrixWorld);
    u.uInvProj.value.copy(camera.projectionMatrixInverse);
    u.uTime.value = c.time;
    u.uHover.value = c.hover;
    u.uFlash.value = c.pulse;
    u.uSteps.value = c.steps;
  });

  const setHover = (value: number) => {
    control.current.hoverTarget = value;
    if (value) canvas.dataset.hover = "true";
    else delete canvas.dataset.hover;
  };

  return (
    <>
      <mesh renderOrder={0} frustumCulled={false} material={material}>
        <planeGeometry args={[2, 2]} />
      </mesh>
      <mesh
        onPointerOver={() => setHover(1)}
        onPointerOut={() => setHover(0)}
        onClick={() => {
          // A click that ended a drag is not a click on the hole. With
          // reduced motion the flash (an animation) is skipped.
          if (!animate || control.current.dragDistance > 6) return;
          control.current.pulse = 1;
        }}
      >
        <sphereGeometry args={[SHADOW_RADIUS * 1.15, 32, 16]} />
        <meshBasicMaterial colorWrite={false} depthWrite={false} />
      </mesh>
    </>
  );
}

function Environment() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const env = pmrem.fromScene(room, 0.04).texture;
    scene.environment = env;
    return () => {
      scene.environment = null;
      room.dispose();
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);
  return null;
}

// The moon circles the hole. In front of it, it simply draws over the quad
// (the quad is at the far plane); behind it, it fades out over the disk and
// is hidden by the shadow, since the shader cannot see it.
function Moon({ control }: { control: MutableRefObject<Control> }) {
  const moon = useRef<THREE.Mesh>(null);
  const material = useMemo(
    () =>
      new THREE.MeshStandardMaterial({ color: "#5f6168", roughness: 0.95, metalness: 0, envMapIntensity: 0.05 }),
    [],
  );
  useEffect(() => () => material.dispose(), [material]);
  const toMoon = useMemo(() => new THREE.Vector3(), []);
  const toCenter = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera }) => {
    if (!moon.current) return;
    const a = control.current.time * 0.22 + 1.2;
    moon.current.position.set(Math.cos(a) * 11.5, Math.sin(a) * 2.6, Math.sin(a) * 11.5);
    moon.current.rotation.y = a;

    // How far the moon is from the hole's center, across the line of sight,
    // in world units at the hole's distance.
    toMoon.copy(moon.current.position).sub(camera.position);
    toCenter.copy(camera.position).negate();
    const centerDistance = toCenter.length();
    const depth = toMoon.dot(toCenter.normalize());
    const behind = depth > centerDistance;
    const offAxis = Math.sqrt(Math.max(toMoon.lengthSq() - depth * depth, 0));
    const apparent = (offAxis * centerDistance) / Math.max(depth, 0.001);
    const opacity = behind ? THREE.MathUtils.smoothstep(apparent, SHADOW_RADIUS * 1.1, DISK_OUTER * 0.9) : 1;
    material.opacity = opacity;
    material.transparent = opacity < 0.999;
    moon.current.visible = opacity > 0.01;
  });
  return (
    <mesh ref={moon} material={material} renderOrder={1}>
      <sphereGeometry args={[0.62, 48, 32]} />
    </mesh>
  );
}

// Turns the camera around the black hole: mouse parallax, and
// drag with inertia. Drag listens on the canvas; the page still scrolls
// vertically on touch (touch-action: pan-y in CSS).
function CameraRig({ control, animate }: { control: MutableRefObject<Control>; animate: boolean }) {
  const { camera, gl, invalidate } = useThree();
  const parallax = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const el = gl.domElement;
    let lastX = 0;
    let lastY = 0;
    let lastT = 0;
    const onDown = (event: PointerEvent) => {
      const c = control.current;
      c.dragging = true;
      c.dragDistance = 0;
      lastX = event.clientX;
      lastY = event.clientY;
      lastT = performance.now();
      el.setPointerCapture(event.pointerId);
      el.dataset.dragging = "true";
    };
    const onMove = (event: PointerEvent) => {
      const c = control.current;
      const rect = el.getBoundingClientRect();
      c.pointer.set(
        THREE.MathUtils.clamp(((event.clientX - rect.left) / rect.width) * 2 - 1, -1, 1),
        THREE.MathUtils.clamp(((event.clientY - rect.top) / rect.height) * 2 - 1, -1, 1),
      );
      if (!c.dragging) {
        if (!animate) invalidate();
        return;
      }
      const dx = event.clientX - lastX;
      const dy = event.clientY - lastY;
      const now = performance.now();
      const dt = Math.max(1, now - lastT) / 1000;
      c.dragDistance += Math.abs(dx) + Math.abs(dy);
      const yawStep = -dx * 0.006;
      const pitchStep = dy * 0.004;
      c.yaw += yawStep;
      c.pitch = THREE.MathUtils.clamp(c.pitch + pitchStep, -0.55, 0.75);
      c.yawVelocity = animate ? yawStep / dt : 0;
      c.pitchVelocity = animate ? pitchStep / dt : 0;
      lastX = event.clientX;
      lastY = event.clientY;
      lastT = now;
      invalidate();
    };
    const onUp = (event: PointerEvent) => {
      control.current.dragging = false;
      if (el.hasPointerCapture(event.pointerId)) el.releasePointerCapture(event.pointerId);
      delete el.dataset.dragging;
    };
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    return () => {
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
    };
  }, [gl, control, animate, invalidate]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const c = control.current;
    if (animate) {
      c.time += delta;
      c.spin += delta * 0.08;
      if (!c.dragging) {
        c.yaw += c.yawVelocity * delta;
        c.pitch = THREE.MathUtils.clamp(c.pitch + c.pitchVelocity * delta, -0.55, 0.75);
        c.yawVelocity = THREE.MathUtils.damp(c.yawVelocity, 0, 2.2, delta);
        c.pitchVelocity = THREE.MathUtils.damp(c.pitchVelocity, 0, 2.2, delta);
        // Ease back to the resting view, facing the hole. Yaw returns to
        // the nearest full turn.
        const home = Math.round(c.yaw / (Math.PI * 2)) * Math.PI * 2;
        c.yaw = THREE.MathUtils.damp(c.yaw, home, 0.6, delta);
        c.pitch = THREE.MathUtils.damp(c.pitch, 0, 0.6, delta);
      }
      c.pulse = Math.max(0, c.pulse - delta * 0.55);
      c.hover = THREE.MathUtils.damp(c.hover, c.hoverTarget, 6, delta);
      parallax.current.x = THREE.MathUtils.damp(parallax.current.x, c.pointer.x, 2, delta);
      parallax.current.y = THREE.MathUtils.damp(parallax.current.y, c.pointer.y, 2, delta);
    } else {
      c.hover = c.hoverTarget;
    }

    const yaw = c.yaw + parallax.current.x * 0.06;
    const pitch = c.pitch - parallax.current.y * 0.04;
    camera.position.set(
      Math.sin(yaw) * Math.cos(pitch) * CAMERA_DISTANCE,
      Math.sin(pitch) * CAMERA_DISTANCE,
      Math.cos(yaw) * Math.cos(pitch) * CAMERA_DISTANCE,
    );
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
  });
  return null;
}

// Steps quality down (resolution, then ray-march steps) on slow GPUs; never
// back up, to avoid flicker.
function AdaptiveQuality({ control }: { control: MutableRefObject<Control> }) {
  const setDpr = useThree((state) => state.setDpr);
  const dpr = useThree((state) => state.viewport.dpr);
  const frames = useRef(0);
  const elapsed = useRef(0);
  const downgrades = useRef(0);
  useFrame((_, delta) => {
    if (downgrades.current >= 3) return;
    frames.current += 1;
    if (frames.current < 30) return;
    elapsed.current += delta;
    if (frames.current < 120) return;
    const average = elapsed.current / 90;
    frames.current = 0;
    elapsed.current = 0;
    if (average > 1 / 45) {
      downgrades.current += 1;
      if (dpr > 0.7) setDpr(Math.max(0.7, dpr * 0.75));
      control.current.steps = Math.max(60, Math.round(control.current.steps * 0.8));
    }
  });
  return null;
}

export default function CosmosScene() {
  const stageRef = useRef<HTMLDivElement>(null);
  const [reducedMotion, setReducedMotion] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [visible, setVisible] = useState(true);
  const [pageVisible, setPageVisible] = useState(() => document.visibilityState === "visible");
  const control = useRef<Control>({
    yaw: 0,
    pitch: 0,
    yawVelocity: 0,
    pitchVelocity: 0,
    dragging: false,
    dragDistance: 0,
    pointer: new THREE.Vector2(),
    hover: 0,
    hoverTarget: 0,
    pulse: 0,
    spin: 0,
    time: 12,
    steps: MAX_STEPS,
  });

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
    const stage = stageRef.current;
    if (!stage) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), {
      rootMargin: "100px",
    });
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  const animate = !reducedMotion;
  const frameloop = !visible || !pageVisible ? "never" : animate ? "always" : "demand";

  return (
    <div ref={stageRef} className="auth-cosmos-stage">
      <Canvas
        className="auth-cosmos-canvas"
        frameloop={frameloop}
        dpr={[1, 1.5]}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance", toneMapping: THREE.NeutralToneMapping }}
        camera={{ fov: 38, near: 0.1, far: 400, position: [0, 4, CAMERA_DISTANCE] }}
        aria-hidden="true"
      >
        <CameraRig control={control} animate={animate} />
        {animate ? <AdaptiveQuality control={control} /> : null}
        <Nebula control={control} />
        <Stars control={control} twinkle={animate} />
        <Galaxy control={control} />
        <Sun />
        <Environment />
        <BlackHole control={control} animate={animate} />
        <ambientLight intensity={0.15} />
        <directionalLight position={SUN_DIR.clone().multiplyScalar(50)} intensity={2.2} color="#FFF1D6" />
        {/* Warm light from the disk, on the moon's near side. */}
        <pointLight position={[0, 0.4, 0]} color="#FFD9A0" intensity={40} decay={2} />
        <Moon control={control} />
      </Canvas>
    </div>
  );
}
