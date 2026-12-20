// Shared by the lazy 3D scene and its eager wrapper. Kept apart from
// OrbitScene so importing it does not pull three.js into the page bundle.

// Above this many projects on a narrow screen the orbit is "crowded": the
// stage grows taller and names show only for the cube being previewed.
export const CROWDED_COUNT = 8;
