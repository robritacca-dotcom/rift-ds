"use client";

/**
 * The sketch labs' host. The look itself is the real Sketchbook theme: the
 * preset (THEME_PRESETS.sketchbook) and its treatment stylesheet
 * (website/src/styles/theme-treatments/sketchbook.css), switched on by
 * setting data-brand="sketchbook" on <html> while a lab is mounted and
 * putting the visitor's own pick back after. Light and dark both follow the
 * site's colour mode, as every theme does.
 *
 * What stays here is lab-only, the ornament no theme can ship because it
 * needs markup in the page: the SVG filter the wobbly pencil outlines are
 * drawn through (sketch-theme.module.css).
 */

import { useLayoutEffect, type ReactNode } from "react";
import styles from "./sketch-theme.module.css";

export const SKETCH_FILTER_ID = "sketch-rough";
const BRAND = "sketchbook";

type SketchThemeProps = {
  /** Retrace the outline of every surface that holds a Stat or a chart in wobbly pencil. */
  wobble?: boolean;
  className?: string;
  children: ReactNode;
};

export function SketchTheme({ wobble = false, className, children }: SketchThemeProps) {
  useLayoutEffect(() => {
    const root = document.documentElement;
    const previous = root.getAttribute("data-brand");
    root.setAttribute("data-brand", BRAND);
    return () => {
      if (previous === null) root.removeAttribute("data-brand");
      else root.setAttribute("data-brand", previous);
    };
  }, []);

  const classes = [wobble ? styles.wobble : "", className].filter(Boolean).join(" ");
  return (
    <div className={classes || undefined}>
      <svg className={styles.filterDefs} aria-hidden="true" focusable="false">
        <filter id={SKETCH_FILTER_ID}>
          <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="7" />
          <feDisplacementMap in="SourceGraphic" scale="3.5" />
        </filter>
      </svg>
      {children}
    </div>
  );
}
