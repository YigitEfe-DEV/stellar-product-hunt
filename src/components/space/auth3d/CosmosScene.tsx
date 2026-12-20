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
import { MARK_SHAPES } from "./markShape";
import {
  glowFragmentShader,
  glowVertexShader,
  nebulaFragmentShader,
  nebulaVertexShader,
  pointsFragmentShader,
  pointsVertexShader,
} from "./shaders";

// Decorative space scene for the auth pages: a nebula sky, the Stellar mark
// in 3D, a moon, a distant spiral galaxy, a sun and a star field. Drag to
// turn the view (it eases back to face the mark); click the mark to make it
// flash.

const MARK_HEIGHT = 7.4;
// A slight turn at rest shows the mark's depth; it still reads head-on.
const MARK_REST_ROTATION = new THREE.Euler(-0.12, 0.38, 0);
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

// A two-armed spiral galaxy far behind the mark.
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

function buildMarkGeometry() {
  const toPoints = (flat: number[]) => {
    const points: THREE.Vector2[] = [];
    for (let i = 0; i < flat.length; i += 2) points.push(new THREE.Vector2(flat[i], flat[i + 1]));
    return points;
  };
  const shapes = MARK_SHAPES.map(({ outline, holes }) => {
    const shape = new THREE.Shape(toPoints(outline));
    shape.holes = holes.map((hole) => new THREE.Path(toPoints(hole)));
    return shape;
  });
  // Same proportions as the chosen concept: a thin slab with a soft bevel.
  const geometry = new THREE.ExtrudeGeometry(shapes, {
    depth: 0.05,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.0095,
    bevelSegments: 6,
  });
  geometry.center();
  geometry.computeVertexNormals();
  return geometry;
}

// The Stellar mark as a 3D object: the official outline, extruded in the
// site's off-white. Hover warms it; a click makes it flash.
function StellarMark({ control, animate }: { control: MutableRefObject<Control>; animate: boolean }) {
  const canvas = useThree((state) => state.gl.domElement);
  const float = useRef<THREE.Group>(null);
  const geometry = useMemo(() => buildMarkGeometry(), []);
  const material = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#EEEEEE",
        roughness: 0.35,
        metalness: 0.15,
        envMapIntensity: 0.6,
        emissive: "#FFD369",
        emissiveIntensity: 0,
      }),
    [],
  );
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  useFrame(() => {
    const c = control.current;
    material.emissiveIntensity = c.hover * 0.08 + c.pulse * 0.45;
    if (float.current) {
      // A slow drift so the mark feels weightless.
      float.current.position.y = Math.sin(c.time * 0.6) * 0.12;
      float.current.rotation.z = Math.sin(c.time * 0.4) * 0.015;
    }
  });

  const setHover = (value: number) => {
    control.current.hoverTarget = value;
    if (value) canvas.dataset.hover = "true";
    else delete canvas.dataset.hover;
  };

  return (
    <group ref={float}>
      <mesh
        geometry={geometry}
        material={material}
        scale={MARK_HEIGHT}
        rotation={MARK_REST_ROTATION}
        onPointerOver={() => setHover(1)}
        onPointerOut={() => setHover(0)}
        onClick={() => {
          // A click that ended a drag is not a click on the mark. With
          // reduced motion the flash (an animation) is skipped.
          if (!animate || control.current.dragDistance > 6) return;
          control.current.pulse = 1;
        }}
      />
    </group>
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

function Moon({ control }: { control: MutableRefObject<Control> }) {
  const moon = useRef<THREE.Mesh>(null);
  useFrame(() => {
    if (!moon.current) return;
    const a = control.current.time * 0.22 + 1.2;
    moon.current.position.set(Math.cos(a) * 11.5, Math.sin(a) * 2.6, Math.sin(a) * 11.5);
    moon.current.rotation.y = a;
  });
  return (
    <mesh ref={moon}>
      <sphereGeometry args={[0.62, 48, 32]} />
      <meshStandardMaterial color="#5f6168" roughness={0.95} metalness={0} envMapIntensity={0.05} />
    </mesh>
  );
}

// Turns the camera around the mark: mouse parallax, and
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
        // Ease back to the resting view, facing the mark. Yaw returns to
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

// Steps resolution down once on slow GPUs; never back up, to avoid flicker.
function AdaptiveQuality() {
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
    if (average > 1 / 45 && dpr > 0.7) {
      downgrades.current += 1;
      setDpr(Math.max(0.7, dpr * 0.75));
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
        {animate ? <AdaptiveQuality /> : null}
        <Nebula control={control} />
        <Stars control={control} twinkle={animate} />
        <Galaxy control={control} />
        <Sun />
        <Environment />
        <ambientLight intensity={0.15} />
        <directionalLight position={SUN_DIR.clone().multiplyScalar(50)} intensity={2.2} color="#FFF1D6" />
        {/* Warm rim light from behind, as in the chosen concept. */}
        <directionalLight position={[8, -3, -6]} intensity={1.4} color="#FFD369" />
        <StellarMark control={control} animate={animate} />
        <Moon control={control} />
      </Canvas>
    </div>
  );
}
