"use client";

/* eslint-disable react-hooks/immutability --
   three.js materials, the camera and the shared control ref are updated
   imperatively every frame inside useFrame and in pointer handlers. That is
   how React Three Fiber is meant to be used and keeps the render loop free of
   React updates. */

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import * as THREE from "three";
import { blackHoleFragmentShader, blackHoleVertexShader } from "../blackHoleShader";
import { AdaptiveQuality, DragCameraRig, createRigControl, useSceneActivity, type RigControl } from "../cosmos3d/rig";
import { Environment, Galaxy, Nebula, Stars, Sun } from "../cosmos3d/sky";
import { DISK_OUTER, HOLE_SCALE, SHADOW_RADIUS, sightOfHole } from "./hole";
import { OrbitingCubes } from "./OrbitingCubes";
import type { OrbitLogo } from "./types";

// Decorative space scene for the auth pages: a nebula sky, a ray-traced
// black hole with its golden disk, a moon, a distant spiral galaxy, a sun and
// a star field (the sky is shared with the landing page, see cosmos3d). On
// the signup page project cubes orbit the hole too. Drag to turn the view
// (it eases back to face the hole); click the hole to make its disk flash.

// The disk is tipped toward the camera (seen from a little above) and rolled
// slightly, so it reads as a disk at rest instead of a line.
const HOLE_TILT = new THREE.Euler(0.17, 0, -0.16);
// Ray-march steps at full quality (the shader caps them at 180).
const MAX_STEPS = 150;
const SUN_DIR = new THREE.Vector3(-0.62, 0.42, 0.66).normalize();
const SUN_POSITION = SUN_DIR.clone().multiplyScalar(95);
const CAMERA_DISTANCE = 23;

type Control = RigControl & {
  hover: number;
  hoverTarget: number;
  pulse: number;
  spin: number;
  // Ray-march steps for the black hole; lowered by AdaptiveQuality.
  steps: number;
};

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
  useFrame(({ camera }) => {
    if (!moon.current) return;
    const a = control.current.time * 0.22 + 1.2;
    moon.current.position.set(Math.cos(a) * 11.5, Math.sin(a) * 2.6, Math.sin(a) * 11.5);
    moon.current.rotation.y = a;

    // How far the moon is from the hole's center, across the line of sight,
    // in world units at the hole's distance.
    const { behind, apparent } = sightOfHole(moon.current.position, camera);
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

// Hover and the click flash ease in and out; the disk turns slowly.
function HoleMotion({ control, animate }: { control: MutableRefObject<Control>; animate: boolean }) {
  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const c = control.current;
    if (animate) {
      c.spin += delta * 0.08;
      c.pulse = Math.max(0, c.pulse - delta * 0.55);
      c.hover = THREE.MathUtils.damp(c.hover, c.hoverTarget, 6, delta);
    } else {
      c.hover = c.hoverTarget;
    }
  });
  return null;
}

type CosmosSceneProps = {
  // Signup page only: projects whose logos orbit the hole on cubes.
  orbit?: OrbitLogo[];
};

export default function CosmosScene({ orbit }: CosmosSceneProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const { animate, frameloop } = useSceneActivity(stageRef);
  const control = useRef<Control>({
    ...createRigControl(12),
    hover: 0,
    hoverTarget: 0,
    pulse: 0,
    spin: 0,
    steps: MAX_STEPS,
  });
  const distance = useRef(CAMERA_DISTANCE);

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
        <DragCameraRig control={control} animate={animate} distance={distance} />
        <HoleMotion control={control} animate={animate} />
        {animate ? (
          <AdaptiveQuality
            minDpr={0.7}
            onDowngrade={() => {
              control.current.steps = Math.max(60, Math.round(control.current.steps * 0.8));
            }}
          />
        ) : null}
        <Nebula clock={control} />
        <Stars clock={control} twinkle={animate} />
        <Galaxy clock={control} />
        <Sun position={SUN_POSITION} />
        <Environment />
        <BlackHole control={control} animate={animate} />
        <ambientLight intensity={0.15} />
        <directionalLight position={SUN_DIR.clone().multiplyScalar(50)} intensity={2.2} color="#FFF1D6" />
        {/* Warm light from the disk, on the moon's near side. */}
        <pointLight position={[0, 0.4, 0]} color="#FFD9A0" intensity={40} decay={2} />
        <Moon control={control} />
        {orbit?.length ? <OrbitingCubes logos={orbit} clock={control} /> : null}
      </Canvas>
    </div>
  );
}
