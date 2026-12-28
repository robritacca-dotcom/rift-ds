'use client';

/**
 * The way from a chart in a reply to the rows it counts: the page that lists
 * them opens with its table's filters and search set to what the chart ran
 * over, and the press is then said as the person's message, as every way to
 * a page in a chat is. Drawn in the foot of the chart's card, drawn or as a table.
 */

import { Button } from '../components/Button/Button';
import type { AppChartRows } from '../app/tools';
import { DEFAULT_APP_CHANGE_COPY, type AppChangeCardCopy } from './changeCard';
import { useGoTo } from './useSay';

export interface ChartRowsButtonProps {
  /** Where the rows are listed and what to set there, as the server sent it with the chart. */
  rows: AppChartRows;
  /** Replacement words, over the English ones. */
  copy?: Partial<AppChangeCardCopy>;
}

export function ChartRowsButton({ rows, copy }: ChartRowsButtonProps) {
  const words = { ...DEFAULT_APP_CHANGE_COPY, ...copy };
  const goTo = useGoTo();
  return <Button variant="secondary" tone="neutral" size="compact" iconLeft="table_rows" label={words.showRows(rows.noun)} onClick={() => void goTo(rows, words.saysShowRows(rows.noun))} />;
}
