"use client";

// The directory hero's center: the 3D Stellar mark from the landing, small,
// turning slowly at the middle of the hero orbits. The gold glow around it is
// CSS on the wrapper (HeroCore), so it shows before and without WebGL too.
// Loaded lazily (next/dynamic, ssr: false): it pulls in three.js.

import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Environment } from "../cosmos3d/sky";
import { useSceneActivity } from "../cosmos3d/rig";
import { buildMarkGeometry, createMarkMaterial } from "../stellarMark3d";

const MARK_HEIGHT = 1;
const REST_ROTATION = new THREE.Euler(-0.08, 0.32, 0);

function Mark({ animate }: { animate: boolean }) {
  const group = useRef<THREE.Group>(null);
  const geometry = useMemo(() => buildMarkGeometry(), []);
  const material = useMemo(() => {
    const m = createMarkMaterial();
    m.emissiveIntensity = 0.12;
    return m;
  }, []);
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  useFrame(({ clock }) => {
    if (!animate || !group.current) return;
    const t = clock.getElapsedTime();
    // A slow sway, not a full spin: the mark keeps reading head-on.
    group.current.rotation.y = Math.sin(t * 0.35) * 0.35;
    group.current.rotation.x = Math.sin(t * 0.23 + 1) * 0.06;
    group.current.position.y = Math.sin(t * 0.5) * 0.03;
  });

  return (
    <group ref={group}>
      <mesh geometry={geometry} material={material} scale={MARK_HEIGHT} rotation={REST_ROTATION} />
    </group>
  );
}

export default function HeroMarkScene() {
  const wrap = useRef<HTMLDivElement>(null);
  const { animate, frameloop } = useSceneActivity(wrap);
  return (
    <div ref={wrap} className="hero-core-canvas" aria-hidden="true">
      <Canvas
        frameloop={frameloop}
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: true, toneMapping: THREE.NeutralToneMapping }}
        camera={{ fov: 30, near: 0.1, far: 20, position: [0, 0, 2.35] }}
        aria-hidden="true"
      >
        <Environment />
        <ambientLight intensity={0.6} />
        <directionalLight position={[-10, 14, 12]} intensity={0.7} color="#EEEEEE" />
        <directionalLight position={[-6, 4, 14]} intensity={2} color="#FFF1D6" />
        <directionalLight position={[8, -3, -6]} intensity={1.2} color="#FFD369" />
        <Mark animate={animate} />
      </Canvas>
    </div>
  );
}
