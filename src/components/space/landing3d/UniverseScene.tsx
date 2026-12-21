"use client";

/* eslint-disable react-hooks/immutability --
   three.js objects (materials, the camera) and the HTML link over the mark
   are updated imperatively every frame inside useFrame. That is how React
   Three Fiber is meant to be used and keeps the render loop free of React
   updates. */

// The landing universe: the 3D Stellar mark floats at the center of a space
// sky (nebula, stars, a spiral galaxy and a sun glow, shared with the auth
// pages). Drag turns the view a little (it eases back to face the mark) and
// the camera sways with the pointer. The canvas fills the whole landing
// section, behind the intro; the mark is centered on the stage under it,
// where the HTML link to the directory sits (UniverseHero).

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type MutableRefObject, type RefObject } from "react";
import * as THREE from "three";
import {
  AdaptiveQuality,
  DRAG_CLICK_THRESHOLD,
  DragCameraRig,
  createRigControl,
  useSceneActivity,
  type RigControl,
} from "../cosmos3d/rig";
import { Environment, Galaxy, Nebula, Stars, Sun } from "../cosmos3d/sky";
import { buildMarkGeometry, createMarkMaterial } from "../stellarMark3d";
import { MARK_ASPECT } from "../stellarMarkShape";

// Units: the Stellar mark is MARK_HEIGHT tall.
const MARK_HEIGHT = 6.4;
// Radius of the circle that holds the mark (its ring, and most of its bars):
// sizes the HTML link over the center.
const CORE_RADIUS = MARK_HEIGHT * 0.56;
// A slight turn at rest shows the mark's depth; it still reads head-on.
const MARK_REST_ROTATION = new THREE.Euler(-0.08, 0.32, 0);
const CAMERA_DISTANCE = 28;
const CAMERA_ELEVATION = THREE.MathUtils.degToRad(6);
// The mark's on-screen height as a share of the stage (height, and width
// for its width), whichever is smaller. The camera's field of view is set
// from this, so the sky widens on tall narrow screens.
const MARK_SHARE_HEIGHT = 0.44;
const MARK_SHARE_WIDTH = 0.6;

type Control = RigControl & {
  coreHover: number;
  coreTarget: number;
};

// Warm, soft light behind the mark: a radial falloff in the accent gold,
// creamier toward the middle, always facing the camera. Additive; uStrength
// rises on hover.
const glowVertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    vec2 scale = vec2(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz));
    mv.xy += position.xy * scale;
    gl_Position = projectionMatrix * mv;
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

// The Stellar mark: the official outline, extruded in the site's off-white.
// It floats slowly so it feels weightless; hovering or focusing the link
// over it warms it with a gold glow.
function StellarCore({ control }: { control: MutableRefObject<Control> }) {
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
    const c = control.current;
    material.emissiveIntensity = 0.02 + c.coreHover * 0.3;
    glowMaterial.uniforms.uStrength.value = 0.35 + c.coreHover * 0.65;
    if (float.current) {
      float.current.position.y = Math.sin(c.time * 0.5) * 0.16;
      float.current.rotation.y = Math.sin(c.time * 0.21) * 0.12;
      float.current.rotation.x = Math.sin(c.time * 0.17 + 1) * 0.04;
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

// Frames the scene: the canvas covers the whole landing section, and the
// projection is shifted so the mark (at the origin) lands on the center of
// the stage under the intro, sized to fit it.
function Framing({ stage }: { stage: RefObject<HTMLElement | null> }) {
  const { camera, gl, size, invalidate } = useThree();
  useLayoutEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const el = stage.current;
    if (!el) return;
    const measure = () => {
      const canvasRect = gl.domElement.getBoundingClientRect();
      const stageRect = el.getBoundingClientRect();
      const width = canvasRect.width || size.width;
      const height = canvasRect.height || size.height;
      if (!width || !height || !stageRect.height) return;
      const cx = stageRect.left + stageRect.width / 2 - canvasRect.left;
      const cy = stageRect.top + stageRect.height / 2 - canvasRect.top;
      const markPx = Math.min(stageRect.height * MARK_SHARE_HEIGHT, (stageRect.width * MARK_SHARE_WIDTH) / MARK_ASPECT);
      const tanHalf = (MARK_HEIGHT * height) / (2 * CAMERA_DISTANCE * markPx);
      cam.fov = THREE.MathUtils.radToDeg(2 * Math.atan(tanHalf));
      cam.aspect = width / height;
      cam.setViewOffset(width, height, width / 2 - cx, height / 2 - cy, width, height);
      cam.updateProjectionMatrix();
      invalidate();
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    observer.observe(gl.domElement);
    return () => observer.disconnect();
  }, [camera, gl, size, stage, invalidate]);
  return null;
}

// Eases the hover glow and keeps the HTML link the size of the mark.
function CoreSync({
  control,
  core,
  animate,
}: {
  control: MutableRefObject<Control>;
  core: RefObject<HTMLAnchorElement | null>;
  animate: boolean;
}) {
  const { camera, size } = useThree();
  useFrame((_, delta) => {
    const c = control.current;
    // Without animation (reduced motion) the glow switches at once: demand
    // mode renders only a frame or two, too few to ease in.
    c.coreHover = animate ? THREE.MathUtils.damp(c.coreHover, c.coreTarget, 5, delta) : c.coreTarget;

    const link = core.current;
    if (!link) return;
    const cam = camera as THREE.PerspectiveCamera;
    const fullHeight = cam.view?.fullHeight ?? size.height;
    const pxPerUnit = fullHeight / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * cam.position.length());
    const corePx = CORE_RADIUS * pxPerUnit;
    const d = Math.round(corePx * 2);
    link.style.width = `${d}px`;
    link.style.height = `${d}px`;
    link.style.setProperty("--core", `${corePx.toFixed(1)}px`);
    link.dataset.compact = corePx < 64 ? "true" : "false";
  });
  return null;
}

// In "demand" mode (reduced motion) render again when the glow changes.
function InvalidateOn({ value }: { value: number }) {
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    invalidate();
    const id = window.setTimeout(() => invalidate(), 300);
    return () => window.clearTimeout(id);
  }, [value, invalidate]);
  return null;
}

type UniverseSceneProps = {
  // The stage under the intro: the mark is centered on it and it takes the
  // drag.
  stage: RefObject<HTMLDivElement | null>;
  // The link to the directory over the mark; sized here every frame.
  core: RefObject<HTMLAnchorElement | null>;
  // Whether that link is hovered or focused.
  coreActive: boolean;
};

export default function UniverseScene({ stage, core, coreActive }: UniverseSceneProps) {
  const skyRef = useRef<HTMLDivElement>(null);
  const { animate, frameloop } = useSceneActivity(skyRef);
  // This component only renders in the browser (loaded with ssr: false).
  // Phones and small screens get a lighter sky: lower resolution, fewer
  // points. On narrow screens the galaxy and the sun move in around the
  // mark, clear of the intro.
  const [lowPower] = useState(() => window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 768);
  const [narrow] = useState(() => window.innerWidth < 640);
  const control = useRef<Control>({ ...createRigControl(14), coreHover: 0, coreTarget: 0 });
  const distance = useRef(CAMERA_DISTANCE);

  useEffect(() => {
    control.current.coreTarget = coreActive ? 1 : 0;
  }, [coreActive]);

  // A press that turned the view is not a click on the mark: the click that
  // ends a drag is stopped before the link sees it. Keyboard clicks (detail
  // 0) always go through.
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const onClick = (event: MouseEvent) => {
      const c = control.current;
      if (event.detail > 0 && c.dragDistance > DRAG_CLICK_THRESHOLD) {
        event.preventDefault();
        event.stopPropagation();
      }
      c.dragDistance = 0;
    };
    el.addEventListener("click", onClick, true);
    return () => el.removeEventListener("click", onClick, true);
  }, [stage]);

  return (
    <div ref={skyRef} className="universe-sky" aria-hidden="true">
      <Canvas
        className="universe-canvas"
        frameloop={frameloop}
        dpr={lowPower ? 1 : [1, 1.5]}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance", toneMapping: THREE.NeutralToneMapping }}
        camera={{ fov: 34, near: 0.1, far: 400, position: [0, 3, CAMERA_DISTANCE] }}
        aria-hidden="true"
      >
        <Framing stage={stage} />
        <DragCameraRig
          control={control}
          animate={animate}
          distance={distance}
          target={stage}
          yawLimit={0.55}
          pitchRange={[-0.35, 0.45]}
          elevation={CAMERA_ELEVATION}
          windowParallax
        />
        <CoreSync control={control} core={core} animate={animate} />
        {animate ? <AdaptiveQuality minDpr={0.6} /> : null}
        {/* The sky fills the whole section here: softer clouds keep the intro
            and the mark in front. */}
        <Nebula clock={control} strength={0.72} />
        <Stars clock={control} twinkle={animate} count={lowPower ? 700 : 1400} />
        <Galaxy
          clock={control}
          count={lowPower ? 2600 : 5200}
          position={narrow ? [-13, -40, -80] : [-34, 12, -80]}
          scale={narrow ? 1.2 : 1.7}
        />
        <Sun position={narrow ? [17, 17, -78] : [40, 16, -76]} scale={narrow ? 11 : 15} />
        <Environment />
        <ambientLight intensity={0.25} />
        {/* Cool fill from above, a soft key on the mark's face and a gold
            rim from behind it, on the sun's side. */}
        <directionalLight position={[-10, 14, 12]} intensity={0.7} color="#EEEEEE" />
        <directionalLight position={[-6, 4, 14]} intensity={1.3} color="#FFF1D6" />
        <directionalLight position={[8, -3, -6]} intensity={1.2} color="#FFD369" />
        <StellarCore control={control} />
        <InvalidateOn value={coreActive ? 1 : 0} />
      </Canvas>
    </div>
  );
}
