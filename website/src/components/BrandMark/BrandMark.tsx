import { useId } from "react";
import { BRAND_MARK_PATH, BRAND_MARK_VIEW_BOX } from "@/config/brand-mark";
import styles from "./BrandMark.module.css";

/**
 * The brand mark, inline: the footer, the chat's header, its openers and
 * the immersive stages' toolbar render it. The header bar wears the logo
 * instead, RiftLogo, whose lettering reads the same two tokens.
 *
 * The whole mark is filled with the brand mark tokens, as the logo's
 * lettering is, so it wears whichever theme is on: they alias the action
 * fill unless a theme gives the logo a tone of its own.
 *
 * It is drawn in a square box with an icon's margin, so it sizes like an
 * icon: by default the slot's --icon-size (the default step where no slot
 * sets one), or, as a number, that many pixels square for specimens.
 */
export default function BrandMark({
  size = "icon",
  className,
}: {
  /** The box's size: `"icon"` takes the slot's --icon-size; a number is pixels. */
  size?: "icon" | number;
  className?: string;
}) {
  /* The mark renders several times per document, so the gradient id is
     per instance. */
  const gradientId = useId();
  const fixed = typeof size === "number";
  return (
    <svg
      viewBox={BRAND_MARK_VIEW_BOX}
      width={fixed ? size : undefined}
      height={fixed ? size : undefined}
      xmlns="http://www.w3.org/2000/svg"
      className={[
        styles.mark,
        fixed ? undefined : styles.icon,
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradientId} gradientUnits="userSpaceOnUse" x1="0" y1="5" x2="0" y2="91">
          <stop offset="0" style={{ stopColor: "var(--color-brand-mark)" }} />
          <stop offset="1" style={{ stopColor: "var(--color-brand-mark-end)" }} />
        </linearGradient>
      </defs>
      <path d={BRAND_MARK_PATH} fill={`url(#${gradientId})`} />
    </svg>
  );
}
