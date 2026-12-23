"use client";

/**
 * A band of four key figures, for a page or a record whose numbers need no chart:
 * four bordered Stat cards in two pairs, so the band folds four across, two by two,
 * then one, and what a figure covers sits under its label, so every value starts on
 * one line. A list page that has something to draw opens with its own visuals
 * instead (RiftVisuals.tsx, studio/StudioVisuals.tsx). Also the ledger with the
 * page's edits laid on it, which every figure in the Rift demo is worked out from.
 */
import { useMemo } from "react";
import { FigureRow } from "./FigureCards";
import { Panel } from "rift-ds/components/Panel/Panel";
import { Stat } from "rift-ds/components/Stat/Stat";
import { ledgerRows } from "@/data/order-ledger";
import { layEdits } from "@/lib/demos/rift-catalogue";
import type { OrderEdits } from "@/lib/order-actions";
import { useAppContext } from "@/lib/demos/engine/context";
import { useArrived } from "./arrival";
import { useOrderEdits } from "@/components/templates/MerchantSales/orderEdits";

/** The ledger with these edits laid on it: the seeded rows themselves until anything changes. */
export function editedRows(edits: OrderEdits) {
  return layEdits(ledgerRows(), edits);
}

const NO_ROWS: ReturnType<typeof ledgerRows> = [];

/** The ledger with the page's edits laid on it; no rows while the page is arriving (arrival.tsx), when what reads them is drawn loading. */
export function useEditedRows() {
  const { edits } = useOrderEdits();
  const arrived = useArrived();
  return useMemo(() => (arrived ? editedRows(edits) : NO_ROWS), [arrived, edits]);
}

/** One figure of a band: what it is, its value, and an optional change with its direction. */
export type BandFigure = { icon: string; label: string; value: string; delta?: string; trend?: "up" | "down" | "neutral"; caption?: string };

/**
 * The band itself, drawn from figures already worked out, and reported to the
 * assistant as the registry part it is.
 */
export function StatBandView({ part, label, figures, caption }: {
  /** The registry part the band is, reported to the assistant as on screen; null for a band on a record's page, which is no registry page. */
  part: string | null;
  /** The band's accessible name. */
  label: string;
  figures: BandFigure[];
  /** The caption every card shows unless a figure names its own: the period the figures cover. */
  caption?: string;
}) {
  useAppContext(part);
  const card = (kpi: BandFigure) => (
    <Panel key={kpi.label} bordered data-chat-source={kpi.label}>
      <Stat icon={kpi.icon} caption={kpi.caption ?? caption} captionPlacement="label" value={kpi.value} label={kpi.label} delta={kpi.delta} trend={kpi.trend} deltaPlacement="stacked" />
    </Panel>
  );
  return (
    <FigureRow label={label} minPairWidth="32rem" minCardWidth="15rem">{figures.slice(0, 4).map(card)}</FigureRow>
  );
}
