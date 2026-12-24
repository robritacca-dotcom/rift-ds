"use client";

/**
 * The example looks: DESIGN.md files that ship with the site, so anyone can see a theme
 * read from one without a file to hand. Each is served from /samples/<id>/, an analysis
 * of a real product's published look, and is read by the importer a dropped file is. The
 * files are third-party analyses, which is why they sit in public/ rather than app/: none
 * of their text reaches the chat corpus.
 *
 * On the Rift demo they are choices of its theme (appearance-section.tsx), so whoever can
 * pick a theme, a person, Rift AI or an agent, can pick one of these.
 */

import { readBrand } from "./brand";
import { keepImportedTheme, readImported } from "./imported-theme";

export interface DesignMdSample {
  id: string;
  label: string;
  /** Its action colour, for a swatch before the file is read; held to the file by import-design-md.test.ts. */
  swatch: string;
}

export const DESIGN_MD_SAMPLES: readonly DesignMdSample[] = [
  { id: "apple", label: "Apple", swatch: "#0066CC" },
  { id: "spotify", label: "Spotify", swatch: "#17A74A" },
  { id: "meta", label: "Meta", swatch: "#000000" },
];

export const isDesignMdSample = (id: string) => DESIGN_MD_SAMPLES.some((sample) => sample.id === id);

/** A sample as the file a visitor would drop, under the name the brand-mark match reads. Null when it could not be fetched. */
export async function fetchDesignMdSample(id: string): Promise<File | null> {
  try {
    const response = await fetch(`/samples/${id}/DESIGN.md`);
    return response.ok ? new File([await response.text()], `DESIGN-${id}.md`, { type: "text/markdown" }) : null;
  } catch {
    return null;
  }
}

let latest = 0;

/**
 * Puts the demo in an example's look, leaving a DESIGN.md of the visitor's own kept beside
 * it. A theme picked while the example is on its way wins. Returns why it could not, if it
 * could not.
 */
export async function wearDesignMdSample(id: string): Promise<string | undefined> {
  const turn = ++latest;
  const now = () => `${readBrand()}|${readImported()}`;
  const from = now();
  const failed = "The example could not be loaded. Try again.";
  try {
    const [file, { importDesignMd }] = await Promise.all([fetchDesignMdSample(id), import("./import-design-md")]);
    if (!file) return failed;
    const result = await importDesignMd(file);
    if (turn !== latest || from !== now()) return undefined;
    if ("error" in result) return result.error;
    return keepImportedTheme({ ...result.theme, sample: id }) ? undefined : "This browser is not keeping settings, so the theme could not be applied.";
  } catch {
    return failed;
  }
}
