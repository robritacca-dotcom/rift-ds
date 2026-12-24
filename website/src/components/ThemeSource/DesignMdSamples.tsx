"use client";

/**
 * The example DESIGN.md files (lib/theme/design-md-samples.ts), a button each, for a
 * visitor with no file to hand. A press fetches the example and hands it over as a file,
 * so it is read exactly as a drop is; a host that keeps the examples as themes of its own
 * takes the pick instead (`onSample`).
 */

/* reach-file: control appearance.theme */
import { useEffect, useState } from "react";
import { Button } from "rift-ds/components/Button/Button";
import { DESIGN_MD_SAMPLES } from "@/lib/theme/design-md-sample-list";
import { fetchDesignMdSample } from "@/lib/theme/design-md-samples";
import { brandMarkFor, type BrandMark } from "@/lib/theme/brand-mark";
import styles from "./DesignMdSamples.module.css";

export function DesignMdSamples({ onFile, onSample, disabled = false, size }: { onFile: (file: File) => void; onSample?: (id: string) => void; disabled?: boolean; size: "default" | "compact" }) {
  /* The marks come from a lazily loaded set, so it stays out of the page's first load. Until they land, the buttons show their names alone. */
  const [marks, setMarks] = useState<Record<string, BrandMark | null>>({});
  useEffect(() => {
    let live = true;
    Promise.all(DESIGN_MD_SAMPLES.map(({ id, label }) => brandMarkFor(label, "").then((mark) => [id, mark] as const)))
      .then((pairs) => live && setMarks(Object.fromEntries(pairs)))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);

  const load = async (id: string) => {
    if (onSample) return onSample(id);
    const file = await fetchDesignMdSample(id);
    if (file) onFile(file);
  };

  return DESIGN_MD_SAMPLES.map(({ id, label }) => {
    const mark = marks[id];
    return (
      <Button
        key={id}
        label={`${label} DESIGN.md`}
        variant="secondary"
        tone="neutral"
        size={size}
        iconLeft={
          mark?.kind === "mark" ? (
            <svg viewBox="0 0 24 24" className={styles.mark} aria-hidden="true">
              <path d={mark.path} />
            </svg>
          ) : undefined
        }
        disabled={disabled}
        onClick={() => void load(id)}
      />
    );
  });
}
