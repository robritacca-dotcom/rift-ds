"use client";

/**
 * A look read from a DESIGN.md on the Rift demo, the visitor's own file or one of the
 * examples (design-md-samples.ts): where it is kept, and what paints it. Reading the file is import-design-md.ts, which loads
 * only once a file is dropped; what it leaves here is finished CSS for both modes, so
 * a page wearing the look pays for a string.
 *
 * It is kept in this browser alone, as a theme pick is, and only the demo paints it
 * (`useImportedThemePaint`, mounted in its providers). Its stylesheet is keyed on a
 * `data-brand` of its own, which no preset matches, so whatever watches that attribute
 * (the scene behind the dashboard, a chart) follows it as it follows any theme. The
 * stored theme pick stands beneath it: leaving the demo puts it back, and picking a
 * named theme anywhere turns this one off (`applyBrand`), kept to be picked again. An
 * example never takes the place of the visitor's own file, which is set aside (`OWN_KEY`)
 * and comes back when it is picked, or when the example is dropped.
 */

import { useLayoutEffect, useMemo, useSyncExternalStore } from "react";
import type { DesignMdSource } from "./design-md";
import { applyStoredBrand, IMPORTED_FONT_ATTR, IMPORTED_THEME_KEY, IMPORTED_THEME_ON_KEY, notifyBrandChange, subscribeBrand } from "./brand";

export interface ImportedTheme {
  /** Its `data-brand`, new with each file. */
  id: string;
  /** Which example it is, for one that ships with the site; absent on the visitor's own file. */
  sample?: string;
  /** What the file calls itself. The visitor's own words: shown on the page, never sent to a chat or an agent, which are told `values` instead. */
  name: string;
  /** The action colour, for its swatch. */
  swatch: string;
  css: string;
  /** Google Fonts stylesheets for its faces. */
  fonts: string[];
  /** Its values and how they were matched, in words an assistant may read (theme-values.ts): colours, numbers and listed faces, never the file's own text. Absent on a look kept before this was. */
  values?: string;
  /** The file as it was read, its lever positions and match report: what the card shows and the export is written from. Never its text. */
  source: DesignMdSource;
}

/* The visitor's own look, while an example is the one kept under IMPORTED_THEME_KEY. */
const OWN_KEY = "imported-theme-own";

/** What is kept, as one string: whether it is on, the look, and the visitor's own if an example set it aside. JSON holds no line break, so one parts the two. */
export function readImported(): string {
  try {
    const kept = localStorage.getItem(IMPORTED_THEME_KEY);
    return kept ? `${localStorage.getItem(IMPORTED_THEME_ON_KEY) === "1" ? 1 : 0}${kept}\n${localStorage.getItem(OWN_KEY) ?? ""}` : "";
  } catch {
    return "";
  }
}

const parse = (text: string | undefined): ImportedTheme | null => {
  try {
    const theme = JSON.parse(text || "null") as ImportedTheme | null;
    return theme?.source?.theme ? theme : null;
  } catch {
    return null;
  }
};

/** The kept look, whether it is on, and the visitor's own if they gave one, or null when no file has been read. */
export function useImportedTheme(): { theme: ImportedTheme; on: boolean; own: ImportedTheme | null } | null {
  const raw = useSyncExternalStore(subscribeBrand, readImported, () => "");
  return useMemo(() => {
    if (!raw) return null;
    const [kept, aside] = raw.slice(1).split("\n");
    const theme = parse(kept);
    return theme && { theme, on: raw[0] === "1", own: theme.sample ? parse(aside) : theme };
  }, [raw]);
}

/* Puts the visitor's own look back where the page reads it; with none set aside, takes the example away. */
function restoreOwn() {
  const own = localStorage.getItem(OWN_KEY);
  if (own) localStorage.setItem(IMPORTED_THEME_KEY, own);
  else localStorage.removeItem(IMPORTED_THEME_KEY);
  localStorage.removeItem(OWN_KEY);
}

const keptIsSample = () => Boolean(parse(localStorage.getItem(IMPORTED_THEME_KEY) ?? "")?.sample);

/** Keeps a look and turns it on: an example beside the visitor's own, a file of theirs in place of the last. False when this browser will not keep it. */
export function keepImportedTheme(theme: ImportedTheme): boolean {
  try {
    const before = localStorage.getItem(IMPORTED_THEME_KEY);
    if (!theme.sample) localStorage.removeItem(OWN_KEY);
    else if (before && !keptIsSample()) localStorage.setItem(OWN_KEY, before);
    localStorage.setItem(IMPORTED_THEME_KEY, JSON.stringify(theme));
    localStorage.setItem(IMPORTED_THEME_ON_KEY, "1");
  } catch {
    return false;
  }
  notifyBrandChange();
  return true;
}

/** Drops the look, which puts the named theme picked before it back. An example dropped leaves the visitor's own file kept, to pick; `all` drops both. */
export function forgetImportedTheme(all = false) {
  try {
    if (all) localStorage.removeItem(OWN_KEY);
    restoreOwn();
    localStorage.removeItem(IMPORTED_THEME_ON_KEY);
  } catch {
    return;
  }
  notifyBrandChange();
}

/** Turns the visitor's own look back on. */
export function wearImportedTheme() {
  try {
    if (keptIsSample()) restoreOwn();
    localStorage.setItem(IMPORTED_THEME_ON_KEY, "1");
  } catch {
    return;
  }
  notifyBrandChange();
}

/* imported-theme-script.ts does the same before first paint, by the same names. */
function paint(theme: ImportedTheme) {
  let style = document.getElementById(IMPORTED_THEME_KEY);
  if (!style) {
    style = document.createElement("style");
    style.id = IMPORTED_THEME_KEY;
    document.head.appendChild(style);
  }
  style.textContent = theme.css;
  document.querySelectorAll(`link[${IMPORTED_FONT_ATTR}]`).forEach((link) => link.remove());
  theme.fonts.forEach((href) => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = href;
    link.setAttribute(IMPORTED_FONT_ATTR, "");
    document.head.appendChild(link);
  });
  document.documentElement.setAttribute("data-brand", theme.id);
}

function unpaint() {
  document.getElementById(IMPORTED_THEME_KEY)?.remove();
  document.querySelectorAll(`link[${IMPORTED_FONT_ATTR}]`).forEach((link) => link.remove());
  applyStoredBrand();
}

/* How many places on the page are painting the kept look now. Everything that offers a look paints it (the theme menu, the Theme page, the shell), so several do at once; the look comes off only when the last of them goes. */
let painters = 0;

/**
 * Paints the kept look while it is on, and puts the site's own theme back when it is not, or
 * the demo is left. Whatever offers a look calls this (`useAppearanceRailSection` does, for
 * every demo), so a menu can never list a look the page then fails to wear: the Family and
 * Hospital demos listed the examples and kept the pick, and nothing painted it. `enabled`
 * false is for a caller that offers none.
 */
export function useImportedThemePaint(enabled = true) {
  const kept = useImportedTheme();
  const theme = enabled && kept?.on ? kept.theme : null;
  useLayoutEffect(() => {
    if (!enabled) return;
    if (!theme) {
      /* Hydration reads no look at first, so one the pre-paint script drew stays unless storage says it is off too. */
      if (!painters && document.getElementById(IMPORTED_THEME_KEY) && !readImported().startsWith("1")) unpaint();
      return;
    }
    painters += 1;
    paint(theme);
    return () => {
      painters -= 1;
      if (!painters) unpaint();
    };
  }, [theme, enabled]);
}
