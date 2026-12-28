/**
 * A chart's figures as a table: what ChatProvider draws for a chart card when
 * the host has not passed the drawing (`chartRenderers`, rift-ds/chat/charts,
 * which needs recharts). The same spec, every value written as the chart would
 * write it, so nothing the assistant says of the chart goes unshown.
 */

import { MessageCard } from '../components/MessageCard/MessageCard';
import type { AppChartRows } from '../app/tools';
import type { AppChangeCardCopy } from './changeCard';
import { ChartRowsButton } from './ChartRowsButton';
import { Table } from '../components/Table/Table';
import { chartValue, type ChartSpec } from '../app/chart';

/* A table this long says no more than its first rows and its size. */
const MOST_ROWS = 24;

export interface AppChartTableProps {
  /** The chart, as the server planned it. */
  spec: ChartSpec;
  /** The way to the rows it counts, where their kind is listed somewhere (`list.table` on the kind). */
  rows?: AppChartRows;
  /** Replacement words, over the English ones. */
  copy?: Partial<AppChangeCardCopy>;
}

export function AppChartTable({ spec, rows: shown, copy }: AppChartTableProps) {
  const rows = spec.data.slice(0, MOST_ROWS);
  return (
    <MessageCard title={spec.title} description={spec.subtitle} actions={shown ? <ChartRowsButton rows={shown} copy={copy} /> : undefined}>
      <Table
        size="compact"
        caption={spec.title}
        captionHidden
        columns={[{ key: 'label', header: spec.groupLabel, rowHeader: true }, ...spec.series.map((series) => ({ key: series.key, header: series.label, align: 'end' as const }))]}
        rows={rows.map((row, index) => ({
          id: `${index}-${String(row.label)}`,
          cells: { label: String(row.label ?? ''), ...Object.fromEntries(spec.series.map((series) => [series.key, row[series.key] === null || row[series.key] === undefined ? '' : chartValue(Number(row[series.key]), series.format)])) },
        }))}
      />
    </MessageCard>
  );
}
