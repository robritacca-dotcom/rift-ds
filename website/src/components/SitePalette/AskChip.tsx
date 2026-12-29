import BrandMark from "@/components/BrandMark/BrandMark";
import styles from "./SitePalette.module.css";

/**
 * The chip at the end of a search's Ask row: the AI ring worn as a passive
 * badge, with the assistant's mark and name, so the row points at what
 * answers it. The site's search and each demo's wear the same one. It is
 * decorative (the row's group heading already says it) and never a button:
 * a real one inside the option row would nest interactive controls.
 */
export function AskChip({ label }: { /** What the chip says: the name on the button that opens the same chat ("Agent" in a demo's top bar), so the two read as one way in. */ label: string }) {
  return (
    <span className={styles.askChip} aria-hidden="true">
      <span className={styles.askChipIcon}>
        <BrandMark />
      </span>
      {label}
    </span>
  );
}
