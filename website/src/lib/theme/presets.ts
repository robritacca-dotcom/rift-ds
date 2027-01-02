import type { DropdownOption } from "rift-ds/components/Dropdown/Dropdown";
import type { RichDropdownOption } from "rift-ds/components/RichDropdown/RichDropdown";
import { BASE_THEME_ID, SERVED_THEME_ID } from "./brand";
import {
  DEFAULT_BRAND,
  accentOverrides,
  DEFAULT_BRAND_DARK,
  DEFAULT_NEUTRAL_SEED,
  FONT_OPTIONS,
  HEADING_FONT_OPTIONS,
  SHIPPED_DISPLAY_WEIGHT,
  SHIPPED_HEADING_WEIGHT,
  SHIPPED_BODY_WEIGHT,
  SHIPPED_ICON_WEIGHT,
  actionColorPlan,
  advancedColorOverrides,
  aiGradientFadeOverrides,
  ambientFadeOverrides,
  aiGradientTonalOverrides,
  densityOverrides,
  elevationOverrides,
  iconOverrides,
  isAdvancedPristine,
  motionScaleOverrides,
  neutralOverrides,
  radiusOverrides,
  trackingOverrides,
  typeScaleOverrides,
  weightOverrides,
  type AccentSextet,
  type AdvancedColorState,
  tierToneOverrides,
  textContrastRepairs,
  isPrimitiveName,
  type ElevationVariant,
  type Overrides,
  type LogoEndTone,
  type LogoTone,
  type TextTone,
} from "./theme-overrides";

/** A preset is a saved position for EVERY lever — a complete theme, not a
    partial one. `fontLabel` must match a FONT_OPTIONS entry,
    `headingFontLabel` a HEADING_FONT_OPTIONS entry. Every lever is
    required (100 / "default" is the shipped position) so a preset can
    ship as a whole-site stylesheet: one `data-brand` attribute swaps the
    entire look, and a lever a preset forgot would silently inherit
    whatever came before it. */
export interface ThemePreset {
  label: string;
  brand: string;
  /** Theme-dependent action colour: used instead of `brand` in dark mode
      (the black & white preset flips to a white button there). */
  brandDark?: string;
  tintOn: boolean;
  tintSeed: string;
  tintStrength: number;
  radiusScale: number;
  pill: boolean;
  /** Spacing density, percent of the shipped ladders (100 = shipped). */
  density: number;
  /** Type scale, percent of the shipped size + line-height ladders. */
  typeScale: number;
  /** Schedule-motion tempo, percent of the shipped durations (never loop-*). Displayed as speed through motionSpeedPercent. */
  motionScale: number;
  /** Shadow treatment: the shipped pair, none, or the softer float. */
  elevation: ElevationVariant;
  /** Display-tier weight (Mega, Display, Sub Display); SHIPPED_DISPLAY_WEIGHT is the base look. */
  displayWeight: number;
  /** Heading-tier weight (Headings 1 to 3, Title Body); SHIPPED_HEADING_WEIGHT is the base look. */
  headingWeight: number;
  /** Body-tier weight: the paragraph's, with emphasis, overline and caption
      shifted by the same amount so they keep their distance above it;
      SHIPPED_BODY_WEIGHT is the base look. */
  bodyWeight: number;
  /** Letter-spacing offset in percent of an em, added to every style's shipped tracking (0 = shipped). */
  tracking: number;
  /** Icon stroke weight on the icon font's `wght` axis; SHIPPED_ICON_WEIGHT is the base look. */
  iconWeight: number;
  /** Filled icons instead of outlined ones. */
  iconFill: boolean;
  /** The logo's colour, apart from the action: "action" keeps the mark on
      the action colour, "ink" or a family name tones it (see
      tierToneOverrides). */
  logoTone: LogoTone;
  /** The logo gradient's second stop: "matched" follows the logo colour, a
      tone makes the mark two-colour. */
  logoEndTone: LogoEndTone;
  /** The display tier's colour (Mega, Display, Sub Display): "ink" keeps
      the neutral ink, a family name tones it. */
  displayTone: TextTone;
  /** The heading tier's colour (Headings 1 to 3), on the same terms. */
  headingTone: TextTone;
  /** Running text's colour (`--color-text-primary`): "ink" keeps the
      neutral, a family name gives the ink that family's hue. */
  textTone: TextTone;
  fontLabel: string;
  /** Heading face when split from the body face; absent means the heading
      role follows the body typeface (the shipped single-face system). */
  headingFontLabel?: string;
  /** The ambient accent sextet — the six `--color-core-accent-*` roles as
      hexes. They feed chart series 2–7 unless the extras re-point them, and are
      what the background blobs follow unless `ambient` says otherwise, so every theme must say what
      its ambient colours are. */
  accents: AccentSextet;
  /** The background shader's six blob colours (`--color-ambient-1` to
      `-6`) as hexes, for a theme that wants its ambient field tuned apart
      from the accents. Absent, each blob follows its accent slot. */
  ambient?: readonly [string, string, string, string, string, string];
  /** The AI gradient's stops. "tonal" draws all three from the action
      key's ramp (see aiGradientTonalOverrides); "fade" is the action
      colour fading toward the page, lighter in light mode and deeper in
      dark (see aiGradientFadeOverrides), the rule for an imported theme
      whose source states no gradient; absent keeps the base look's red
      and blue stops with the end stop on the key. */
  aiGradient?: "tonal" | "fade";
  /** The background shader's field. "fade" draws the six ambient roles
      from the action colour's ramp, fading toward the page per mode (see
      ambientFadeOverrides), the rule for an imported DESIGN.md; absent,
      the field follows the accents, or the hexes in `ambient`. */
  ambientField?: "fade";
  /** Hand-tuned adjacent ramp keys: every chromatic ramp re-keyed to sit
      in the theme (the action colour's own family is left to the action
      lever). Loads into the Advanced colours state. */
  advanced?: AdvancedColorState;
  /** Preset-specific extras beyond the levers (e.g. greyscale accents). A
      tier-tone role named here (`--color-text-display`, say) pins its step,
      and the tone lever's derived step gives way to it. */
  extraOverrides?: Overrides;
  /**
   * Extras that only apply in dark mode, layered over `extraOverrides`.
   * Same reason `brandDark` exists: a few action roles cannot hold one
   * value across both themes, and the derived ramp assumes the light-mode
   * shape (fills that deepen under a light label). A preset that inverts
   * that shape corrects the affected roles here.
   */
  extraOverridesDark?: Overrides;
}

/** Shorthand: an AdvancedColorState that only sets ramp keys. */
const bases = (b: Record<string, string>): AdvancedColorState => ({
  hueShift: 0,
  satScale: 100,
  bases: b,
});

/** The core themes: the base look and Smoke, the two whose contrast is
    guaranteed. Every other preset is an example: it ships and can be
    picked like any theme, but its contrast is not guaranteed. This is the
    one home of the split; the token values (`tier`), the get-started
    guide and the agent starter read it from here. The themes pages and
    the theme menus never mark it. */
export const CORE_THEME_IDS: readonly string[] = [BASE_THEME_ID, "mono"];
export type ThemeTier = "core" | "example";
export const themeTier = (id: string): ThemeTier =>
  CORE_THEME_IDS.includes(id) ? "core" : "example";

export const THEME_PRESETS: Record<string, ThemePreset> = {
  warm: {
    label: "Ember",
    brand: "#D97757",
    tintOn: true,
    tintSeed: "#C08B5C",
    tintStrength: 8,
    radiusScale: 100,
    pill: true,
    density: 100,
    typeScale: 100,
    motionScale: 100,
    elevation: "default",
    displayWeight: SHIPPED_DISPLAY_WEIGHT,
    headingWeight: SHIPPED_HEADING_WEIGHT,
    bodyWeight: SHIPPED_BODY_WEIGHT,
    tracking: 0,
    iconWeight: SHIPPED_ICON_WEIGHT,
    iconFill: false,
    logoTone: "action",
    logoEndTone: "matched",
    displayTone: "ink",
    headingTone: "ink",
    textTone: "ink",
    // The editorial pairing, and the split-face demonstration: Lora
    // carries the display personality while running text stays in a
    // humanist sans.
    fontLabel: "Source Sans 3",
    headingFontLabel: "Lora (serif)",
    // Earth sextet: every ambient colour muted toward the terracotta key.
    aiGradient: "tonal",
    accents: {
      coral: "#D4695F",
      violet: "#A5789F",
      cobalt: "#5E6FA8",
      amber: "#E0955C",
      gold: "#E7C175",
      mint: "#7FAE8F",
    },
    // The ambient field keeps the accents' gold, mint, violet and cobalt
    // and trades the coral and amber blobs for lighter tones of the key colour.
    ambient: ["#E7C175", "#7FAE8F", "#A5789F", "#5E6FA8", "#E6A792", "#F0C9BC"],
    // Light mode sets white labels on a deeper terracotta: the key holds
    // only 3.1:1 under white, so the fill steps down until it clears AA,
    // with hover a little deeper and press deeper still. The mark follows the
    // fill. Dark mode keeps the key under its dark label.
    extraOverrides: {
      "--color-action-primary-bg": "#B85A3C",
      "--color-action-primary-bg-hover": "var(--primitive-orange-08)",
      "--color-action-primary-bg-active": "var(--primitive-orange-09)",
      "--color-action-primary-text": "#FFFFFF",
      "--color-action-primary-text-active": "#FFFFFF",
      // The warning status reads the yellow ramp here: orange is
      // the action ramp, rebuilt on the terracotta key, so a warning on it
      // sat a shade from the muted red of an error and wore the button's
      // colour. Yellow keeps the three apart.
      "--color-status-warning-bg": "var(--primitive-yellow-02)",
      "--color-status-warning-border": "var(--primitive-yellow-08)",
      "--color-status-warning-text": "var(--primitive-yellow-10)",
      "--color-status-warning-icon": "var(--primitive-yellow-08)",
    },
    extraOverridesDark: {
      "--color-status-warning-bg": "var(--primitive-yellow-10)",
      "--color-status-warning-border": "var(--primitive-yellow-07)",
      "--color-status-warning-text": "var(--primitive-yellow-01)",
      "--color-status-warning-icon": "var(--primitive-yellow-07)",
      "--color-action-primary-bg": "var(--primitive-orange-07)",
      "--color-action-primary-bg-hover": "var(--primitive-orange-06)",
      "--color-action-primary-bg-active": "var(--primitive-orange-05)",
      "--color-action-primary-text": "var(--primitive-orange-11)",
      "--color-action-primary-text-active": "var(--primitive-orange-11)",
    },
    // Earthy neighbours: every hue muted and pulled a few degrees toward
    // the terracotta key. Orange is the action family, left alone.
    advanced: bases({
      red: "#D45B66",
      yellow: "#EAC57B",
      green: "#44A87D",
      teal: "#28929B",
      blue: "#3D4E9E",
      purple: "#9B67BE",
    }),
  },
  mono: {
    label: "Smoke",
    // Real neutral primitives (08 / 01), so the action colour applies as
    // semantic re-pointing at the neutral ramp instead of a rewritten teal.
    brand: "#232323",
    brandDark: "#F1F1F1",
    tintOn: false,
    tintSeed: DEFAULT_NEUTRAL_SEED,
    tintStrength: 6,
    radiusScale: 40,
    pill: false,
    // Print-like: hairlines carry the depth, shadows go entirely.
    density: 100,
    typeScale: 100,
    motionScale: 100,
    elevation: "flat",
    // Display runs two steps heavier than the base look and headings one,
    // so the large numbers and the titles hold their own on the white
    // ground. The icons take a step with them, so a glyph beside a label
    // is not the thin thing in the row.
    displayWeight: 500,
    headingWeight: 700,
    bodyWeight: SHIPPED_BODY_WEIGHT,
    tracking: 0,
    iconWeight: 300,
    iconFill: false,
    logoTone: "action",
    logoEndTone: "matched",
    displayTone: "ink",
    headingTone: "ink",
    textTone: "ink",
    fontLabel: "Inter",
    headingFontLabel: "Montserrat",
    // Spectral chromatics: every hue run clean and near full saturation,
    // keyed to sit beside the accent spectrum, so a badge, an alert or a
    // chart series is the one bright thing on a black and white page.
    // The action colour is neutral, so no family is left alone.
    advanced: bases({
      red: "#EE4566",
      orange: "#F57A3A",
      yellow: "#F2C440",
      green: "#12C98E",
      teal: "#1A9CC4",
      blue: "#3366F0",
      purple: "#8F55F5",
    }),
    // Light through glass: the ink stays black and white, and colour enters
    // only where light does. The accents are a clean spectrum, luminous but
    // a step short of neon, so the prism's
    // beams break into it (coral, amber, gold, mint, cobalt) the way
    // Blueprint's do. The AI gradient draws its default
    // red and blue stops from the spectral ramps below, so the AI entry
    // points are the one place colour sits in the chrome. Status colours
    // take the spectral ramps below. A chart leads on the blue ramp and its later
    // series draw from the same ramps (in the extras below), so a chart
    // carries the colour a badge does.
    accents: {
      coral: "#F2506F",
      violet: "#9A6BFF",
      cobalt: "#4A7BFF",
      amber: "#FF8E4A",
      gold: "#F4CF5E",
      mint: "#3EDDB0",
    },
    // The ambient field stays monochrome: every shader scene paints these
    // greys, so the washes (the field, aurora, waves) stay smoke. Only the
    // prism and the highway take the spectrum above, by a site rule in
    // globals.css that re-points these roles at the accents on their band
    // alone.
    ambient: ["#C9C9C9", "#ADADAD", "#8F8F8F", "#5C5C5C", "#707070", "#A7A7A7"],
    // A crisp white ground in light mode, cards white on it and parted by
    // quiet hairlines; the app shell keeps its off-grey, so a rail still
    // reads a step off the page. Dark mode runs on soft charcoals rather
    // than black.
    //
    // Colour: the spectral ramps keep their bright 07 keys, but their deep
    // steps (08 to 11) are rebuilt at the key's own hue and saturation
    // instead of mixed toward black, which turned them brown and olive.
    // Status text, trends and badges ride those deep steps, so they read
    // as colour, not mud; 08 is the brightest step that holds AA on its
    // own 02 wash. The chart leads on the blue ramp rather than the black key.
    extraOverrides: {
      // Soft surfaces: the light greys are re-keyed gentler (01 an
      // off-white floor, 02 a quiet hairline, 03 the old 02, so a field
      // keeps its edge); cards stay crisp white on the white content plane,
      // edged a step darker (03), as are a neutral button and a table's
      // lines, so a card, a control and a row read as objects on white;
      // a plain divider drops to the quiet hairline. Dark mode restores
      // these three steps below, since its text reads them.
      "--primitive-neutral-01": "#F5F5F5",
      "--primitive-neutral-01-a01": "rgba(245, 245, 245, 0.01)",
      "--primitive-neutral-01-a60": "rgba(245, 245, 245, 0.6)",
      "--primitive-neutral-01-a82": "rgba(245, 245, 245, 0.82)",
      "--primitive-neutral-02": "#EAEAEA",
      "--primitive-neutral-02-a50": "rgba(234, 234, 234, 0.5)",
      "--primitive-neutral-02-a80": "rgba(234, 234, 234, 0.8)",
      "--primitive-neutral-03": "#D6D6D6",
      "--primitive-neutral-03-a80": "rgba(214, 214, 214, 0.8)",
      // The key stays on its own step: the action reads 08 as #232323 in
      // light mode, where the shared scale has lifted it.
      "--primitive-neutral-08": "#232323",
      "--primitive-neutral-08-a50": "rgba(35, 35, 35, 0.5)",
      "--primitive-neutral-08-a80": "rgba(35, 35, 35, 0.8)",
      "--color-bg-page-primary": "var(--primitive-neutral-00)",
      "--color-bg-container-tertiary": "var(--primitive-neutral-03)",
      "--color-bg-container-border": "var(--primitive-neutral-03)",
      "--color-action-neutral-border": "var(--primitive-neutral-03)",
      "--color-input-border-primary": "var(--primitive-neutral-03)",
      "--color-divider": "var(--primitive-neutral-02)",
      "--color-table-header-bg": "var(--primitive-neutral-02-a50)",
      "--color-table-divider": "var(--primitive-neutral-03)",
      "--color-table-border": "var(--primitive-neutral-03)",
      "--color-status-positive-text": "var(--primitive-green-08)",
      "--color-status-warning-text": "var(--primitive-orange-08)",
      "--color-status-error-text": "var(--primitive-red-08)",
      "--color-trend-up": "var(--primitive-green-08)",
      "--color-trend-down": "var(--primitive-red-08)",
      "--color-chart-series-1": "var(--primitive-blue-07)",
      "--color-chart-series-2": "var(--primitive-green-07)",
      "--color-chart-series-3": "var(--primitive-yellow-07)",
      "--color-chart-series-4": "var(--primitive-red-07)",
      "--color-chart-series-5": "var(--primitive-purple-07)",
      "--color-chart-series-6": "var(--primitive-orange-07)",
      "--color-chart-series-7": "var(--primitive-teal-07)",
      "--primitive-red-08": "#B61131",
      "--primitive-red-09": "#891028",
      "--primitive-red-10": "#3E141C",
      "--primitive-red-11": "#290F14",
      "--primitive-orange-08": "#A53E08",
      "--primitive-orange-09": "#762E09",
      "--primitive-orange-10": "#402212",
      "--primitive-orange-11": "#2A180E",
      "--primitive-yellow-08": "#816209",
      "--primitive-yellow-09": "#544008",
      "--primitive-yellow-10": "#3F3313",
      "--primitive-yellow-11": "#2A230F",
      "--primitive-green-08": "#0A7553",
      "--primitive-green-09": "#084934",
      "--primitive-green-10": "#143E30",
      "--primitive-green-11": "#0F2921",
      "--primitive-teal-08": "#126D89",
      "--primitive-teal-09": "#0F4C5F",
      "--primitive-teal-10": "#15333C",
      "--primitive-teal-11": "#102228",
      "--primitive-blue-08": "#1B54EE",
      "--primitive-blue-09": "#1444C8",
      "--primitive-blue-10": "#131F3F",
      "--primitive-blue-11": "#0F1629",
      "--primitive-purple-08": "#6F24F2",
      "--primitive-purple-09": "#5912D6",
      "--primitive-purple-10": "#23123F",
      "--primitive-purple-11": "#180E2A",
    },
    extraOverridesDark: {
      // The light steps come back for dark mode's text and icons.
      "--primitive-neutral-01": "#F1F1F1",
      "--primitive-neutral-01-a01": "rgba(241, 241, 241, 0.01)",
      "--primitive-neutral-01-a60": "rgba(241, 241, 241, 0.6)",
      "--primitive-neutral-01-a82": "rgba(241, 241, 241, 0.82)",
      "--primitive-neutral-02": "#D6D6D6",
      "--primitive-neutral-02-a50": "rgba(214, 214, 214, 0.5)",
      "--primitive-neutral-02-a80": "rgba(214, 214, 214, 0.8)",
      "--primitive-neutral-03": "#BCBCBC",
      "--primitive-neutral-03-a80": "rgba(188, 188, 188, 0.8)",
      // The shared scale's 08 comes back for dark mode (the light block
      // above pins Smoke's key there); the rest of the dark charcoals are
      // the base theme's.
      "--primitive-neutral-08": "#2A2A2A",
      "--primitive-neutral-08-a50": "rgba(42, 42, 42, 0.5)",
      "--primitive-neutral-08-a80": "rgba(42, 42, 42, 0.8)",
      // The dark ground keeps its own page and the container ramp; the
      // light mode's re-pointing above is undone here, and the rules
      // drop to the hairline. A card's edge stays on it too: the darker
      // edge is light mode's alone.
      "--color-bg-page-primary": "var(--primitive-neutral-10)",
      "--color-bg-container-tertiary": "var(--primitive-neutral-08)",
      "--color-bg-container-border": "var(--primitive-neutral-08)",
      // A neutral button keeps the base theme's edge here, stated because
      // the light block's value would otherwise carry into dark mode.
      "--color-action-neutral-border": "var(--primitive-neutral-07)",
      "--color-input-border-primary": "var(--primitive-neutral-07)",
      "--color-divider": "var(--primitive-neutral-08)",
      "--color-table-header-bg": "var(--primitive-neutral-08-a50)",
      "--color-table-divider": "var(--primitive-neutral-08)",
      "--color-table-border": "var(--primitive-neutral-08)",
      // Status text takes the 03 tint, not the near-white 01, so a dark
      // badge reads as its colour.
      "--color-status-positive-text": "var(--primitive-green-03)",
      "--color-status-warning-text": "var(--primitive-orange-03)",
      "--color-status-error-text": "var(--primitive-red-03)",
      "--color-status-info-text": "var(--primitive-blue-03)",
      "--color-trend-up": "var(--primitive-green-07)",
      "--color-trend-down": "var(--primitive-red-07)",
      // Smoke's key flips to near-white in dark mode, so the two blobs that
      // carry its lighter tones flip with it.
      "--color-ambient-5": "#F6F6F6",
      "--color-ambient-6": "#F9F9F9",
    },
  },
  contrast: {
    label: "Blueprint",
    // Royal blue on the light page, where the electric key read thin; dark
    // mode takes the electric key, which glows on the night ground, lifted
    // just far enough that the focus ring drawn in it clears 3:1 on the
    // page, a card and a sidebar.
    brand: "#1238D4",
    brandDark: "#275AFF",
    tintOn: true,
    tintSeed: "#003DFF",
    tintStrength: 4,
    // Drafting-table corners: squarer than Getaway, rounder than Smoke,
    // and no pill anywhere.
    radiusScale: 60,
    pill: false,
    density: 100,
    typeScale: 100,
    motionScale: 100,
    elevation: "default",
    displayWeight: SHIPPED_DISPLAY_WEIGHT,
    headingWeight: SHIPPED_HEADING_WEIGHT,
    bodyWeight: SHIPPED_BODY_WEIGHT,
    tracking: 0,
    iconWeight: SHIPPED_ICON_WEIGHT,
    iconFill: false,
    logoTone: "action",
    logoEndTone: "matched",
    displayTone: "ink",
    headingTone: "ink",
    textTone: "ink",
    fontLabel: "IBM Plex Sans",
    // Electric sextet: the ambient palette run hot around the blue key.
    accents: {
      coral: "#FF3D7A",
      violet: "#7A3DFF",
      cobalt: "#2E5BFF",
      amber: "#FF8A3D",
      gold: "#FFC53D",
      mint: "#00E0B8",
    },
    // Electric neighbours: every hue saturated up to sit beside the
    // blue key. Blue is the action family, left alone.
    advanced: bases({
      red: "#FF2E63",
      orange: "#FF6B2E",
      yellow: "#FFC72E",
      green: "#00D68F",
      teal: "#00A8E8",
      purple: "#8A2EFF",
    }),
    // Light mode sets the main content (the page, an app's surface) on
    // crisp white, with the app shell on the grey and the cards white on
    // the page; dark mode keeps the base look's planes.
    extraOverrides: {
      "--color-bg-page-primary": "#FFFFFF",
      "--color-bg-app-shell": "var(--primitive-neutral-01)",
      "--color-bg-app-surface": "#FFFFFF",
      // The sent bubble in the action's family, a step deeper than the
      // button, so the person's turn reads as theirs and the send button
      // still reads as the action. Both modes.
      "--color-chat-bubble-sent-bg": "var(--primitive-blue-08)",
      "--color-chat-bubble-sent-text": "var(--primitive-neutral-00)",
    },
    extraOverridesDark: {
      "--color-bg-page-primary": "var(--primitive-neutral-10)",
      "--color-bg-app-shell": "var(--primitive-neutral-09)",
      "--color-bg-app-surface": "var(--primitive-neutral-11)",
      // The electric key reads thin as a mark on the night ground, so the
      // logo lifts two steps up the ramp, its gradient one more.
      "--color-brand-mark": "var(--primitive-blue-05)",
      "--color-brand-mark-end": "var(--primitive-blue-04)",
      "--color-product-mark": "var(--primitive-blue-05)",
      // The label takes the ramp's next step toward white, so it holds
      // 4.5:1 on the lifted key.
      "--color-action-primary-text": "var(--primitive-blue-01)",
    },
  },
  coral: {
    label: "Getaway",
    // Hospitality-brand look in the Airbnb direction: the coral key lands
    // in the red family, so the lever rebases red and every other hue is
    // re-keyed toward the travel palette (a beach teal, a sunset orange).
    // The key sits deeper than the reference coral so the button label can
    // clear WCAG AA; the bright coral lives on in the accent sextet.
    brand: "#D9234E",
    tintOn: false,
    tintSeed: DEFAULT_NEUTRAL_SEED,
    tintStrength: 6,
    // Rounded but never pill: friendly 8px-feel buttons, like a booking
    // card's reserve button rather than a chip.
    radiusScale: 100,
    pill: false,
    // Hospitality float: the softer, lower shadow pair.
    density: 100,
    typeScale: 100,
    motionScale: 100,
    elevation: "soft",
    displayWeight: SHIPPED_DISPLAY_WEIGHT,
    headingWeight: SHIPPED_HEADING_WEIGHT,
    bodyWeight: SHIPPED_BODY_WEIGHT,
    tracking: 0,
    iconWeight: SHIPPED_ICON_WEIGHT,
    iconFill: false,
    logoTone: "action",
    logoEndTone: "matched",
    displayTone: "ink",
    headingTone: "ink",
    textTone: "ink",
    fontLabel: "DM Sans",
    headingFontLabel: "Poppins",
    // Sunset sextet: the ambient palette leans warm around the coral key.
    aiGradient: "tonal",
    accents: {
      coral: "#FF5A5F",
      violet: "#C86B98",
      cobalt: "#5E7BD0",
      amber: "#FF8E3C",
      gold: "#FFC24B",
      mint: "#2EBFA5",
    },
    // The ambient field keeps the accents' gold, mint, violet and cobalt
    // and trades the coral and amber blobs for lighter tones of the key colour.
    ambient: ["#FFC24B", "#2EBFA5", "#C86B98", "#5E7BD0", "#E6708C", "#F0A7B8"],
    // Red is the action family, left alone.
    advanced: bases({
      orange: "#FC642D",
      yellow: "#F5B93F",
      green: "#3FA97C",
      teal: "#00A699",
      blue: "#4A7BD0",
      purple: "#A6527F",
    }),
    // The derived label (a 02-step pink) tops out below AA on any fill
    // that still reads coral — lift it to plain white, the reference
    // brand's own label colour.
    extraOverrides: {
      "--color-action-primary-text": "var(--primitive-neutral-00)",
      // The sent bubble in the action's coral, a step deeper than the
      // button, under the same white label. Both modes.
      "--color-chat-bubble-sent-bg": "var(--primitive-red-08)",
      "--color-chat-bubble-sent-text": "var(--primitive-neutral-00)",
    },
  },
  plum: {
    label: "Signal",
    // A bright safety orange with a deep navy second tone, on crisp white
    // in light mode. The orange is the key, so buttons, focus and the
    // selected state come from it; it is bright enough that the lever
    // derives near-black labels over it, which dark mode keeps, while light
    // mode deepens the fill under white labels (the extras below). The
    // second tone is the purple ramp, re-keyed below to navy: it carries
    // the headlines in light mode, and turns to a pale sky blue in dark
    // mode. The mark stays on the orange.
    brand: "#FF5F1F",
    // A slate-blue seed: the greys land cool (the cards and the app shell
    // take the lightest in light mode), and the hairlines and secondary text
    // pick up a blue cast.
    tintOn: true,
    tintSeed: "#3A5A8C",
    tintStrength: 8,
    // Enterprise-crisp: 4px buttons and inputs, tight cards, no pill.
    radiusScale: 30,
    pill: false,
    density: 100,
    typeScale: 100,
    motionScale: 100,
    // Flat: surfaces separate by tone and hairline, never by shadow.
    elevation: "flat",
    // One semibold weight for every headline tier over regular text, with a
    // whisper of open tracking on the text (the display tiers are pulled
    // tight in the extras below).
    displayWeight: 600,
    headingWeight: 600,
    bodyWeight: SHIPPED_BODY_WEIGHT,
    tracking: 1,
    iconWeight: 400,
    iconFill: false,
    // The two tones split the page: orange for the mark and the click,
    // navy for the headlines, and the headings in plain ink.
    logoTone: "action",
    logoEndTone: "matched",
    displayTone: "purple",
    headingTone: "ink",
    textTone: "ink",
    // A warm grotesk pairing: Bricolage Grotesque's medium headlines over
    // Figtree, a friendly geometric for the text.
    fontLabel: "Figtree",
    headingFontLabel: "Bricolage Grotesque",
    // Blue-led: the chart series after the orange key run signal blue,
    // sky, peach, deep blue, teal and cyan (series 2 to 7 read mint, gold,
    // coral, violet, amber, cobalt), so the charts read as blues with one
    // warm counterpoint.
    accents: {
      mint: "#2F6FDE",
      gold: "#8FB8F0",
      coral: "#FFB37A",
      violet: "#1F4FA0",
      amber: "#1E9E8A",
      cobalt: "#5CC8E8",
    },
    // The field is the two tones alone: navy at three depths moving
    // through orange and a paler peach.
    ambient: ["#FF5F1F", "#14284B", "#2F6FDE", "#FFB37A", "#8FB8F0", "#FF5F1F"],
    // Cool neighbours, with purple re-keyed from violet to navy so the
    // second tone has a full ramp of its own. Orange is the action family,
    // left alone.
    advanced: bases({
      purple: "#14284B",
      red: "#D93B4A",
      yellow: "#F5B93F",
      green: "#2E9E6E",
      teal: "#1E9E8A",
      blue: "#2F6FDE",
    }),
    extraOverrides: {
      // The orange is too bright to carry the light labels the lever
      // derives, so the labels are pinned to the deepest navy and the hover
      // and pressed fills brighten away from them instead of deepening.
      // Light mode deepens the fill until white labels hold AA (the key
      // gives 3:1 under white), hover and press each a step deeper, and the mark
      // follows. Dark mode keeps the bright key under navy labels (below).
      "--color-action-primary-bg": "#CC4512",
      "--color-action-primary-text": "#FFFFFF",
      "--color-action-primary-text-active": "#FFFFFF",
      "--color-action-primary-bg-hover": "var(--primitive-orange-08)",
      "--color-action-primary-bg-active": "var(--primitive-orange-09)",
      // The AI gradient crosses from blue to the key: signal blue, a
      // lighter blue, then the orange, all bright enough to read on a
      // white card (dark mode lifts the blues further below).
      "--color-ai-gradient-start": "var(--primitive-blue-07)",
      "--color-ai-gradient-mid": "var(--primitive-blue-05)",
      "--color-ai-gradient-end": "var(--primitive-orange-07)",
      // Tight headlines: the display tiers ship with open tracking, these
      // close it the way a medium-weight grotesk wants.
      "--font-mega-1-letter-spacing": "-0.025em",
      "--font-mega-2-letter-spacing": "-0.025em",
      "--font-display-1-letter-spacing": "-0.022em",
      "--font-display-2-letter-spacing": "-0.018em",
      "--font-sub-display-letter-spacing": "-0.012em",
      // The headlines sit a step deeper than the mark, a richer navy
      // against the cool page.
      "--color-text-display": "var(--primitive-purple-08)",
      // The cards and the inset surface sit on step 00, pinned to pure
      // white, so the content reads as white paper on the blue-grey floor
      // (dark mode re-tints the neutrals below).
      "--primitive-neutral-00": "#FFFFFF",
      "--primitive-neutral-00-a01": "rgba(255, 255, 255, 0.01)",
      "--primitive-neutral-00-a60": "rgba(255, 255, 255, 0.6)",
      "--primitive-neutral-00-a90": "rgba(255, 255, 255, 0.9)",
      "--primitive-neutral-01": "#EEF1F6",
      "--primitive-neutral-01-a01": "rgba(238, 241, 246, 0.01)",
      "--primitive-neutral-01-a60": "rgba(238, 241, 246, 0.6)",
      "--primitive-neutral-01-a82": "rgba(238, 241, 246, 0.82)",
      // Light mode sets the main content (the page, an app's surface) on
      // crisp white, with the app shell on the cool grey and the cards
      // white on the page.
      "--color-bg-page-primary": "var(--primitive-neutral-00)",
      "--color-bg-app-shell": "var(--primitive-neutral-01)",
      "--color-bg-app-surface": "#FFFFFF",
    },
    // Dark mode keeps standard near-blacks, re-tinted from the slate seed so
    // every grey carries a faint blue cast. Navy has no bright step of its
    // own, so the second tone leaves the ramp here: the headlines take a
    // pale sky blue, stated as a hex.
    extraOverridesDark: {
      ...neutralOverrides("#3A5A8C", 0.07, "dark"),
      "--color-action-primary-bg": "var(--primitive-orange-07)",
      "--color-action-primary-text": "var(--primitive-purple-10)",
      "--color-action-primary-text-active": "var(--primitive-purple-10)",
      "--color-action-primary-bg-hover": "var(--primitive-orange-04)",
      "--color-action-primary-bg-active": "var(--primitive-orange-03)",
      "--color-bg-page-primary": "var(--primitive-neutral-10)",
      "--color-bg-app-shell": "var(--primitive-neutral-09)",
      "--color-bg-app-surface": "var(--primitive-neutral-11)",
      "--color-text-display": "#C9DAF5",
      // On near-black the signal blue sinks a little, so the ring starts
      // one step lighter; the mid stays a saturated blue, never a pale one,
      // so the ring keeps its colour.
      "--color-ai-gradient-start": "var(--primitive-blue-06)",
      "--color-ai-gradient-mid": "var(--primitive-blue-05)",
    },
  },
  gold: {
    label: "Volt",
    // A trading floor: one electric yellow carries every primary action
    // and value moment on a cool, blue-black ground. Light mode inverts
    // the button to an ink fill under a yellow label (so its focus ring
    // reads on white); dark mode fills it yellow under an ink label.
    brand: "#FCD535",
    // The greys are stated outright below (cool slate, not a tint), so the
    // tint lever stays off.
    tintOn: false,
    tintSeed: "#FCD535",
    tintStrength: 0,
    // Small, purposeful corners: tight on controls, a little rounder on
    // cards, and no pill.
    radiusScale: 50,
    pill: false,
    // Dense like a trading screen.
    density: 95,
    typeScale: 100,
    motionScale: 90,
    // Flat colour blocks: surfaces part on fill, never on shadow.
    elevation: "flat",
    // Numbers and headlines carry weight so they read at a glance.
    displayWeight: 700,
    headingWeight: 700,
    bodyWeight: SHIPPED_BODY_WEIGHT,
    tracking: -1,
    iconWeight: SHIPPED_ICON_WEIGHT,
    iconFill: false,
    logoTone: "action",
    logoEndTone: "matched",
    displayTone: "ink",
    headingTone: "ink",
    textTone: "ink",
    // One plain geometric face for everything, headings to figures.
    fontLabel: "Manrope",
    aiGradient: "tonal",
    // Market sextet: trading green and red, an info blue and a turquoise
    // beside two golds of the key.
    accents: {
      coral: "#F6465D",
      violet: "#2DBDB6",
      cobalt: "#3B82F6",
      amber: "#F0B90B",
      gold: "#FCD535",
      mint: "#0ECB81",
    },
    // No atmosphere: the field is the slate greys with one warm glint of
    // the key, so the yellow stays the only colour in the chrome.
    ambient: ["#2B3139", "#474D57", "#1E2329", "#707A8A", "#F0B90B", "#FCD535"],
    // Market colours: the up green, the down red, the info blue and the
    // turquoise run clean. Yellow is the action family, left alone.
    advanced: bases({
      red: "#F6465D",
      orange: "#FF8A3D",
      green: "#0ECB81",
      teal: "#2DBDB6",
      blue: "#3B82F6",
      purple: "#8A4DE8",
    }),
    // The greys, stated per mode: light runs white cards on a white page
    // with a cool hairline and slate text; dark runs a blue-black floor
    // under lifted card blocks, the hairline the same slate as a nested
    // block. Light mode's button is the ink slate under the yellow key,
    // deepening a step on hover and again on press; dark mode's is the
    // yellow under an ink label, restored below because extras apply to
    // both modes.
    extraOverrides: {
      "--primitive-neutral-00": "#FFFFFF",
      "--primitive-neutral-00-a01": "rgba(255, 255, 255, 0.01)",
      "--primitive-neutral-00-a60": "rgba(255, 255, 255, 0.6)",
      "--primitive-neutral-00-a90": "rgba(255, 255, 255, 0.9)",
      "--primitive-neutral-01": "#F5F5F5",
      "--primitive-neutral-01-a01": "rgba(245, 245, 245, 0.01)",
      "--primitive-neutral-01-a60": "rgba(245, 245, 245, 0.6)",
      "--primitive-neutral-01-a82": "rgba(245, 245, 245, 0.82)",
      "--primitive-neutral-02": "#EAECEF",
      "--primitive-neutral-02-a50": "rgba(234, 236, 239, 0.5)",
      "--primitive-neutral-02-a80": "rgba(234, 236, 239, 0.8)",
      "--primitive-neutral-03": "#CDD1D6",
      "--primitive-neutral-03-a80": "rgba(205, 209, 214, 0.8)",
      "--primitive-neutral-04": "#929AA5",
      "--primitive-neutral-05": "#848E9C",
      "--primitive-neutral-06": "#707A8A",
      "--primitive-neutral-07": "#474D57",
      "--primitive-neutral-07-a80": "rgba(71, 77, 87, 0.8)",
      "--primitive-neutral-08": "#2B3139",
      "--primitive-neutral-08-a50": "rgba(43, 49, 57, 0.5)",
      "--primitive-neutral-08-a80": "rgba(43, 49, 57, 0.8)",
      "--primitive-neutral-09": "#1E2329",
      "--primitive-neutral-09-a01": "rgba(30, 35, 41, 0.01)",
      "--primitive-neutral-09-a80": "rgba(30, 35, 41, 0.8)",
      "--primitive-neutral-09-a60": "rgba(30, 35, 41, 0.6)",
      "--primitive-neutral-09-a66": "rgba(30, 35, 41, 0.66)",
      "--primitive-neutral-10": "#181A20",
      "--primitive-neutral-10-a60": "rgba(24, 26, 32, 0.6)",
      "--primitive-neutral-10-a01": "rgba(24, 26, 32, 0.01)",
      "--primitive-neutral-11": "#0B0E11",
      // A card, a table's lines, a field and a neutral button are edged a
      // step darker (03) than a plain divider, so each reads as an object
      // on the light ground. Dark mode states its own below.
      "--color-bg-container-border": "var(--primitive-neutral-03)",
      "--color-divider": "var(--primitive-neutral-02)",
      "--color-table-divider": "var(--primitive-neutral-03)",
      "--color-table-border": "var(--primitive-neutral-03)",
      "--color-input-border-primary": "var(--primitive-neutral-03)",
      "--color-action-neutral-border": "var(--primitive-neutral-03)",
      "--color-action-primary-bg": "var(--primitive-neutral-08)",
      "--color-action-primary-bg-hover": "var(--primitive-neutral-09)",
      "--color-action-primary-bg-active": "var(--primitive-neutral-10)",
      "--color-action-primary-text": "var(--primitive-yellow-07)",
      "--color-action-primary-text-active": "var(--primitive-yellow-07)",
      // Series 1 follows the action colour by default, which the ink fill
      // would turn grey, so it stays on the key; the gold accent's series 3
      // would then repeat it, so that slot takes the info blue.
      "--color-chart-series-1": "var(--primitive-yellow-07)",
      "--color-chart-series-3": "var(--primitive-blue-07)",
    },
    extraOverridesDark: {
      "--primitive-neutral-00": "#FFFFFF",
      "--primitive-neutral-00-a01": "rgba(255, 255, 255, 0.01)",
      "--primitive-neutral-00-a60": "rgba(255, 255, 255, 0.6)",
      "--primitive-neutral-00-a90": "rgba(255, 255, 255, 0.9)",
      "--primitive-neutral-01": "#EAECEF",
      "--primitive-neutral-01-a01": "rgba(234, 236, 239, 0.01)",
      "--primitive-neutral-01-a60": "rgba(234, 236, 239, 0.6)",
      "--primitive-neutral-01-a82": "rgba(234, 236, 239, 0.82)",
      "--primitive-neutral-02": "#D0D4DA",
      "--primitive-neutral-02-a50": "rgba(208, 212, 218, 0.5)",
      "--primitive-neutral-02-a80": "rgba(208, 212, 218, 0.8)",
      "--primitive-neutral-03": "#B7BDC6",
      "--primitive-neutral-03-a80": "rgba(183, 189, 198, 0.8)",
      "--primitive-neutral-04": "#929AA5",
      "--primitive-neutral-05": "#707A8A",
      "--primitive-neutral-06": "#474D57",
      "--primitive-neutral-07": "#2B3139",
      "--primitive-neutral-07-a80": "rgba(43, 49, 57, 0.8)",
      "--primitive-neutral-08": "#1E2329",
      "--primitive-neutral-08-a50": "rgba(30, 35, 41, 0.5)",
      "--primitive-neutral-08-a80": "rgba(30, 35, 41, 0.8)",
      "--primitive-neutral-09": "#14171C",
      "--primitive-neutral-09-a01": "rgba(20, 23, 28, 0.01)",
      "--primitive-neutral-09-a80": "rgba(20, 23, 28, 0.8)",
      "--primitive-neutral-09-a60": "rgba(20, 23, 28, 0.6)",
      "--primitive-neutral-09-a66": "rgba(20, 23, 28, 0.66)",
      "--primitive-neutral-10": "#0F1216",
      "--primitive-neutral-10-a60": "rgba(15, 18, 22, 0.6)",
      "--primitive-neutral-10-a01": "rgba(15, 18, 22, 0.01)",
      "--primitive-neutral-11": "#0B0E11",
      // Cards are solid blocks a clear step off the floor; a nested block
      // and every hairline share the next slate up.
      "--color-bg-container-primary": "var(--primitive-neutral-08)",
      "--color-bg-container-primary-semi": "var(--primitive-neutral-08-a80)",
      "--color-bg-container-secondary": "var(--primitive-neutral-07)",
      "--color-bg-container-tertiary": "var(--primitive-neutral-07)",
      "--color-bg-container-border": "var(--primitive-neutral-07)",
      "--color-divider": "var(--primitive-neutral-07)",
      "--color-table-header-bg": "var(--primitive-neutral-08-a50)",
      "--color-table-divider": "var(--primitive-neutral-07)",
      "--color-table-border": "var(--primitive-neutral-07)",
      "--color-input-bg-primary": "var(--primitive-neutral-08)",
      // A field and an outline button edge a card block in the slate
      // above the hairline's, so they hold on the lifted card.
      "--color-input-border-primary": "var(--primitive-neutral-06)",
      "--color-action-neutral-border": "var(--primitive-neutral-06)",
      // Small fills on a card (an icon tile, a legend label, a neutral
      // badge) take the nested slate, a step off the card block.
      "--color-icon-bg": "var(--primitive-neutral-07)",
      "--color-label-bg": "var(--primitive-neutral-07)",
      "--color-status-neutral-bg": "var(--primitive-neutral-07)",
      // The yellow button: hover and press brighten away from the ink
      // label, skipping a step each because the ramp packs tight above
      // the key.
      "--color-action-primary-bg": "var(--primitive-yellow-07)",
      "--color-action-primary-bg-hover": "var(--primitive-yellow-04)",
      "--color-action-primary-bg-active": "var(--primitive-yellow-03)",
      "--color-action-primary-text": "var(--primitive-neutral-10)",
      "--color-action-primary-text-active": "var(--primitive-neutral-10)",
    },
  },
  zest: {
    label: "Zest",
    // Fintech-brand look in the Wise direction: a deep forest fill under a
    // bright lime label in light mode (the lime fill under a forest label
    // in dark), heavy tight display type in the forest, and whisper-grey
    // cards on a crisp white page. The key sits a few degrees
    // greener than the reference lime (#9FE870, hue 96) so it lands in the
    // GREEN family rather than yellow (the nearest-ramp split falls at
    // hue 103). Keyed into green, the positive status goes lime with it,
    // which is the point.
    brand: "#8AE86E",
    // The forest seed at a whisper: white steps to the grey-green section
    // ground, and the near-blacks pick up the warm green cast of the
    // reference's ink.
    tintOn: true,
    tintSeed: "#163300",
    tintStrength: 4,
    // Soft corners, pills kept: pill buttons and chips, cards and panels
    // a touch past the shipped scale. It sat at 140 until the rails and
    // panels read as bubbles.
    radiusScale: 110,
    pill: true,
    density: 100,
    typeScale: 100,
    motionScale: 100,
    // Tonal depth (white on grey-green) rather than cast shadows — the
    // softer float where a surface must lift at all.
    elevation: "soft",
    displayWeight: 800,
    headingWeight: SHIPPED_HEADING_WEIGHT,
    bodyWeight: SHIPPED_BODY_WEIGHT,
    tracking: 0,
    iconWeight: SHIPPED_ICON_WEIGHT,
    iconFill: false,
    logoTone: "action",
    logoEndTone: "matched",
    // The display tier in the forest: the extras pin light mode to the
    // button fill's step and keep dark mode on the neutral ink.
    displayTone: "green",
    headingTone: "ink",
    textTone: "ink",
    // The reference pairing, near enough: Inter Tight's heavy weights
    // stand in for the brand's own display grotesque over Inter text.
    fontLabel: "Inter",
    headingFontLabel: "Inter Tight",
    // The lime ramp's step 09 stops short of AA on its own pale tint, so the
    // positive status text steps one deeper in light mode (set in the
    // extras below, restored here because extras apply to both themes).
    extraOverridesDark: {
      "--color-status-positive-text": "var(--primitive-green-01)",
      // Dark mode keeps the lime fill under its forest label, so it puts
      // back everything the light flip moves.
      "--color-action-primary-bg": "var(--primitive-green-07)",
      "--color-action-primary-bg-hover": "var(--primitive-green-06)",
      "--color-action-primary-bg-active": "var(--primitive-green-05)",
      "--color-action-primary-text": "var(--primitive-green-11)",
      "--color-action-primary-text-active": "var(--primitive-green-11)",
      // The sent bubble stays the light mode's deep forest under the lime
      // label: a lime bubble beside the lime send button read as a second
      // action, and nothing written inside it held its own.
      "--color-brand-mark-end": "var(--color-action-primary-bg-active)",
      "--color-bg-page-primary": "var(--primitive-neutral-10)",
      "--color-bg-app-shell": "var(--primitive-neutral-09)",
      "--color-bg-app-surface": "var(--primitive-neutral-11)",
      "--color-text-display": "var(--color-text-primary)",
    },
    // Bright sextet: the reference's candy-bright secondaries brought up
    // to chart strength around the lime, which doubles as mint.
    aiGradient: "tonal",
    accents: {
      coral: "#FF7A66",
      violet: "#B18CFF",
      cobalt: "#5AA9E6",
      amber: "#FFA94D",
      gold: "#FFE14D",
      mint: "#8AE86E",
    },
    // The ambient field keeps the accents' gold, mint, violet and cobalt
    // and trades the coral and amber blobs for lighter tones of the key colour.
    ambient: ["#FFE14D", "#8AE86E", "#B18CFF", "#5AA9E6", "#B3F0A1", "#D0F6C5"],
    // Poster-heavy display: the display tiers ship light with open
    // tracking; Zest sets them extra-bold and pulls the tracking negative,
    // the sub-display a step lighter so the hero pair keeps its hierarchy.
    // Headings 1–3 stay at the shipped weight: only its hero type shouts.
    //
    // The light theme keeps its shipped hover/active label (a near-white
    // neutral) under a custom key, which lands near 2:1 on the darkened
    // lime hover fill — pin it to the same forest step the resting label
    // derives (Volt and Bubblegum make the same repair).
    extraOverrides: {
      // Light mode flips the action to a deep forest fill under a lime
      // label (the mark follows), on a crisp white page with white cards
      // and a light grey app shell.
      "--color-action-primary-bg": "var(--primitive-green-11)",
      "--color-action-primary-bg-hover": "var(--primitive-green-10)",
      // Pressed sinks below the ramp's darkest step, so it answers apart
      // from hover.
      "--color-action-primary-bg-active": "#182A13",
      // The mark is one forest, end to end, not the pressed near-black.
      "--color-brand-mark-end": "var(--color-action-primary-bg)",
      "--color-action-primary-text": "var(--primitive-green-07)",
      "--color-action-primary-text-active": "var(--primitive-green-07)",
      // The sent bubble in the action's forest, a step lighter than the
      // button, under the same lime label. Both modes.
      "--color-chat-bubble-sent-bg": "var(--primitive-green-10)",
      "--color-chat-bubble-sent-text": "var(--primitive-green-07)",
      "--color-bg-page-primary": "var(--primitive-neutral-00)",
      // Main content and cards on crisp white; the app shell a whisper of
      // grey off it.
      "--color-bg-app-shell": "#F6F6F5",
      "--color-bg-app-surface": "#FFFFFF",
      // Display type in the brand's deep forest, the button fill's step.
      "--color-text-display": "var(--primitive-green-11)",
      "--color-status-positive-text": "var(--primitive-green-10)",
      "--font-sub-display-weight": "700",
      "--font-mega-1-letter-spacing": "-0.03em",
      "--font-mega-2-letter-spacing": "-0.03em",
      "--font-display-1-letter-spacing": "-0.025em",
      "--font-display-2-letter-spacing": "-0.02em",
      "--font-sub-display-letter-spacing": "-0.015em",
    },
    // Fresh neighbours: every hue bright and clean beside the lime. Green
    // is the action family, left alone.
    advanced: bases({
      red: "#F0435C",
      orange: "#FF8C42",
      yellow: "#FFE14D",
      teal: "#1FB5C9",
      blue: "#3D6BE8",
      purple: "#9C5CF5",
    }),
  },
  marquee: {
    label: "Marquee",
    // A title card in mustard: it is the key, so the buttons and the AI
    // gradient come from its ramp, and the display tone below matches it.
    // A light key, so the action lever derives dark labels over the mustard
    // fill on its own.
    brand: "#C9C340",
    // The greys lean toward a deep blue-green, so the dark page is the
    // inky teal-black of a graded film still rather than a flat black.
    tintOn: true,
    tintSeed: "#1E4A52",
    tintStrength: 10,
    // Poster corners: cut almost square, no pill.
    radiusScale: 20,
    pill: false,
    density: 100,
    // A notch larger, so the condensed display type has room to shout.
    typeScale: 105,
    motionScale: 90,
    // Print-flat: depth from contrast alone.
    elevation: "flat",
    // Anton ships one weight, so both heading tiers sit at 400 and the
    // face carries the weight; the body stays at the base look's.
    displayWeight: 400,
    headingWeight: 400,
    bodyWeight: SHIPPED_BODY_WEIGHT,
    tracking: 0,
    iconWeight: 400,
    iconFill: false,
    // Mustard is the theme's one colour: the buttons and the display type
    // (the headline, its subtitle and the figures) share it, while
    // headings, running text and the mark stay in the ink, so a page reads
    // as mustard titles over a plain sign.
    logoTone: "ink",
    logoEndTone: "matched",
    displayTone: "yellow",
    headingTone: "ink",
    textTone: "ink",
    fontLabel: "Work Sans",
    headingFontLabel: "Anton (condensed)",
    // The AI gradient turns through the mustard ramp, so the hero's sweep
    // stays inside the theme's one colour.
    aiGradient: "tonal",
    // Film-still sextet: mustard and rust over cool, muddied blue-greens.
    accents: {
      coral: "#D2643E",
      violet: "#8E7FA6",
      cobalt: "#4F7F8C",
      amber: "#D69A3E",
      gold: "#C9C340",
      mint: "#7FA58C",
    },
    // The field is mostly the deep blue-green of the tint, with the
    // mustard and one rust glint moving through it.
    ambient: ["#C9C340", "#1E4A52", "#4F7F8C", "#8C8730", "#173840", "#D2643E"],
    // The yellow ramp re-keyed from a sunny yellow to a muted mustard, so
    // both modes' headline steps are drawn from it.
    advanced: bases({
      yellow: "#C9C340",
    }),
  },
  forest: {
    label: "Forest",
    // Deep-woods green, landing in the green family — dark enough that
    // the derived near-white label clears AA over it in both themes, so
    // one key serves light and dark. The brighter leaf greens live on in
    // the accent sextet.
    brand: "#23573F",
    tintOn: true,
    tintSeed: "#23573F",
    tintStrength: 6,
    // Close to Smoke's tight corners, a touch softer, and no pill: buttons
    // take the same corner as everything else.
    radiusScale: 50,
    pill: false,
    density: 100,
    typeScale: 100,
    // Unhurried — the woodland look moves at the shipped tempo under the
    // gentler float.
    motionScale: 100,
    elevation: "soft",
    displayWeight: 600,
    headingWeight: SHIPPED_HEADING_WEIGHT,
    bodyWeight: SHIPPED_BODY_WEIGHT,
    tracking: 0,
    iconWeight: SHIPPED_ICON_WEIGHT,
    iconFill: false,
    logoTone: "action",
    logoEndTone: "matched",
    displayTone: "ink",
    headingTone: "ink",
    textTone: "ink",
    // The trail-brand pairing: Montserrat's bold geometric caps-energy
    // headings over DM Sans text.
    fontLabel: "DM Sans",
    headingFontLabel: "Montserrat",
    // Deep-woods sextet: lit bark, dusk heather, shaded lake, the amber
    // light shaft, leaf-litter ochre and fern around the pine key.
    aiGradient: "tonal",
    accents: {
      coral: "#B45E4A",
      violet: "#7E6899",
      cobalt: "#446E93",
      amber: "#C97F3F",
      gold: "#C2A147",
      mint: "#4E9A6C",
    },
    // The ambient field keeps the accents' gold, mint, violet and cobalt
    // and trades the coral and amber blobs for lighter tones of the key colour.
    ambient: ["#C2A147", "#4E9A6C", "#7E6899", "#446E93", "#709282", "#A7BCB2"],
    // Trail-sign bold: the display tiers ship at a regular 400, which reads
    // thin in Montserrat — Forest sets them semibold instead, with the
    // sub-display a step lighter so the hero pair keeps its hierarchy.
    // Forest's green ramp runs darker than the shipped one, so its step 09
    // reads near-black: the up trend takes the brightest step that holds AA
    // on a light container. On dark, the whole ramp sits too low to hold AA,
    // so the up trend takes the leaf-green accent.
    extraOverrides: {
      "--font-sub-display-weight": "500",
      "--color-trend-up": "var(--primitive-green-06)",
      // Light mode sets the main content (the page, an app's surface) on
      // crisp white, with the app shell on the grey and the cards white on
      // the page.
      "--color-bg-page-primary": "#FFFFFF",
      "--color-bg-app-shell": "var(--primitive-neutral-01)",
      "--color-bg-app-surface": "#FFFFFF",
      // The warning status reads the yellow ramp here: the orange and
      // the red are both muted toward the understory and met in the middle,
      // so a warning read as an error. Yellow keeps them apart.
      "--color-status-warning-bg": "var(--primitive-yellow-02)",
      "--color-status-warning-border": "var(--primitive-yellow-08)",
      "--color-status-warning-text": "var(--primitive-yellow-10)",
      "--color-status-warning-icon": "var(--primitive-yellow-08)",
    },
    extraOverridesDark: {
      "--color-status-warning-bg": "var(--primitive-yellow-10)",
      "--color-status-warning-border": "var(--primitive-yellow-07)",
      "--color-status-warning-text": "var(--primitive-yellow-01)",
      "--color-status-warning-icon": "var(--primitive-yellow-07)",
      "--color-trend-up": "var(--color-core-accent-mint)",
      "--color-bg-page-primary": "var(--primitive-neutral-10)",
      "--color-bg-app-shell": "var(--primitive-neutral-09)",
      "--color-bg-app-surface": "var(--primitive-neutral-11)",
    },
    // Woodland neighbours: every hue muted toward the understory. Green
    // is the action family, left alone.
    advanced: bases({
      red: "#C9524B",
      orange: "#C06B32",
      yellow: "#D0A339",
      teal: "#2E8B83",
      blue: "#3A6B9C",
      purple: "#7D5BA6",
    }),
  },
  terminal: {
    label: "Terminal",
    brand: "#06D6A0",
    tintOn: true,
    tintSeed: "#06D6A0",
    tintStrength: 4,
    radiusScale: 0,
    pill: false,
    // A terminal answers fast and casts no shadows.
    density: 100,
    typeScale: 100,
    motionScale: 80,
    elevation: "flat",
    displayWeight: SHIPPED_DISPLAY_WEIGHT,
    headingWeight: SHIPPED_HEADING_WEIGHT,
    bodyWeight: SHIPPED_BODY_WEIGHT,
    tracking: 0,
    iconWeight: SHIPPED_ICON_WEIGHT,
    iconFill: false,
    logoTone: "action",
    logoEndTone: "matched",
    displayTone: "ink",
    headingTone: "ink",
    textTone: "ink",
    fontLabel: "IBM Plex Mono",
    // Phosphor band: the whole ambient sextet stays in the emerald band,
    // like a single-phosphor display.
    aiGradient: "tonal",
    accents: {
      coral: "#35D6A0",
      violet: "#3DBFA8",
      cobalt: "#2FA98F",
      amber: "#57E0B0",
      gold: "#7CE8C2",
      mint: "#06D6A0",
    },
    // The ambient field keeps the accents' gold, mint, violet and cobalt
    // and trades the coral and amber blobs for lighter tones of the key colour.
    ambient: ["#7CE8C2", "#06D6A0", "#3DBFA8", "#2FA98F", "#5DE4C1", "#9BEFD9"],
    // Phosphor neighbours: hues lean toward the emerald key, slightly
    // softened. Green is the action family, left alone.
    advanced: bases({
      red: "#E05665",
      orange: "#E09956",
      yellow: "#F1DC74",
      teal: "#1F8AA4",
      blue: "#2B59A3",
      purple: "#7E5BC8",
    }),
  },
  pink: {
    label: "Bubblegum",
    // Hot pink, landing in the red family — deep enough that the lifted
    // label clears AA over it (the tinted neutrals pull neutral-00 a
    // shade off white, so the key sits a touch under the classic
    // #DA1884); the brighter candy pinks live on in the accent sextet.
    brand: "#D0117E",
    tintOn: true,
    tintSeed: "#D0117E",
    tintStrength: 6,
    // Bubble-round: a notch past the shipped scale, pills everywhere.
    radiusScale: 120,
    pill: true,
    // A little air around everything, like the rounded faces want.
    density: 105,
    typeScale: 100,
    // Quick on its feet — playful looks answer fast.
    motionScale: 90,
    elevation: "soft",
    // Fredoka reads thin at the shipped display weight, so the display
    // tier comes up a step; headings stay at the shipped bold.
    displayWeight: 500,
    headingWeight: SHIPPED_HEADING_WEIGHT,
    bodyWeight: SHIPPED_BODY_WEIGHT,
    // Rounded letters like a touch of room.
    tracking: 0.5,
    // Chunkier strokes to sit beside the soft, heavy letterforms.
    iconWeight: 400,
    iconFill: false,
    logoTone: "action",
    logoEndTone: "matched",
    displayTone: "ink",
    headingTone: "ink",
    textTone: "ink",
    // Rounded all the way down: Fredoka's bubble headings over Nunito's
    // soft-terminal text.
    fontLabel: "Nunito (rounded)",
    headingFontLabel: "Fredoka (rounded)",
    // Candy-shop sextet: every ambient colour bright and sugared around
    // the hot-pink key.
    aiGradient: "tonal",
    accents: {
      coral: "#FF5A8A",
      violet: "#C45CFF",
      cobalt: "#5C7CFF",
      amber: "#FF9A4D",
      gold: "#FFD34D",
      mint: "#3DDCB8",
    },
    // The ambient field keeps the accents' gold, mint, violet and cobalt
    // and trades the coral and amber blobs for lighter tones of the key colour.
    ambient: ["#FFD34D", "#3DDCB8", "#C45CFF", "#5C7CFF", "#E064AB", "#ECA0CB"],
    // Candy neighbours: every hue keyed sweet and bright beside the pink.
    // Red is the action family, left alone.
    advanced: bases({
      orange: "#FF7A3D",
      yellow: "#FFC93D",
      green: "#2ED98A",
      teal: "#22C4D6",
      blue: "#4D6BFF",
      purple: "#B44DF0",
    }),
    // The derived label (a 02-step pink) tops out below AA on any fill
    // that still reads hot pink — lift it to neutral-00 (the tinted
    // near-white, same story as Getaway).
    extraOverrides: {
      "--color-action-primary-text": "var(--primitive-neutral-00)",
      "--color-action-primary-text-active": "var(--primitive-neutral-00)",
      // The sent bubble in the action's pink, a step deeper than the
      // button, under the same label. Both modes.
      "--color-chat-bubble-sent-bg": "var(--primitive-red-08)",
      "--color-chat-bubble-sent-text": "var(--primitive-neutral-00)",
    },
  },
  violet: {
    label: "Velvet",
    // A richer, more saturated violet on the light page; dark mode lifts it
    // brighter so the key still reads as jewel-toned on the night ground.
    brand: "#6A1BC2",
    brandDark: "#8B45E0",
    tintOn: true,
    tintSeed: "#9E47EF",
    tintStrength: 5,
    // Rounder than the shipped scale, pills kept — the generous corner
    // is the theme's signature.
    radiusScale: 140,
    pill: true,
    // Unhurried spacing: the look is generous, not busy.
    density: 105,
    typeScale: 100,
    motionScale: 100,
    // The gentler float suits the rounded geometry.
    elevation: "soft",
    // Playfair's lightest cut is the regular, and its contrast does the
    // work a heavy weight would: headings step down to a semibold.
    displayWeight: 500,
    headingWeight: 600,
    bodyWeight: SHIPPED_BODY_WEIGHT,
    // Drawn in a touch, the way a display serif is usually set.
    tracking: -0.5,
    iconWeight: 400,
    iconFill: false,
    logoTone: "action",
    logoEndTone: "matched",
    displayTone: "ink",
    headingTone: "ink",
    textTone: "ink",
    // The serif-over-sans split: Playfair Display's high-contrast
    // headings over Plus Jakarta Sans text.
    fontLabel: "Plus Jakarta Sans",
    headingFontLabel: "Playfair Display (serif)",
    // Violet-leaning sextet: the ambient palette calmed around the key.
    aiGradient: "tonal",
    accents: {
      coral: "#D96BA8",
      violet: "#9E47EF",
      cobalt: "#6A5BE0",
      amber: "#D9915E",
      gold: "#D9BE7A",
      mint: "#6BAE9E",
    },
    // The ambient field keeps the accents' gold, mint, violet and cobalt
    // and trades the coral and amber blobs for lighter tones of the key colour.
    ambient: ["#D9BE7A", "#6BAE9E", "#9E47EF", "#6A5BE0", "#A57BCE", "#C7AEE1"],
    // Violet-leaning neighbours, slightly calmed. Purple is the action
    // family, left alone.
    advanced: bases({
      red: "#E0568F",
      orange: "#D97B62",
      yellow: "#E8C77B",
      green: "#3FAF95",
      teal: "#4B8FB8",
      blue: "#5C63D8",
    }),
    // The sent bubble in the action's purple, a step deeper than the
    // button, under the same label. Both modes.
    extraOverrides: {
      "--color-chat-bubble-sent-bg": "var(--primitive-purple-09)",
      "--color-chat-bubble-sent-text": "var(--primitive-purple-02)",
    },
    // The key reads dim as a mark on the night ground, so the logo lifts
    // three steps up the ramp, its gradient one more. The brighter dark key
    // takes a white label: the derived lilac falls short of AA on it.
    extraOverridesDark: {
      "--color-action-primary-text": "var(--primitive-neutral-00)",
      "--color-action-primary-text-active": "var(--primitive-neutral-00)",
      "--color-brand-mark": "var(--primitive-purple-04)",
      "--color-brand-mark-end": "var(--primitive-purple-03)",
      "--color-product-mark": "var(--primitive-purple-04)",
    },
  },
};


/**
 * The selector order every theme surface renders — the landing's dot
 * row and the playground's preset picker walk this list. BASE_THEME_ID
 * ("tide") is the base look the raw token files carry (no data-brand
 * attribute).
 */
/* Every look, the base and the served ones included, walking the colour
   wheel by brand hue — red, orange, yellow, the greens, teal, blue, violet, magenta — so
   the swatch row reads as a spectrum. The served one leads the row by
   derivation below, so a change of served theme drops none. */
const HUE_ORDER: ReadonlyArray<string> = [
  "mono",
  "coral",
  "warm",
  "plum",
  "gold",
  "marquee",
  "zest",
  "forest",
  "terminal",
  BASE_THEME_ID,
  "contrast",
  "violet",
  "pink",
];

// The served theme leads, so the row opens on the look the visitor is
// already seeing; the rest keep their hue order.
export const THEME_SELECTOR_ORDER: ReadonlyArray<string> = [
  SERVED_THEME_ID,
  ...HUE_ORDER.filter((id) => id !== SERVED_THEME_ID),
];

/** The base look's display name (the BASE_THEME_ID selector entry — no
    data-brand attribute, the raw token files). Named here, beside the
    presets' own `label` fields, so every selector surface reads the same
    registry rather than hardcoding a string. */
export const DEFAULT_THEME_LABEL = "Tide";

/** One sentence on each theme's character, the base look's included, keyed
    by theme id. Shown under the theme's name on its specimen page
    (/foundations/themes/<id>). scripts/validate-theme-presets.mjs holds it
    to THEME_SELECTOR_ORDER in both directions. */
export const THEME_TAGLINES: Readonly<Record<string, string>> = {
  [BASE_THEME_ID]: "The base look: a calm teal on quiet surfaces, set in one friendly face.",
  warm: "Warm and bookish, a serif heading over an easy sans, like a well-loved paperback.",
  mono: "Black and white on flat surfaces with tight corners, with colour kept for light, status and charts.",
  marquee: "A film title card, heavy condensed headlines and buttons in mustard over an inky blue-green page with square corners.",
  contrast: "Precise and engineered, a royal blue that turns electric in the dark, with drafting-table corners and one technical face.",
  coral: "Sunny and welcoming, a hospitality look of coral warmth and soft, round corners.",
  plum: "Bright and confident, safety-orange buttons and navy headlines in a quirky grotesk on crisp white, over slate near-blacks in the dark.",
  gold: "A trading floor: one electric yellow on a cool blue-black, flat blocks and heavy figures.",
  zest: "Fresh and confident, lime on deep forest over crisp white, under heavy, tight forest headlines.",
  forest: "Grounded and calm, a deep woods green with organic softness throughout.",
  terminal: "A command line as a brand: monospace type, square corners, no shadows and fast replies.",
  pink: "Playful and rounded, hot pink with bubbly type and pills everywhere.",
  violet: "Luxurious and unhurried, a serif display over generous spacing and wide, soft corners.",
};

/** A theme's one-sentence description, or undefined for an unknown id. */
export const themeTagline = (id: string): string | undefined => THEME_TAGLINES[id];

/* ---------- rich picker cells ----------
   The preset selector renders each option as a self-portrait (RichDropdown):
   name in the preset's heading face, the pairing's names in its body face,
   and its key colour as the swatch. Everything below turns a ThemePreset
   into that cell. */

/** The shipped face, written out because the cells must stay truthful while
    the live levers override the theme's own family roles. */
const SHIPPED_FONT_STACK = "'Nunito Sans', sans-serif";

/** Strip a label's parenthetical qualifier for display: "Lora (serif)" → "Lora". */
const fontName = (label: string) => label.replace(/\s*\(.+\)$/, "");

const bodyStack = (label: string) =>
  FONT_OPTIONS.find((f) => f.label === label)?.family || SHIPPED_FONT_STACK;

const headingStack = (label: string | undefined, bodyLabel: string) => {
  if (!label) return bodyStack(bodyLabel);
  const face = HEADING_FONT_OPTIONS.find((f) => f.label === label);
  return face?.family || bodyStack(bodyLabel);
};

/** The swatch carries the preset's corner language: pill looks keep the
    full circle, sharp looks square off. Hard values by design — this is
    drawing geometry scaled to the 24px dot, not theme; even the circle is
    pinned, because the live levers override --radius-pill itself and a
    preset's portrait must not bend to whatever theme is applied. */
const swatchRadius = (radiusScale: number, pill: boolean) =>
  pill ? "999px" : `${Math.round(radiusScale * 0.08)}px`;

const pairingLine = (bodyLabel: string, headingLabel?: string) => {
  const body = fontName(bodyLabel);
  if (!headingLabel || !HEADING_FONT_OPTIONS.find((f) => f.label === headingLabel)?.family) {
    return body;
  }
  const heading = fontName(headingLabel);
  return heading === body ? body : `${heading} over ${body}`;
};

/**
 * One rich cell per shipped look, in THEME_SELECTOR_ORDER with the base theme
 * in place mid-list — the landing's theme tiles render this directly, and
 * the playground's preset picker composes from it, so the two surfaces can
 * never disagree on order, portraits, or labels. `theme` resolves the
 * theme-dependent key colours (black & white flips its dot with the mode).
 */
export function themeSelectorTiles(theme: "light" | "dark"): RichDropdownOption[] {
  const dark = theme === "dark";
  return THEME_SELECTOR_ORDER.map((value) => {
    if (value === BASE_THEME_ID) {
      return {
        label: DEFAULT_THEME_LABEL,
        value,
        color: dark ? DEFAULT_BRAND_DARK : DEFAULT_BRAND,
        swatchRadius: swatchRadius(100, true),
        headingFont: SHIPPED_FONT_STACK,
        bodyFont: SHIPPED_FONT_STACK,
        description: pairingLine(FONT_OPTIONS[0].label),
      };
    }
    const p = THEME_PRESETS[value];
    return {
      label: p.label,
      value,
      color: dark && p.brandDark ? p.brandDark : p.brand,
      swatchRadius: swatchRadius(p.radiusScale, p.pill),
      headingFont: headingStack(p.headingFontLabel, p.fontLabel),
      bodyFont: bodyStack(p.fontLabel),
      description: pairingLine(p.fontLabel, p.headingFontLabel),
    };
  });
}

/**
 * The preset selector's options: the same tiles re-ordered for a menu
 * (the shipped look first), plus the Custom row — `custom` is the live
 * levers, so that row is always a portrait of the current state rather
 * than a bare word.
 */
export function presetPickerOptions(args: {
  theme: "light" | "dark";
  custom: {
    brand: string;
    fontLabel: string;
    headingFontLabel: string;
    radiusScale: number;
    pill: boolean;
  };
}): RichDropdownOption[] {
  const tiles = themeSelectorTiles(args.theme);
  return [
    tiles.find((t) => t.value === BASE_THEME_ID)!,
    {
      label: "Custom",
      value: "custom",
      color: args.custom.brand,
      swatchRadius: swatchRadius(args.custom.radiusScale, args.custom.pill),
      headingFont: headingStack(args.custom.headingFontLabel, args.custom.fontLabel),
      bodyFont: bodyStack(args.custom.fontLabel),
      description: pairingLine(args.custom.fontLabel, args.custom.headingFontLabel),
    },
    ...tiles.filter((t) => t.value !== BASE_THEME_ID),
  ];
}

/**
 * The typeface levers as plain Dropdown options, each font's name set in the
 * font itself via the option-level `font` field. The default body face pins
 * the shipped stack (the theme's family roles are being overridden live, so
 * inheriting would lie), and the heading list's "match body" row previews
 * whatever the body lever holds.
 */
export function fontPickerOptions(
  kind: "body" | "heading",
  currentBodyLabel: string,
): DropdownOption[] {
  const list = kind === "body" ? FONT_OPTIONS : HEADING_FONT_OPTIONS;
  return list.map((f) => ({
    label: f.label,
    value: f.label,
    font:
      f.family ||
      (kind === "heading" ? bodyStack(currentBodyLabel) : SHIPPED_FONT_STACK),
  }));
}

/** Every Google Fonts param a picker cell can need — the font levers preview
    all of them, so the playground loads the lot once on mount (the CSS is
    tiny; woff2s only download when a face actually renders). */
export const PICKER_FONT_PARAMS = Array.from(
  new Set(
    [...FONT_OPTIONS, ...HEADING_FONT_OPTIONS]
      .map((f) => f.googleParam)
      .filter((param): param is string => Boolean(param)),
  ),
);

/* ---------- the composer ----------
   One pure function turns a preset into the exact declarations the
   generated [data-brand] stylesheets ship (scripts/generate-preset-
   stylesheets.mjs) and the playground's theme export writes
   (theme-export.ts, held to it by scripts/validate-theme-export.mjs).
   The playground's live preview does not call it: it composes the same
   lever functions in a memo of its own, so the merge order here mirrors
   the playground page's memo (action plan, tint, radius,
   density, type, motion, elevation, weight, tracking, icons, fonts,
   extras, advanced so harmonized ramps see the merged state, then the
   tones (logo and type tiers), which read the ramps as they finally stand). */
export function presetOverrides(
  preset: ThemePreset,
  theme: "light" | "dark"
): Overrides {
  const merged: Overrides = {};

  const brand =
    preset.brandDark && theme === "dark" ? preset.brandDark : preset.brand;
  const plan = actionColorPlan(brand, theme);
  if (plan) {
    Object.assign(merged, plan.primitives, plan.semantics);
  }
  if (preset.aiGradient === "tonal") {
    Object.assign(merged, aiGradientTonalOverrides(plan));
  }
  if (preset.tintOn && preset.tintStrength > 0) {
    Object.assign(merged, neutralOverrides(preset.tintSeed, preset.tintStrength / 100, theme));
  }
  if (preset.radiusScale !== 100 || !preset.pill) {
    Object.assign(merged, radiusOverrides(preset.radiusScale / 100, preset.pill));
  }
  if (preset.density !== 100) {
    Object.assign(merged, densityOverrides(preset.density / 100));
  }
  if (preset.typeScale !== 100) {
    Object.assign(merged, typeScaleOverrides(preset.typeScale / 100));
  }
  if (preset.motionScale !== 100) {
    Object.assign(merged, motionScaleOverrides(preset.motionScale / 100));
  }
  Object.assign(merged, elevationOverrides(preset.elevation, theme));
  Object.assign(merged, weightOverrides(preset.displayWeight, preset.headingWeight, preset.bodyWeight));
  Object.assign(merged, trackingOverrides(preset.tracking));
  Object.assign(merged, iconOverrides(preset.iconWeight, preset.iconFill));

  const font = FONT_OPTIONS.find((f) => f.label === preset.fontLabel);
  if (font?.family) merged["--font-family-primary"] = font.family;
  const headingFont = preset.headingFontLabel
    ? HEADING_FONT_OPTIONS.find((f) => f.label === preset.headingFontLabel)
    : undefined;
  if (headingFont?.family) merged["--font-family-heading"] = headingFont.family;

  /* The ambient accent sextet, always all six — a declared lever, so a
     stylesheet states its ambient colours even at the shipped keys. Just
     before the extras, so a preset's extras could still specialise one. */
  Object.assign(merged, accentOverrides(preset.accents));

  preset.ambient?.forEach((hex, i) => {
    merged[`--color-ambient-${i + 1}`] = hex;
  });

  if (preset.extraOverrides) Object.assign(merged, preset.extraOverrides);
  if (theme === "dark" && preset.extraOverridesDark) {
    Object.assign(merged, preset.extraOverridesDark);
  }
  /* The fade reads the fill as the extras leave it. */
  if (preset.aiGradient === "fade") {
    Object.assign(merged, aiGradientFadeOverrides(merged["--color-action-primary-bg"], theme));
  }
  if (preset.ambientField === "fade") {
    Object.assign(merged, ambientFadeOverrides(merged["--color-action-primary-bg"], theme));
  }
  if (preset.advanced && !isAdvancedPristine(preset.advanced)) {
    Object.assign(merged, advancedColorOverrides(preset.advanced, merged));
    /* A rebased ramp is rebuilt whole from its base, which would write over
       a step the extras state outright (Smoke's deep steps, set by hand so
       its status text holds contrast on its own wash). A stated step is a
       decision, so it is put back. */
    const stated = { ...preset.extraOverrides, ...(theme === "dark" ? preset.extraOverridesDark : undefined) };
    for (const [key, value] of Object.entries(stated)) {
      if (isPrimitiveName(key)) merged[key] = value;
    }
  }
  /* The tier tones read the ramps and greys as everything above leaves
     them, so they come last. A role the extras name pins its step, so the
     tone's derived step never overwrites it. */
  const pinned = { ...preset.extraOverrides, ...(theme === "dark" ? preset.extraOverridesDark : undefined) };
  const tones = tierToneOverrides(
    { logo: preset.logoTone, logoEnd: preset.logoEndTone, display: preset.displayTone, heading: preset.headingTone, text: preset.textTone },
    merged,
    theme
  );
  for (const [key, value] of Object.entries(tones)) {
    if (!(key in pinned)) merged[key] = value;
  }
  /* Last of all: the quiet text roles and the link colour, held to the
     text minimum against the greys and ramps as they finally stand. */
  Object.assign(merged, textContrastRepairs(merged, theme, pinned));
  return merged;
}
