"use client";

// Signup page only: project logos on cubes, orbiting the black hole on
// tilted rings. Decorative (the canvas is hidden from assistive tech and
// nothing here takes focus or the pointer). A cube on the far side of the
// hole is drawn before the hole, so the shadow hides it and the disk glows
// over it; on the near side it is drawn after, in front of everything.

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { sightOfHole } from "./hole";
import type { OrbitLogo } from "./types";

type Orbit = {
  radius: number;
  quaternion: THREE.Quaternion;
  phase: number;
  speed: number;
  spin: THREE.Vector3;
};

const BASE_RADIUS = 7.4;
const RADIUS_STEP = 0.7;
const MAX_RINGS = 4;
// Degrees, relative to the view; the rings cross each other like a gyroscope.
const INCLINATIONS = [14, -19, 8, -12];
const INNER_PERIOD = 64; // seconds for one turn of the innermost ring
const CUBE_SIZE = 0.82;
// Draw order around the black hole quad (renderOrder 0): far-side cubes
// before it, near-side cubes after it. The sky draws at -2 and -1.
const ORDER_BEHIND = -0.5;
const ORDER_FRONT = 1;

// Up to MAX_RINGS projects get a ring each; past that they share rings,
// spaced evenly, moving at the ring's speed so they never catch up.
function buildOrbits(count: number): Orbit[] {
  const rings = Math.min(count, MAX_RINGS);
  return Array.from({ length: count }, (_, i) => {
    const ring = i % rings;
    const slot = Math.floor(i / rings);
    const onRing = Math.floor(count / rings) + (ring < count % rings ? 1 : 0);
    const radius = BASE_RADIUS + ring * RADIUS_STEP;
    const inclination = THREE.MathUtils.degToRad(INCLINATIONS[ring % INCLINATIONS.length]);
    const node = ring * 1.3;
    const quaternion = new THREE.Quaternion().setFromEuler(new THREE.Euler(inclination, node, 0, "YXZ"));
    // Kepler: slower further out.
    const speed = ((2 * Math.PI) / INNER_PERIOD) * Math.pow(BASE_RADIUS / radius, 1.5);
    const spin = new THREE.Vector3(0.12 + (i % 3) * 0.04, 0.18 - (i % 2) * 0.07, 0.05);
    const phase = ring * 2.399963 + (slot * 2 * Math.PI) / onRing;
    return { radius, quaternion, phase, speed, spin };
  });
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

// One texture per project: its logo on a tile in the brand secondary color,
// or its initials when there is no logo (or it fails to load).
function useLogoTextures(logos: OrbitLogo[]) {
  const [textures, setTextures] = useState<(THREE.Texture | null)[]>(() => logos.map(() => null));

  useEffect(() => {
    let cancelled = false;
    const made: THREE.Texture[] = [];

    logos.forEach((project, i) => {
      const size = 256;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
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

      if (project.logo) {
        const image = new Image();
        image.decoding = "async";
        // Logos from another origin must allow it, or the canvas could not
        // become a texture; without it the initials are used.
        image.crossOrigin = "anonymous";
        image.onload = () => {
          ctx.drawImage(image, 0, 0, size, size);
          finish();
        };
        image.onerror = () => {
          drawInitials(ctx, project.name, size);
          finish();
        };
        image.src = project.logo;
      } else {
        drawInitials(ctx, project.name, size);
        finish();
      }
    });

    return () => {
      cancelled = true;
      made.forEach((texture) => texture.dispose());
    };
  }, [logos]);

  return textures;
}

export function OrbitingCubes({ logos, clock }: { logos: OrbitLogo[]; clock: MutableRefObject<{ time: number }> }) {
  const orbits = useMemo(() => buildOrbits(logos.length), [logos.length]);
  const textures = useLogoTextures(logos);
  const geometry = useMemo(() => new RoundedBoxGeometry(CUBE_SIZE, CUBE_SIZE, CUBE_SIZE, 4, 0.1), []);
  const materials = useMemo(
    () =>
      textures.map(
        (texture) =>
          new THREE.MeshPhysicalMaterial({
            // Only set the maps when there is a texture: three.js warns about
            // an undefined map, and cubes without a logo stay plain.
            ...(texture ? { map: texture, emissiveMap: texture } : {}),
            color: texture ? "#ffffff" : "#393E46",
            roughness: 0.42,
            metalness: 0.02,
            clearcoat: 0.6,
            clearcoatRoughness: 0.24,
            envMapIntensity: 0.35,
            emissive: new THREE.Color("#ffffff"),
            emissiveIntensity: 0.14,
            // Drawn in the transparent pass (at full opacity), so the draw
            // order around the black hole quad can be set per frame.
            transparent: true,
          }),
      ),
    [textures],
  );
  useEffect(() => () => materials.forEach((m) => m.dispose()), [materials]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  const meshes = useRef<(THREE.Mesh | null)[]>([]);
  const lastTime = useRef<number | null>(null);

  useFrame(({ camera }) => {
    const time = clock.current.time;
    // Spin follows scene time, so it stops with reduced motion.
    const dt = lastTime.current === null ? 0 : time - lastTime.current;
    lastTime.current = time;
    meshes.current.forEach((mesh, i) => {
      if (!mesh) return;
      const orbit = orbits[i];
      const angle = orbit.phase + time * orbit.speed;
      mesh.position
        .set(Math.cos(angle) * orbit.radius, 0, Math.sin(angle) * orbit.radius)
        .applyQuaternion(orbit.quaternion);
      mesh.rotation.x += orbit.spin.x * dt;
      mesh.rotation.y += orbit.spin.y * dt;
      mesh.rotation.z += orbit.spin.z * dt;
      const { behind } = sightOfHole(mesh.position, camera);
      mesh.renderOrder = behind ? ORDER_BEHIND : ORDER_FRONT;
      // Far side: no depth, so the hole (at the far plane) still draws over it.
      (mesh.material as THREE.Material).depthWrite = !behind;
    });
  });

  return (
    <>
      {orbits.map((_, i) => (
        <mesh
          key={i}
          ref={(mesh) => {
            meshes.current[i] = mesh;
          }}
          geometry={geometry}
          material={materials[i]}
          rotation={[i * 0.7, i * 1.1, i * 0.3]}
          raycast={() => null}
        />
      ))}
    </>
  );
}
