/**
 * Pure colour/radius math for the playground.
 *
 * Everything here produces `--primitive-*` override values: the Phase-1
 * token invariant (every semantic colour token references a primitive)
 * means overriding primitives re-themes both light and dark modes at
 * once. Two deliberate exceptions ride the same pipeline: the typeface
 * levers set `--font-family-primary` (body) and `--font-family-heading`
 * (the heading role, when split from the body face), and the ambient
 * accent lever sets the semantic `--color-core-accent-*` sextet (a preset
 * may also set the `--color-ambient-*` blob colours directly, and re-point
 * the `--color-ai-gradient-*` stops along its action ramp).
 */

export interface Overrides {
  [cssVar: string]: string;
}

/* ---------- colour helpers ---------- */

/** A `#RRGGBB` string as an rgb triple. Exported so the image-palette
    extractor reads colour through this module rather than its own copy. */
export const hexToRgb = (hex: string): [number, number, number] => {
  const h = hex.replace("#", "");
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ];
};

/** An rgb triple as an uppercase `#RRGGBB` string, channels clamped. */
export const rgbToHex = (rgb: [number, number, number]): string =>
  "#" +
  rgb
    .map((c) => Math.round(Math.min(255, Math.max(0, c))).toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();

/** Mix `a` toward `b` by weight w (0..1). */
const mix = (
  a: [number, number, number],
  b: [number, number, number],
  w: number
): [number, number, number] => [
  a[0] + (b[0] - a[0]) * w,
  a[1] + (b[1] - a[1]) * w,
  a[2] + (b[2] - a[2]) * w,
];

const WHITE: [number, number, number] = [255, 255, 255];
const BLACK: [number, number, number] = [0, 0, 0];

const luminance = ([r, g, b]: [number, number, number]): number =>
  (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;

/* ---------- brand (action colour) ramp ---------- */

/**
 * Tint/shade weights that reproduce the shipped teal ramp from its 07 base
 * (positive = toward white, negative = toward black). Derived by solving
 * mix(teal-07, white|black, w) against the actual primitives.
 */
const BRAND_RAMP_WEIGHTS: ReadonlyArray<[step: string, weight: number]> = [
  ["00", 0.97],
  ["01", 0.93],
  ["02", 0.82],
  ["03", 0.63],
  ["04", 0.43],
  ["05", 0.22],
  ["06", 0.11],
  ["07", 0],
  ["08", -0.2],
  ["09", -0.43],
  ["10", -0.66],
  ["11", -0.76],
];

/** The shipped light-theme action fill (teal-08). The dark theme inverts
    to teal-05, but the lever is keyed by the light hex: the shipped hex in
    either theme short-circuits to the token files (null plan). */
export const DEFAULT_BRAND = "#0E6E8F";

/** The shipped dark-theme action fill (teal-05) — display only, e.g. a
    swatch showing what the default looks like in the current theme. The
    lever itself always takes DEFAULT_BRAND. */
export const DEFAULT_BRAND_DARK = "#3CA5C6";

/**
 * Preset action colours: steps 07 and 08 of every chromatic primitive ramp
 * (the values in tokens-primitives.css), plus a theme-dependent neutral per
 * row — dark grey buttons in light mode that flip to light grey in dark
 * mode (`hexDark`/`labelDark`), riding the same `brandDark` machinery as
 * the black & white preset. Listed 07s-first so an 8-column grid renders
 * one row per step. Like NEUTRALS below, these are shipped constants —
 * reading them from the DOM would return their overridden values once a
 * brand is applied.
 */
export const ACTION_COLOR_PRESETS: ReadonlyArray<{
  label: string;
  hex: string;
  /** Dark-mode counterpart for theme-dependent entries (the neutrals). */
  hexDark?: string;
  labelDark?: string;
}> = [
  { label: "Red 07", hex: "#EF476F" },
  { label: "Orange 07", hex: "#EF8247" },
  { label: "Yellow 07", hex: "#FFD166" },
  { label: "Green 07", hex: "#06D6A0" },
  { label: "Teal 07", hex: "#118AB2" },
  { label: "Blue 07", hex: "#1E47B0" },
  { label: "Purple 07", hex: "#9E47EF" },
  { label: "Neutral 07", hex: "#303030", labelDark: "Neutral 01", hexDark: "#F1F1F1" },
  { label: "Red 08", hex: "#C93A5C" },
  { label: "Orange 08", hex: "#C65E33" },
  { label: "Yellow 08", hex: "#C49A3E" },
  { label: "Green 08", hex: "#05A67C" },
  { label: "Teal 08", hex: "#0E6E8F" },
  { label: "Blue 08", hex: "#163789" },
  { label: "Purple 08", hex: "#7434B3" },
  { label: "Neutral 08", hex: "#232323", labelDark: "Neutral 02", hexDark: "#D6D6D6" },
];

/**
 * The ideal ramp around a key colour, as rgb per teal-weight step — the
 * role intents pointer mode matches against real steps. The shipped
 * weights assume a mid-dark key: tint steps (00–06) head toward white —
 * step 02 is the text ON the primary fill — and shade steps (08–11)
 * toward black for hover/pressed. For a LIGHT key (a white button), both
 * jobs invert toward black, so white buttons never get white text.
 */
function brandRampValues(brandHex: string): Record<string, [number, number, number]> {
  const base = hexToRgb(brandHex);
  const lightBrand = luminance(base) > 0.5;
  const values: Record<string, [number, number, number]> = {};
  for (const [step, weight] of BRAND_RAMP_WEIGHTS) {
    const pole = lightBrand ? BLACK : weight > 0 ? WHITE : BLACK;
    values[step] = weight === 0 ? base : mix(base, pole, Math.abs(weight));
  }
  return values;
}

/* ---------- advanced mode: every chromatic ramp ---------- */

const RAMP_BASE_STEP = "07";

/**
 * The shipped chromatic primitives (the values in tokens-primitives.css).
 * Like NEUTRALS and ACTION_COLOR_PRESETS these are constants on purpose:
 * once an override is applied, the DOM no longer knows the originals.
 * Neutral stays out — its alpha variants and the tint lever already own it.
 */
export const CHROMATIC_RAMPS: ReadonlyArray<{
  name: string;
  label: string;
  steps: ReadonlyArray<[step: string, hex: string]>;
}> = [
  {
    name: "red",
    label: "Red",
    steps: [
      ["00", "#FEF8FA"], ["01", "#FDEFF3"], ["02", "#FAD3DD"], ["03", "#F8B7C7"],
      ["04", "#F69BB1"], ["05", "#F37F9B"], ["06", "#F16385"], ["07", "#EF476F"],
      ["08", "#C93A5C"], ["09", "#8E2641"], ["10", "#571727"], ["11", "#45101D"],
    ],
  },
  {
    name: "orange",
    label: "Orange",
    steps: [
      ["00", "#FFFAF7"], ["01", "#FFF3EC"], ["02", "#FBD9C5"], ["03", "#F6B794"],
      ["04", "#F1996E"], ["05", "#F09263"], ["06", "#F08A56"], ["07", "#EF8247"],
      ["08", "#C65E33"], ["09", "#8F4324"], ["10", "#552716"], ["11", "#431D0F"],
    ],
  },
  {
    name: "yellow",
    label: "Yellow",
    steps: [
      ["00", "#FFFCF6"], ["01", "#FFF9EA"], ["02", "#FFF0C9"], ["03", "#FFE5A3"],
      ["04", "#FFD97F"], ["05", "#FFD677"], ["06", "#FFD46F"], ["07", "#FFD166"],
      ["08", "#C49A3E"], ["09", "#8A6B2A"], ["10", "#544016"], ["11", "#42320F"],
    ],
  },
  {
    name: "green",
    label: "Green",
    steps: [
      ["00", "#F7FEFB"], ["01", "#ECFCF7"], ["02", "#CEF6E8"], ["03", "#9DEBD4"],
      ["04", "#6DE0C0"], ["05", "#5ADDB6"], ["06", "#41D9AC"], ["07", "#06D6A0"],
      ["08", "#05A67C"], ["09", "#03765A"], ["10", "#024336"], ["11", "#01342A"],
    ],
  },
  {
    name: "teal",
    label: "Teal",
    steps: [
      ["00", "#F7FBFD"], ["01", "#ECF7FB"], ["02", "#CFEAF3"], ["03", "#9ED4E5"],
      ["04", "#6DBCD6"], ["05", "#3CA5C6"], ["06", "#2C9AB9"], ["07", "#118AB2"],
      ["08", "#0E6E8F"], ["09", "#0A4E66"], ["10", "#052F3E"], ["11", "#032430"],
    ],
  },
  {
    name: "blue",
    label: "Blue",
    steps: [
      ["00", "#F8FAFE"], ["01", "#EEF3FD"], ["02", "#D3DDF8"], ["03", "#AABCEF"],
      ["04", "#7F99E3"], ["05", "#5475D4"], ["06", "#345AC4"], ["07", "#1E47B0"],
      ["08", "#163789"], ["09", "#0F265E"], ["10", "#081633"], ["11", "#050F27"],
    ],
  },
  {
    name: "purple",
    label: "Purple",
    steps: [
      ["00", "#FBF8FF"], ["01", "#F7F0FE"], ["02", "#E6D2FB"], ["03", "#CFABF7"],
      ["04", "#B785F0"], ["05", "#A86AE8"], ["06", "#9754DC"], ["07", "#9E47EF"],
      ["08", "#7434B3"], ["09", "#52247D"], ["10", "#31164A"], ["11", "#260F3A"],
    ],
  },
];

/* HSL round-trip for the all-ramps levers. h in degrees, s/l in 0..1. */

/** rgb (0..255) to hsl, hue in degrees and s/l in 0..1. */
export const rgbToHsl = ([r, g, b]: [number, number, number]): [number, number, number] => {
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h: number;
  if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60;
  else if (max === gn) h = ((bn - rn) / d + 2) * 60;
  else h = ((rn - gn) / d + 4) * 60;
  return [h, s, l];
};

/** hsl (degrees, 0..1, 0..1) back to rgb (0..255). Hue wraps. */
export const hslToRgb = ([h, s, l]: [number, number, number]): [number, number, number] => {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const hp = ((h % 360) + 360) % 360 / 60;
  const x = c * (1 - Math.abs((hp % 2) - 1));
  const m = l - c / 2;
  const [r, g, b] =
    hp < 1 ? [c, x, 0] :
    hp < 2 ? [x, c, 0] :
    hp < 3 ? [0, c, x] :
    hp < 4 ? [0, x, c] :
    hp < 5 ? [x, 0, c] : [c, 0, x];
  return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
};

/**
 * Per-step mix weight (toward white if positive, black if negative) that
 * best reproduces `target` from `base` — the same model brandOverrides
 * uses, but derived per ramp instead of hardcoded for teal, so each ramp
 * keeps its own tint/shade geometry when rebuilt from a new base.
 */
const stepWeight = (
  base: [number, number, number],
  target: [number, number, number]
): number => {
  const towardWhite = luminance(target) > luminance(base);
  const pole = towardWhite ? 255 : 0;
  let sum = 0;
  let n = 0;
  for (let i = 0; i < 3; i++) {
    const denom = pole - base[i];
    if (Math.abs(denom) < 8) continue;
    sum += (target[i] - base[i]) / denom;
    n++;
  }
  const fitted = n ? sum / n : 0;
  // A step whose hue drifts from the base (purple's 05 and 06 sit bluer and
  // greyer than its 07) can average to a weight at or below zero, which
  // clamped to 0 and rebuilt the step as the key itself: three purple steps
  // shared one colour in every preset that rebased purple. A step that is
  // not the base always gets a weight that reproduces its lightness instead.
  const w =
    fitted > 0 || luminance(target) === luminance(base)
      ? Math.min(1, fitted)
      : lightnessWeight(base, target, pole);
  return towardWhite ? w : -w;
};

/** The mix toward `pole` whose luminance matches `target`'s, by bisection. */
const lightnessWeight = (
  base: [number, number, number],
  target: [number, number, number],
  pole: number
): number => {
  const goal = luminance(target);
  const rising = pole === 255;
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 32; i++) {
    const mid = (lo + hi) / 2;
    const reached = luminance(mix(base, [pole, pole, pole], mid));
    if (rising ? reached < goal : reached > goal) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
};

const rampWeights = new Map<string, ReadonlyArray<[string, number]>>();

const weightsFor = (ramp: (typeof CHROMATIC_RAMPS)[number]) => {
  let weights = rampWeights.get(ramp.name);
  if (!weights) {
    const base = hexToRgb(ramp.steps.find(([s]) => s === RAMP_BASE_STEP)![1]);
    weights = ramp.steps.map(([step, hex]) => [step, stepWeight(base, hexToRgb(hex))]);
    rampWeights.set(ramp.name, weights);
  }
  return weights;
};

/** A chromatic ramp rebuilt around a new key (step 07) colour, using the
    ramp's own derived tint/shade geometry. */
export function rampRebaseSteps(
  rampName: string,
  keyHex: string
): Array<[step: string, hex: string]> {
  const ramp = CHROMATIC_RAMPS.find((r) => r.name === rampName)!;
  const key = hexToRgb(keyHex);
  return ramp.steps.map(([step]) => {
    const weight = weightsFor(ramp).find(([s]) => s === step)![1];
    const rgb =
      weight === 0 ? key : mix(key, weight > 0 ? WHITE : BLACK, Math.abs(weight));
    return [step, rgbToHex(rgb)];
  });
}

/**
 * The ramp family a colour belongs to, by hue distance to each chromatic
 * key. Greys (and near-black/near-white) belong to neutral. This is what
 * keeps a custom action colour honest: a warm orange brand reshapes the
 * orange ramp, never the teal one.
 */
/** The most channel spread a colour can have and still be a neutral key:
    a tenth of the range. A near-black ink tinted toward blue sits well
    under it; the deepest step of any chromatic ramp sits well over. */
export const NEUTRAL_KEY_MAX_CHROMA = 0.1;

export function nearestRampFor(hex: string): string {
  const rgb = hexToRgb(hex);
  const [h, s, l] = rgbToHsl(rgb);
  /* Saturation alone misreads a near-black: a navy ink at L 0.12 holds
     HSL saturation 0.23 over a chroma of 14 in 255, and the eye reads it as
     black. Chroma (the spread of its channels) is what tells a tinted
     near-black from a deep hue, so a key under NEUTRAL_KEY_MAX_CHROMA rides
     the neutral scale the way pure black does, and keeps a dark partner
     from the presets instead of rebuilding a chromatic ramp around it. */
  const chroma = (Math.max(...rgb) - Math.min(...rgb)) / 255;
  if (s < 0.1 || chroma < NEUTRAL_KEY_MAX_CHROMA || l < 0.04 || l > 0.97) return "neutral";
  let best = "teal";
  let bestD = Infinity;
  for (const ramp of CHROMATIC_RAMPS) {
    const [rampHue] = rgbToHsl(
      hexToRgb(ramp.steps.find(([step]) => step === RAMP_BASE_STEP)![1])
    );
    const d = Math.abs(h - rampHue);
    const dist = Math.min(d, 360 - d);
    if (dist < bestD) {
      bestD = dist;
      best = ramp.name;
    }
  }
  return best;
}

export interface AdvancedColorState {
  /** Degrees added to every chromatic hue (-180..180). */
  hueShift: number;
  /** Saturation multiplier as a percentage (100 = shipped). */
  satScale: number;
  /** Per-ramp replacement base (step 07) colours, keyed by ramp name. */
  bases: Record<string, string>;
}

export const DEFAULT_ADVANCED: AdvancedColorState = {
  hueShift: 0,
  satScale: 100,
  bases: {},
};

export const isAdvancedPristine = (s: AdvancedColorState): boolean =>
  s.hueShift === 0 && s.satScale === 100 && Object.keys(s.bases).length === 0;

/**
 * Overrides for the advanced-mode levers. Per-ramp bases rebuild that
 * ramp with its own derived weights; the hue/saturation levers then
 * transform every chromatic step. `current` is the overrides already
 * computed by the simpler levers (the action-colour ramp, mostly) so the
 * global levers start from what is on screen, not the shipped values.
 */
export function advancedColorOverrides(
  state: AdvancedColorState,
  current: Overrides
): Overrides {
  const overrides: Overrides = {};
  const global = state.hueShift !== 0 || state.satScale !== 100;
  for (const ramp of CHROMATIC_RAMPS) {
    const pickedBase = state.bases[ramp.name];
    if (!pickedBase && !global) continue;
    const rebased = pickedBase
      ? new Map(rampRebaseSteps(ramp.name, pickedBase))
      : null;
    for (const [step, shippedHex] of ramp.steps) {
      const varName = `--primitive-${ramp.name}-${step}`;
      let rgb: [number, number, number] = hexToRgb(
        rebased ? rebased.get(step)! : (current[varName] ?? shippedHex)
      );
      if (global) {
        const hsl = rgbToHsl(rgb);
        hsl[0] += state.hueShift;
        hsl[1] = Math.min(1, Math.max(0, hsl[1] * (state.satScale / 100)));
        rgb = hslToRgb(hsl);
      }
      overrides[varName] = rgbToHex(rgb);
    }
  }
  return overrides;
}

/* ---------- neutral tint ---------- */

interface NeutralDef {
  step: string;
  hex: string;
  /** rgba() variants that share this base: `-aNN` suffix → alpha (NN = alpha × 100) */
  alphas?: Record<string, number>;
}

/** The shipped neutral scale, including every rgba() variant's alpha. */
const NEUTRALS: NeutralDef[] = [
  { step: "00", hex: "#FFFFFF", alphas: { "-a01": 0.01, "-a60": 0.6, "-a90": 0.9 } },
  { step: "01", hex: "#F1F1F1", alphas: { "-a01": 0.01, "-a60": 0.6, "-a82": 0.82 } },
  { step: "02", hex: "#D6D6D6", alphas: { "-a50": 0.5, "-a80": 0.8 } },
  { step: "03", hex: "#BCBCBC", alphas: { "-a80": 0.8 } },
  { step: "04", hex: "#A2A2A2" },
  { step: "05", hex: "#888888" },
  { step: "06", hex: "#6D6D6D" },
  { step: "07", hex: "#303030", alphas: { "-a80": 0.8 } },
  { step: "08", hex: "#232323", alphas: { "-a50": 0.5, "-a80": 0.8 } },
  {
    step: "09",
    hex: "#0E0E0E",
    alphas: { "-a01": 0.01, "-a80": 0.8, "-a60": 0.6, "-a66": 0.66 },
  },
  { step: "10", hex: "#050505", alphas: { "-a60": 0.6, "-a01": 0.01 } },
  { step: "11", hex: "#000000" },
];

export const DEFAULT_NEUTRAL_SEED = "#0E6E8F";

/** One neutral step at a hex, with its alpha variants at their shipped
    opacities, as overrides. */
export function neutralStepOverrides(step: string, hex: string): Overrides {
  const def = NEUTRALS.find((n) => n.step === step);
  if (!def) return {};
  const overrides: Overrides = { [`--primitive-neutral-${step}`]: hex };
  const [r, g, b] = hexToRgb(hex);
  for (const [suffix, alpha] of Object.entries(def.alphas ?? {})) {
    overrides[`--primitive-neutral-${step}${suffix}`] = `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  return overrides;
}

/** The neutral steps each mode paints its surfaces with: the page, the
    containers, the borders and fills drawn on them. Light mode's are the
    light end of the scale, dark mode's the dark end. */
export const NEUTRAL_SURFACE_STEPS: Record<"light" | "dark", readonly string[]> = {
  light: ["00", "01", "02"],
  dark: ["07", "08", "09", "10", "11"],
};

/** The shipped hex of a neutral step, or null for a step the scale lacks. */
export const shippedNeutralHex = (step: string): string | null =>
  NEUTRALS.find((n) => n.step === step)?.hex ?? null;

/** The neutral steps light mode paints its surfaces with: the container
    white and the page floor. Dark mode reads the same two steps as ink. */
const LIGHT_SURFACE_STEPS: ReadonlySet<string> = new Set(["00", "01"]);

/** How much of the tint light mode's surface steps take. A full-strength
    tint pulls white and the page floor down far enough that a tinted theme
    reads grey in light mode and body copy loses contrast against it, so the
    two surface steps carry a quarter: the hue still shows, the floor stays
    bright. Every other step, and every step in dark mode, takes it whole. */
export const LIGHT_SURFACE_TINT_RATIO = 0.25;

/* A renumbered neutral scale must not drop the rule silently: the preset
   stylesheet generator imports this module, so a stale step fails the build. */
for (const step of LIGHT_SURFACE_STEPS) {
  if (!NEUTRALS.some((n) => n.step === step)) {
    throw new Error(`LIGHT_SURFACE_STEPS names "${step}", which is not a neutral step`);
  }
}

/**
 * Tints every neutral primitive toward a seed colour. `strength` is
 * 0..0.2 — even 6% turns the white floor into a subtle brand wash.
 * rgba() variants are regenerated with their original alphas. In light
 * mode the two surface steps take LIGHT_SURFACE_TINT_RATIO of the strength.
 */
export function neutralOverrides(
  seedHex: string,
  strength: number,
  theme: "light" | "dark"
): Overrides {
  const seed = hexToRgb(seedHex);
  const overrides: Overrides = {};
  for (const { step, hex, alphas } of NEUTRALS) {
    const stepStrength =
      theme === "light" && LIGHT_SURFACE_STEPS.has(step)
        ? strength * LIGHT_SURFACE_TINT_RATIO
        : strength;
    const tinted = mix(hexToRgb(hex), seed, stepStrength);
    overrides[`--primitive-neutral-${step}`] = rgbToHex(tinted);
    for (const [suffix, alpha] of Object.entries(alphas ?? {})) {
      const [r, g, b] = tinted.map((c) => Math.round(c));
      overrides[`--primitive-neutral-${step}${suffix}`] = `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
  }
  return overrides;
}

/* ---------- ambient accents ---------- */

/** The six ambient accent roles, in display order. They feed chart series
    2–7 and are the default for the background blobs: each
    `--color-ambient-*` token the shader reads points at one, so a sextet
    retunes the ambient field and the categorical chart palette together
    unless a preset declares its own `ambient` colours. */
export const ACCENT_NAMES = [
  "coral",
  "violet",
  "cobalt",
  "amber",
  "gold",
  "mint",
] as const;

export type AccentName = (typeof ACCENT_NAMES)[number];

/** A complete ambient accent declaration — one hex per role. */
export type AccentSextet = Record<AccentName, string>;

/** The shipped accent values: the chromatic 07 keys the
    `--color-core-accent-*` tokens resolve to in tokens-light.css. A
    constant for the same reason as CHROMATIC_RAMPS (once overridden, the
    DOM forgets the originals); held to the token CSS in both directions
    by scripts/validate-theme-mirrors.mjs. */
export const SHIPPED_ACCENTS: AccentSextet = {
  coral: "#EF476F",
  violet: "#9E47EF",
  cobalt: "#1E47B0",
  amber: "#EF8247",
  gold: "#FFD166",
  mint: "#06D6A0",
};

export const isAccentsPristine = (a: AccentSextet): boolean =>
  ACCENT_NAMES.every(
    (name) => a[name].toUpperCase() === SHIPPED_ACCENTS[name].toUpperCase()
  );

/** The sextet as its six semantic overrides. Always emits all six — a
    theme declares the whole set; callers that want the shipped keys to
    mean "no override" guard with isAccentsPristine first. */
export function accentOverrides(accents: AccentSextet): Overrides {
  const overrides: Overrides = {};
  for (const name of ACCENT_NAMES) {
    overrides[`--color-core-accent-${name}`] = accents[name];
  }
  return overrides;
}

/* ---------- pointer mode: repoint semantics at a real ramp ---------- */

/**
 * Every semantic token the shipped themes point at the teal (action) ramp,
 * as role intents in key-relative weight steps ("07" is the key itself,
 * lower tints, higher shades). Mirrors the SHAPE of tokens-light/dark.css
 * by hand — if those files repoint a role, update this map. The shipped
 * themes split per theme (light: deep fill under a light label; dark
 * inverts to a light fill under a dark label), so the two columns differ.
 * Nearest-step matching cannot always land the exact shipped step from an
 * arbitrary key — for the shipped keys the token files are authoritative
 * (the default hex never derives; it short-circuits to a null plan).
 * `null` means that theme keeps its shipped value for the role.
 */
const ACTION_SEMANTIC_REFS: ReadonlyArray<{
  cssVar: string;
  light: string | null;
  dark: string | null;
}> = [
  { cssVar: "--color-action-primary-bg", light: "07", dark: "07" },
  { cssVar: "--color-action-primary-bg-hover", light: "08", dark: "06" },
  { cssVar: "--color-action-primary-bg-active", light: "09", dark: "05" },
  /* Label steps are "02" in both themes on purpose: brandRampValues
     inverts the tint pole for a light key, so "02" always means "oppose
     the fill" — near-white on a dark fill, near-black on a light one. For
     the shipped dark key (teal-05) it lands at the ramp's dark end (the
     shipped teal-10 label; the token files stay authoritative there). */
  { cssVar: "--color-action-primary-text", light: "02", dark: "02" },
  { cssVar: "--color-action-primary-text-active", light: null, dark: "02" },
  { cssVar: "--color-action-primary-text-secondary", light: "10", dark: "10" },
  { cssVar: "--color-action-primary-text-tertiary", light: "08", dark: "07" },
  { cssVar: "--color-action-primary-border", light: "10", dark: "07" },
  { cssVar: "--color-action-primary-border-secondary", light: "07", dark: "08" },
  { cssVar: "--color-action-primary-border-tertiary", light: "07", dark: "07" },
  { cssVar: "--color-core-ui-primary", light: "07", dark: "07" },
  { cssVar: "--color-core-ui-secondary", light: "10", dark: "09" },
  { cssVar: "--color-input-border-hover", light: "05", dark: "08" },
  { cssVar: "--color-input-border-selected", light: "07", dark: "08" },
  { cssVar: "--color-ai-gradient-end", light: "07", dark: "08" },
];

/** Steps of any primitive ramp, the neutral scale included. */
const rampStepsOf = (ramp: string): ReadonlyArray<[string, string]> =>
  ramp === "neutral"
    ? NEUTRALS.map(({ step, hex }) => [step, hex] as [string, string])
    : CHROMATIC_RAMPS.find((r) => r.name === ramp)!.steps;

/**
 * The primitive a hex value is, if it is one. This is what decides pointer
 * mode: an action colour that names a real primitive (every preset swatch
 * does) can be expressed as semantic re-pointing instead of a rewritten
 * teal ramp.
 */
export function findPrimitive(
  hex: string
): { ramp: string; step: string } | null {
  const target = hex.toUpperCase();
  for (const ramp of CHROMATIC_RAMPS) {
    for (const [step, stepHex] of ramp.steps) {
      if (stepHex === target) return { ramp: ramp.name, step };
    }
  }
  for (const { step, hex: stepHex } of NEUTRALS) {
    if (stepHex === target) return { ramp: "neutral", step };
  }
  return null;
}

const distSq = (
  a: [number, number, number],
  b: [number, number, number]
): number => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;

/**
 * Semantic overrides that repoint the action roles at a real ramp — the
 * honest version of brandOverrides. Each role's intended colour (key
 * shifted by the shipped tint/shade weight) is matched to the nearest
 * actual step of the target ramp, so the output is pure
 * `var(--primitive-…)` references and the teal primitives stay teal.
 * A light key (a white or yellow button) shifts every supporting role
 * toward the dark end via the same inversion brandOverrides uses.
 */
export function actionPointerOverrides(
  ramp: string,
  keyHex: string,
  theme: "light" | "dark",
  /** Match against these step values instead of the shipped ramp — used
      when the target ramp is itself being rebased around the key. */
  candidateSteps?: ReadonlyArray<[string, string]>
): Overrides {
  const ideal = brandRampValues(keyHex);
  const steps = candidateSteps ?? rampStepsOf(ramp);
  const order = steps.map(([s]) => s);
  const rgbByStep = new Map(steps.map(([s, h]) => [s, hexToRgb(h)]));

  const nearest = (
    target: [number, number, number],
    preferred: string
  ): string => {
    let best = order[0];
    let bestD = Infinity;
    for (const [step, rgb] of rgbByStep) {
      const d = distSq(rgb, target);
      if (d < bestD) {
        bestD = d;
        best = step;
      }
    }
    /* Ties happen on irregular ramps (a rebased step can duplicate the
       key) — prefer the canonical step the shipped theme uses. */
    const preferredRgb = rgbByStep.get(preferred);
    if (preferredRgb && distSq(preferredRgb, target) === bestD) return preferred;
    return best;
  };

  const picked: Record<string, string> = {};
  const overrides: Overrides = {};
  for (const ref of ACTION_SEMANTIC_REFS) {
    const tealStep = theme === "light" ? ref.light : ref.dark;
    if (!tealStep) continue; // that theme keeps its shipped value
    picked[ref.cssVar] = nearest(ideal[tealStep], tealStep);
  }

  /* Hover and active must land on distinct steps on the far side of the
     fill from its label, so every state keeps the label's contrast —
     nearest-match alone can collapse them onto one step, or walk them
     toward the label. The label's side is the key's: a light key carries a
     dark label (brandRampValues inverts), so its states brighten; a darker
     key carries a light label, so its states deepen. That reproduces the
     shipped teal in both themes (deep fill deepening in light, light fill
     brightening in dark) and keeps a mid-tone key correct in either theme.
     A near-white key (the black & white preset's dark button) has no
     brightening headroom, so it takes a slight deepen instead. The cutoff
     sits above a light yellow (#FFD166 is 0.83): a yellow does have
     headroom, and two shade steps under its dark label fall below AA.
     The near-black key is the mirror case: a fill within two steps of the
     ramp's deep end has nowhere to deepen, so all three states would land
     on one step (a black button that never answers hover). It brightens
     instead, and the steps it lands on are still deep enough to hold its
     light label. */
  const idx = (s: string) => order.indexOf(s);
  const keyLum = luminance(hexToRgb(keyHex));
  const darkLabel = keyLum > 0.5;
  const noDeepRoom =
    idx(picked["--color-action-primary-bg"]) >= order.length - 2;
  const brighten = darkLabel ? keyLum < 0.9 : noDeepRoom;
  const dir = brighten ? -1 : 1;
  const walk = (s: string) =>
    order[Math.min(order.length - 1, Math.max(0, idx(s) + dir))];
  const collapsed = (outer: string, inner: string) =>
    brighten ? idx(outer) >= idx(inner) : idx(outer) <= idx(inner);
  const bg = "--color-action-primary-bg";
  const hover = "--color-action-primary-bg-hover";
  const active = "--color-action-primary-bg-active";
  if (collapsed(picked[hover], picked[bg])) picked[hover] = walk(picked[bg]);
  if (collapsed(picked[active], picked[hover])) picked[active] = walk(picked[hover]);

  /* A theme whose ref leaves the hover label at its shipped value (light
     mode's near-white) can only keep it under a light label. A dark-label
     key takes its derived label for hover and active too, or the near-white
     would sit on a pale fill. */
  const textActive = "--color-action-primary-text-active";
  if (darkLabel && !(textActive in picked)) {
    picked[textActive] = picked["--color-action-primary-text"];
  }

  for (const [cssVar, step] of Object.entries(picked)) {
    overrides[cssVar] = `var(--primitive-${ramp}-${step})`;
  }
  return overrides;
}

/**
 * Everything the action-colour lever does for one hex in one theme.
 * `primitives` is theme-agnostic (a custom hex rebases its nearest ramp);
 * `semantics` is the theme's pointer map. Null for the shipped default.
 */
export interface ActionColorPlan {
  /** The ramp the action tokens point at. */
  ramp: string;
  /** True when the hex names a real primitive — nothing is rewritten. */
  isPrimitive: boolean;
  /** Rebased `--primitive-*` values for a custom hex; empty otherwise. */
  primitives: Overrides;
  /** Semantic `var(--primitive-…)` pointers for the requested theme. */
  semantics: Overrides;
}

export function actionColorPlan(
  hex: string,
  theme: "light" | "dark"
): ActionColorPlan | null {
  const upper = hex.toUpperCase();
  if (upper === DEFAULT_BRAND) return null;
  const prim = findPrimitive(upper);
  if (prim) {
    if (prim.ramp === "teal" && prim.step === "08") return null;
    return {
      ramp: prim.ramp,
      isPrimitive: true,
      primitives: {},
      semantics: actionPointerOverrides(prim.ramp, upper, theme),
    };
  }
  const ramp = nearestRampFor(upper);
  if (ramp === "neutral") {
    /* A grey custom hex points at the shipped neutral scale — rebasing
       the neutral primitives would drag every page surface with it. */
    return {
      ramp,
      isPrimitive: false,
      primitives: {},
      semantics: actionPointerOverrides(ramp, upper, theme),
    };
  }
  const rebased = rampRebaseSteps(ramp, upper);
  const primitives: Overrides = {};
  for (const [step, stepHex] of rebased) {
    primitives[`--primitive-${ramp}-${step}`] = stepHex;
  }
  return {
    ramp,
    isPrimitive: false,
    primitives,
    semantics: actionPointerOverrides(ramp, upper, theme, rebased),
  };
}

/**
 * The tonal AI gradient: all three stops on the action key's own ramp, so
 * the ring reads as the theme's key colour at three depths instead of
 * carrying the base look's red and blue. The mid stop is the key's step,
 * the start four steps lighter, the end two deeper; a key too near the
 * light end to give four (a near-white button) hands the shortfall to the
 * deep side, so the ring keeps its spread. Null plan (the shipped key)
 * means there is nothing to derive from.
 */
export function aiGradientTonalOverrides(plan: ActionColorPlan | null): Overrides {
  const key = /-(\d\d)\)$/.exec(plan?.semantics["--color-action-primary-bg"] ?? "");
  if (!plan || !key) return {};
  const last = rampStepsOf(plan.ramp).length - 1;
  const at = Number(key[1]);
  const start = Math.max(0, at - 4);
  const end = Math.min(last, at + 2 + (start - (at - 4)));
  const ref = (step: number) =>
    `var(--primitive-${plan.ramp}-${String(step).padStart(2, "0")})`;
  return {
    "--color-ai-gradient-start": ref(start),
    "--color-ai-gradient-mid": ref(at),
    "--color-ai-gradient-end": ref(end),
  };
}

/**
 * The fade AI gradient: the action colour fading toward the page, for a
 * theme whose source states no gradient of its own (an imported DESIGN.md
 * or photo). The mid stop is the key's step in this theme, so the ring's
 * strongest point is the action colour; the start sits two steps toward
 * the page and the end four, lighter tints in light mode and deeper
 * shades in dark, so the ring dissolves into the surface it sits on
 * rather than carrying hues the source never named. A key too near the
 * page's end of its ramp to give four steps keeps what room there is.
 */
export function aiGradientFadeOverrides(
  /** The action fill pointer as the theme finally has it (after any
      extras), so the ring fades from the fill the button shows. */
  fillPointer: string | undefined,
  theme: "light" | "dark"
): Overrides {
  const m = /--primitive-([a-z]+)-(\d\d)\)$/.exec(fillPointer ?? "");
  if (!m) return {};
  const plan = { ramp: m[1] };
  const last = rampStepsOf(plan.ramp).length - 1;
  const at = Number(m[2]);
  const toward = theme === "light" ? -1 : 1;
  const step = (n: number) => Math.min(last, Math.max(0, at + toward * n));
  const ref = (s: number) => `var(--primitive-${plan.ramp}-${String(s).padStart(2, "0")})`;
  return {
    "--color-ai-gradient-start": ref(step(2)),
    "--color-ai-gradient-mid": ref(at),
    "--color-ai-gradient-end": ref(step(4)),
  };
}

/**
 * Where each ambient blob sits on the action ramp under a fade field, in
 * steps toward the page from the key: negative is away from the page (a
 * brighter accent in dark mode, a deeper one in light). The shader's
 * largest blob and its top-right one carry the key itself; the top-left
 * pair and the bottom-left blob step toward the page so the field
 * dissolves into it; one small blob steps away for a spark of depth.
 * Ambient roles 1 to 6, as data/shader-background.json places them.
 */
const AMBIENT_FADE_STEPS: Record<string, number> = {
  "--color-ambient-1": 1,
  "--color-ambient-2": 2,
  "--color-ambient-3": 0,
  "--color-ambient-4": 4,
  "--color-ambient-5": 0,
  "--color-ambient-6": -1,
};

/**
 * The fade ambient field: the background shader's blobs drawn from the
 * action colour's own ramp, fading toward the page, for an imported
 * DESIGN.md (whose format states no background field). The same rule as
 * the fade AI gradient, so a brand's banner reads as that brand (a green
 * glow on near-black, an indigo wash on a cool page) rather than the
 * accent colours, which a file fills from its status and secondary hues.
 * It reads the final fill pointer, after any extras, like the gradient.
 */
export function ambientFadeOverrides(
  fillPointer: string | undefined,
  theme: "light" | "dark"
): Overrides {
  const m = /--primitive-([a-z]+)-(\d\d)\)$/.exec(fillPointer ?? "");
  if (!m) return {};
  const last = rampStepsOf(m[1]).length - 1;
  const at = Number(m[2]);
  const toward = theme === "light" ? -1 : 1;
  const overrides: Overrides = {};
  for (const [cssVar, offset] of Object.entries(AMBIENT_FADE_STEPS)) {
    const step = Math.min(last, Math.max(0, at + toward * offset));
    overrides[cssVar] = `var(--primitive-${m[1]}-${String(step).padStart(2, "0")})`;
  }
  return overrides;
}

/* ---------- anchored ramps ----------
   A ramp rebuilt through colours a source states outright, for the
   DESIGN.md importer (lib/theme/design-md.ts). The levers above derive a
   whole ramp from one key and rift's own tint/shade geometry, which is
   the right guess when a photo is all there is; a file that names its
   hover fill or its page grey has said more than that, and these
   builders keep what it said. They write primitive values only: every
   semantic token still reaches them through var(--primitive-…), so no
   tier is skipped and the theme export carries them as overrides. */

const lightnessOfRgb = (rgb: [number, number, number]) => rgbToHsl(rgb)[2];

/**
 * A ramp passed exactly through its anchors. Each anchored step takes its
 * stated colour. A step between two anchors is a blend of those two,
 * spaced along the base's own lightness curve, so the ramp keeps its shape
 * and cannot fold between stated colours.
 * A step beyond the outermost
 * anchor keeps its base value moved by that anchor's offset from the
 * base, fading to nothing at an unanchored end, so the near-white and
 * near-black ends stay where the base had them and the ramp bends only
 * where the file spoke.
 */
export function anchorRamp(
  base: ReadonlyArray<[string, string]>,
  anchors: ReadonlyArray<[step: string, hex: string]>
): Array<[string, string]> {
  const steps = base.map(([s]) => s);
  const baseRgb = base.map(([, hex]) => hexToRgb(hex));
  const offsets = new Map<number, [number, number, number]>();
  for (const [step, hex] of anchors) {
    const i = steps.indexOf(step);
    if (i < 0) continue;
    const a = hexToRgb(hex);
    offsets.set(i, [a[0] - baseRgb[i][0], a[1] - baseRgb[i][1], a[2] - baseRgb[i][2]]);
  }
  if (!offsets.has(0)) offsets.set(0, [0, 0, 0]);
  const last = steps.length - 1;
  if (!offsets.has(last)) offsets.set(last, [0, 0, 0]);
  const known = [...offsets.keys()].sort((a, b) => a - b);
  const exact = new Map(anchors.map(([step, hex]) => [step, hex.toUpperCase()]));
  const anchoredAt = (i: number) => exact.get(steps[i]);

  return steps.map((step, i) => {
    const pinned = exact.get(step);
    if (pinned) return [step, pinned];
    const lo = known.filter((k) => k <= i).pop()!;
    const hi = known.find((k) => k >= i)!;
    const loHex = anchoredAt(lo);
    const hiHex = anchoredAt(hi);
    if (loHex && hiHex) {
      /* Spaced by where the base's lightness sits between the two anchors,
         so the ramp keeps its own curve (the neutral scale's cliff between
         its light and dark halves is what keeps a dark theme's surfaces
         dark). A stretch where the base does not darken step over step
         (a chromatic ramp can hold several steps at nearly one lightness)
         would collapse onto one anchor that way, so it is spaced evenly by
         step instead. */
      const l = (k: number) => lightnessOfRgb(baseRgb[k]);
      let strictlyDarker = true;
      for (let k = lo; k < hi; k++) if (l(k + 1) >= l(k)) strictlyDarker = false;
      const t = strictlyDarker ? (l(lo) - l(i)) / (l(lo) - l(hi)) : (i - lo) / (hi - lo);
      return [step, rgbToHex(mix(hexToRgb(loHex), hexToRgb(hiHex), t))];
    }
    const t = hi === lo ? 0 : (i - lo) / (hi - lo);
    const offset = mix(offsets.get(lo)!, offsets.get(hi)!, t);
    const rgb = baseRgb[i];
    return [step, rgbToHex([rgb[0] + offset[0], rgb[1] + offset[1], rgb[2] + offset[2]])];
  });
}

/** Anchors whose lightness runs the same way as the ramp (00 lightest),
    kept in the order given: an anchor that would cross one already kept
    is dropped rather than letting the ramp fold back on itself. */
function monotonicAnchors(
  steps: ReadonlyArray<string>,
  anchors: ReadonlyArray<[string, string]>
): Array<[string, string]> {
  const kept: Array<[string, string]> = [];
  for (const [step, hex] of anchors) {
    const i = steps.indexOf(step);
    const l = lightnessOfRgb(hexToRgb(hex));
    const fits = kept.every(([s, h]) => {
      const j = steps.indexOf(s);
      const m = lightnessOfRgb(hexToRgb(h));
      return j !== i && (j < i ? m >= l : m <= l);
    });
    if (i >= 0 && fits) kept.push([step, hex]);
  }
  return kept;
}

/** How far a stated shade's hue may sit from the action key's and still be
    a shade of it rather than a second colour. */
const ANCHOR_HUE_DEGREES = 30;

/** The action roles a source can state a fill for, and the light-theme
    pointer each pins. */
export type ActionState = "hover" | "active";
const ACTION_STATE_VARS: Record<ActionState, string> = {
  hover: "--color-action-primary-bg-hover",
  active: "--color-action-primary-bg-active",
};

/** WCAG contrast ratio between two hexes. */
export function contrastRatio(a: string, b: string): number {
  const lum = (hex: string) => {
    const [r, g, b2] = hexToRgb(hex).map((c) => {
      const v = c / 255;
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b2;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** The least contrast an action fill keeps against the page, the WCAG
    floor for a control's boundary: below it, focus rings, checked boxes
    and the selected segment stop reading against the surface. */
export const ACTION_FILL_MIN_CONTRAST = 3;

/** The least contrast the action label keeps on the fill in every state,
    the WCAG floor for body-size text. */
export const ACTION_LABEL_MIN_CONTRAST = 4.5;

export interface ImportedAction {
  ramp: string;
  /** The fill each mode's action colour is: the stated key in the mode
      the source describes, the nearest visible step in the other. */
  lightKey: string;
  darkKey: string;
  /** Every step of the rebuilt ramp, as --primitive-<ramp>-NN. */
  primitives: Overrides;
  /** Every action pointer for each mode, so neither mode's pins leak into
      the other. Empty for a mode left to a stated dark colour on another
      ramp, which actionColorPlan then handles from brandDark. */
  light: Overrides;
  dark: Overrides;
  /** The stated colours that landed, as [step, hex], key included. */
  anchors: Array<[string, string]>;
  /** The states whose stated fills are used exactly. */
  pinned: ActionState[];
  /** The mode whose key was moved to stay visible on its page, if any. */
  adjusted: "light" | "dark" | null;
  /** The modes whose label was swapped to hold contrast on the fill. */
  relabelled: Array<"light" | "dark">;
}

/**
 * The action colour for a source that states it outright (an imported
 * DESIGN.md), in both modes, under four rules that keep it as close to
 * the source as rift's contracts allow:
 *
 * 1. The ramp is rebuilt through the source's stated state fills and same-
 *    hue shades (anchorRamp), the key where actionColorPlan puts it.
 * 2. The mode the source describes uses its key exactly, and its stated
 *    hover and pressed fills exactly.
 * 3. The other mode, which the source says nothing about, takes the
 *    source's own dark colour when it states one, and otherwise the
 *    nearest step of the same ramp that clears ACTION_FILL_MIN_CONTRAST
 *    against that mode's page, so a bright key on a light page, or a deep
 *    one on a dark page, stays visible.
 * 4. In each mode the label holds ACTION_LABEL_MIN_CONTRAST on the fill,
 *    hover and pressed alike: the derived label when it does, otherwise
 *    the neutral scale's white or black end, whichever holds more.
 *
 * Null when the key is a grey: the neutral scale is the neutral builder's,
 * and a grey key's dark partner comes from the presets (see the importer).
 */
export function importedActionColours(opts: {
  key: string;
  statedDark?: string;
  states: Partial<Record<ActionState, string>>;
  shades: ReadonlyArray<string>;
  described: "light" | "dark";
  /** The page colour of each mode, after any stated greys. */
  pages: { light: string; dark: string };
  /** The neutral scale as the theme will have it, for label candidates. */
  neutral: (step: string) => string;
}): ImportedAction | null {
  const key = opts.key.toUpperCase();
  const prim = findPrimitive(key);
  const ramp = prim?.ramp ?? nearestRampFor(key);
  if (ramp === "neutral") return null;
  const base = prim ? rampStepsOf(ramp) : rampRebaseSteps(ramp, key);
  const steps = base.map(([s]) => s);
  const keyStep = prim?.step ?? RAMP_BASE_STEP;
  const keyIdx = steps.indexOf(keyStep);
  const [keyHue, , keyLight] = rgbToHsl(hexToRgb(key));

  const taken = new Set([keyStep]);
  const anchors: Array<[string, string]> = [[keyStep, key]];
  const placed = new Map<string, string>();
  const place = (hex: string) => {
    const h = hex.toUpperCase();
    if (placed.has(h)) return placed.get(h)!;
    const rgb = hexToRgb(h);
    /* Same hue as the key, not the same nearest ramp: an indigo key and
       its deeper press can sit either side of a ramp boundary. */
    const [hue, sat] = rgbToHsl(rgb);
    const d = Math.abs(hue - keyHue);
    if (h === key || sat < 0.15 || Math.min(d, 360 - d) > ANCHOR_HUE_DEGREES) return null;
    const lighter = lightnessOfRgb(rgb) > keyLight;
    let best: string | null = null;
    let bestD = Infinity;
    for (const [i, [step, stepHex]] of base.entries()) {
      if (taken.has(step) || (lighter ? i >= keyIdx : i <= keyIdx)) continue;
      const dd = distSq(hexToRgb(stepHex), rgb);
      if (dd < bestD) {
        bestD = dd;
        best = step;
      }
    }
    if (best) {
      taken.add(best);
      anchors.push([best, h]);
      placed.set(h, best);
    }
    return best;
  };

  const stateSteps: Partial<Record<ActionState, string>> = {};
  for (const state of ["hover", "active"] as const) {
    const hex = opts.states[state];
    const step = hex ? place(hex) : null;
    if (step) stateSteps[state] = step;
  }
  const darkStep = opts.statedDark ? place(opts.statedDark) : null;
  opts.shades.forEach(place);

  const kept = monotonicAnchors(steps, anchors);
  const keptSteps = new Set(kept.map(([s]) => s));
  const rebuilt =
    kept.length >= 2 ? anchorRamp(base, kept) : base.map(([s, h]) => [s, h] as [string, string]);
  const hexAt = new Map(rebuilt);
  const primitives: Overrides = {};
  for (const [step, hex] of rebuilt) primitives[`--primitive-${ramp}-${step}`] = hex;

  /* Rule 3: the other mode's key. */
  const other = opts.described === "light" ? "dark" : "light";
  let otherKey = key;
  let adjusted: "light" | "dark" | null = null;
  let otherOnRamp = true;
  if (opts.statedDark && other === "dark") {
    if (darkStep && keptSteps.has(darkStep)) otherKey = hexAt.get(darkStep)!;
    else {
      otherKey = opts.statedDark.toUpperCase();
      otherOnRamp = false;
    }
  } else if (contrastRatio(key, opts.pages[other]) < ACTION_FILL_MIN_CONTRAST) {
    const order = rebuilt
      .map(([step, hex], i) => ({ step, hex, i }))
      .filter(({ hex }) => contrastRatio(hex, opts.pages[other]) >= ACTION_FILL_MIN_CONTRAST)
      .sort((a, b) => Math.abs(a.i - keyIdx) - Math.abs(b.i - keyIdx));
    if (order[0]) {
      otherKey = order[0].hex;
      adjusted = other;
    }
  }
  const keys = { [opts.described]: key, [other]: otherKey } as Record<"light" | "dark", string>;

  /* Rules 2 and 4: each mode's pointers, its pins and its label. */
  const pointers: Record<"light" | "dark", Overrides> = { light: {}, dark: {} };
  const relabelled: Array<"light" | "dark"> = [];
  const resolve = (pointer: string | undefined, fallback: string) => {
    const m = /--primitive-([a-z]+)-(\d\d)\)$/.exec(pointer ?? "");
    if (!m) return fallback;
    if (m[1] === ramp) return hexAt.get(m[2]) ?? fallback;
    return m[1] === "neutral" ? opts.neutral(m[2]) : fallback;
  };
  for (const mode of ["light", "dark"] as const) {
    if (mode === other && !otherOnRamp) continue;
    const ptr = actionPointerOverrides(ramp, keys[mode], mode, rebuilt);
    if (mode === opts.described) {
      for (const state of ["hover", "active"] as const) {
        const step = stateSteps[state];
        if (step && keptSteps.has(step)) ptr[ACTION_STATE_VARS[state]] = `var(--primitive-${ramp}-${step})`;
      }
    }
    const fills = ["--color-action-primary-bg", ACTION_STATE_VARS.hover, ACTION_STATE_VARS.active].map((v) =>
      resolve(ptr[v], keys[mode])
    );
    const label = resolve(ptr["--color-action-primary-text"], opts.neutral("00"));
    const worst = (hex: string) => Math.min(...fills.map((f) => contrastRatio(hex, f)));
    if (worst(label) < ACTION_LABEL_MIN_CONTRAST) {
      const step = worst(opts.neutral("00")) >= worst(opts.neutral("11")) ? "00" : "11";
      ptr["--color-action-primary-text"] = `var(--primitive-neutral-${step})`;
      ptr["--color-action-primary-text-active"] = `var(--primitive-neutral-${step})`;
      relabelled.push(mode);
    }
    pointers[mode] = ptr;
  }

  const pinned = (["hover", "active"] as const).filter((s) => {
    const step = stateSteps[s];
    return step !== undefined && keptSteps.has(step);
  });
  return {
    ramp,
    lightKey: keys.light,
    darkKey: keys.dark,
    primitives,
    light: pointers.light,
    dark: pointers.dark,
    anchors: kept,
    pinned,
    adjusted,
    relabelled,
  };
}

/**
 * The neutral roles a source can state a colour for, each with the step
 * the light theme paints it with and the step the dark theme does. A
 * light-first source lands on `step`; a dark-first one on `darkStep`, so
 * dark mode shows its greys and light mode reads the same scale inverted.
 * Mirrors tokens-light.css and tokens-dark.css by hand, held to both by
 * scripts/validate-theme-mirrors.mjs. In priority order: when two stated
 * greys would fold the scale, the earlier role is the one kept.
 */
export const NEUTRAL_ROLE_STEPS: ReadonlyArray<{ cssVar: string; step: string; darkStep: string }> = [
  { cssVar: "--color-bg-page-primary", step: "01", darkStep: "10" },
  { cssVar: "--color-text-primary", step: "10", darkStep: "01" },
  { cssVar: "--color-bg-container-primary", step: "00", darkStep: "09" },
  { cssVar: "--color-bg-container-border", step: "02", darkStep: "08" },
  { cssVar: "--color-text-secondary", step: "07", darkStep: "03" },
  { cssVar: "--color-text-tertiary", step: "06", darkStep: "04" },
];

/**
 * The neutral scale rebuilt through stated greys, alpha variants included
 * (each takes its step's new colour at its shipped opacity). Anchors are
 * [step, hex] in priority order. Null when none survive. The same scale
 * serves both themes, so dark mode reads the stated page grey as its ink
 * and the stated ink as its floor, the way it reads the shipped scale.
 */
export function anchoredNeutralOverrides(
  anchors: ReadonlyArray<[step: string, hex: string]>
): { overrides: Overrides; anchors: Array<[string, string]> } | null {
  const base = NEUTRALS.map(({ step, hex }) => [step, hex] as [string, string]);
  const kept = monotonicAnchors(base.map(([s]) => s), anchors);
  if (kept.length === 0) return null;
  const rebuilt = new Map(anchorRamp(base, kept));
  const overrides: Overrides = {};
  for (const { step, alphas } of NEUTRALS) {
    const hex = rebuilt.get(step)!;
    overrides[`--primitive-neutral-${step}`] = hex;
    for (const [suffix, alpha] of Object.entries(alphas ?? {})) {
      const [r, g, b] = hexToRgb(hex);
      overrides[`--primitive-neutral-${step}${suffix}`] = `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
  }
  return { overrides, anchors: kept };
}

/* ---------- radius ---------- */

const RADIUS_STEPS: ReadonlyArray<[step: string, px: number]> = [
  ["050", 2],
  ["100", 4],
  ["200", 8],
  ["300", 12],
  ["400", 16],
  ["600", 24],
  ["1200", 48],
];

/** The input radius at the shipped scale: inputs and standard containers
    sit on --radius-300, so this is what the radius lever scales from when
    a theme is fitted to a measured corner (lib/theme/design-md.ts). */
export const SHIPPED_INPUT_RADIUS_PX = RADIUS_STEPS.find(([step]) => step === "300")![1];
/** The card corner at the shipped scale (`--radius-600`, Card's corner), the
    other step a stated surface corner is read against. */
export const SHIPPED_CARD_RADIUS_PX = RADIUS_STEPS.find(([step]) => step === "600")![1];

/* ---------- density, type scale, motion, elevation ----------
   The remaining preset levers, each a scale (100 = shipped) over one
   token ladder. Like RADIUS_STEPS, every table here mirrors the token
   CSS by hand and is held to it in both directions by
   scripts/validate-theme-mirrors.mjs — a retuned or renamed step fails
   the build until the mirror moves with it. */

const GAP_STEPS: ReadonlyArray<[step: string, px: number]> = [
  ["050", 2],
  ["100", 4],
  ["200", 8],
  ["300", 12],
  ["400", 16],
  ["500", 20],
  ["1000", 40],
  ["1500", 60],
  ["2000", 80],
  ["3000", 120],
];

const PADDING_STEPS: ReadonlyArray<[step: string, px: number]> = [
  ["050", 2],
  ["100", 4],
  ["150", 6],
  ["200", 8],
  ["300", 12],
  ["400", 16],
  ["500", 20],
  ["1000", 40],
  ["1500", 60],
];

/* The row-control heights. Density scales them with the padding, as it did
   before they were tokens (a control's height was its padding then), so a
   dense theme keeps shorter controls and every row still lines up. */
const CONTROL_HEIGHT_STEPS: ReadonlyArray<[step: string, px: number]> = [
  ["800", 32],
  ["1000", 40],
];
const FONT_SIZE_STEPS: ReadonlyArray<[step: string, px: number]> = [
  ["300", 12],
  ["350", 14],
  ["400", 16],
  ["550", 22],
  ["600", 24],
  ["650", 26],
  ["750", 30],
  ["1000", 40],
  ["1200", 48],
  ["1400", 56],
  ["1600", 64],
  ["2400", 96],
  ["2900", 116],
  ["3300", 132],
];

const FONT_LINE_HEIGHT_STEPS: ReadonlyArray<[step: string, px: number]> = [
  ["400", 16],
  ["500", 20],
  ["600", 24],
  ["700", 28],
  ["800", 32],
  ["900", 36],
  ["1100", 44],
];

/** The gap ladder at the shipped scale, for fitting the density lever to
    a measured spacing scale. */
export const SHIPPED_GAP_LADDER_PX: readonly number[] = GAP_STEPS.map(([, px]) => px);

/** Paragraph copy sits on --font-size-400: the type scale lever's anchor
    when a theme is fitted to a measured body size. */
export const SHIPPED_BODY_SIZE_PX = FONT_SIZE_STEPS.find(([step]) => step === "400")![1];

/* The durations a preset may pace: the schedule scale plus orbit, the
   auto-rotation tempo Globe reads (so a slower theme turns it slower too).
   The loop-* namespace is deliberately absent: spinner and shimmer periods
   are an animation's
   identity, not a tempo, and --motion-duration-instant stays fixed
   because it exists to sit under the perception threshold. */
const MOTION_DURATION_STEPS: ReadonlyArray<[name: string, ms: number]> = [
  ["fast", 150],
  ["base", 200],
  ["slow", 300],
  ["deliberate", 400],
  ["slower", 600],
  ["orbit", 120000],
];

export type ElevationVariant = "default" | "flat" | "soft";

/* Explicit per-theme shadow values. "default" mirrors the shipped
   tokens (held to them by the mirror guard, so the no-op cannot drift);
   "flat" removes depth for print-like looks; "soft" widens and lowers
   the same geometry for a gentler float. The pinned table column's
   falloff (--shadow-table-pinned) is a scroll cue, not depth, so no
   variant touches it: every theme keeps the shipped one, flat included. */
const ELEVATION_VARIANTS: Record<
  ElevationVariant,
  Record<"light" | "dark", { floating: string; modal: string }>
> = {
  default: {
    light: { floating: "0 4px 16px rgba(0, 0, 0, 0.12)", modal: "0 8px 32px rgba(0, 0, 0, 0.2)" },
    dark: { floating: "0 4px 16px rgba(0, 0, 0, 0.55)", modal: "0 8px 32px rgba(0, 0, 0, 0.6)" },
  },
  flat: {
    light: { floating: "none", modal: "none" },
    dark: { floating: "none", modal: "none" },
  },
  soft: {
    light: { floating: "0 6px 24px rgba(0, 0, 0, 0.08)", modal: "0 12px 48px rgba(0, 0, 0, 0.14)" },
    dark: { floating: "0 6px 24px rgba(0, 0, 0, 0.45)", modal: "0 12px 48px rgba(0, 0, 0, 0.5)" },
  },
};

/** Scales the spacing ladders (gap + padding primitives). 1 = shipped. */
export function densityOverrides(scale: number): Overrides {
  const overrides: Overrides = {};
  for (const [step, px] of GAP_STEPS) {
    overrides[`--primitive-gap-${step}`] = `${Math.max(1, Math.round(px * scale))}px`;
  }
  for (const [step, px] of PADDING_STEPS) {
    overrides[`--primitive-padding-${step}`] = `${Math.max(1, Math.round(px * scale))}px`;
  }
  for (const [step, px] of CONTROL_HEIGHT_STEPS) {
    overrides[`--primitive-control-height-${step}`] = `${Math.round(px * scale)}px`;
  }
  return overrides;
}

/** Scales the type ladders (sizes + pixel line-heights together). 1 = shipped. */
export function typeScaleOverrides(scale: number): Overrides {
  const overrides: Overrides = {};
  for (const [step, px] of FONT_SIZE_STEPS) {
    overrides[`--font-size-${step}`] = `${Math.max(8, Math.round(px * scale))}px`;
  }
  for (const [step, px] of FONT_LINE_HEIGHT_STEPS) {
    overrides[`--font-line-height-${step}`] = `${Math.max(10, Math.round(px * scale))}px`;
  }
  return overrides;
}

/* motionScale is stored as a duration percentage (lower = quicker), but
   every surface that shows it to a person presents speed, where a bigger
   number means faster. Mirrored about 100 rather than inverted, so the
   lever's 50–150 range maps onto itself and a preset's 80 reads 120. These
   two are the one conversion; never write `200 - x` at a call site. */

/** The speed a person sees for a stored motionScale: 80 → 120. */
export function motionSpeedPercent(motionScale: number): number {
  return 200 - motionScale;
}

/** The stored motionScale for a speed a person picked: 120 → 80. */
export function motionScaleFromSpeed(speedPercent: number): number {
  return 200 - speedPercent;
}

/** Scales the schedule durations (never the loop-* periods). 1 = shipped. */
export function motionScaleOverrides(scale: number): Overrides {
  const overrides: Overrides = {};
  for (const [name, ms] of MOTION_DURATION_STEPS) {
    overrides[`--motion-duration-${name}`] = `${Math.round(ms * scale)}ms`;
  }
  return overrides;
}

/** The elevation variant's shadow pair for one theme. "default" is a no-op. */
export function elevationOverrides(
  variant: ElevationVariant,
  theme: "light" | "dark"
): Overrides {
  if (variant === "default") return {};
  const pair = ELEVATION_VARIANTS[variant][theme];
  return {
    "--shadow-floating": pair.floating,
    "--shadow-modal": pair.modal,
  };
}

/**
 * Scales the radius scale (0..2). `pill` keeps `--radius-pill` at its
 * shipped 999px; turning it off squares the pills to the input's corner (the
 * scaled `--radius-300`), so a button always shares its corner with the field
 * beside it.
 */
export function radiusOverrides(scale: number, pill: boolean): Overrides {
  const overrides: Overrides = {};
  for (const [step, px] of RADIUS_STEPS) {
    overrides[`--primitive-radius-${step}`] = `${Math.round(px * scale)}px`;
  }
  if (!pill) {
    // A squared button takes the input's corner, so a button and the field
    // beside it always share one corner, at any scale.
    overrides["--primitive-radius-pill"] = `${Math.round(SHIPPED_INPUT_RADIUS_PX * scale)}px`;
  }
  return overrides;
}

/* ---------- weight, tracking, icons ----------
   Three more preset levers. TYPE_STYLES mirrors the type styles' shipped
   weight and letter-spacing by hand (held to tokens-typography.css in
   both directions by scripts/validate-theme-mirrors.mjs), because both
   levers need the shipped value to know when they are a no-op, and
   tracking adds to it. `tier` says which weight lever moves a style:
   the display lever and the heading lever set their tier's weight; the
   body lever shifts its tier, so the paragraph moves to the lever and
   emphasis, overline and caption keep their distance from it. */
type TypeTier = "display" | "heading" | "body";

const TYPE_STYLES: ReadonlyArray<
  [style: string, tier: TypeTier, weight: number, trackingEm: number]
> = [
  ["mega-1", "display", 300, 0.02],
  ["mega-2", "display", 300, 0.02],
  ["display-1", "display", 300, 0.02],
  ["display-2", "display", 300, 0.015],
  ["sub-display", "display", 300, 0.015],
  ["heading-1", "heading", 600, 0.015],
  ["heading-2", "heading", 600, 0.015],
  ["heading-3", "heading", 600, 0.015],
  ["title-body", "heading", 600, -0.01],
  ["paragraph-emphasis", "body", 500, -0.01],
  ["paragraph", "body", 400, 0],
  ["paragraph-sm", "body", 400, 0],
  ["paragraph-sm-emphasis", "body", 500, 0],
  ["overline", "body", 600, 0.08],
  ["caption", "body", 400, 0],
];

const tierWeight = (tier: TypeTier) =>
  TYPE_STYLES.find(([, t]) => t === tier)![2];

/** The shipped display-tier weight: the display lever's no-op position. */
export const SHIPPED_DISPLAY_WEIGHT = tierWeight("display");
/** The shipped heading-tier weight: the heading lever's no-op position. */
export const SHIPPED_HEADING_WEIGHT = tierWeight("heading");
/** The paragraph style's shipped weight: the body lever's no-op position.
    The body tier's reference is the paragraph, not its first style, since
    emphasis and overline sit above it by design. */
export const SHIPPED_BODY_WEIGHT = TYPE_STYLES.find(([style]) => style === "paragraph")![2];

/** The paragraph style's shipped tracking, in em: the tracking lever adds
    to it, so a fitted lever position is the measured tracking minus this. */
export const SHIPPED_PARAGRAPH_TRACKING_EM = TYPE_STYLES.find(
  ([style]) => style === "paragraph"
)![3];
/** The display tier's shipped tracking, in em (Display 1's): the other
    style an importer reads a stated tracking from, since a brand's tight
    headlines are its signature and rift's display tier opens by default. */
export const SHIPPED_DISPLAY_TRACKING_EM = TYPE_STYLES.find(
  ([style]) => style === "display-1"
)![3];

/* ---------- tones: the logo and the type tiers ----------
   Four colour roles a theme can set apart from its action colour: the
   logo (`--color-brand-mark`, its gradient end and `--color-product-mark`),
   the display tier (`--color-text-display`), the heading tier
   (`--color-text-heading`) and running text (`--color-text-primary`). Each
   aliases its usual colour until a theme gives it a tone. A tone names a
   colour family, never a step: the step is chosen per mode, as the one
   nearest the family's key (for running text, nearest the ink end) that
   still clears the role's contrast against both the page and the card
   fill. So a yellow display tier is the yellow key on a dark page and a
   deep olive on a light one, and blue text is a navy ink. Read from the
   overrides already composed, so a rebased ramp, a tinted neutral scale
   and the Advanced colours all count. */

/** The tones a type tier can take: the ink (the neutral text colour) or
    one of the chromatic families. */
export const TEXT_TONES = ["ink", "red", "orange", "yellow", "green", "teal", "blue", "purple"] as const;

export type TextTone = (typeof TEXT_TONES)[number];

/** The logo's tones: the action colour it wears by default, or any text
    tone. */
export const LOGO_TONES = ["action", ...TEXT_TONES] as const;

export type LogoTone = (typeof LOGO_TONES)[number];

/** The logo gradient's second stop: "matched" matches the first (its next
    step, as the action's pressed step follows its fill), or any text
    tone for a two-colour mark. */
export const LOGO_END_TONES = ["matched", ...TEXT_TONES] as const;

export type LogoEndTone = (typeof LOGO_END_TONES)[number];

/** Each tone's name in the picker. */
export const TEXT_TONE_LABELS: Record<LogoTone | LogoEndTone, string> = {
  matched: "Matched",
  action: "Action",
  ink: "Ink",
  red: "Red",
  orange: "Orange",
  yellow: "Yellow",
  green: "Green",
  teal: "Teal",
  blue: "Blue",
  purple: "Purple",
};

/** The contrast each role's tone must hold against the page and the card
    fill. The logo is a graphic and display type is only ever large, so
    both take the 3:1 minimum; headings and running text reach sizes that
    need the body-text one. scripts/validate-theme-presets.mjs checks the
    same minimums on every shipped theme. */
export const TIER_TONE_MIN_CONTRAST = { logo: 3, display: 3, heading: 4.5, text: 4.5 } as const;

export type ToneRole = keyof typeof TIER_TONE_MIN_CONTRAST;

/** The four tones a theme sets. */
export interface ThemeTones {
  logo: LogoTone;
  logoEnd: LogoEndTone;
  display: TextTone;
  heading: TextTone;
  text: TextTone;
}

/** Every role on its usual colour: the logo on the action, type in the ink. */
export const DEFAULT_TONES: ThemeTones = { logo: "action", logoEnd: "matched", display: "ink", heading: "ink", text: "ink" };

/** The colour role a type style reads, by its token stem ("display-1",
    "heading-2", "paragraph"): display-tier styles take the display role,
    heading-tier styles the heading role, everything else running text. Any
    surface that renders a style outside its own component's CSS (a type
    specimen, a sample row) colours it through this, so a theme's tones show
    there as they do on a page. */
export function typeStyleColour(stem: string): string {
  if (/^(mega-[12]|display-[12]|sub-display)$/.test(stem)) return "var(--color-text-display)";
  if (/^heading-[123]$/.test(stem)) return "var(--color-text-heading)";
  return "var(--color-text-primary)";
}

/** The neutral ink step per mode, as the token files set the primary text. */
const INK_STEP = { light: "10", dark: "01" } as const;

/** The step a tone's family resolves to in one mode, or null when no step
    holds the role's contrast (the role then keeps its usual colour). */
export function tierToneStep(
  ramp: Exclude<TextTone, "ink">,
  role: ToneRole,
  current: Overrides,
  theme: "light" | "dark"
): string | null {
  const neutral = (step: string) =>
    current[`--primitive-neutral-${step}`] ?? NEUTRALS.find((n) => n.step === step)!.hex;
  const grounds = theme === "dark" ? [neutral("10"), neutral("09")] : [neutral("01"), neutral("00")];
  const steps = CHROMATIC_RAMPS.find((r) => r.name === ramp)!.steps;
  /* Running text wants an ink with a hue in it, so it starts from the far
     end of the ramp; every other role starts from the key. */
  const target = role === "text" ? INK_STEP[theme] : "07";
  const targetIndex = steps.findIndex(([step]) => step === target);
  const min = TIER_TONE_MIN_CONTRAST[role];
  /* Nearest the target first; on a tie, the side that moves away from the
     page (deeper on a light page, lighter on a dark one). */
  const order = steps
    .map(([step, hex], i) => ({ step, hex: current[`--primitive-${ramp}-${step}`] ?? hex, i }))
    .sort((a, b) => {
      const d = Math.abs(a.i - targetIndex) - Math.abs(b.i - targetIndex);
      if (d !== 0) return d;
      return theme === "dark" ? a.i - b.i : b.i - a.i;
    });
  const pick = order.find(({ hex }) => grounds.every((g) => contrastRatio(hex, g) >= min));
  return pick ? pick.step : null;
}

/** The tone roles' overrides for one mode, as `var(--primitive-…)`
    pointers. A role on its usual colour emits nothing, with one exception:
    once running text takes a tone, a type tier on the ink points at the
    neutral ink itself, so "ink" always means the neutral, never the toned
    text. Applied after every other lever, since it reads the ramps and
    greys as they finally stand. */
export function tierToneOverrides(tones: ThemeTones, current: Overrides, theme: "light" | "dark"): Overrides {
  const overrides: Overrides = {};
  const ink = `var(--primitive-neutral-${INK_STEP[theme]})`;
  const pointer = (tone: Exclude<TextTone, "ink">, role: ToneRole) => {
    const step = tierToneStep(tone, role, current, theme);
    return step ? { tone, step } : null;
  };
  const ref = (tone: string, step: string) => `var(--primitive-${tone}-${step})`;

  if (tones.text !== "ink") {
    const p = pointer(tones.text, "text");
    if (p) overrides["--color-text-primary"] = ref(p.tone, p.step);
  }
  const textToned = "--color-text-primary" in overrides;
  for (const [role, cssVar] of [
    ["display", "--color-text-display"],
    ["heading", "--color-text-heading"],
  ] as const) {
    const tone = tones[role];
    if (tone === "ink") {
      if (textToned) overrides[cssVar] = ink;
      continue;
    }
    const p = pointer(tone, role);
    if (p) overrides[cssVar] = ref(p.tone, p.step);
  }

  if (tones.logo === "ink") {
    overrides["--color-brand-mark"] = ink;
    overrides["--color-brand-mark-end"] = ink;
    overrides["--color-product-mark"] = ink;
  } else if (tones.logo !== "action") {
    const p = pointer(tones.logo, "logo");
    if (p) {
      /* The gradient's end steps away from the page, as the action's
         pressed step does, inside the ramp. */
      const i = Number(p.step) + (theme === "dark" ? -1 : 1);
      const end = String(Math.min(11, Math.max(0, i))).padStart(2, "0");
      overrides["--color-brand-mark"] = ref(p.tone, p.step);
      overrides["--color-brand-mark-end"] = ref(p.tone, end);
      overrides["--color-product-mark"] = ref(p.tone, p.step);
    }
  }
  /* A second colour for a two-tone mark: the end stop alone takes it, so
     the gradient runs from the logo colour into this one. The product
     mark is a flat disc and keeps the first colour. */
  if (tones.logoEnd === "ink") {
    overrides["--color-brand-mark-end"] = ink;
  } else if (tones.logoEnd !== "matched") {
    const p = pointer(tones.logoEnd, "logo");
    if (p) overrides["--color-brand-mark-end"] = ref(p.tone, p.step);
  }
  return overrides;
}

/** Whether a custom property is a primitive (a raw ramp step), as opposed
    to a semantic role: what the composer asks before putting a stated step
    back after a ramp rebase. */
export const isPrimitiveName = (name: string): boolean => /^--primitive-[a-z]+-\d/.test(name);

/* ---------- quiet text and link text hold their contrast ----------
   The last pass of a composed theme. A fitted or tinted grey scale moves
   the steps the secondary and tertiary text read, and a re-keyed action
   ramp moves the link colour, so a theme can pass every other gate and
   still write tertiary text at 4:1. This reads the greys and the action
   ramp as everything above leaves them and repairs only what falls under
   the text minimum on the page or a card; a theme that already holds gets
   nothing. A grey role is repaired at its own step (the step's colour
   moves away from the page by the least that holds, so secondary and
   tertiary stay apart); the link colour, a focused field's border and a
   field's error text step along their own ramp, and take the ink when no
   step of it holds. */

/** WCAG AA for running text, the floor for every text role. */
export const QUIET_TEXT_MIN_CONTRAST = 4.5;

/** The coloured marks the pass holds, each with its minimum (text for the
    link colour and a field's error message, the graphic minimum for a
    focused field's border) and the ramp and step it reads when no theme
    re-points it. The steps mirror tokens-light.css and tokens-dark.css by
    hand, held to both by scripts/validate-theme-mirrors.mjs. */
const ACTION_MARK_REPAIRS: ReadonlyArray<{ cssVar: string; min: number; ramp: string; shipped: { light: string; dark: string } }> = [
  { cssVar: "--color-action-primary-text-tertiary", min: 4.5, ramp: "teal", shipped: { light: "09", dark: "04" } },
  { cssVar: "--color-input-border-selected", min: 3, ramp: "teal", shipped: { light: "08", dark: "06" } },
  { cssVar: "--color-text-error", min: 4.5, ramp: "red", shipped: { light: "09", dark: "06" } },
];

const HEX = /^#[0-9a-f]{6}$/i;

export function textContrastRepairs(
  current: Overrides,
  theme: "light" | "dark",
  /** The roles a theme's extras name outright. A pinned role is left as
      stated; a stated grey still moves, since a grey names no role and the
      text that reads it has to be legible. */
  pinned: Overrides = {}
): Overrides {
  const neutral = (step: string) =>
    current[`--primitive-neutral-${step}`] ?? NEUTRALS.find((n) => n.step === step)!.hex;
  /* The surfaces as the theme paints them, not the steps they usually
     read: a theme may state its page outright, and dark mode's card is a
     translucent grey over the page. A value this cannot read is left out. */
  const primitive = (ramp: string, step: string) =>
    ramp === "neutral"
      ? NEUTRALS.some((n) => n.step === step) ? neutral(step) : null
      : current[`--primitive-${ramp}-${step}`] ??
        CHROMATIC_RAMPS.find((r) => r.name === ramp)?.steps.find(([s]) => s === step)?.[1] ??
        null;
  const surface = (value: string, under: string | null): string | null => {
    const text = value.trim();
    if (HEX.test(text)) return text;
    const ref = /^var\(--primitive-([a-z]+)-(\d+)(?:-a(\d+))?\)$/.exec(text);
    if (!ref) return null;
    const hex = primitive(ref[1], ref[2]);
    if (!hex || !HEX.test(hex)) return null;
    if (!ref[3]) return hex;
    return under ? rgbToHex(mix(hexToRgb(under), hexToRgb(hex), Number(ref[3]) / 100)) : null;
  };
  const dark = theme === "dark";
  const page = surface(current["--color-bg-page-primary"] ?? `var(--primitive-neutral-${dark ? "10" : "01"})`, null);
  const grounds = [
    page,
    surface(current["--color-bg-container-primary"] ?? `var(--primitive-neutral-${dark ? "09-a80" : "00"})`, page),
    surface(current["--color-bg-app-surface"] ?? `var(--primitive-neutral-${dark ? "11" : "00"})`, page),
  ].filter((hex): hex is string => hex !== null);
  if (grounds.length === 0) return {};
  const holds = (hex: string, min: number = QUIET_TEXT_MIN_CONTRAST) =>
    HEX.test(hex) && grounds.every((ground) => contrastRatio(hex, ground) >= min);
  const repairs: Overrides = {};

  const pole = theme === "dark" ? WHITE : BLACK;
  for (const { cssVar, step, darkStep } of NEUTRAL_ROLE_STEPS) {
    if (cssVar !== "--color-text-secondary" && cssVar !== "--color-text-tertiary") continue;
    /* A role a tone or an extra already points elsewhere is theirs. */
    if (cssVar in current) continue;
    const own = theme === "dark" ? darkStep : step;
    const hex = neutral(own);
    if (!HEX.test(hex) || holds(hex)) continue;
    const from = hexToRgb(hex);
    let low = 0;
    let high = 1;
    for (let i = 0; i < 16; i++) {
      const mid = (low + high) / 2;
      if (holds(rgbToHex(mix(from, pole, mid)))) high = mid;
      else low = mid;
    }
    Object.assign(repairs, neutralStepOverrides(own, rgbToHex(mix(from, pole, high))));
  }

  /* The coloured marks drawn straight on a surface: each steps
     along its own ramp, away from the page (deeper on a light one, lighter
     on a dark one), to the first step that holds, and takes the ink when
     none does. */
  for (const { cssVar, min, ramp: shippedRamp, shipped } of ACTION_MARK_REPAIRS) {
    if (cssVar in pinned) continue;
    const pointed = current[cssVar]?.trim();
    const ref = pointed ? /^var\(--primitive-([a-z]+)-(\d+)\)$/.exec(pointed) : null;
    if (pointed && !ref) continue;
    const ramp = ref ? ref[1] : shippedRamp;
    const steps = ramp === "neutral" ? null : CHROMATIC_RAMPS.find((r) => r.name === ramp)?.steps;
    if (!steps) continue;
    const hexAt = (step: string, fallback: string) => current[`--primitive-${ramp}-${step}`] ?? fallback;
    const at = steps.findIndex(([step]) => step === (ref ? ref[2] : shipped[theme]));
    if (at < 0 || holds(hexAt(...steps[at]), min)) continue;
    const onward = dark ? steps.slice(0, at).reverse() : steps.slice(at + 1);
    const pick = onward.find(([step, fallback]) => holds(hexAt(step, fallback), min));
    repairs[cssVar] = pick
      ? `var(--primitive-${ramp}-${pick[0]})`
      : `var(--primitive-neutral-${INK_STEP[theme]})`;
  }
  return repairs;
}

/** The weight levers' range. The floor and ceiling are what the picker
    faces are loaded at (see FONT_OPTIONS); a face that stops short of a
    stop renders its nearest weight. */
export const TYPE_WEIGHT_RANGE = { min: 300, max: 800, step: 100 } as const;

/** Sets the display and heading tiers' weight and shifts the body tier's:
    the paragraph lands on `bodyWeight`, and every other body style moves
    by the same amount, so emphasis stays a step above the paragraph and
    the overline two, clamped to the range the faces are loaded at. A tier
    left at its shipped weight emits nothing, so a preset's extras can
    still specialise one style. */
export function weightOverrides(
  displayWeight: number,
  headingWeight: number,
  bodyWeight: number = SHIPPED_BODY_WEIGHT
): Overrides {
  const overrides: Overrides = {};
  const bodyShift = bodyWeight - SHIPPED_BODY_WEIGHT;
  for (const [style, tier, shipped] of TYPE_STYLES) {
    const weight =
      tier === "display"
        ? displayWeight
        : tier === "heading"
          ? headingWeight
          : Math.min(TYPE_WEIGHT_RANGE.max, Math.max(TYPE_WEIGHT_RANGE.min, shipped + bodyShift));
    if (weight !== shipped) overrides[`--font-${style}-weight`] = String(weight);
  }
  return overrides;
}

/** Shifts every style's letter-spacing by `percent` of an em (1 = 0.01em),
    added to its shipped value so the scale keeps its relative shape. */
export function trackingOverrides(percent: number): Overrides {
  const overrides: Overrides = {};
  if (percent === 0) return overrides;
  for (const [style, , , shipped] of TYPE_STYLES) {
    const em = Math.round((shipped + percent / 100) * 1000) / 1000;
    overrides[`--font-${style}-letter-spacing`] = em === 0 ? "0" : `${em}em`;
  }
  return overrides;
}

/* The icon levers write the icon font's axis hooks, which are consumed
   custom properties with fallbacks in src/fonts/material-symbols.css
   rather than registry tokens. The two constants mirror those fallbacks
   (held to that file by scripts/validate-theme-mirrors.mjs). */

/** The shipped icon stroke weight: the icon weight lever's no-op position. */
export const SHIPPED_ICON_WEIGHT = 200;
/** The shipped icon fill axis: 0 is outlined. */
export const SHIPPED_ICON_FILL = 0;

/** The icon weight lever's range: the bundled font's whole `wght` axis. */
export const ICON_WEIGHT_RANGE = { min: 100, max: 700, step: 100 } as const;

/** Sets the icon font's stroke weight and fill. Components that set an
    axis themselves (a filled rating star) keep their own value. */
export function iconOverrides(weight: number, fill: boolean): Overrides {
  const overrides: Overrides = {};
  if (weight !== SHIPPED_ICON_WEIGHT) {
    overrides["--material-symbols-weight"] = String(weight);
  }
  if (fill) overrides["--material-symbols-fill"] = "1";
  return overrides;
}

/* ---------- lever ranges and vocabulary ----------
   The numeric levers' slider ranges and the word each position reads as.
   One home for both: the rail spreads a range onto its slider, and the
   theme export (theme-export.ts) describes a look in the same words the
   rail shows beside the number. scripts/validate-theme-export.mjs holds
   every lever's bands to its range, ascending and reaching the top, so a
   widened slider cannot land on a position with no name. */

export type NumericLever = "radius" | "density" | "typeScale" | "motion" | "tracking";

/** Slider ranges, in the units the rail shows (motion as speed). */
export const LEVER_RANGES: Record<
  NumericLever,
  { min: number; max: number; step: number }
> = {
  radius: { min: 0, max: 200, step: 10 },
  density: { min: 70, max: 130, step: 5 },
  typeScale: { min: 80, max: 120, step: 5 },
  motion: { min: 50, max: 150, step: 10 },
  tracking: { min: -4, max: 4, step: 0.5 },
};

/** Named bands per lever: a value reads as the first band it does not exceed. */
export const LEVER_VOCABULARY: Record<
  NumericLever,
  ReadonlyArray<{ upTo: number; word: string }>
> = {
  radius: [
    { upTo: 0, word: "Square" },
    { upTo: 70, word: "Subtle" },
    { upTo: 120, word: "Regular" },
    { upTo: 200, word: "Round" },
  ],
  density: [
    { upTo: 85, word: "Compact" },
    { upTo: 110, word: "Regular" },
    { upTo: 130, word: "Roomy" },
  ],
  typeScale: [
    { upTo: 90, word: "Small" },
    { upTo: 105, word: "Regular" },
    { upTo: 120, word: "Large" },
  ],
  motion: [
    { upTo: 80, word: "Calm" },
    { upTo: 110, word: "Regular" },
    { upTo: 150, word: "Snappy" },
  ],
  tracking: [
    { upTo: -0.5, word: "Tight" },
    { upTo: 0, word: "Regular" },
    { upTo: 4, word: "Open" },
  ],
};

/** The word a lever position reads as, e.g. `leverWord("density", 80)` is "Compact". */
export function leverWord(lever: NumericLever, value: number): string {
  const bands = LEVER_VOCABULARY[lever];
  return (bands.find((band) => value <= band.upTo) ?? bands[bands.length - 1]).word;
}

/* ---------- fonts ---------- */

export interface FontOption {
  /** Display label + dropdown value */
  label: string;
  /** CSS font-family value (quoted family + fallback) */
  family: string;
  /** Google Fonts css2 family parameter; null for the bundled default */
  googleParam: string | null;
}

/* Each face is requested at every weight the weight levers can reach
   (TYPE_WEIGHT_RANGE) that the family actually has: Google's css2 endpoint
   rejects the whole request when a listed weight is outside a family's
   range, so a list stops where the family does. */
export const FONT_OPTIONS: FontOption[] = [
  { label: "Nunito Sans (default)", family: "", googleParam: null },
  { label: "Inter", family: "'Inter', sans-serif", googleParam: "Inter:wght@300;400;500;600;700;800" },
  { label: "Roboto", family: "'Roboto', sans-serif", googleParam: "Roboto:wght@300;400;500;600;700;800" },
  { label: "Open Sans", family: "'Open Sans', sans-serif", googleParam: "Open+Sans:wght@300;400;500;600;700;800" },
  { label: "DM Sans", family: "'DM Sans', sans-serif", googleParam: "DM+Sans:wght@300;400;500;600;700;800" },
  { label: "Manrope", family: "'Manrope', sans-serif", googleParam: "Manrope:wght@300;400;500;600;700;800" },
  { label: "Plus Jakarta Sans", family: "'Plus Jakarta Sans', sans-serif", googleParam: "Plus+Jakarta+Sans:wght@300;400;500;600;700;800" },
  { label: "Poppins", family: "'Poppins', sans-serif", googleParam: "Poppins:wght@300;400;500;600;700;800" },
  { label: "Montserrat", family: "'Montserrat', sans-serif", googleParam: "Montserrat:wght@300;400;500;600;700;800" },
  { label: "Work Sans", family: "'Work Sans', sans-serif", googleParam: "Work+Sans:wght@300;400;500;600;700;800" },
  { label: "Source Sans 3", family: "'Source Sans 3', sans-serif", googleParam: "Source+Sans+3:wght@300;400;500;600;700;800" },
  { label: "IBM Plex Sans", family: "'IBM Plex Sans', sans-serif", googleParam: "IBM+Plex+Sans:wght@300;400;500;600;700" },
  { label: "Space Grotesk", family: "'Space Grotesk', sans-serif", googleParam: "Space+Grotesk:wght@300;400;500;600;700" },
  { label: "Figtree", family: "'Figtree', sans-serif", googleParam: "Figtree:wght@300;400;500;600;700;800" },
  /* The rounded faces: soft terminals are a property of the typeface, so
     no lever can supply them. */
  { label: "Nunito (rounded)", family: "'Nunito', sans-serif", googleParam: "Nunito:wght@300;400;500;600;700;800" },
  { label: "Quicksand (rounded)", family: "'Quicksand', sans-serif", googleParam: "Quicksand:wght@300;400;500;600;700" },
  { label: "Fredoka (rounded)", family: "'Fredoka', sans-serif", googleParam: "Fredoka:wght@300;400;500;600;700" },
  { label: "Lora (serif)", family: "'Lora', serif", googleParam: "Lora:wght@400;500;600;700" },
  { label: "Playfair Display (serif)", family: "'Playfair Display', serif", googleParam: "Playfair+Display:wght@400;500;600;700;800" },
  { label: "IBM Plex Mono", family: "'IBM Plex Mono', monospace", googleParam: "IBM+Plex+Mono:wght@300;400;500;600;700" },
  /* A handwriting face: neat print letters, one weight, legible down to a
     dense table, so it can carry a whole body. */
  { label: "Patrick Hand (handwriting)", family: "'Patrick Hand', cursive", googleParam: "Patrick+Hand" },
];

/**
 * The heading lever's list. "Match body" is the shipped single-face
 * system (the heading role keeps chaining to the primary token, so the
 * body lever drives everything); a real Nunito Sans entry follows because
 * the body default is Nunito only by way of the site's own next/font
 * face — splitting the other way (Nunito headings over another body face)
 * needs it loadable by name.
 */
export const HEADING_MATCH_LABEL = "Match body";

export const HEADING_FONT_OPTIONS: FontOption[] = [
  { label: HEADING_MATCH_LABEL, family: "", googleParam: null },
  { label: "Nunito Sans", family: "'Nunito Sans', sans-serif", googleParam: "Nunito+Sans:opsz,wght@6..12,300..800" },
  ...FONT_OPTIONS.slice(1),
  /* Heading-only face: a display serif too characterful for body copy. */
  { label: "Fraunces (serif)", family: "'Fraunces', serif", googleParam: "Fraunces:opsz,wght@9..144,300..800" },
  /* Heading-only face: Inter's tight-tracked sibling, requested up to
     900 because its job is heavy fintech display type — a weight the
     body faces never load. */
  { label: "Inter Tight", family: "'Inter Tight', sans-serif", googleParam: "Inter+Tight:wght@300..900" },
  /* Heading-only face: a heavy condensed grotesque cut for title cards and
     posters. One weight only, so a theme that takes it sets both heading
     tiers to 400 and lets the face carry the weight. */
  { label: "Anton (condensed)", family: "'Anton', sans-serif", googleParam: "Anton" },
  /* Heading-only face: a warm, quirky grotesque with an optical-size axis,
     so large display type draws tighter and more characterful than its
     small sizes. */
  { label: "Bricolage Grotesque", family: "'Bricolage Grotesque', sans-serif", googleParam: "Bricolage+Grotesque:opsz,wght@12..96,300..800" },
  /* Heading-only face: a brush-marker hand for titles and figures. One
     weight, so a theme that takes it sets both heading tiers to 400. */
  { label: "Caveat Brush (handwriting)", family: "'Caveat Brush', cursive", googleParam: "Caveat+Brush" },
];

/**
 * Adds a face to both pickers for the rest of the session. The playground's
 * DESIGN.md import calls it when a file names a Google face the roster does
 * not carry: the face then behaves like any roster entry (the pickers show
 * it, and the CSS and THEME.md exports find it by label). Nothing persists;
 * a reload is back to the shipped roster.
 */
export function addSessionFont(option: FontOption): void {
  if (!FONT_OPTIONS.some((f) => f.label === option.label)) FONT_OPTIONS.push(option);
  if (!HEADING_FONT_OPTIONS.some((f) => f.label === option.label)) {
    HEADING_FONT_OPTIONS.push(option);
  }
}

export function googleFontHref(googleParam: string): string {
  return `https://fonts.googleapis.com/css2?family=${googleParam}&display=swap`;
}

/* ---------- copy-paste CSS ---------- */

/** The variables an exported stylesheet reads a face from before its
    family name: the hook a self-hosted face (next/font) is pointed at. */
export const FONT_HOOKS = { primary: "--font-theme-primary", heading: "--font-theme-heading" } as const;

/** Prints a theme as paste-ready CSS: `overrides` in `:root`, and
    `darkOverrides` in a `[data-theme="dark"]` block when there are any.
    theme-export.ts decides what goes in each block; `headingFont` adds the
    heading role when it is split from the body face. */
export function buildCssSnippet(
  overrides: Overrides,
  font: FontOption,
  darkOverrides?: Overrides,
  headingFont?: FontOption
): string {
  /* A face is read from its hook first and by name second, so a project
     that self-hosts it (next/font, which renames the family) points the
     hook at its own variable, and one that loads the Google stylesheet
     needs nothing more. */
  const hooked = (family: string, hook: string) => {
    const cut = family.indexOf(",");
    return cut < 0 ? `var(${hook}, ${family})` : `var(${hook}, ${family.slice(0, cut)})${family.slice(cut)}`;
  };
  const lines: string[] = [];
  const googleParams = [font.googleParam, headingFont?.googleParam].filter(
    (p, i, all): p is string => Boolean(p) && all.indexOf(p) === i
  );
  if (googleParams.length > 0) {
    lines.push(
      `/* Load the font${googleParams.length > 1 ? "s" : ""} first, e.g.:`,
      ...googleParams.map(
        (p) => `   <link rel="stylesheet" href="${googleFontHref(p)}">`
      ),
      `   or self-host ${googleParams.length > 1 ? "them" : "it"} (next/font) and set ${[
        font.googleParam ? FONT_HOOKS.primary : null,
        headingFont?.googleParam ? FONT_HOOKS.heading : null,
      ]
        .filter(Boolean)
        .join(" and ")} to the loaded face.`,
      `*/`
    );
  }
  lines.push(":root {");
  if (font.family) {
    lines.push(`  --font-family-primary: ${hooked(font.family, FONT_HOOKS.primary)};`);
  }
  if (headingFont?.family) {
    lines.push(`  --font-family-heading: ${hooked(headingFont.family, FONT_HOOKS.heading)};`);
  }
  for (const [name, value] of Object.entries(overrides)) {
    lines.push(`  ${name}: ${value};`);
  }
  lines.push("}");
  if (darkOverrides && Object.keys(darkOverrides).length > 0) {
    lines.push("", '[data-theme="dark"] {');
    for (const [name, value] of Object.entries(darkOverrides)) {
      lines.push(`  ${name}: ${value};`);
    }
    lines.push("}");
  }
  return lines.join("\n");
}
