// Shaders for the auth-page space scene. Colors are written in sRGB, in the
// site palette (#222831, #393E46, #FFD369, #EEEEEE) plus a warm ember tone.

const noise3d = /* glsl */ `
  float hash3(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float noise3(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), f.x),
          mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), f.x),
          mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), f.x), f.y),
      f.z);
  }
  float fbm(vec3 p) {
    float sum = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 5; i++) {
      sum += amp * noise3(p);
      p = p * 2.03 + vec3(1.7, 9.2, 3.1);
      amp *= 0.5;
    }
    return sum;
  }
`;

// --- Nebula: a sky-sphere drawn on a full-screen quad. Each pixel looks up
// noise along its view direction, so the clouds stay fixed in space and move
// correctly when the camera turns. Output is premultiplied: transparent where
// the sky is empty, so the page background shows through.
export const nebulaVertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

export const nebulaFragmentShader = /* glsl */ `
  precision highp float;
  uniform mat4 uInvView;
  uniform mat4 uInvProj;
  uniform float uTime;
  varying vec2 vUv;
  ${noise3d}
  void main() {
    vec4 view = uInvProj * vec4(vUv * 2.0 - 1.0, 1.0, 1.0);
    view /= view.w;
    vec3 dir = normalize((uInvView * vec4(view.xyz, 0.0)).xyz);

    vec3 p = dir * 2.4 + vec3(0.0, 0.0, uTime * 0.008);
    vec3 q = vec3(fbm(p), fbm(p + vec3(5.2, 1.3, 2.8)), fbm(p + vec3(2.1, 7.4, 4.3)));
    float n = fbm(p + 1.9 * q);

    // The clouds gather along a tilted band, like a galactic plane.
    float band = exp(-pow(dot(dir, normalize(vec3(0.35, 1.0, 0.15))) * 2.2, 2.0));
    float density = smoothstep(0.38, 0.86, n) * (0.45 + 0.55 * band);
    float glow = pow(smoothstep(0.46, 0.78, n) * (0.35 + 0.65 * band), 1.7);
    float lanes = smoothstep(0.5, 0.74, fbm(p * 1.9 + q * 2.2));

    vec3 deep = vec3(0.22, 0.26, 0.34);
    vec3 haze = vec3(0.42, 0.40, 0.46);
    vec3 ember = vec3(0.86, 0.44, 0.22);
    vec3 gold = vec3(1.0, 0.83, 0.41);

    vec3 color = deep * density * 0.9
      + haze * density * density * 0.5
      + mix(ember, gold, smoothstep(0.4, 0.68, q.x)) * glow * 1.3;
    color *= 1.0 - lanes * 0.55;

    float alpha = clamp(max(color.r, max(color.g, color.b)) * 1.15, 0.0, 1.0);
    gl_FragColor = vec4(color, alpha);
  }
`;

// --- Ringed planet: latitude bands with turbulence, lit by the distant sun,
// with a thin warm rim. uHover brightens the rim.
export const planetVertexShader = /* glsl */ `
  varying vec3 vObjNormal;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;
  void main() {
    vObjNormal = normal;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorldPos = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

export const planetFragmentShader = /* glsl */ `
  precision highp float;
  uniform vec3 uSunDir;
  uniform float uHover;
  uniform float uTime;
  varying vec3 vObjNormal;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;
  ${noise3d}
  void main() {
    vec3 n = normalize(vObjNormal);
    float lat = n.y + 0.08 * fbm(n * 3.0 + vec3(uTime * 0.01, 0.0, 0.0));
    float bands = sin(lat * 26.0) * 0.5 + 0.5;
    float fine = sin(lat * 71.0 + fbm(n * 6.0) * 4.0) * 0.5 + 0.5;

    vec3 cream = vec3(0.93, 0.89, 0.80);
    vec3 gold = vec3(1.0, 0.80, 0.42);
    vec3 umber = vec3(0.55, 0.40, 0.28);
    vec3 albedo = mix(umber, cream, bands);
    albedo = mix(albedo, gold, fine * 0.35);
    albedo *= 0.85 + 0.15 * fbm(n * 9.0);

    vec3 N = normalize(vWorldNormal);
    float diffuse = max(dot(N, uSunDir), 0.0);
    // Soft terminator plus faint light bounced from the ring.
    float light = smoothstep(-0.08, 0.6, dot(N, uSunDir)) * 0.9 + 0.06;

    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    float rim = pow(1.0 - max(dot(N, viewDir), 0.0), 3.0);
    vec3 atmosphere = vec3(1.0, 0.83, 0.41) * rim * (0.25 + 0.75 * diffuse) * (0.55 + uHover * 1.1);

    gl_FragColor = vec4(albedo * light + atmosphere, 1.0);
  }
`;

// --- Planet ring: radial bands and gaps, darkened where the planet blocks
// the sun. uPulse sends a bright wave outward after a click.
export const ringVertexShader = /* glsl */ `
  varying vec2 vLocal;
  varying vec3 vWorldPos;
  void main() {
    vLocal = position.xy;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorldPos = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

export const ringFragmentShader = /* glsl */ `
  precision highp float;
  uniform float uInner;
  uniform float uOuter;
  uniform vec3 uSunDir;
  uniform vec3 uPlanetPos;
  uniform float uPlanetRadius;
  uniform float uPulse;
  varying vec2 vLocal;
  varying vec3 vWorldPos;
  float hash1(float x) { return fract(sin(x * 127.1) * 43758.5453); }
  float noise1(float x) {
    float i = floor(x);
    float f = fract(x);
    return mix(hash1(i), hash1(i + 1.0), f * f * (3.0 - 2.0 * f));
  }
  void main() {
    float r = length(vLocal);
    float t = (r - uInner) / (uOuter - uInner);
    if (t < 0.0 || t > 1.0) discard;

    float bands = noise1(t * 46.0) * 0.6 + noise1(t * 140.0) * 0.4;
    float gap = smoothstep(0.6, 0.64, t) * (1.0 - smoothstep(0.66, 0.7, t));
    float alpha = (0.25 + 0.75 * bands) * (1.0 - gap * 0.92);
    alpha *= smoothstep(0.0, 0.06, t) * (1.0 - smoothstep(0.9, 1.0, t));

    vec3 color = mix(vec3(0.62, 0.52, 0.40), vec3(0.98, 0.90, 0.72), bands);

    // Planet shadow: does the ray from this point to the sun hit the planet?
    vec3 toPlanet = uPlanetPos - vWorldPos;
    float along = dot(toPlanet, uSunDir);
    float miss = length(toPlanet - uSunDir * along);
    float shadow = along > 0.0 ? smoothstep(uPlanetRadius * 0.92, uPlanetRadius * 1.04, miss) : 1.0;
    color *= 0.18 + 0.82 * shadow;

    float wave = uPulse > 0.0 ? exp(-pow((t - (1.0 - uPulse) * 1.2 + 0.1) * 14.0, 2.0)) * uPulse : 0.0;
    color += vec3(1.0, 0.83, 0.41) * wave * 1.4;
    alpha = clamp(alpha * 0.85 + wave * 0.6, 0.0, 1.0);

    gl_FragColor = vec4(color * alpha, alpha);
  }
`;

// --- Points (stars and the distant galaxy): round soft dots with an
// optional twinkle. Additive, so they add light to whatever is behind.
export const pointsVertexShader = /* glsl */ `
  attribute float aSize;
  attribute vec3 aColor;
  attribute float aPhase;
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uTwinkle;
  varying vec3 vColor;
  varying float vFade;
  void main() {
    vColor = aColor;
    vFade = 1.0 - uTwinkle * 0.45 * (0.5 + 0.5 * sin(uTime * (0.6 + aPhase) + aPhase * 40.0));
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * uPixelRatio * (60.0 / -mv.z);
    gl_Position = projectionMatrix * mv;
  }
`;

export const pointsFragmentShader = /* glsl */ `
  precision highp float;
  varying vec3 vColor;
  varying float vFade;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float a = exp(-d * d * 4.0) * (1.0 - smoothstep(0.85, 1.0, d));
    gl_FragColor = vec4(vColor * a * vFade, a * vFade);
  }
`;

// --- Sun: a camera-facing glow with faint diffraction spikes.
export const glowVertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    vec2 scale = vec2(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz));
    mv.xy += position.xy * scale;
    gl_Position = projectionMatrix * mv;
  }
`;

export const glowFragmentShader = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float d = length(p);
    float core = exp(-d * 18.0) * 1.6 + exp(-d * 5.0) * 0.45;
    float spikes = (exp(-abs(p.x) * 90.0) + exp(-abs(p.y) * 90.0)) * exp(-d * 3.0) * 0.5;
    float a = clamp(core + spikes, 0.0, 1.0) * (1.0 - smoothstep(0.8, 1.0, d));
    vec3 color = mix(vec3(1.0, 0.83, 0.41), vec3(1.0, 0.98, 0.92), clamp(core, 0.0, 1.0));
    gl_FragColor = vec4(color * a, a);
  }
`;
