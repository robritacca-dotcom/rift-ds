/**
 * A phone around a preview's page: the OS status bar above and the home bar
 * below (the playground chat stage's strips), scaled as one with the screen so
 * the chrome shrinks with it. The page inside is drawn at PHONE_SCREEN's size.
 */

import type { CSSProperties, ReactNode } from "react";
import styles from "./PhoneMock.module.css";

/** The screen between the two strips, in the page's own pixels. */
export const PHONE_SCREEN = { w: 390, h: 844 };

export function PhoneMock({ scale, children }: { scale: number; children: ReactNode }) {
  return (
    <div className={styles.phone} style={{ "--phone-scale": scale } as CSSProperties}>
      <div className={styles.inner}>
        <div className={styles.statusBar} aria-hidden="true">
          <span className={styles.time}>9:41</span>
          <span className={styles.icons}>
            <span className="material-symbols-rounded">signal_cellular_alt</span>
            <span className="material-symbols-rounded">wifi</span>
            <span className="material-symbols-rounded">battery_full</span>
          </span>
        </div>
        <div className={styles.screen}>{children}</div>
        <div className={styles.homeBar} aria-hidden="true">
          <span className={styles.homeIndicator} />
        </div>
      </div>
    </div>
  );
}
