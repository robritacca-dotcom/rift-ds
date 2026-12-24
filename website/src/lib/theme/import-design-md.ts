/**
 * A DESIGN.md turned into a look the Rift demo can wear (imported-theme.ts): the file
 * read by the playground's own importer (design-md.ts), its lever positions made a
 * whole preset, and that preset composed by the one composer every shipped theme goes
 * through (`presetOverrides`), once for each mode. Loaded on demand, when a file is
 * dropped. The file is read in this tab and never uploaded.
 *
 * The playground sets the same positions on its levers (`applyDesignMd` in its page):
 * what the file is silent about takes the base theme's position in both.
 */

import { BIN_NAME, MCP_SERVER_NAME, PACKAGE_NAME, SITE_URL } from "@/config/brand.generated";
import { MCP_ENDPOINT } from "@/lib/mcp-clients";
import { brandNameOf, themeFromDesignMd, designMdRejectionText, type DesignMdTheme } from "./design-md";
import type { ImportedTheme } from "./imported-theme";
import { presetOverrides, type ThemePreset } from "./presets";
import { themeMatch, themeValues } from "./theme-values";
import { buildThemedAgentsMd } from "./theme-export";
import {
  addSessionFont,
  DEFAULT_BRAND,
  DEFAULT_NEUTRAL_SEED,
  FONT_OPTIONS,
  googleFontHref,
  SHIPPED_ACCENTS,
  SHIPPED_BODY_WEIGHT,
  SHIPPED_DISPLAY_WEIGHT,
  SHIPPED_HEADING_WEIGHT,
  SHIPPED_ICON_WEIGHT,
  type FontOption,
} from "./theme-overrides";

/** A matched face's label, made one the composer can look up: a face outside the roster joins it for the session. */
const faceLabel = (option: FontOption) => {
  addSessionFont(option);
  return option.label;
};

const presetFrom = (t: DesignMdTheme): ThemePreset => ({
  label: brandNameOf(t.title) || "Custom",
  brand: t.brand ?? DEFAULT_BRAND,
  brandDark: t.brandDark,
  tintOn: false,
  tintSeed: DEFAULT_NEUTRAL_SEED,
  tintStrength: 0,
  radiusScale: t.radiusScale ?? 100,
  pill: t.pill ?? true,
  density: t.density ?? 100,
  typeScale: t.typeScale ?? 100,
  motionScale: 100,
  elevation: t.elevation ?? "default",
  displayWeight: t.displayWeight ?? SHIPPED_DISPLAY_WEIGHT,
  headingWeight: t.headingWeight ?? SHIPPED_HEADING_WEIGHT,
  bodyWeight: t.bodyWeight ?? SHIPPED_BODY_WEIGHT,
  tracking: t.tracking ?? 0,
  iconWeight: SHIPPED_ICON_WEIGHT,
  iconFill: false,
  logoTone: t.logoTone ?? "action",
  logoEndTone: t.logoEndTone ?? "matched",
  displayTone: t.displayTone ?? "ink",
  headingTone: t.headingTone ?? "ink",
  textTone: "ink",
  fontLabel: t.bodyFont ? faceLabel(t.bodyFont.option) : FONT_OPTIONS[0].label,
  headingFontLabel: t.headingFont ? faceLabel(t.headingFont.option) : undefined,
  accents: t.accents ?? SHIPPED_ACCENTS,
  aiGradient: t.aiGradient,
  ambientField: t.ambientField,
  advanced: t.advanced,
  extraOverrides: t.extraOverrides,
  extraOverridesDark: t.extraOverridesDark,
});

const declarations = (t: DesignMdTheme, mode: "light" | "dark") =>
  Object.entries(presetOverrides(presetFrom(t), mode))
    .map(([name, value]) => `${name}:${value}`)
    .join(";");

/** The look's stylesheet: each mode on the page, and on a region that pins its own. */
function importedThemeCss(t: DesignMdTheme, id: string): string {
  const page = `html[data-brand="${id}"]`;
  return `${page}:not([data-theme="dark"]),${page} [data-theme="light"]{${declarations(t, "light")}}\n${page}[data-theme="dark"],${page} [data-theme="dark"]{${declarations(t, "dark")}}`;
}

/** Reads a dropped file into a look, or says why it could not. */
export async function importDesignMd(file: File): Promise<{ theme: ImportedTheme } | { error: string }> {
  const source = await themeFromDesignMd(file);
  if ("rejected" in source) return { error: designMdRejectionText(source.rejected) };
  const t = source.theme;
  if (t.report.every((row) => row.status === "kept")) return { error: "No colours, type or spacing were found in that file, so the theme is as it was." };
  const id = `imported-${Date.now().toString(36)}`;
  const faces = [t.bodyFont, t.headingFont].flatMap((face) => (face?.option.googleParam ? [googleFontHref(face.option.googleParam)] : []));
  return { theme: { id, name: brandNameOf(t.title) || source.name, swatch: t.brand ?? DEFAULT_BRAND, css: importedThemeCss(t, id), fonts: [...new Set(faces)], values: `${themeValues(presetFrom(t))}. ${themeMatch(t.report)}`, source } };
}

/** The look as the playground exports one: the agent starter with the theme and its CSS set in. */
export async function exportImportedTheme({ source }: ImportedTheme): Promise<string> {
  const { AGENT_STARTER } = await import("@/data/agent-starter.generated");
  const { name, theme } = source;
  return buildThemedAgentsMd(
    presetFrom(theme),
    { packageName: PACKAGE_NAME, binName: BIN_NAME, siteUrl: SITE_URL, mcpEndpoint: MCP_ENDPOINT, mcpServerName: MCP_SERVER_NAME, source: { name, report: theme.report, traits: theme.traits } },
    AGENT_STARTER,
  );
}
