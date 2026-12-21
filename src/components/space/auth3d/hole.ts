// Black hole sizes and a line-of-sight test, shared by the moon and the
// signup page's orbiting cubes. Imports three.js: lazily loaded scene only.

import * as THREE from "three";

// Event horizon radius in world units (the shader works in horizon radii).
// The disk then spans 2.6 to 7.6 units: large and centered at this distance.
export const HOLE_SCALE = 1.05;
// Apparent radius of the shadow, in world units.
export const SHADOW_RADIUS = 2.6 * HOLE_SCALE;
// Outer edge of the disk, in world units (R_OUT in the shader).
export const DISK_OUTER = 7.6 * HOLE_SCALE;

const toObject = new THREE.Vector3();
const toCenter = new THREE.Vector3();

// Where an object sits relative to the hole, seen from the camera: whether
// it is farther away than the hole's center, and how far it is from the
// center across the line of sight, in world units at the hole's distance.
export function sightOfHole(position: THREE.Vector3, camera: THREE.Camera) {
  toObject.copy(position).sub(camera.position);
  toCenter.copy(camera.position).negate();
  const centerDistance = toCenter.length();
  const depth = toObject.dot(toCenter.normalize());
  const behind = depth > centerDistance;
  const offAxis = Math.sqrt(Math.max(toObject.lengthSq() - depth * depth, 0));
  const apparent = (offAxis * centerDistance) / Math.max(depth, 0.001);
  return { behind, apparent };
}
