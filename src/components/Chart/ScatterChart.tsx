'use client';

import React, { useCallback, useId } from 'react';
import {
  ScatterChart as RechartsScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  ZAxis,
} from 'recharts';
import type { ChartSummaryItem } from './BarChart';
import { getChartSeriesColors, readTokenPx, chartLegendProps } from './palette';
import { useChartAnimation } from './useChartAnimation';
import { MOTION_CHART_ENTRANCE_MS } from '../../tokens/motion';
import { ChartSkeleton } from './ChartSkeleton';
import { chartState, type ChartStateLabels } from './ChartState';
import './Chart.css';
import { useLocale } from '../../behaviors/LocaleProvider';
import { formatAxisNumber, formatNumber } from '../../behaviors/locale';

interface ScatterTooltipPayloadEntry {
  value?: number;
  name?: string;
  dataKey?: string;
  payload?: Record<string, unknown>;
  [key: string]: unknown;
}

interface ScatterTooltipProps {
  /** The locale the values are written in. */
  locale: string;
  valueFormatter?: (value: number) => string;
  xValueFormatter?: (value: number) => string;
  active?: boolean;
  payload?: ScatterTooltipPayloadEntry[];
  xLabel: string;
  yLabel: string;
  nameKey?: string;
}

export interface ScatterDatasetConfig {
  /** Display name for this dataset (shown in tooltip and legend) */
  name: string;
  /** Array of data points */
  data: Record<string, unknown>[];
  /** Fill colour */
  color?: string;
}

/** Props owned by ScatterChart itself; everything else falls through to the root div. */
type ScatterChartOwnProps = {
  /** The BCP 47 locale the values, tooltips and value axis are written in, such as `de-DE`. Defaults to the nearest LocaleProvider's, else `en-US`. */
  locale?: string;
  /** One or more scatter datasets to plot */
  datasets: ScatterDatasetConfig[];
  /** Key in data for x-axis values */
  xKey?: string;
  /** Key in data for y-axis values */
  yKey?: string;
  /** Display label for x-axis */
  xLabel?: string;
  /** Display label for y-axis */
  yLabel?: string;
  /**
   * Chart title, in the shared chart header; it also names the figure.
   * Note: this replaces the native `title` tooltip attribute, which the chart does not expose.
   */
  title?: string;
  /** Description text below the title */
  subtitle?: string;
  /** Summary stats displayed in the header */
  summaryItems?: ChartSummaryItem[];
  /** Chart area height in pixels */
  height?: number;
  /** Y-axis tick formatter, such as a currency or a percent. Defaults to a short number in the chart's locale. */
  yAxisFormatter?: (value: number) => string;
  /** Writes the y value in the tooltip, such as a currency or a percent. Defaults to the full number in the chart's locale. */
  valueFormatter?: (value: number) => string;
  /** Writes the x value in the tooltip, such as a currency or a percent. Defaults to the full number in the chart's locale. */
  xValueFormatter?: (value: number) => string;
  /** X-axis tick formatter, such as a currency or a percent. Defaults to a short number in the chart's locale. */
  xAxisFormatter?: (value: number) => string;
  /** Key in data naming each point, such as a customer, shown as the tooltip's heading. */
  nameKey?: string;
  /** Strip the card chrome (border, padding, fill) when the chart sits inside another panel that supplies the surface */
  bare?: boolean;
  /**
   * Holds the chart's placeholder, the outline of this chart type, in place of the chart while its data is still being fetched.
   * Before its first draw the chart shows the same placeholder by itself, so this is only for a wait the host knows about.
   */
  loading?: boolean;
  /** Accessible name announced while `loading`. */
  loadingLabel?: string;
  /** A failed load's message. It replaces the drawing with an error state, announced, with a Try again button when `onRetry` is given. */
  error?: string;
  /** Called by the error state's Try again button. Without it the error shows with no button. */
  onRetry?: () => void;
  /** What to render when there is nothing to draw, in place of the built-in empty state. */
  emptyState?: React.ReactNode;
  /** The words of the empty and failed states, merged over their English defaults: the empty title and line, a failed load's title and its retry button. */
  stateLabels?: Partial<ChartStateLabels>;
  /** The accessible name of the drawing, the tab stop whose arrow keys step through the data. Defaults to `title`, else "Chart". */
  drawingLabel?: string;
  /** Additional CSS classes on the wrapper */
  className?: string;
};

export interface ScatterChartProps
  extends ScatterChartOwnProps,
    Omit<React.ComponentPropsWithoutRef<'div'>, keyof ScatterChartOwnProps | 'children'> {}

function getCSSVar(name: string, fallback: string): string {
  // A var() reference resolves live in SVG paint, so the chart follows a
  // theme switch without re-rendering; the fallback covers SSR markup and
  // token-less consumers.
  return `var(${name}, ${fallback})`;
}

function ScatterTooltip({ locale, valueFormatter, xValueFormatter, active, payload, xLabel, yLabel, nameKey }: ScatterTooltipProps) {
  if (!active || !payload?.length) return null;

  const xEntry = payload.find((p) => p.dataKey === payload[0]?.dataKey);
  const yEntry = payload.find((p) => p.name === yLabel) || payload[1];

  const pointName = nameKey ? payload[0]?.payload?.[nameKey] : undefined;

  return (
    <div className="ds-chart__tooltip">
      {pointName !== undefined && <div className="ds-chart__tooltip-label">{String(pointName)}</div>}
      <div className="ds-chart__tooltip-row">
        <span className="ds-chart__tooltip-name">{xLabel}</span>
        <span className="ds-chart__tooltip-value">
          {(xEntry?.value === undefined ? undefined : (xValueFormatter?.(xEntry.value) ?? formatNumber(xEntry.value, locale)))}
        </span>
      </div>
      {yEntry && (
        <div className="ds-chart__tooltip-row">
          <span className="ds-chart__tooltip-name">{yLabel}</span>
          <span className="ds-chart__tooltip-value">
            {(yEntry.value === undefined ? undefined : (valueFormatter?.(yEntry.value) ?? formatNumber(yEntry.value, locale)))}
          </span>
        </div>
      )}
    </div>
  );
}

/**
 * Scatter chart built on Recharts with design-system tokens.
 * Plots one or more datasets as point clouds on an X/Y grid.
 */
export const ScatterChart = React.forwardRef<HTMLDivElement, ScatterChartProps>(({
  datasets,
  xKey = 'x',
  yKey = 'y',
  xLabel = 'X',
  yLabel = 'Y',
  title,
  subtitle,
  summaryItems,
  height = 350,
  bare = false,
  loading = false,
  loadingLabel = 'Loading chart',
  error,
  onRetry,
  emptyState,
  stateLabels,
  drawingLabel,
  className = '',
  yAxisFormatter,
  locale: localeProp,
  valueFormatter,
  xValueFormatter,
  xAxisFormatter,
  nameKey,
  ...rest
}, ref) => {
  const locale = useLocale(localeProp);
  const formatTick = useCallback(
    (value: unknown) => (typeof value === 'number' ? formatAxisNumber(value, locale) : String(value)),
    [locale],
  );
  const titleId = useId();
  const subtitleId = useId();
  /* Scatter is the one recharts item with no end callback, so the wrapper
     paces the sweep itself and the hook drops the flag on a timer. */
  const animation = useChartAnimation(datasets, datasets.length, {
    durationMs: MOTION_CHART_ENTRANCE_MS,
  });
  const baseClass = 'ds-chart';
  const classes = [baseClass, bare ? `${baseClass}--bare` : '', className]
    .filter(Boolean)
    .join(' ');

  const seriesColors = getChartSeriesColors();
  const textSecondary = getCSSVar('--color-text-secondary', '#383838');
  // Ticks and legend read the caption type token, so a theme's type scale
  // reaches them. recharts sizes text through an SVG attribute, which cannot
  // hold var(), so the resolved number is read at render.
  const textSize = readTokenPx('--font-caption-size', '12px');
  const gridColor = getCSSVar('--color-divider', 'rgba(214, 214, 214, 0.5)');

  const renderTooltip = useCallback(
    /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
    (props: any) => <ScatterTooltip {...props} locale={locale} valueFormatter={valueFormatter} xValueFormatter={xValueFormatter} xLabel={xLabel} yLabel={yLabel} nameKey={nameKey} />,
    [xLabel, yLabel, locale, valueFormatter, xValueFormatter, nameKey],
  );

  const state = loading
    ? null
    : chartState({ height, error, onRetry, empty: datasets.every((d) => d.data.length === 0), emptyState, labels: stateLabels });
  const drawingName = drawingLabel ?? title ?? 'Chart';

  return (
    <div
      {...rest}
      ref={ref}
      className={classes}
      role="figure"
      aria-labelledby={title ? titleId : rest['aria-labelledby']}
      aria-describedby={subtitle ? subtitleId : rest['aria-describedby']}
    >
      {(title || subtitle || summaryItems) && (
        <div className={`${baseClass}__header`}>
          <div className={`${baseClass}__header-text`}>
            {title && <h3 id={titleId} className={`${baseClass}__title`}>{title}</h3>}
            {subtitle && <p id={subtitleId} className={`${baseClass}__subtitle`}>{subtitle}</p>}
          </div>
          {summaryItems && summaryItems.length > 0 && (
            <div className={`${baseClass}__summary`}>
              {summaryItems.map((item, i) => (
                <div key={i} className={`${baseClass}__summary-item`}>
                  <span className={`${baseClass}__summary-label`}>{item.label}</span>
                  <span className={`${baseClass}__summary-value`}>
                    {typeof item.value === 'number' ? formatNumber(item.value, locale) : item.value}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className={`${baseClass}__body`}>
        {state ?? <ChartSkeleton shape="scatter" height={height} loading={loading} loadingLabel={loadingLabel} />}
        {!loading && !state && <ResponsiveContainer width="100%" height={height}>
          <RechartsScatterChart title={drawingName} margin={{ top: 8, right: 4, bottom: 0, left: -12 }}>
            <CartesianGrid stroke={gridColor} />
            <XAxis
              tickFormatter={xAxisFormatter ?? formatTick}
              type="number"
              dataKey={xKey}
              name={xLabel}
              tick={{ fill: textSecondary, fontSize: textSize }}
              tickLine={false}
              axisLine={{ stroke: gridColor }}
            />
            <YAxis
              tickFormatter={yAxisFormatter ?? formatTick}
              type="number"
              dataKey={yKey}
              name={yLabel}
              tick={{ fill: textSecondary, fontSize: textSize }}
              tickLine={false}
              axisLine={false}
            />
            <ZAxis range={[48, 48]} />
            <Tooltip content={renderTooltip} />
            {datasets.map((ds, i) => (
              <Scatter
                key={ds.name}
                {...animation}
                name={ds.name}
                data={ds.data}
                fill={ds.color || seriesColors[i % seriesColors.length]}
              />
            ))}
            {datasets.length > 1 && (
              <Legend
                {...chartLegendProps(textSecondary, textSize)}
              />
            )}
          </RechartsScatterChart>
        </ResponsiveContainer>}
      </div>
    </div>
  );
});

ScatterChart.displayName = 'ScatterChart';
