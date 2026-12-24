"use client";

/* reach-file: control appearance.export, control appearance.theme */
import { useEffect, useRef, useState } from "react";
import { Button } from "rift-ds/components/Button/Button";
import { IconButton } from "rift-ds/components/IconButton/IconButton";
import styles from "./ThemeSourceFrame.module.css";

/* The narrowest source card whose bar holds the swatches and the three
   labelled buttons on one row; below it the buttons are icons alone.
   Measured from the bar at its fullest (eight swatches), not a token. */
const SOURCE_BAR_LABELS_MIN_WIDTH = 640;

/* The bar's buttons, least to most committed, left to right: start over,
   try another file, take this look away. Export is secondary here: the
   toolbar's Export theme is the playground's one primary action, and opens
   the same export. */
const SOURCE_ACTIONS = [
  { key: "reset", label: "Reset", icon: "restart_alt", variant: "tertiary", tone: "neutral" },
  { key: "replace", label: "Upload new", icon: "upload", variant: "primary", tone: "neutral" },
  { key: "export", label: "Export theme", icon: "ios_share", variant: "secondary", tone: "default" },
] as const;

/**
 * The frame every theme source sits in, picture or DESIGN.md: the same
 * 16:9 card, and the same bar along its foot with the file name, the key
 * colours, the reset, upload and export buttons, so swapping one kind
 * of source for the other moves nothing the visitor has learned to find.
 * The source's own content fills the frame behind the bar.
 */
export function ThemeSourceFrame({
  name,
  swatches,
  onExport,
  onReplace,
  onReset,
  children,
}: {
  /** The source file's name. */
  name: string;
  /** The key colours read from the file, as hex. */
  swatches: string[];
  /** Opens the theme export, the files the imported look leaves as. */
  onExport: () => void;
  /** Opens the file picker to load a different source. */
  onReplace: () => void;
  /** Drops the source and puts every lever back to the starting theme. */
  onReset: () => void;
  /** What fills the frame behind the bar. */
  children: React.ReactNode;
}) {
  /* The bar's buttons drop their labels when the card is too narrow for
     the swatches and three labelled buttons on one row. Read from the card
     rather than the viewport, so the Mobile stage's narrow column on a
     desktop screen gets the same bar a phone does. */
  const cardRef = useRef<HTMLDivElement>(null);
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const card = cardRef.current;
    if (!card || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      setNarrow(entry.contentRect.width < SOURCE_BAR_LABELS_MIN_WIDTH);
    });
    observer.observe(card);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={cardRef} className={styles.card} data-narrow={narrow || undefined}>
      {children}

      {/* The readout rides the foot of the frame on a fade into it, so the
          colours and the controls stay legible over any content. */}
      <div className={styles.bar}>
        <div className={styles.body}>
          <p className={styles.fileName} title={name}>
            {name}
          </p>
          <div className={styles.swatches}>
            {swatches.map((hex) => (
              <span
                key={hex}
                className={styles.chip}
                /* A colour read from the file itself, so it has to come
                   from the data rather than a token. */
                style={{ background: hex }}
                title={hex}
              />
            ))}
          </div>
        </div>

        <div className={styles.actions}>
          {/* Narrow, each is its icon alone: IconButton, which names
              itself with a tooltip carrying the same words. */}
          {SOURCE_ACTIONS.map(({ key, label, icon, variant, tone }) => {
            const onClick = { reset: onReset, replace: onReplace, export: onExport }[key];
            return narrow ? (
              <IconButton
                key={key}
                label={label}
                icon={icon}
                variant={variant}
                tone={tone}
                size="compact"
                tooltipPosition="top"
                onClick={onClick}
              />
            ) : (
              <Button
                key={key}
                label={label}
                iconLeft={icon}
                variant={variant}
                tone={tone}
                size="compact"
                onClick={onClick}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
