import { createElement } from 'react';

/**
 * The ordered series palette shared by every multi-series chart.
 * Each entry is a var() reference to the `--color-chart-series-{n}` token,
 * which SVG paint resolves live, so the palette follows the active theme
 * (including a mid-session switch) and any consumer re-theming of the
 * tokens. The fallbacks are the light-theme resolved values, used when a
 * token is missing from the cascade.
 */
const SERIES_FALLBACKS = [
  '#0E6E8F',
  '#06D6A0',
  '#FFD166',
  '#EF476F',
  '#9E47EF',
  '#EF8247',
  '#1E47B0',
];

export function getChartSeriesColors(): string[] {
  return SERIES_FALLBACKS.map(
    (fallback, i) => `var(--color-chart-series-${i + 1}, ${fallback})`,
  );
}

/**
 * A type token's size in pixels, read at render. recharts sizes SVG text
 * through an attribute, which cannot hold var(), so the chart text needs the
 * resolved number: the token's computed value on the document, which follows
 * a theme's type scale. Server markup and a consumer without the token get the
 * fallback, the token's base value (validate-token-references.mjs holds it to
 * the token); recharts draws no text until it has measured on the client.
 */
export function readTokenPx(name: string, fallback: string): number {
  const base = parseFloat(fallback);
  if (typeof window === 'undefined') return base;
  const value = parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name));
  return Number.isFinite(value) && value > 0 ? value : base;
}

/**
 * The space, in pixels, recharts keeps between two category ticks before it
 * skips one, so long labels on a narrow chart thin out instead of crowding.
 */
export const CHART_MIN_TICK_GAP = 16;

/**
 * Whether every value a chart plots under `keys` is a whole number (or
 * missing). A value axis over counts then never prints a fractional tick
 * such as 2.5 orders: the charts pass `allowDecimals={!allIntegers(…)}`.
 */
export function allIntegers(data: Record<string, unknown>[], keys: string[]): boolean {
  return data.every((row) =>
    keys.every((key) => {
      const value = row[key];
      return typeof value !== 'number' || Number.isInteger(value);
    }),
  );
}

/**
 * The one legend recipe every recharts chart draws: an 8px circle marker,
 * the tooltip's dot, ahead of a label in the secondary text colour at the
 * caption size. Spread onto `<Legend>`. A `round` plot has no axis under it to
 * hold the legend off, so its legend brings a Panel's region gap with it.
 */
export function chartLegendProps(textColor: string, textSize: number, round = false) {
  return {
    iconType: 'circle' as const,
    iconSize: 8,
    wrapperStyle: { color: textColor, fontSize: textSize, ...(round && { paddingTop: 'var(--gap-400)' }) },
    /* Recharts paints a legend label in its series colour unless told
       otherwise; a label is text, so it takes the text colour. */
    formatter: (value: string) => createElement('span', { style: { color: textColor, fontSize: textSize } }, value),
  };
}

/** A sideways bar chart's name column: its widest, the average glyph as a share of the text size, and the space before the bars, in pixels. */
const ROW_NAME_MAX_WIDTH = 168;
const ROW_NAME_GLYPH = 0.58;
const ROW_NAME_GAP = 12;

/** The room a sideways bar chart gives its row names: the longest in full, up to a share of the plot, so the bars keep the larger part. */
export function rowNameWidth(data: Record<string, unknown>[], key: string, textSize: number): number {
  const longest = Math.max(0, ...data.map((row) => String(row[key] ?? '').length));
  return Math.min(ROW_NAME_MAX_WIDTH, Math.ceil(longest * textSize * ROW_NAME_GLYPH) + ROW_NAME_GAP);
}
