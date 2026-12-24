/**
 * A theme's values in words, for whoever cannot see the Theme page: Rift AI and an
 * agent over MCP (lib/demos/rift-reading.ts). The same line for a shipped preset, an
 * example and a visitor's own file, since all three are the same levers. Every value is
 * a colour, a number, a face from the font list or one of our own words, never text
 * from a file, so a look of the visitor's own can be told to an assistant too.
 */

import type { MatchRow, MatchStatus } from "./design-md";
import { BASE_THEME_ID } from "./brand";
import { DEFAULT_THEME_LABEL, presetOverrides, THEME_PRESETS, THEME_SELECTOR_ORDER, type ThemePreset } from "./presets";
import {
  DEFAULT_BRAND,
  DEFAULT_BRAND_DARK,
  DEFAULT_NEUTRAL_SEED,
  FONT_OPTIONS,
  SHIPPED_ACCENTS,
  SHIPPED_BODY_WEIGHT,
  SHIPPED_DISPLAY_WEIGHT,
  SHIPPED_HEADING_WEIGHT,
  SHIPPED_ICON_WEIGHT,
} from "./theme-overrides";

const ACTION = "--color-action-primary-bg";

/* The action colour as the page paints it in one mode, followed through the tokens it points at. */
function actionIn(theme: ThemePreset, mode: "light" | "dark"): string {
  const tokens = presetOverrides(theme, mode) as Record<string, string>;
  let value = tokens[ACTION];
  for (let step = 0; step < 4 && value?.startsWith("var("); step += 1) value = tokens[value.slice(4, -1).trim()];
  return /^#[0-9a-f]{6}$/i.test(value ?? "") ? value!.toUpperCase() : theme.brand.toUpperCase();
}

/* A face as it is called, without the note its row in the font list carries. */
const face = (label: string) => label.replace(/ \((default|serif|rounded|condensed)\)$/, "");

/** Its colours, faces, corners, spacing, sizes and depth. */
export function themeValues(theme: ThemePreset): string {
  const [light, dark] = [actionIn(theme, "light"), actionIn(theme, "dark")];
  return [
    `action colour as painted ${light}${dark === light ? "" : ` (${dark} in dark mode)`}`,
    `headings ${face(theme.headingFontLabel ?? theme.fontLabel)} ${theme.headingWeight}, body ${face(theme.fontLabel)} ${theme.bodyWeight}`,
    `corners ${theme.radiusScale}%, ${theme.pill ? "pill buttons" : "no pill buttons"}`,
    `spacing ${theme.density}%`,
    `type size ${theme.typeScale}%`,
    ...(theme.tracking ? [`letter spacing ${theme.tracking}%`] : []),
    `shadows ${theme.elevation}`,
    `accents ${Object.values(theme.accents).join(" ")}`,
  ].join("; ");
}

/* The base theme is the raw tokens, with no preset of its own: every lever where it ships. */
const BASE: ThemePreset = {
  label: DEFAULT_THEME_LABEL,
  brand: DEFAULT_BRAND,
  brandDark: DEFAULT_BRAND_DARK,
  tintOn: false,
  tintSeed: DEFAULT_NEUTRAL_SEED,
  tintStrength: 0,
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
  fontLabel: FONT_OPTIONS[0].label,
  accents: SHIPPED_ACCENTS,
};

/** Every shipped theme by name, with its values. */
export const shippedThemeValues = () =>
  THEME_SELECTOR_ORDER.map((id) => {
    const theme = id === BASE_THEME_ID ? BASE : THEME_PRESETS[id];
    return { id, label: theme.label, values: themeValues(theme) };
  });

const FITS: Record<MatchStatus, string> = { matched: "matched to the file", approximated: "closest fit", kept: "rift's own" };
/* What a lever is set to, where it is a colour, a count or an amount; a face is among the values already. */
const setTo = (value: string) => (/^(-?[\d.]+%?( greys| of 4)?|#[0-9A-F]{6})$/i.test(value) ? ` ${value}` : "");

/** How each lever was matched to a DESIGN.md, as the card's table says it. */
export const themeMatch = (report: readonly Pick<MatchRow, "lever" | "value" | "status">[]): string =>
  (Object.keys(FITS) as MatchStatus[])
    .flatMap((status) => {
      const levers = report.filter((row) => row.status === status).map((row) => `${row.lever}${setTo(row.value)}`);
      return levers.length ? [`${FITS[status]}: ${levers.join(", ")}`] : [];
    })
    .join("; ");
