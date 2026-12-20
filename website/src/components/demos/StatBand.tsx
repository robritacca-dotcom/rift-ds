"use client";

/**
 * The band of four key figures every Rift demo table page opens with, above
 * its table: Orders, Customers and Products alike. One recipe, the Sales
 * band's: four bordered Stat cards in two pairs, so the band folds four
 * across, two by two, then one, and what a figure covers sits under its label, so every value starts on one line. The figures are worked out from the ledger
 * with the page's edits laid on it, so a change made anywhere (the selection
 * bar, Rift AI's card, an agent over MCP) moves them as it moves the table.
 * The band reports itself to Rift AI as a part, which the registry names.
 */
import { useMemo } from "react";
import { Grid } from "rift-ds/components/Grid/Grid";
import { Panel } from "rift-ds/components/Panel/Panel";
import { Stat } from "rift-ds/components/Stat/Stat";
import type { DataTableRow } from "rift-ds/components/DataTable/DataTable";
import { ledgerRows } from "@/data/order-ledger";
import { withEdit } from "@/lib/order-actions";
import { useAppContext } from "@/lib/demos/engine/context";
import { ROLLUP_PERIOD, type RollupKpi } from "@/lib/demos/rollups";
import { useOrderEdits } from "@/components/templates/MerchantSales/orderEdits";

/** The ledger with the page's edits laid on it: the seeded rows until anything changes. */
export function useEditedRows() {
  const { edits } = useOrderEdits();
  return useMemo(() => {
    const rows = ledgerRows();
    if (!Object.keys(edits).length) return rows;
    return rows.map((row) => (edits[row.id] ? { ...row, values: withEdit(row.values, edits[row.id]) } : row));
  }, [edits]);
}

/** One figure of a band: what it is, its value, and an optional change with its direction. */
export type BandFigure = { icon: string; label: string; value: string; delta?: string; trend?: "up" | "down" | "neutral"; caption?: string };

/**
 * The band itself, drawn from figures already worked out: every demo's table
 * pages open with it (the Rift demo's through DemoStatBand, over its edited
 * ledger; Fernwork Studio's over its own). Four bordered Stat cards in two
 * pairs, reported to the assistant as the registry part it is.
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
    <Grid as="section" columns={2} minColumnWidth="32rem" aria-label={label}>
      <Grid columns={2} minColumnWidth="15rem">{figures.slice(0, 2).map(card)}</Grid>
      <Grid columns={2} minColumnWidth="15rem">{figures.slice(2, 4).map(card)}</Grid>
    </Grid>
  );
}

export function DemoStatBand({ part, label, kpis }: {
  /** The registry part the band is, reported to Rift AI as on screen. */
  part: string;
  /** The band's accessible name. */
  label: string;
  /** Works out the four figures from the edited ledger. */
  kpis: (rows: readonly DataTableRow[]) => RollupKpi[];
}) {
  const rows = useEditedRows();
  const figures = useMemo(() => kpis(rows), [kpis, rows]);
  return <StatBandView part={part} label={label} figures={figures} caption={ROLLUP_PERIOD} />;
}
