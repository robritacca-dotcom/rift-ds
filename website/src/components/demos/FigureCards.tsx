/**
 * The figure cards a page of the demos opens with, one way for the list pages'
 * key stats (PageFigures.tsx), a record's band (StatBand.tsx) and a report
 * (RiftReports.tsx): a card is a named figure with its move, and a row of four
 * stands four across where there is room and two by two where there is not,
 * never three and one.
 */
import type { ReactNode } from "react";
import { Grid } from "rift-ds/components/Grid/Grid";
import { Heading } from "rift-ds/components/Heading/Heading";
import { Panel } from "rift-ds/components/Panel/Panel";
import { Stat } from "rift-ds/components/Stat/Stat";
import styles from "./FigureCards.module.css";

/** Holds a line's height while there is nothing to write in it. */
const HELD = "\u00a0";

export interface FigureCardProps {
  /** What the figure is; none while it is worked out. */
  label?: string;
  value: string;
  /** The line under it: what explains it, or what it is compared with. Left out, its line is held for the row's others; `null` says the card has none, so it takes no room. */
  caption?: string | null;
  delta?: string;
  trend?: "up" | "down" | "neutral";
  /** Whether the move is the good way: `null` for one that is neither. */
  better?: boolean | null;
  loading?: boolean;
  /** Drawn as glass, for a card that stands over a scene (a Dashboard under its home assistant). */
  glass?: boolean;
  /** A small drawing at the card's foot. */
  children?: ReactNode;
}

export function FigureCard({ label, value, caption, delta, trend, better = null, loading, glass, children }: FigureCardProps) {
  return (
    <Panel bordered glass={glass} className={children ? styles.drawn : undefined} data-chat-source={label}>
      <Heading level={3} tier="title-body">
        {label ?? HELD}
      </Heading>
      <Stat value={value} label={caption === null ? "" : loading ? HELD : (caption ?? HELD)} loading={loading} delta={delta} trend={trend} sentiment={better === null ? "neutral" : better ? "positive" : "negative"} deltaPlacement="auto" />
      {children}
    </Panel>
  );
}

export function FigureRow({ children, label, minPairWidth = "25rem", minCardWidth = "9rem" }: { /** The cards, in order. */ children: ReactNode[]; /** Names the row as a section, where no heading does. */ label?: string; /** The room two of them take before the row folds. */ minPairWidth?: string; minCardWidth?: string }) {
  const named = label ? ({ as: "section", "aria-label": label } as const) : {};
  if (children.length !== 4) return <Grid {...named} columns={Math.min(children.length, 3) as 1 | 2 | 3} minColumnWidth="12rem">{children}</Grid>;
  return (
    <Grid {...named} columns={2} minColumnWidth={minPairWidth}>
      <Grid columns={2} minColumnWidth={minCardWidth}>{children.slice(0, 2)}</Grid>
      <Grid columns={2} minColumnWidth={minCardWidth}>{children.slice(2)}</Grid>
    </Grid>
  );
}
