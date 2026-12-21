// The Stellar mark as 3D geometry: the official outline (stellarMarkShape.ts),
// extruded into a thin slab with a soft bevel. Imports three.js and the 20 KB
// outline, so only the lazily loaded scenes (next/dynamic, ssr: false) may
// import this module; never an eagerly loaded component.

import * as THREE from "three";
import { MARK_SHAPES } from "./stellarMarkShape";

// Geometry is centered on the origin, 1 unit tall (scale it to size).
export function buildMarkGeometry() {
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

// The site's off-white, with a gold emissive that hover or a click can raise
// (emissiveIntensity starts at 0).
export function createMarkMaterial() {
  return new THREE.MeshStandardMaterial({
    color: "#EEEEEE",
    roughness: 0.35,
    metalness: 0.15,
    envMapIntensity: 0.6,
    emissive: "#FFD369",
    emissiveIntensity: 0,
  });
}
