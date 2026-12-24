"use client";

/* person-only-file: the file is on their own device, which no assistant holds */
import { useRef, useState } from "react";
import { Button } from "rift-ds/components/Button/Button";
import { DesignMdSamples } from "./DesignMdSamples";
import { CHROMATIC_RAMPS } from "@/lib/theme/theme-overrides";
import styles from "./ThemeSourceInvite.module.css";

/** The fanned cards: a picture and a DESIGN.md either side of the palette
    they become. Each is painted from one of the colour lever's own ramps
    (the swatch row in the Colour section) rather than from a theme token:
    a preset can be monochrome, and an imported theme narrows the
    ambient slots to its own hue, so token colours would leave
    the invitation grey exactly where it most needs to catch the eye. The
    hues are the fixed palette a visitor picks from, so the art still says
    "this becomes your theme". */
const ART_CARDS = [
  { icon: "image", ramp: "red", slot: "1" },
  { icon: "palette", ramp: "yellow", slot: "3" },
  { icon: "markdown", ramp: "blue", slot: "5" },
] as const;

/** A ramp's vivid step, the one the swatch row shows. */
const rampHex = (name: string) =>
  CHROMATIC_RAMPS.find((ramp) => ramp.name === name)?.steps.find(([step]) => step === "07")?.[1];

/**
 * The dropzone that opens the playground's Components view while no theme
 * source is loaded, and heads the themes on the Rift demo's Theme page: drag a picture or a DESIGN.md onto it, or use the upload button
 * under the heading. Either route lands where a drop anywhere on the tool
 * does (the window listener in ImageThemeDrop stands down for a drop this
 * zone already took). Once a file is read, the image or DESIGN.md card
 * takes this place.
 *
 * The zone itself is not focusable: the button is its keyboard and touch
 * route, and a focusable zone around it would nest controls.
 */
export function ThemeSourceInvite({
  onFile,
  onSample,
  busy = false,
  error,
  title = "Theme from a picture or a DESIGN.md",
  note = "Drop it anywhere. Nothing is uploaded.",
  accept = "image/*,.md,.markdown,.txt",
  size = "default",
  banner = false,
}: {
  /** Called with the chosen or dropped file. */
  onFile: (file: File) => void;
  /** Takes an example's id in place of its file, for a host that keeps the examples as themes. */
  onSample?: (id: string) => void;
  /** True while a file is being read. */
  busy?: boolean;
  /** Why the last file could not be used, if it could not. */
  error?: string;
  title?: string;
  /** The line under the title, while nothing is wrong and nothing is being read. */
  note?: string;
  /** The files the picker offers. */
  accept?: string;
  /** The size of its upload button. */
  size?: "default" | "compact";
  /** As tall as what it holds, for a page that carries on beneath it, in place of the playground's 16:9 stage. */
  banner?: boolean;
}) {
  const [dragging, setDragging] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const take = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Cleared so choosing the same file twice still fires a change.
    event.target.value = "";
    if (file) onFile(file);
  };

  return (
    <section
      className={`${styles.zone} ${banner ? styles.banner : ""} ${dragging ? styles.dragging : ""}`}
      aria-labelledby="theme-source-title"
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(event) => {
        // Moving between children fires a leave too; only leaving the zone counts.
        if (!event.currentTarget.contains(event.relatedTarget as Node)) setDragging(false);
      }}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        const file = event.dataTransfer.files[0];
        if (file && !busy) onFile(file);
      }}
    >
      {/* What the zone takes, drawn: a picture and a DESIGN.md either side
          of the palette they become, each card on an ambient colour,
          swaying while the card waits. Decoration only. */}
      <div className={styles.art} aria-hidden="true">
        {ART_CARDS.map(({ icon, ramp, slot }) => (
          <span
            key={icon}
            className={styles.artCard}
            data-slot={slot}
            /* A colour from the lever's palette, so it has to come from the
               data rather than a token (see ART_CARDS). */
            style={{ "--slot": rampHex(ramp) } as React.CSSProperties}
          >
            <span className="material-symbols-rounded">{icon}</span>
          </span>
        ))}
      </div>
      <h2 id="theme-source-title" className={styles.title}>
        {title}
      </h2>
      <p className={`${styles.note} ${error ? styles.error : ""}`} role={error ? "alert" : "status"}>
        {error ||
          (busy
            ? "Reading the file"
            : note)}
      </p>

      <div className={styles.actions}>
        <Button
          label="Choose file"
          variant="primary"
          size={size}
          iconLeft="upload"
          disabled={busy}
          onClick={() => input.current?.click()}
        />
      </div>

      {/* For a visitor with no file to hand: the examples, out in the open
          rather than behind a menu, each one press from a themed stage. */}
      <div className={styles.examples}>
        <p className={styles.examplesLabel}>
          <strong>Try it:</strong> see Rift DS as inspired by
        </p>
        <div className={styles.exampleRow}>
          <DesignMdSamples onFile={onFile} onSample={onSample} disabled={busy} size="compact" />
        </div>
      </div>

      <input
        ref={input}
        type="file"
        accept={accept}
        className={styles.native}
        tabIndex={-1}
        aria-hidden="true"
        onChange={take}
      />
    </section>
  );
}
