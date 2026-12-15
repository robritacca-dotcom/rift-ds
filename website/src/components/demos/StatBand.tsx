"use client";

/**
 * The band of four key figures every Rift demo table page opens with, above
 * its table: Orders, Customers and Products alike. One recipe, the Sales
 * band's: four bordered Stat cards in two pairs, so the band folds four
 * across, two by two, then one. The figures are worked out from the ledger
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

export function DemoStatBand({ part, label, kpis }: {
  /** The registry part the band is, reported to Rift AI as on screen. */
  part: string;
  /** The band's accessible name. */
  label: string;
  /** Works out the four figures from the edited ledger. */
  kpis: (rows: readonly DataTableRow[]) => RollupKpi[];
}) {
  useAppContext(part);
  const rows = useEditedRows();
  const figures = useMemo(() => kpis(rows), [kpis, rows]);
  const card = (kpi: RollupKpi) => (
    <Panel key={kpi.label} bordered data-chat-source={kpi.label}>
      <Stat icon={kpi.icon} caption={ROLLUP_PERIOD} value={kpi.value} label={kpi.label} delta={kpi.delta} trend={kpi.trend} deltaPlacement="stacked" />
    </Panel>
  );
  return (
    <Grid as="section" columns={2} minColumnWidth="26rem" aria-label={label}>
      <Grid columns={2} minColumnWidth="12rem">{figures.slice(0, 2).map(card)}</Grid>
      <Grid columns={2} minColumnWidth="12rem">{figures.slice(2, 4).map(card)}</Grid>
    </Grid>
  );
}
