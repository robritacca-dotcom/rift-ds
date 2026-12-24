/**
 * The app drawn small, its rail and its page in the shell's own colours: the picture on
 * each choice in Settings, and of each shell in How it works. A setting draws only what
 * it changes, so the choices of one differ in that alone.
 */

import type { TemplateDensity, TemplateLayout, TemplateWidth } from "@/lib/templateLayout";
import styles from "./AppDrawing.module.css";

export interface AppDrawingProps {
  shell?: TemplateLayout;
  /** Rows on the page, at this density. */
  density?: TemplateDensity;
  /** Rows on the page, in a column this wide. */
  width?: TemplateWidth;
  /** The light behind the dashboard. */
  scene?: boolean;
  /** The mode it is drawn in, whatever the page's own; `system` is half of each. */
  mode?: "light" | "dark" | "system";
}

const ROWS = { compact: 9, default: 6 };

export function AppDrawing({ mode, ...drawn }: AppDrawingProps) {
  if (mode === "system")
    return (
      <div className={styles.both}>
        <AppDrawing mode="light" {...drawn} />
        <AppDrawing mode="dark" {...drawn} />
      </div>
    );
  const { shell = "flush", density, width, scene } = drawn;
  return (
    <div className={styles.shell} data-shell={shell} data-theme={mode} data-scene={scene || undefined} aria-hidden="true">
      <span className={styles.shellRail} />
      <span className={styles.shellPage}>
        {density || width || mode ? (
          <span className={styles.rows} data-density={density} data-width={width}>
            {Array.from({ length: ROWS[density ?? "default"] }, (_, index) => (
              <span key={index} />
            ))}
          </span>
        ) : null}
      </span>
    </div>
  );
}
