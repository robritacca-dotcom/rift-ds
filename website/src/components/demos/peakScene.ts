/**
 * EXPERIMENT: a scene of the site's own, handed to ShaderScene's `scene` prop
 * as the `new-background` skill's prototype step has it, before it is a
 * library scene.
 *
 * The peak: a snow pyramid at the head of a valley by night, seen between two
 * walls of rock. The sky is full of stars, with a band of dust across it and
 * a cold glow along the horizon; the moon lights the snow from the left and
 * leaves the other face in shade, both soft; the land is layers in the haze,
 * each darker than the one behind, with mist lying in the valley; thin cloud drifts behind the summit
 * and a town's lamps burn on the valley floor. A night scene like the others:
 * it adds light over a dark ground, and the near wall is the ground itself,
 * so its foot melts into the page.
 *
 * It reads the whole ambient set and casts it by temperature, as the tide
 * does: the coolest tone is the sky, the snow's shade and the rock, the
 * warmest the town.
 */
import type { ShaderSceneSource } from "rift-ds/components/ShaderScene/ShaderScene";

export const PEAK_SCENE: ShaderSceneSource = {
  colours: ["--color-ambient-1", "--color-ambient-2", "--color-ambient-3", "--color-ambient-4", "--color-ambient-5", "--color-ambient-6"],
  mode: "dark",
  /* Stars and lamps are points, finer than soft light. */
  pixelRatio: 2,
  params: [
    { key: "horizon", label: "Horizon", min: 0.1, max: 0.8, step: 0.01, default: 0.42 },
    { key: "peakX", label: "Peak position", min: -1, max: 1, step: 0.01, default: 0.02 },
    { key: "peakY", label: "Peak height", min: 0.3, max: 0.95, step: 0.01, default: 0.7 },
    { key: "peakW", label: "Peak width", min: 0.4, max: 2, step: 0.01, default: 1 },
    { key: "walls", label: "Valley walls", min: 0, max: 1.6, step: 0.01, default: 1 },
    { key: "glow", label: "Sky glow", min: 0, max: 2, step: 0.01, default: 1 },
    { key: "haze", label: "Haze", min: 0, max: 2, step: 0.01, default: 1 },
    { key: "moon", label: "Moonlight", min: 0, max: 2, step: 0.01, default: 1 },
    { key: "stars", label: "Stars", min: 0, max: 2, step: 0.01, default: 1 },
    { key: "cloud", label: "Cloud", min: 0, max: 1.5, step: 0.01, default: 0.7 },
    { key: "town", label: "Town lights", min: 0, max: 2, step: 0.01, default: 1 },
    { key: "drift", label: "Drift", min: 0, max: 3, step: 0.05, default: 1 },
  ],
  glsl: /* glsl */ `
vec3 pkBlue;
vec3 pkSlate;
vec3 pkWarm;
vec3 pkGold;

float pkLum(vec3 c) {
  return dot(c, vec3(0.2126, 0.7152, 0.0722));
}

/* A theme's ambient tone at full brightness, so it reads as a hue. */
vec3 pkHue(vec3 c) {
  float hi = max(c.r, max(c.g, c.b));
  float chroma = (hi - min(c.r, min(c.g, c.b))) / max(hi, 1e-3);
  return mix(c, c / max(hi, 1e-3), smoothstep(0.04, 0.2, chroma));
}

/* A mix made by eye rather than by light. */
vec3 pkMix(vec3 a, vec3 b, float k) {
  return pow(mix(pow(a, vec3(1.0 / 2.2)), pow(b, vec3(1.0 / 2.2)), k), vec3(2.2));
}

/* Creased noise, for rock. */
float pkRidge(vec2 p) {
  float s = 0.0;
  float a = 0.5;
  for (int i = 0; i < 3; i++) {
    s += a * (1.0 - abs(2.0 * vnoise(p) - 1.0));
    p = p * 2.03 + 7.1;
    a *= 0.5;
  }
  return s / 0.875;
}

/* Points scattered one to a cell, most cells empty; p is in cells. */
float pkPoints(vec2 p, float keep, float t) {
  ivec2 id = ivec2(floor(p));
  float r = rnd(id);
  vec2 at = vec2(rnd(id + ivec2(17, 3)), rnd(id + ivec2(5, 29))) * 0.7 + 0.15;
  float d = length(fract(p) - at);
  float size = mix(0.05, 0.16, pow(rnd(id + ivec2(41, 7)), 5.0));
  float twinkle = 0.75 + 0.25 * sin(t * (0.5 + 2.0 * rnd(id + ivec2(2, 9))) + 6.283 * r);
  return step(keep, r) * smoothstep(size, size * 0.25, d) * twinkle * (0.3 + 0.7 * rnd(id + ivec2(9, 1)));
}

/* The sky's light a height a above the horizon (0 to 1 at the top): night
   overhead, a cold glow low down. */
vec3 pkSkyAt(float a) {
  float climb = pow(clamp(a, 0.0, 1.0), 0.75);
  vec3 top = pkSlate * 0.012 + pkBlue * 0.006;
  vec3 low = pkMix(pkBlue, pkSlate, 0.45) * 0.11;
  return mix(low, top, climb) * u_glow;
}

/* One side of a valley wall: flat at the valley, rising to the frame's edge. */
float pkWall(float xs, float inner, float width, float rise, float seed) {
  float k = smoothstep(inner, inner + width, xs);
  k = k * (0.6 + 0.4 * k);
  float rough = (fbm(vec2(xs * 2.6 + seed, seed * 1.7)) - 0.5) * 0.16 + (vnoise(vec2(xs * 19.0 + seed, seed)) - 0.5) * 0.02;
  return rise * k * u_walls + rough * smoothstep(inner - 0.15, inner + 0.3, xs);
}

/* A layer of land in the haze: dark along its crest, going to mist toward
   its foot, and each layer nearer the eye darker than the one behind.
   under is how far below the crest, depth 0 far to 1 near. */
vec3 pkLayer(float under, float depth, vec3 haze) {
  vec3 dark = pkSlate * mix(0.034, 0.003, depth);
  vec3 mist = haze * mix(1.0, 0.1, depth) * u_haze;
  return mix(dark, mist, 1.0 - exp(-max(under, 0.0) / mix(0.16, 0.3, depth)));
}

vec3 scene(vec2 uv, float t) {
  float aspect = u_size.x / u_size.y;
  float x = (uv.x - 0.5) * aspect;
  float y = uv.y;
  float w = t * u_drift;

  /* The tones, cast by temperature: the coolest is the sky, the warmest and
     the next warmest the town. */
  vec3 tones[6];
  int coolest = 0;
  int warmest = 0;
  for (int i = 0; i < 6; i++) {
    tones[i] = pkHue(u_col[i]);
    float heat = tones[i].r - tones[i].b;
    if (heat < tones[coolest].r - tones[coolest].b) coolest = i;
    if (heat > tones[warmest].r - tones[warmest].b) warmest = i;
  }
  int second = warmest == 0 ? 1 : 0;
  for (int i = 0; i < 6; i++) {
    if (i != warmest && tones[i].r - tones[i].b > tones[second].r - tones[second].b) second = i;
  }
  pkBlue = tones[coolest];
  pkSlate = mix(pkBlue, vec3(pkLum(pkBlue)), 0.5);
  pkWarm = tones[warmest];
  pkGold = mix(tones[second], vec3(1.0, 0.85, 0.55), 0.4);

  float hz = u_horizon;
  float a = (y - hz) / max(1.0 - hz, 0.1);
  vec3 haze = pkSkyAt(0.0) * 1.15;
  vec3 light = pkSkyAt(a);

  /* The stars: two sizes of point and a band of dust across the sky, lost
     in the glow toward the horizon. */
  vec2 cells = vec2(x, y) * u_size.y / u_ratio;
  float band = fbm(vec2(x * 1.4 + y * 1.8, y * 2.6 - x * 0.9)) * exp(-pow((y - 0.8 - x * 0.22) / 0.2, 2.0));
  float points = pkPoints(cells / 13.0, 0.64 - 0.2 * band, w) + 0.5 * pkPoints(cells / 6.0 + 31.0, 0.72 - 0.35 * band, w * 1.3);
  float clear = smoothstep(0.05, 0.55, a);
  light += mix(vec3(1.0), pkBlue, 0.15) * points * clear * u_stars * 0.8;
  light += pkMix(pkBlue, vec3(1.0), 0.3) * band * 0.04 * u_stars;

  /* The peak stands in the glow it throws on the air around it. */
  float sx = u_peakX * 0.5 * aspect;
  float dx = (x - sx) / u_peakW;
  float below = u_peakY - y;
  light += pkMix(pkBlue, vec3(1.0), 0.5) * 0.035 * u_moon * exp(-(dx * dx + below * below * 1.6) / 0.07);

  /* Thin cloud combed flat behind the summit, drifting. */
  float streak = fbm(vec2(x * 0.9 + w * 0.012, y * 11.0 + 4.0));
  float lane = exp(-pow((y - u_peakY + 0.03) / 0.14, 2.0));
  float cloud = smoothstep(0.42, 0.85, streak) * lane * u_cloud;
  light = mix(light, pkMix(pkBlue, vec3(1.0), 0.45) * 0.17 * u_moon, cloud * 0.5);

  /* The far range low along the horizon, and the peak over it: a pyramid
     hollowed on both flanks, a little steeper on the right. */
  float farH = hz + 0.04 + 0.07 * fbm(vec2(x * 1.8 + 11.0, 2.0));
  float flank = dx < 0.0 ? 1.05 : 1.25;
  float crag = (fbm(vec2(dx * 5.0, 3.0)) - 0.5) * 0.05 * smoothstep(0.0, 0.14, abs(dx));
  float peakH = u_peakY - flank * pow(abs(dx), 0.78) * 0.72 + crag;
  float rangeH = max(farH, peakH);
  float isPeak = smoothstep(-0.02, 0.05, peakH - farH);

  /* Its faces, soft: the crest runs down to the right of the summit, the
     side toward the moon carries the light and the other lies in shade,
     with the rock only a darker breath down each fall line. */
  float crest = dx - below * 0.2 - (fbm(vec2(y * 6.0, 2.0)) - 0.5) * 0.1 * smoothstep(0.0, 0.12, below);
  float lit = smoothstep(0.07, -0.07, crest);
  float fall = dx - sign(crest) * below * 0.75;
  float grain = fbm(vec2(fall * 14.0, below * 3.0 + dx));
  vec3 snowLit = mix(vec3(1.0), pkBlue, 0.12) * 0.5 * u_moon;
  vec3 snowShade = pkMix(pkBlue, vec3(1.0), 0.4) * 0.1 * u_moon;
  vec3 snow = mix(snowShade, snowLit, lit) * (0.72 + 0.5 * grain);
  /* The light is strongest under the summit and goes into the haze at the
     mountain's foot; the far range is hardly more than the haze. */
  float foot = smoothstep(u_peakY - 0.02, hz + 0.01, y);
  vec3 range = mix(snow, haze, mix(0.8, foot * 0.92, isPeak));
  light = mix(light, range, smoothstep(rangeH + 0.004, rangeH - 0.004, y));

  /* The valley walls, far to near, each a pair that meets low in the
     middle, and mist lying in the valley between them. */
  float xl = -x;
  float xr = x;

  float h2 = hz - 0.1 + max(pkWall(xl, -0.45, 1.5, 0.42, 3.0), pkWall(xr, -0.4, 1.5, 0.36, 8.0));
  light = mix(light, pkLayer(h2 - y, 0.25, haze), smoothstep(h2 + 0.006, h2 - 0.006, y));

  float fog = fbm(vec2(x * 0.9 - w * 0.015, y * 5.0 + 2.0));
  float lie = exp(-pow((y - hz + 0.1) / 0.16, 2.0));
  light = mix(light, haze * 0.8, smoothstep(0.3, 0.8, fog) * lie * 0.45 * u_haze);

  float h3 = hz - 0.26 + max(pkWall(xl, -0.2, 1.1, 0.74, 14.0), pkWall(xr, -0.12, 1.1, 0.6, 21.0));
  light = mix(light, pkLayer(h3 - y, 0.6, haze), smoothstep(h3 + 0.004, h3 - 0.004, y));

  /* The town on the valley floor: a few lamps and the glow they make in
     the mist. */
  vec2 tc = vec2(0.04, hz - 0.31);
  float spread = exp(-pow((x - tc.x) / 0.14, 2.0) - pow((y - tc.y - (x - tc.x) * 0.25) / 0.055, 2.0));
  float lamps = (pkPoints(cells / 7.0 + 90.0, 0.45, w * 0.4) + pkPoints(cells / 4.5 + 17.0, 0.6, w * 0.3)) * spread * spread;
  light += mix(pkWarm, pkGold, 0.6) * (lamps * 2.4 + spread * 0.05) * u_town;

  /* The near wall is almost the ground itself. */
  float h4 = hz - 0.44 + max(pkWall(xl, 0.32, 0.7, 0.62, 33.0), pkWall(xr, 0.28, 0.7, 0.82, 41.0));
  light = mix(light, pkLayer(h4 - y, 1.0, haze), smoothstep(h4 + 0.003, h4 - 0.003, y));

  return u_ground + max(light, vec3(0.0));
}
`,
};
