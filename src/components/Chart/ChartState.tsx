import React from 'react';
import { EmptyState } from '../EmptyState/EmptyState';
import { Button } from '../Button/Button';

/** The words of a chart's empty and failed states, merged over their English defaults. */
export type ChartStateLabels = {
  /** The headline when there is nothing to draw. */
  emptyTitle: string;
  /** The line under it; empty by default, since only the host knows what fills the chart. */
  emptyDescription: string;
  /** The headline of a failed load; the host's `error` message reads under it. */
  errorTitle: string;
  /** The retry button's label, shown when the host passes `onRetry`. */
  retry: string;
};

export const CHART_STATE_LABELS: ChartStateLabels = {
  emptyTitle: 'No data to show',
  emptyDescription: '',
  errorTitle: "Couldn't load the chart",
  retry: 'Try again',
};

interface ChartStateOptions {
  /** The chart area's height in pixels, which the state holds so the card never jumps; a chart with no fixed height lets the state size itself. */
  height?: number;
  /** A failed load's message; wins over empty. */
  error?: string;
  /** The error state's Try again button. */
  onRetry?: () => void;
  /** Whether the chart has nothing to draw. */
  empty: boolean;
  /** The host's own empty state, in place of the built-in one. */
  emptyState?: React.ReactNode;
  /** The host's words, merged over the defaults. */
  labels?: Partial<ChartStateLabels>;
}

/**
 * What a chart's body shows in place of its drawing when the drawing has
 * nothing to say: a failed load (error tone, announced, with Try again when
 * the host can retry) or no data (quiet). Null when the chart should draw.
 * The host's `loading` is checked before this, so the skeleton covers a
 * fetch and these states cover its outcome.
 *
 * It composes EmptyState the way DataTable's empty and failed bodies do, so
 * a chart and a table beside it fail and run dry alike. Internal to the
 * chart family (a row of INTERNAL_PARTS): the charts are the public surface,
 * through `error`, `onRetry`, `emptyState` and `stateLabels`.
 */
export function chartState({ height, error, onRetry, empty, emptyState, labels }: ChartStateOptions): React.ReactNode {
  if (!error && !empty) return null;
  const words = { ...CHART_STATE_LABELS, ...labels };
  const body = error ? (
    <EmptyState
      icon="error"
      title={words.errorTitle}
      description={error}
      action={
        onRetry ? (
          <Button variant="secondary" tone="neutral" size="compact" iconLeft="refresh" label={words.retry} onClick={onRetry} />
        ) : undefined
      }
      tone="error"
      variant="bordered"
      size="compact"
      role="alert"
    />
  ) : (
    emptyState ?? (
      <EmptyState
        icon="bar_chart"
        title={words.emptyTitle}
        description={words.emptyDescription || undefined}
        variant="bordered"
        size="compact"
      />
    )
  );
  return (
    <div className="ds-chart__state" style={{ minBlockSize: height }}>
      {body}
    </div>
  );
}

/** Whether every value a chart plots is zero or missing: a pie or a funnel of nothing. */
export function allZero<T extends object>(data: readonly T[], key: keyof T & string): boolean {
  return data.every((row) => {
    const value: unknown = row[key];
    return typeof value !== 'number' || value === 0;
  });
}
