/**
 * The page's half of the demo's shell settings (lib/demos/shell.ts): reads the
 * five Appearance rows as the rail draws them, and applies a change to them
 * through the same setters the rows call, so a pick made by Rift AI or an agent
 * moves the rail's own marks, persists like the reader's, and is undone the
 * same way. Browser only.
 */

import { DEFAULT_COLOR_MODE_STORAGE_KEY, isColorModeSetting } from "rift-ds/components/ThemeToggle/colorMode";
import { applyBrand, readBrand } from "@/lib/theme/brand";
import { readTemplateDensity, readTemplateLayout, readTemplateWidth, setTemplateDensity, setTemplateLayout, setTemplateWidth, type TemplateDensity, type TemplateLayout, type TemplateWidth } from "@/lib/templateLayout";
import { SHELL_SETTING_KEYS, sanitiseShell, type ShellChange, type ShellState } from "@/lib/demos/shell";

/** The colour mode setting as <html> carries it (the package's useColorMode writes it). */
const readMode = () => {
  const value = document.documentElement.getAttribute("data-theme-setting");
  return isColorModeSetting(value) ? value : "system";
};

/* The same write as the package's useColorMode, outside a component: the attribute, the resolved theme and the stored choice. */
function setMode(next: string) {
  if (!isColorModeSetting(next)) return;
  const root = document.documentElement;
  root.setAttribute("data-theme-setting", next);
  root.setAttribute("data-theme", next === "system" ? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light") : next);
  try {
    localStorage.setItem(DEFAULT_COLOR_MODE_STORAGE_KEY, next);
  } catch {
    /* Storage unavailable: the choice lasts the page. */
  }
}

/** The shell as the reader has it now, each setting held to its choices, with the bell's count. */
export const readShell = (unseen: number): ShellState =>
  sanitiseShell({ theme: readBrand(), mode: readMode(), shell: readTemplateLayout(), density: readTemplateDensity(), content: readTemplateWidth(), unseen }) ?? { unseen };

const SETTERS: Record<(typeof SHELL_SETTING_KEYS)[number], (value: string) => void> = {
  theme: applyBrand,
  mode: setMode,
  shell: (value) => setTemplateLayout(value as TemplateLayout),
  density: (value) => setTemplateDensity(value as TemplateDensity),
  content: (value) => setTemplateWidth(value as TemplateWidth),
};

/** Applies a change through the rows' own setters, and returns what it replaced, for its Undo. */
export function applyShell(change: ShellChange, unseen = 0): ShellChange {
  const before = readShell(unseen);
  const replaced: ShellChange = {};
  for (const key of SHELL_SETTING_KEYS) {
    const value = change[key];
    if (value === undefined || value === before[key]) continue;
    if (before[key]) replaced[key] = before[key];
    SETTERS[key](value);
  }
  return replaced;
}
