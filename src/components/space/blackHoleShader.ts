// Ray-traced Schwarzschild black hole at the world origin, drawn on a
// full-screen quad (the auth pages' space scene uses it). Each pixel's ray
// starts at the real camera and is bent by the hole's gravity (geodesic
// approximation a = -1.5 h² x / r⁵, units where the event horizon radius is
// 1; uScale is that radius in world units, and uHoleRot turns world space into
// the hole's frame, whose disk lies in its y = 0 plane). Where a ray crosses the disk plane inside
// the disk, the disk is sampled; rays that fall in are black; rays that
// escape show a lensed star field. Because light bends, the far side of the
// disk appears as the arch above and below the shadow, and a thin photon ring
// forms at its edge.
//
// Colors are written in sRGB and tone-mapped here. The output is
// premultiplied: transparent where nothing is drawn, so the page background
// (or a sky drawn before it) shows through and the scene blends into the site.
// uHover lifts the photon ring and glow, uFlash briefly brightens the disk,
// uStars and uHalo set the strength of the lensed star field and of the dark
// halo around the shadow (1 = full).
//
// The quad sits just in front of the far plane, so with depth testing on,
// solid objects in front of the hole stay visible.

export const blackHoleVertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.9999, 1.0);
  }
`;

export const blackHoleFragmentShader = /* glsl */ `
  precision highp float;

  uniform vec3 uCamPos;
  uniform mat4 uInvView;
  uniform mat4 uInvProj;
  uniform float uTime;
  uniform float uHover;
  uniform float uFlash;
  uniform float uScale;
  uniform mat3 uHoleRot;
  uniform float uStars;
  uniform float uHalo;
  uniform int uSteps;

  varying vec2 vUv;

  const float R_IN = 2.6;   // inner disk edge (just outside the photon orbit)
  const float R_OUT = 7.6;  // outer disk edge
  const int MAX_STEPS = 180;

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }
  float hash13(vec3 p3) {
    p3 = fract(p3 * 0.1031);
    p3 += dot(p3, p3.zyx + 31.32);
    return fract((p3.x + p3.y) * p3.z);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x),
      mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }
  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = p * 2.03 + vec2(1.7, 9.2);
      a *= 0.5;
    }
    return v;
  }

  // Disk color from hot inner edge to cooler outer gas.
  vec3 diskPalette(float t) {
    vec3 inner = vec3(1.0, 0.95, 0.84);
    vec3 mid = vec3(1.0, 0.78, 0.36);
    vec3 outer = vec3(0.70, 0.36, 0.10);
    return t < 0.3 ? mix(inner, mid, t / 0.3) : mix(mid, outer, (t - 0.3) / 0.7);
  }

  vec4 diskSample(vec3 hit, vec3 rayDir) {
    float r = length(hit.xz);
    if (r < R_IN || r > R_OUT) return vec4(0.0);
    float t = (r - R_IN) / (R_OUT - R_IN);

    // Differential (Keplerian) rotation: inner gas turns faster.
    float angle = -uTime * 1.6 * pow(r, -1.5);
    float c = cos(angle);
    float s = sin(angle);
    vec2 p = mat2(c, -s, s, c) * hit.xz;

    float n = fbm(p * 1.25);
    float fine = fbm(p * 4.0 + 3.1);
    float rings = 0.5 + 0.5 * sin(r * 9.0 + n * 7.0);
    float density = (0.3 + 0.7 * n) * (0.55 + 0.45 * rings) * (0.8 + 0.4 * fine);

    float edge = smoothstep(R_IN, R_IN + 0.25, r) * (1.0 - smoothstep(R_OUT * 0.55, R_OUT, r));

    // Relativistic beaming: the side turning toward the camera is brighter
    // and whiter, the receding side dimmer and redder.
    vec3 velocity = normalize(vec3(-hit.z, 0.0, hit.x));
    float beta = 0.62 * sqrt(1.0 / r);
    float cosTheta = dot(velocity, -rayDir);
    float doppler = sqrt(1.0 - beta * beta) / (1.0 - beta * cosTheta);
    float boost = clamp(pow(doppler, 3.0), 0.25, 4.0);

    vec3 col = diskPalette(t);
    col = mix(col * vec3(1.0, 0.72, 0.48), col + vec3(0.05, 0.05, 0.08), smoothstep(0.7, 1.5, doppler));
    float brightness = (pow(1.0 - t, 1.7) * 2.4 + 0.12) * boost * (0.7 + 0.6 * density) * (1.0 + 1.4 * uFlash);
    // Hot, sharp inner rim where the gas plunges toward the hole.
    brightness += (1.0 - smoothstep(R_IN, R_IN + 0.6, r)) * 1.4 * boost;

    float alpha = clamp(density * edge * 1.7, 0.0, 0.97);
    return vec4(col * brightness, alpha);
  }

  vec3 starField(vec3 dir) {
    vec3 p = dir * 230.0;
    vec3 cell = floor(p);
    float h = hash13(cell);
    if (h < 0.9967) return vec3(0.0);
    float d = length(fract(p) - 0.5);
    float s = (1.0 - smoothstep(0.0, 0.42, d)) * (h - 0.9967) / 0.0033;
    vec3 tint = mix(vec3(0.93, 0.93, 0.96), vec3(1.0, 0.86, 0.6), step(0.9993, h));
    return tint * s * 1.6;
  }

  void main() {
    vec2 ndc = vUv * 2.0 - 1.0;
    vec4 view = uInvProj * vec4(ndc, 1.0, 1.0);
    view /= view.w;
    vec3 dir = normalize(uHoleRot * (uInvView * vec4(view.xyz, 0.0)).xyz);

    vec3 pos = uHoleRot * (uCamPos / uScale);
    vec3 vel = dir;
    vec3 hv = cross(pos, vel);
    float h2 = dot(hv, hv);
    float impact = sqrt(h2);

    vec3 col = vec3(0.0);
    float alpha = 0.0;
    float haze = 0.0;
    float ring = 0.0;
    bool captured = false;

    // Rays that pass far from the hole are barely bent: skip the march.
    bool farRay = impact > R_OUT * 2.2;

    if (!farRay) {
      for (int i = 0; i < MAX_STEPS; i++) {
        if (i >= uSteps) break;
        float r2 = dot(pos, pos);
        float r = sqrt(r2);
        float dt = clamp(0.1 * r, 0.025, 1.4);

        vec3 acc = -1.5 * h2 * pos / (r2 * r2 * r);
        vec3 prev = pos;
        vel += acc * dt;
        pos += vel * dt;

        if (prev.y * pos.y < 0.0) {
          vec3 hit = mix(prev, pos, prev.y / (prev.y - pos.y));
          vec4 d = diskSample(hit, normalize(vel));
          col += (1.0 - alpha) * d.rgb * d.a;
          alpha += (1.0 - alpha) * d.a;
        }

        // Light that grazes the photon sphere (r = 1.5) circles the hole
        // before escaping: a thin, bright ring at the shadow's edge.
        ring += dt * exp(-pow((r - 1.5) / 0.09, 2.0));

        // Thin glowing gas around the disk plane.
        float rr = length(pos.xz);
        haze += dt * exp(-abs(pos.y) * 1.8) * (1.0 - smoothstep(R_IN, R_OUT + 4.0, rr)) * smoothstep(R_IN * 0.85, R_IN * 1.3, rr);

        if (r < 1.0) { captured = true; break; }
        if (r > 40.0 && dot(pos, vel) > 0.0) break;
        if (alpha > 0.985) break;
      }
      if (!captured && length(pos) < 2.0) captured = true;
    }

    if (captured) {
      alpha = 1.0;
    } else {
      // Deep space around the hole fades into the page background.
      float halo = 0.9 * uHalo * exp(-max(impact - 2.6, 0.0) / 3.2);
      vec3 stars = starField(normalize(vel)) * uStars;
      float starAlpha = clamp(max(stars.r, stars.g), 0.0, 1.0);
      col += (1.0 - alpha) * stars;
      alpha += (1.0 - alpha) * max(halo, starAlpha);
    }

    vec3 ringColor = vec3(1.0, 0.9, 0.72);
    // Only light that escapes forms the ring; rays that fall in stay black,
    // apart from a hairline at the very edge of the shadow.
    float ringMask = captured ? smoothstep(2.48, 2.6, impact) : 1.0;
    float ringAmount = clamp(ring * 0.55 * (1.0 + 0.6 * uHover + 0.8 * uFlash), 0.0, 1.5) * ringMask;
    col += ringColor * ringAmount;

    vec3 hazeColor = vec3(1.0, 0.68, 0.3);
    float hazeAmount = clamp(haze * 0.045 * (1.0 + 0.4 * uHover), 0.0, 1.0);
    col += hazeColor * hazeAmount;
    alpha = max(alpha, hazeAmount * 0.8);

    float exposure = 1.25 * (1.0 + 0.22 * uHover + 0.3 * uFlash);
    col = 1.0 - exp(-col * exposure);

    // Fade out toward the canvas edges so the scene has no visible border.
    float fade = smoothstep(0.0, 0.14, vUv.x) * (1.0 - smoothstep(0.86, 1.0, vUv.x))
               * smoothstep(0.0, 0.16, vUv.y) * (1.0 - smoothstep(0.84, 1.0, vUv.y));
    gl_FragColor = vec4(col, alpha) * fade;
  }
`;
