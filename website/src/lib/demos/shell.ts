/**
 * The Rift demo's shell settings, as Rift AI and an agent over MCP see and set
 * them: the rail's Appearance rows (Theme, Mode, Shell, Density, Content) and
 * the Activity bell's count of changes not yet seen. Every control on the site
 * is something the reader's AI can target (ai-layer principle 2), and these
 * live in the reader's browser rather than the demo's data, so the page reports
 * them (closed values only, checked here on the server) and applies a change
 * either assistant asks for, with the same receipt, toast and Undo.
 *
 * The choices come from the lists the rail itself draws (lib/templateLayout.ts,
 * the theme tiles), so a new choice there is one here. Client-safe: data and
 * pure functions only; the page's half is components/demos/shellControls.ts.
 */

import { TEMPLATE_DENSITIES, TEMPLATE_LAYOUTS, TEMPLATE_WIDTHS } from "@/lib/templateLayout";
import { THEME_TILES } from "@/lib/theme/theme-tiles.generated";

type Choice = { value: string; label: string };

/** Every setting the rail's Appearance section offers, in its order, with its row's name and its choices. */
export const SHELL_SETTINGS = {
  theme: { label: "Theme", choices: THEME_TILES.light.map(({ value, label }): Choice => ({ value: String(value), label: String(label) })) },
  mode: {
    label: "Mode",
    choices: [
      { value: "system", label: "System" },
      { value: "light", label: "Light" },
      { value: "dark", label: "Dark" },
    ],
  },
  shell: { label: "Shell", choices: TEMPLATE_LAYOUTS.map(({ value, label }): Choice => ({ value, label })) },
  density: { label: "Density", choices: TEMPLATE_DENSITIES.map(({ value, label }): Choice => ({ value, label })) },
  content: { label: "Content", choices: TEMPLATE_WIDTHS.map(({ value, label }): Choice => ({ value, label })) },
} as const;

export type ShellSetting = keyof typeof SHELL_SETTINGS;
export const SHELL_SETTING_KEYS = Object.keys(SHELL_SETTINGS) as ShellSetting[];

/** The shell as the reader has it: each setting's value it could name, and the bell's count of changes not yet seen. A setting off every choice (a theme made in the playground) is left out. */
export type ShellState = Partial<Record<ShellSetting, string>> & { unseen: number };

/** A change to the shell: the settings it sets, each to one of its choices. */
export type ShellChange = Partial<Record<ShellSetting, string>>;

const isChoice = (key: ShellSetting, value: unknown): value is string => typeof value === "string" && SHELL_SETTINGS[key].choices.some((choice) => choice.value === value);

/** The bell's count is capped, so a report cannot carry a number larger than a store's log could hold. */
const MAX_UNSEEN = 999;

/** A reported shell, rebuilt from closed values only: a setting that is not one of its choices is dropped. Null when the page sent none. */
export function sanitiseShell(raw: unknown): ShellState | null {
  if (!raw || typeof raw !== "object") return null;
  const input = raw as Record<string, unknown>;
  const state: ShellState = { unseen: typeof input.unseen === "number" && Number.isFinite(input.unseen) ? Math.max(0, Math.min(MAX_UNSEEN, Math.floor(input.unseen))) : 0 };
  for (const key of SHELL_SETTING_KEYS) if (isChoice(key, input[key])) state[key] = input[key];
  return state;
}

/** A requested change, kept to real choices; what it names that is not one is a problem, said in words. */
export function shellChangeOf(raw: Record<string, unknown>): { change: ShellChange; problems: string[] } {
  const change: ShellChange = {};
  const problems: string[] = [];
  for (const key of SHELL_SETTING_KEYS) {
    const value = raw[key];
    if (value === undefined || value === null || value === "keep") continue;
    if (isChoice(key, value)) change[key] = value;
    else problems.push(`${SHELL_SETTINGS[key].label} has no choice ${String(value)}; it takes ${SHELL_SETTINGS[key].choices.map((choice) => choice.value).join(", ")}.`);
  }
  return { change, problems };
}

/** A setting's value as its row names it: "compact" is "Compact", the theme "mono" is "Smoke". */
export const shellLabel = (key: ShellSetting, value: string) => SHELL_SETTINGS[key].choices.find((choice) => choice.value === value)?.label ?? value;

/** The shell in one line, as the reader's rail shows it: "Theme Smoke, Mode System, Shell Modern, Density Compact, Content Narrow". */
export const shellLine = (state: ShellState) =>
  SHELL_SETTING_KEYS.map((key) => `${SHELL_SETTINGS[key].label} ${state[key] ? shellLabel(key, state[key]) : "Custom"}`).join(", ");

/** What a change moved, as the chat cards' from → to facts: one line per setting it changed ("Density: Default → Compact"). */
export function shellFacts(before: Partial<ShellState>, after: ShellChange): { label: string; value: string }[] {
  return SHELL_SETTING_KEYS.filter((key) => after[key] !== undefined && after[key] !== before[key]).map((key) => ({
    label: SHELL_SETTINGS[key].label,
    value: `${before[key] ? shellLabel(key, before[key]) : "?"} → ${shellLabel(key, after[key]!)}`,
  }));
}

/** The same change in a sentence, for a toast: "Density Default → Compact, Mode System → Dark". */
export const shellSentence = (before: Partial<ShellState>, after: ShellChange) =>
  shellFacts(before, after)
    .map((fact) => `${fact.label} ${fact.value}`)
    .join(", ");

/**
 * Rift AI's set_appearance input. Every setting is required and takes "keep"
 * to leave it as it is, rather than null: the route's strict tools are near the
 * API's limit on nullable fields, and "keep" costs none.
 */
export const SET_APPEARANCE_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: SHELL_SETTING_KEYS,
  properties: Object.fromEntries(
    SHELL_SETTING_KEYS.map((key) => [key, { type: "string", enum: ["keep", ...SHELL_SETTINGS[key].choices.map((choice) => choice.value)], description: `${SHELL_SETTINGS[key].label}: ${SHELL_SETTINGS[key].choices.map((choice) => `${choice.value} (${choice.label})`).join(", ")}; keep to leave it` }]),
  ),
};
