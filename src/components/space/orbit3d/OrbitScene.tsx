"use client";

/* eslint-disable react-hooks/immutability --
   three.js objects (materials, cameras, the scene) and the DOM overlay are
   updated imperatively every frame inside useFrame. That is how React Three
   Fiber is meant to be used and keeps the render loop free of React updates. */

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import Link from "next/link";
import { useI18n } from "@/i18n/client";
import { localizePath } from "@/i18n/config";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { MouseEvent, MutableRefObject, PointerEvent } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { ProjectMark } from "@/components/ui/ProjectMark";
import { StatusBadge } from "@/components/ui/StatusBadge";
import type { OrbitProject } from "../OrbitSystem";
import { buildMarkGeometry, createMarkMaterial } from "../stellarMark3d";
import { CROWDED_COUNT } from "./layout";

// ---------------------------------------------------------------------------
// Orbits: each ring has its own radius, inclination and node, so the cubes
// move on different planes (see MAX_RINGS for how projects share rings).
// Speeds follow Kepler (slower further out).
// Units: the Stellar mark at the center is MARK_HEIGHT tall.

type Orbit = {
  radius: number;
  quaternion: THREE.Quaternion;
  phase: number;
  speed: number;
  spin: THREE.Vector3;
};

const BASE_RADIUS = 10.6;
const RADIUS_STEP = 1.0;
const RADIUS_STEP_COMPACT = 0.6; // narrow screens: tighter orbits, larger mark
const INCLINATIONS = [14, -20, 9, -12, 24, -6, 17]; // degrees
const INNER_PERIOD = 46; // seconds for one turn of the innermost orbit
const CUBE_SIZE = 1.2;
const MARK_HEIGHT = 6.4;
// Radius of the circle that holds the mark (its ring, and most of its bars):
// sizes the HTML link over the center and decides which cubes are behind it.
const CORE_RADIUS = MARK_HEIGHT * 0.56;
// A slight turn at rest shows the mark's depth; it still reads head-on.
const MARK_REST_ROTATION = new THREE.Euler(-0.08, 0.32, 0);
const CAMERA_ELEVATION = THREE.MathUtils.degToRad(7);
// Narrow screens with many projects: look down a little more, so the orbits
// open up vertically instead of stacking cubes on one horizontal band.
const CAMERA_ELEVATION_CROWDED = THREE.MathUtils.degToRad(17);
const CAMERA_FOV = 30;

// Up to MAX_RINGS projects get a ring each. Past that, projects share rings
// (project i rides ring i % rings), spaced evenly around it. Cubes on one ring
// move at the same speed, so they never catch up with each other, and the
// outermost ring stays where it was with a handful of projects. Narrow
// screens use fewer rings so the scene fits at a larger scale.
const MAX_RINGS = 8;
const MAX_RINGS_COMPACT = 6;

function buildOrbits(count: number, compact: boolean): Orbit[] {
  const rings = Math.min(count, compact ? MAX_RINGS_COMPACT : MAX_RINGS);
  return Array.from({ length: count }, (_, i) => {
    const ring = i % rings;
    const slot = Math.floor(i / rings);
    const onRing = Math.floor(count / rings) + (ring < count % rings ? 1 : 0);
    const radius = BASE_RADIUS + ring * (compact ? RADIUS_STEP_COMPACT : RADIUS_STEP);
    const inclination = THREE.MathUtils.degToRad(INCLINATIONS[ring % INCLINATIONS.length]);
    const node = ring * 1.3;
    const quaternion = new THREE.Quaternion().setFromEuler(new THREE.Euler(inclination, node, 0, "YXZ"));
    const speed = ((2 * Math.PI) / INNER_PERIOD) * Math.pow(BASE_RADIUS / radius, 1.5);
    const spin = new THREE.Vector3(0.18 + (i % 3) * 0.06, 0.26 - (i % 2) * 0.1, 0.08);
    const phase = ring * 2.399963 + (slot * 2 * Math.PI) / onRing;
    return { radius, quaternion, phase, speed, spin };
  });
}

function orbitPosition(orbit: Orbit, time: number, target: THREE.Vector3) {
  const angle = orbit.phase + time * orbit.speed;
  return target
    .set(Math.cos(angle) * orbit.radius, 0, Math.sin(angle) * orbit.radius)
    .applyQuaternion(orbit.quaternion);
}

// Warm, soft light behind the mark: a radial falloff in the accent gold,
// creamier toward the middle. Additive; uStrength rises on hover.
const glowVertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const glowFragmentShader = /* glsl */ `
  precision highp float;
  uniform float uStrength;
  varying vec2 vUv;
  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float d = length(p);
    float a = exp(-d * d * 4.5) * (1.0 - smoothstep(0.75, 1.0, d)) * uStrength * 0.42;
    vec3 color = mix(vec3(1.0, 0.83, 0.41), vec3(1.0, 0.91, 0.69), exp(-d * 3.0));
    gl_FragColor = vec4(color, a);
  }
`;

// ---------------------------------------------------------------------------
// Shared motion state, kept in refs so the 60 fps loop never re-renders React.

type Motion = {
  time: number;
  speed: number; // 1 = moving, eases to 0 while a project is previewed
  activeIndex: number;
  coreHover: number;
  coreTarget: number;
  // 0 = clickable, 1 = behind the mark (eased). The cubes themselves are
  // hidden by the depth test; this only fades and disables their links.
  occlusion: number[];
};

type OverlayRefs = {
  links: (HTMLAnchorElement | null)[];
  core: HTMLAnchorElement | null;
  card: HTMLDivElement | null;
  stage: HTMLDivElement | null;
};

// ---------------------------------------------------------------------------

function useLogoTextures(projects: OrbitProject[]) {
  const [textures, setTextures] = useState<(THREE.Texture | null)[]>(() => projects.map(() => null));

  useEffect(() => {
    let cancelled = false;
    const made: THREE.Texture[] = [];

    projects.forEach((project, i) => {
      const size = 256;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      // Tile background in the brand secondary color; logos sit on top.
      ctx.fillStyle = "#393E46";
      ctx.fillRect(0, 0, size, size);

      const finish = () => {
        if (cancelled) return; // unmounted while the logo was loading
        const texture = new THREE.CanvasTexture(canvas);
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = 4;
        made.push(texture);
        setTextures((prev) => {
          const next = [...prev];
          next[i] = texture;
          return next;
        });
      };

      if (project.logo?.src) {
        const image = new Image();
        image.decoding = "async";
        image.onload = () => {
          ctx.drawImage(image, 0, 0, size, size);
          finish();
        };
        image.onerror = () => {
          drawInitials(ctx, project.name, size);
          finish();
        };
        image.src = project.logo.src;
      } else {
        drawInitials(ctx, project.name, size);
        finish();
      }
    });

    return () => {
      cancelled = true;
      made.forEach((texture) => texture.dispose());
    };
  }, [projects]);

  return textures;
}

function drawInitials(ctx: CanvasRenderingContext2D, name: string, size: number) {
  const words = name.split(/\s+/).filter(Boolean);
  const initials =
    words.length > 1 ? (words[0][0] + words[1][0]).toUpperCase() : name.charAt(0).toUpperCase();
  ctx.fillStyle = "#EEEEEE";
  ctx.font = `400 ${Math.round(size * 0.42)}px Georgia, serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(initials, size / 2, size / 2 + size * 0.03);
}

// ---------------------------------------------------------------------------

// The Stellar mark at the center of the orbits: the official outline,
// extruded in the site's off-white. It drifts a little so it feels
// weightless; hovering or focusing the link over it warms it with a gold
// glow. Cubes passing behind it are hidden by the depth test.
function StellarCore({ motion }: { motion: MutableRefObject<Motion> }) {
  const float = useRef<THREE.Group>(null);
  const geometry = useMemo(() => buildMarkGeometry(), []);
  const material = useMemo(() => createMarkMaterial(), []);
  const glowMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: glowVertexShader,
        fragmentShader: glowFragmentShader,
        uniforms: { uStrength: { value: 0 } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
      glowMaterial.dispose();
    },
    [geometry, material, glowMaterial],
  );

  useFrame(() => {
    const m = motion.current;
    material.emissiveIntensity = 0.02 + m.coreHover * 0.3;
    glowMaterial.uniforms.uStrength.value = 0.35 + m.coreHover * 0.65;
    if (float.current) {
      // A slow drift; it stops with the cubes while a project is previewed.
      float.current.position.y = Math.sin(m.time * 0.5) * 0.1;
      float.current.rotation.y = Math.sin(m.time * 0.21) * 0.12;
    }
  });

  return (
    <>
      {/* Soft warm light behind the mark; brighter while it is hovered. */}
      <mesh position={[0, 0, -1.2]} scale={MARK_HEIGHT * 1.05} material={glowMaterial} renderOrder={-1}>
        <planeGeometry args={[2, 2]} />
      </mesh>
      <group ref={float}>
        <mesh geometry={geometry} material={material} scale={MARK_HEIGHT} rotation={MARK_REST_ROTATION} />
      </group>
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

function ProjectCubes({
  orbits,
  textures,
  motion,
}: {
  orbits: Orbit[];
  textures: (THREE.Texture | null)[];
  motion: MutableRefObject<Motion>;
}) {
  const geometry = useMemo(() => new RoundedBoxGeometry(CUBE_SIZE, CUBE_SIZE, CUBE_SIZE, 5, 0.12), []);
  const materials = useMemo(
    () =>
      textures.map(
        (texture) =>
          new THREE.MeshPhysicalMaterial({
            // Only set the maps when there is a texture: three.js warns about
            // an undefined map, and cubes without a logo stay plain.
            ...(texture ? { map: texture, emissiveMap: texture } : {}),
            color: texture ? "#ffffff" : "#393E46",
            roughness: 0.4,
            metalness: 0.02,
            clearcoat: 0.6,
            clearcoatRoughness: 0.22,
            envMapIntensity: 0.3,
            emissive: new THREE.Color("#ffffff"),
            emissiveIntensity: 0.1,
          }),
      ),
    [textures],
  );
  useEffect(() => () => materials.forEach((m) => m.dispose()), [materials]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  const meshes = useRef<(THREE.Mesh | null)[]>([]);
  const position = useMemo(() => new THREE.Vector3(), []);

  // Faint orbit paths, so each cube's plane reads in depth. The previewed
  // cube's path turns gold.
  const orbitLines = useMemo(
    () =>
      orbits.map((orbit) => {
        const points: THREE.Vector3[] = [];
        for (let k = 0; k < 160; k++) {
          const angle = (k / 160) * Math.PI * 2;
          points.push(
            new THREE.Vector3(Math.cos(angle) * orbit.radius, 0, Math.sin(angle) * orbit.radius).applyQuaternion(
              orbit.quaternion,
            ),
          );
        }
        const geometry = new THREE.BufferGeometry().setFromPoints(points);
        const material = new THREE.LineBasicMaterial({
          color: "#EEEEEE",
          transparent: true,
          opacity: 0.05,
          depthWrite: false,
        });
        return new THREE.LineLoop(geometry, material);
      }),
    [orbits],
  );
  useEffect(
    () => () =>
      orbitLines.forEach((line) => {
        line.geometry.dispose();
        (line.material as THREE.Material).dispose();
      }),
    [orbitLines],
  );
  const gold = useMemo(() => new THREE.Color("#FFD369"), []);
  const silver = useMemo(() => new THREE.Color("#EEEEEE"), []);

  useFrame((_, delta) => {
    const m = motion.current;
    const dt = Math.min(delta, 0.05) * m.speed;
    meshes.current.forEach((mesh, i) => {
      if (!mesh) return;
      const orbit = orbits[i];
      orbitPosition(orbit, m.time, position);
      mesh.position.copy(position);
      mesh.rotation.x += orbit.spin.x * dt;
      mesh.rotation.y += orbit.spin.y * dt;
      mesh.rotation.z += orbit.spin.z * dt;
      const active = m.activeIndex === i;
      const targetScale = active ? 1.22 : 1;
      const s = THREE.MathUtils.damp(mesh.scale.x, targetScale, 10, delta);
      mesh.scale.setScalar(s);
      const material = mesh.material as THREE.MeshPhysicalMaterial;

      const lineMaterial = orbitLines[i].material as THREE.LineBasicMaterial;
      lineMaterial.opacity = THREE.MathUtils.damp(lineMaterial.opacity, active ? 0.4 : 0.05, 6, delta);
      lineMaterial.color.lerp(active ? gold : silver, 1 - Math.exp(-6 * delta));
      material.emissiveIntensity = THREE.MathUtils.damp(
        material.emissiveIntensity,
        active ? 0.32 : 0.1,
        10,
        delta,
      );
    });
  });

  return (
    <>
      {orbitLines.map((line, i) => (
        <primitive key={`line-${i}`} object={line} />
      ))}
      {orbits.map((orbit, i) => (
        <mesh
          key={i}
          ref={(mesh) => {
            meshes.current[i] = mesh;
          }}
          geometry={geometry}
          material={materials[i]}
          rotation={[i * 0.7, i * 1.1, i * 0.3]}
        />
      ))}
    </>
  );
}

// Frames the scene for the canvas size: finds the closest camera distance at
// which every point of every orbit (plus the cube and its label) projects
// inside the canvas. Cubes on the near side of an orbit look bigger and land
// further out, so the check uses real projections, not just radii.
type Rig = { distance: number; elevation: number };

function CameraRig({ orbits, rig }: { orbits: Orbit[]; rig: MutableRefObject<Rig> }) {
  const { camera, size } = useThree();
  useLayoutEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    cam.fov = CAMERA_FOV;
    cam.aspect = size.width / Math.max(size.height, 1);

    const samples: THREE.Vector3[] = [];
    orbits.forEach((orbit) => {
      for (let k = 0; k < 64; k++) {
        const angle = (k / 64) * Math.PI * 2;
        samples.push(
          new THREE.Vector3(Math.cos(angle) * orbit.radius, 0, Math.sin(angle) * orbit.radius).applyQuaternion(
            orbit.quaternion,
          ),
        );
      }
    });

    const marginX = CUBE_SIZE * 1.1;
    const probe = new THREE.Vector3();
    const place = (distance: number) => {
      const elevation = rig.current.elevation;
      cam.position.set(0, Math.sin(elevation) * distance, Math.cos(elevation) * distance);
      cam.lookAt(0, 0, 0);
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();
    };
    const fits = (distance: number) => {
      place(distance);
      // Labels sit under the cubes: allow less room at the bottom.
      for (const point of samples) {
        for (const [dx, dy] of [
          [marginX, 0],
          [-marginX, 0],
          [0, CUBE_SIZE * 0.9],
          [0, -CUBE_SIZE * 1.9],
        ]) {
          probe.set(point.x + dx, point.y + dy, point.z).project(cam);
          if (Math.abs(probe.x) > 0.96 || probe.y > 0.96 || probe.y < -0.96) return false;
        }
      }
      return true;
    };

    let low = 14;
    let high = 160;
    for (let i = 0; i < 24; i++) {
      const mid = (low + high) / 2;
      if (fits(mid)) high = mid;
      else low = mid;
    }
    place(high);
    rig.current.distance = high;
  }, [camera, size, orbits, rig]);
  return null;
}

// A very small camera sway that follows the pointer, for depth. The camera
// keeps looking at the Stellar mark, so it stays centered under its link.
function CameraParallax({ rig }: { rig: MutableRefObject<Rig> }) {
  const { camera, gl } = useThree();
  const pointer = useRef({ x: 0, y: 0 });
  const current = useRef({ yaw: 0, pitch: 0 });

  useEffect(() => {
    const onMove = (event: globalThis.PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const rect = gl.domElement.getBoundingClientRect();
      pointer.current.x = THREE.MathUtils.clamp(((event.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
      pointer.current.y = THREE.MathUtils.clamp(((event.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [gl]);

  useFrame((_, delta) => {
    if (!rig.current.distance) return;
    const c = current.current;
    c.yaw = THREE.MathUtils.damp(c.yaw, pointer.current.x * 0.05, 2, delta);
    c.pitch = THREE.MathUtils.damp(c.pitch, -pointer.current.y * 0.025, 2, delta);
    const d = rig.current.distance;
    const elevation = rig.current.elevation + c.pitch;
    camera.position.set(
      Math.sin(c.yaw) * Math.cos(elevation) * d,
      Math.sin(elevation) * d,
      Math.cos(c.yaw) * Math.cos(elevation) * d,
    );
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
  });
  return null;
}

// Moves the HTML links, labels and preview card to follow the cubes.
function OverlaySync({
  orbits,
  motion,
  overlay,
  animate,
}: {
  orbits: Orbit[];
  motion: MutableRefObject<Motion>;
  overlay: MutableRefObject<OverlayRefs>;
  animate: boolean;
}) {
  const { camera, size } = useThree();
  const world = useMemo(() => new THREE.Vector3(), []);
  const projected = useMemo(() => new THREE.Vector3(), []);
  const edge = useMemo(() => new THREE.Vector3(), []);
  const toCamera = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, delta) => {
    const m = motion.current;
    if (animate) {
      const target = m.activeIndex >= 0 ? 0 : 1;
      m.speed = THREE.MathUtils.damp(m.speed, target, 4, delta);
      m.time += Math.min(delta, 0.05) * m.speed;
    }
    // Without animation (reduced motion) the glow switches at once: demand
    // mode renders only a frame or two, too few to ease in.
    m.coreHover = animate ? THREE.MathUtils.damp(m.coreHover, m.coreTarget, 5, delta) : m.coreTarget;

    const cam = camera as THREE.PerspectiveCamera;
    const distanceToCenter = cam.position.length();
    const pxPerUnitAtCenter = size.height / 2 / (Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * distanceToCenter);
    const corePx = CORE_RADIUS * pxPerUnitAtCenter;

    const core = overlay.current.core;
    if (core) {
      const d = Math.round(corePx * 2);
      core.style.width = `${d}px`;
      core.style.height = `${d}px`;
      core.style.setProperty("--core", `${corePx.toFixed(1)}px`);
      core.dataset.compact = corePx < 64 ? "true" : "false";
    }

    orbits.forEach((orbit, i) => {
      const link = overlay.current.links[i];
      if (!link) return;
      orbitPosition(orbit, m.time, world);
      projected.copy(world).project(cam);
      const x = (projected.x * 0.5 + 0.5) * size.width;
      const y = (-projected.y * 0.5 + 0.5) * size.height;

      // On-screen size of the cube.
      edge.copy(cam.up).multiplyScalar(CUBE_SIZE * 0.6).add(world).project(cam);
      const px = Math.abs(((-edge.y * 0.5 + 0.5) * size.height) - y) * 2;
      const hit = Math.max(44, px * 1.35);

      // Behind the mark and over it: the cube is hidden by the mark (depth
      // test), so its link and label fade out and stop taking clicks.
      toCamera.copy(world).sub(cam.position);
      const behind = toCamera.length() > distanceToCenter;
      const fromCenter = Math.hypot(x - size.width / 2, y - size.height / 2);
      const covered = behind && fromCenter < corePx * 0.85;
      m.occlusion[i] = THREE.MathUtils.damp(m.occlusion[i] ?? 0, covered ? 1 : 0, 6, delta);
      const hidden = m.occlusion[i] > 0.6;

      link.style.transform = `translate3d(${(x - hit / 2).toFixed(1)}px, ${(y - hit / 2).toFixed(1)}px, 0)`;
      link.style.width = `${hit.toFixed(0)}px`;
      link.style.height = `${hit.toFixed(0)}px`;
      link.style.zIndex = behind ? "1" : "3";
      link.dataset.hidden = hidden ? "true" : "false";
      link.dataset.behind = behind ? "true" : "false";
      link.style.opacity = (1 - m.occlusion[i]).toFixed(2);
    });

    // Keep the preview card beside its cube.
    const card = overlay.current.card;
    const stage = overlay.current.stage;
    if (card && stage && m.activeIndex >= 0) {
      const link = overlay.current.links[m.activeIndex];
      if (link) {
        const linkRect = { x: 0, y: 0, w: link.offsetWidth };
        const match = /translate3d\(([-\d.]+)px, ([-\d.]+)px/.exec(link.style.transform);
        if (match) {
          linkRect.x = parseFloat(match[1]);
          linkRect.y = parseFloat(match[2]);
        }
        const cx = linkRect.x + linkRect.w / 2;
        const cy = linkRect.y + linkRect.w / 2;
        const gap = linkRect.w / 2 + 12;
        const cw = card.offsetWidth;
        const ch = card.offsetHeight;
        const W = size.width;
        const H = size.height;
        let left: number;
        let top: number;
        if (cx + gap + cw + 8 <= W) {
          left = cx + gap;
          top = cy - ch / 2;
        } else if (cx - gap - cw - 8 >= 0) {
          left = cx - gap - cw;
          top = cy - ch / 2;
        } else {
          left = cx - cw / 2;
          top = cy > H / 2 ? cy - gap - ch : cy + gap;
        }
        left = Math.min(Math.max(left, 8), W - cw - 8);
        top = Math.min(Math.max(top, 8), H - ch - 8);
        card.style.transform = `translate3d(${left.toFixed(1)}px, ${top.toFixed(1)}px, 0)`;
        card.dataset.ready = "true";
      }
    }
  });

  return null;
}

// Watches frame time and steps resolution down on slower GPUs, so motion
// stays smooth. Never steps back up, which would make quality flicker.
function AdaptiveQuality({ minDpr }: { minDpr: number }) {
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
    const average = elapsed.current / (frames.current - 30);
    frames.current = 0;
    elapsed.current = 0;
    if (average > 1 / 45 && dpr > minDpr) {
      downgrades.current += 1;
      setDpr(Math.max(minDpr, dpr * 0.75));
    }
  });
  return null;
}

// In "demand" mode (reduced motion) render again when the preview changes.
function InvalidateOn({ value }: { value: number }) {
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    invalidate();
    const id = window.setTimeout(() => invalidate(), 300);
    return () => window.clearTimeout(id);
  }, [value, invalidate]);
  return null;
}

// ---------------------------------------------------------------------------

type OrbitSceneProps = {
  projects: OrbitProject[];
  centerHref: string;
};

export default function OrbitScene({ projects, centerHref }: OrbitSceneProps) {
  const { lang, dict } = useI18n();
  const [compact] = useState(() => window.innerWidth < 600);
  const orbits = useMemo(() => buildOrbits(projects.length, compact), [projects.length, compact]);

  const textures = useLogoTextures(projects);

  // This component only renders in the browser (loaded with ssr: false).
  const [reducedMotion, setReducedMotion] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [lowPower] = useState(
    () => window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 768,
  );
  const [visible, setVisible] = useState(true);
  const [active, setActive] = useState(-1);
  // Mirrors motion.current.coreTarget so demand mode re-renders on hover/focus.
  const [coreActive, setCoreActive] = useState(0);

  const motion = useRef<Motion>({
    time: 14,
    speed: 1,
    activeIndex: -1,
    coreHover: 0,
    coreTarget: 0,
    occlusion: projects.map(() => 0),
  });
  const overlay = useRef<OverlayRefs>({ links: [], core: null, card: null, stage: null });
  const stageRef = useRef<HTMLDivElement>(null);
  const crowded = compact && projects.length > CROWDED_COUNT;
  const rig = useRef<Rig>({
    distance: 0,
    elevation: crowded ? CAMERA_ELEVATION_CROWDED : CAMERA_ELEVATION,
  });
  const closeTimer = useRef<number | null>(null);
  const pointerType = useRef("mouse");
  const openAtPointerDown = useRef(false);

  useEffect(() => {
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(motionQuery.matches);
    motionQuery.addEventListener("change", update);
    return () => motionQuery.removeEventListener("change", update);
  }, []);

  // Stop rendering when the scene is scrolled out of view.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), {
      rootMargin: "100px",
    });
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    overlay.current.stage = stageRef.current;
  });

  const setCoreTarget = (value: number) => {
    motion.current.coreTarget = value;
    setCoreActive(value);
  };
  const setActiveIndex = (index: number) => {
    motion.current.activeIndex = index;
    setActive(index);
  };
  const cancelClose = () => {
    if (closeTimer.current !== null) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  };
  const close = () => {
    cancelClose();
    setActiveIndex(-1);
  };
  const scheduleClose = () => {
    cancelClose();
    closeTimer.current = window.setTimeout(close, 180);
  };
  const open = (index: number) => {
    cancelClose();
    setActiveIndex(index);
  };

  useEffect(() => {
    if (active < 0) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  useEffect(() => cancelClose, []);

  const onCubeClick = (event: MouseEvent<HTMLAnchorElement>, index: number) => {
    // Touch: the first tap previews, the second opens. Mouse and keyboard
    // open the project straight away.
    if (event.detail !== 0 && pointerType.current !== "mouse" && !openAtPointerDown.current) {
      event.preventDefault();
      open(index);
    }
  };

  const activeProject = active >= 0 ? projects[active] : undefined;
  const frameloop = !visible ? "never" : reducedMotion ? "demand" : "always";

  return (
    <div
      ref={stageRef}
      className="orbit3d-stage"
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <Canvas
        className="orbit3d-canvas"
        frameloop={frameloop}
        dpr={lowPower ? 1 : [1, 1.5]}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
          // Keeps logo colors true; ACES would wash them out.
          toneMapping: THREE.NeutralToneMapping,
        }}
        camera={{ fov: CAMERA_FOV, near: 0.1, far: 300, position: [0, 3, 30] }}
        aria-hidden="true"
        onPointerMissed={() => close()}
      >
        <CameraRig orbits={orbits} rig={rig} />
        {reducedMotion ? null : <CameraParallax rig={rig} />}
        <Environment />
        {reducedMotion ? null : <AdaptiveQuality minDpr={0.6} />}
        <ambientLight intensity={0.25} />
        {/* Warm light from the core onto the cubes, cool fill from above, a
            soft key on the mark's face and a gold rim from behind it. */}
        <pointLight position={[0, 0.4, 0]} color="#FFD9A0" intensity={70} decay={2} />
        <directionalLight position={[-10, 14, 12]} intensity={0.7} color="#EEEEEE" />
        <directionalLight position={[-6, 4, 14]} intensity={1.3} color="#FFF1D6" />
        <directionalLight position={[8, -3, -6]} intensity={1.2} color="#FFD369" />
        <StellarCore motion={motion} />
        <ProjectCubes orbits={orbits} textures={textures} motion={motion} />
        <OverlaySync orbits={orbits} motion={motion} overlay={overlay} animate={!reducedMotion} />
        <InvalidateOn value={active} />
        <InvalidateOn value={coreActive} />
      </Canvas>

      <Link
        href={centerHref}
        className="orbit3d-core"
        aria-label={dict.landing.enterLabel}
        ref={(el) => {
          overlay.current.core = el;
        }}
        onPointerEnter={() => setCoreTarget(1)}
        onPointerLeave={() => setCoreTarget(0)}
        onFocus={() => setCoreTarget(1)}
        onBlur={() => setCoreTarget(0)}
      >
        <span className="orbit3d-pulse" aria-hidden="true" />
        <span className="orbit3d-pulse orbit3d-pulse-late" aria-hidden="true" />
        <span className="orbit3d-enter" aria-hidden="true">
          <span className="orbit3d-enter-word">{dict.landing.enterWord}</span>
          <span className="orbit3d-enter-sub">
            {dict.landing.enterSub} <span className="orbit3d-enter-arrow">→</span>
          </span>
        </span>
      </Link>

      <ul className="orbit3d-links" aria-label={dict.landing.orbitList}>
        {projects.map((project, i) => (
          <li key={project.slug}>
            <Link
              href={localizePath(lang, `/projects/${project.slug}`)}
              className={active === i ? "orbit3d-cube is-active" : "orbit3d-cube"}
              aria-label={project.name}
              aria-describedby={active === i ? "orbit-card" : undefined}
              data-hidden="false"
              ref={(el) => {
                overlay.current.links[i] = el;
              }}
              onPointerDown={(event: PointerEvent) => {
                pointerType.current = event.pointerType;
                openAtPointerDown.current = active === i;
              }}
              onPointerEnter={(event) => {
                pointerType.current = event.pointerType;
                if (event.pointerType === "mouse") open(i);
              }}
              onPointerLeave={(event) => {
                if (event.pointerType === "mouse") scheduleClose();
              }}
              onFocus={() => open(i)}
              onBlur={(event) => {
                if (!overlay.current.card?.contains(event.relatedTarget as Node | null)) close();
              }}
              onClick={(event) => onCubeClick(event, i)}
            >
              <span className="orbit3d-name" aria-hidden="true">
                {project.name}
              </span>
            </Link>
          </li>
        ))}
      </ul>

      {activeProject ? (
        <div
          ref={(el) => {
            overlay.current.card = el;
          }}
          id="orbit-card"
          role="tooltip"
          className="orbit-card orbit3d-card"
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
