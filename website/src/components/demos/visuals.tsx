"use client";

/**
 * The parts every demo page's opening visuals are laid out with: a row of cards
 * whose shares differ by page, and a total cut into its shares. What a card draws
 * is its page's own (RiftVisuals.tsx, studio/StudioVisuals.tsx), so no two pages
 * start alike.
 */
import type { ReactNode } from "react";
import { Grid } from "rift-ds/components/Grid/Grid";
import { Heading } from "rift-ds/components/Heading/Heading";
import { LegendTile } from "rift-ds/components/LegendTile/LegendTile";
import { Meter } from "rift-ds/components/Meter/Meter";
import { Text } from "rift-ds/components/Text/Text";
import { useTemplateDensity } from "@/components/templates/TemplateShell/useTemplateLayout";
import styles from "./visuals.module.css";

export interface VisualCard {
  id: string;
  /** Takes twice the room of an ordinary card. */
  wide?: boolean;
  node: ReactNode;
}

/** A row of cards, folding to one a line as it narrows. */
export function VisualRow({ label, cards }: { /** The row's accessible name. */ label: string; cards: readonly VisualCard[] }) {
  if (!cards.length) return null;
  return (
    <section className={styles.row} aria-label={label}>
      {cards.map((card) => (
        <div key={card.id} className={card.wide ? styles.wide : styles.narrow}>
          {card.node}
        </div>
      ))}
    </section>
  );
}

/** The one header every card wears: what it shows, and across from it the period or the measure. */
export function CardHead({ title, note }: { title: string; note: string }) {
  return (
    <div className={styles.cardHead} data-arrival-still="">
      <Heading level={3} tier="title-body">
        {title}
      </Heading>
      <Text tier="paragraph-sm" tone="neutral">
        {note}
      </Text>
    </div>
  );
}

/** One share of a total: its name, its size, that size in words, and its colour. */
export interface VisualShare {
  label: string;
  value: number;
  text: string;
  swatch: string;
}

/** One total as a bar cut into its shares, each named with its own figure under it, so a share is never told by its colour alone. */
export function SplitBar({ label, parts, locale }: { label: string; parts: readonly VisualShare[]; locale: string }) {
  const density = useTemplateDensity();
  return (
    <div className={styles.split}>
      <Meter size={density} aria-label={label} parts={parts.map((part) => ({ label: part.label, value: part.value, valueText: part.text, color: part.swatch }))} locale={locale} />
      <Grid columns={3} minColumnWidth="8.5rem" gap="200">
        {parts.map((part) => (
          <LegendTile key={part.label} label={part.label} value={part.text} swatch={part.swatch} />
        ))}
      </Grid>
    </div>
  );
}
