"use client";

/* eslint-disable react-hooks/immutability --
   three.js materials are updated imperatively every frame inside useFrame.
   That is how React Three Fiber is meant to be used and keeps the render loop
   free of React updates. */

// The space sky shared by the auth pages' black hole scene and the landing
// universe around the Stellar mark: a nebula, a star field, a distant spiral
// galaxy, a sun glow and a soft environment for reflections. Imports
// three.js: only the lazily loaded scenes (next/dynamic, ssr: false) may
// import this module.

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  glowFragmentShader,
  glowVertexShader,
  nebulaFragmentShader,
  nebulaVertexShader,
  pointsFragmentShader,
  pointsVertexShader,
} from "./shaders";

// Scene time in seconds; it only advances while motion is allowed.
export type SkyClock = MutableRefObject<{ time: number }>;

// Deterministic random numbers, so the sky is the same on every visit.
export function seeded(seed: number) {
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

// strength: overall opacity of the clouds (1 = full).
export function Nebula({ clock, strength = 1 }: { clock: SkyClock; strength?: number }) {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: nebulaVertexShader,
        fragmentShader: nebulaFragmentShader,
        uniforms: {
          uInvView: { value: new THREE.Matrix4() },
          uInvProj: { value: new THREE.Matrix4() },
          uTime: { value: 0 },
          uStrength: { value: strength },
        },
        depthWrite: false,
        transparent: true,
        premultipliedAlpha: true,
      }),
    [strength],
  );
  useEffect(() => () => material.dispose(), [material]);
  useFrame(({ camera }) => {
    material.uniforms.uInvView.value.copy(camera.matrixWorld);
    material.uniforms.uInvProj.value.copy(camera.projectionMatrixInverse);
    material.uniforms.uTime.value = clock.current.time;
  });
  return (
    <mesh renderOrder={-2} frustumCulled={false} material={material}>
      <planeGeometry args={[2, 2]} />
    </mesh>
  );
}

// Stars on a sphere around the scene. Fewer on small screens.
export function Stars({ clock, twinkle, count = 1400 }: { clock: SkyClock; twinkle: boolean; count?: number }) {
  const material = usePointsMaterial(twinkle ? 1 : 0);
  const geometry = useMemo(() => {
    const random = seeded(7);
    const positions: number[] = [];
    const colors: number[] = [];
    const sizes: number[] = [];
    const phases: number[] = [];
    for (let i = 0; i < count; i++) {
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
  }, [count]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useFrame(() => {
    material.uniforms.uTime.value = clock.current.time;
  });
  return <points geometry={geometry} material={material} renderOrder={-1} frustumCulled={false} />;
}

type GalaxyProps = {
  clock: SkyClock;
  count?: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
};

// A two-armed spiral galaxy far in the background.
export function Galaxy({
  clock,
  count = 5200,
  position = [-30, 11, -80],
  rotation = [0.9, 0.3, -0.4],
  scale = 1.7,
}: GalaxyProps) {
  const material = usePointsMaterial(0);
  const group = useRef<THREE.Group>(null);
  const geometry = useMemo(() => {
    const random = seeded(23);
    const positions: number[] = [];
    const colors: number[] = [];
    const sizes: number[] = [];
    const phases: number[] = [];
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
  }, [count]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useFrame(() => {
    if (group.current) group.current.rotation.y = clock.current.time * 0.015;
  });
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <group ref={group}>
        <points geometry={geometry} material={material} renderOrder={-1} frustumCulled={false} />
      </group>
    </group>
  );
}

// A distant sun: a camera-facing glow with faint diffraction spikes.
export function Sun({ position, scale = 16 }: { position: THREE.Vector3 | [number, number, number]; scale?: number }) {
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
  return (
    <mesh position={position} scale={scale} material={material} renderOrder={-1} frustumCulled={false}>
      <planeGeometry args={[2, 2]} />
    </mesh>
  );
}

// A soft studio environment for reflections on the solid objects.
export function Environment() {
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
