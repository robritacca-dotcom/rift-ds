'use client';

/**
 * A plan across weeks: rows of work grouped by team, one editable column per
 * week, a total for each row, each team's subtotal on its group row and the
 * sum of every week in the totals row. It holds no data: give it the rows
 * and the first week, and save what `onPlanChange` and `onWorkChange` say.
 * This file is yours.
 */

import { useMemo } from 'react';
import { DataTable, periodColumns, totalOf, type DataTableColumn } from 'rift-ds/components/DataTable/DataTable';

export interface PlanRow {
  id: string;
  work: string;
  team: string;
  /** The days planned in each week, in order from the first week shown. */
  days: number[];
}

export interface PlannerGridProps {
  rows: PlanRow[];
  /** The first week shown, as YYYY-MM-DD: usually this week's Monday. */
  start: string;
  /** How many weeks show. */
  weeks?: number;
  /** Called with a row, the week's place in the plan (from 0) and its new days. */
  onPlanChange: (id: string, week: number, days: number) => void;
  /** Called when a row's work is renamed. Without it the names are read only. */
  onWorkChange?: (id: string, work: string) => void;
}

export function PlannerGrid({ rows, start, weeks = 6, onPlanChange, onWorkChange }: PlannerGridProps) {
  const renames = Boolean(onWorkChange);
  const { columns, keys } = useMemo(() => {
    const periods = periodColumns({
      start,
      count: weeks,
      unit: 'week',
      keyPrefix: 'w:',
      column: { type: 'number', align: 'end', editable: true, aggregate: 'sum', minWidth: 88 },
    });
    const keys = periods.map((column) => column.key);
    const columns: DataTableColumn[] = [
      { key: 'work', header: 'Work', rowHeader: true, pin: 'start', minWidth: 180, editable: renames },
      { key: 'team', header: 'Team', groupable: true },
      ...periods,
      { key: 'total', header: 'Total', type: 'number', align: 'end', compute: totalOf(keys), aggregate: 'sum', pin: 'end' },
    ];
    return { columns, keys };
  }, [start, weeks, renames]);

  return (
    <DataTable
      caption="Days planned by week"
      columns={columns}
      rows={rows.map(({ id, work, team, days }) => ({
        id,
        values: { work, team, ...Object.fromEntries(keys.map((key, week) => [key, days[week] ?? 0])) },
      }))}
      defaultGrouping={['team']}
      totalsRow
      onCellEdit={({ row, key, value }) => {
        if (key === 'work') onWorkChange?.(row.id, String(value ?? ''));
        else onPlanChange(row.id, keys.indexOf(key), Number(value) || 0);
      }}
    />
  );
}
