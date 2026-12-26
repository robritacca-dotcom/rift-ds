'use client';

import React, { useCallback, useId } from 'react';
import {
  AreaChart as RechartsAreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import type { ChartActiveHandler, ChartSummaryItem } from './BarChart';
import { ActiveReporter } from './ActiveReporter';
import { getChartSeriesColors, readTokenPx, chartLegendProps, allIntegers, CHART_MIN_TICK_GAP } from './palette';
import { useChartAnimation } from './useChartAnimation';
import { ChartFrame } from './ChartFrame';
import { chartMarkers, markerHeadroom, type ChartMarker } from './markers';
import { ChartSkeleton } from './ChartSkeleton';
import { chartState, type ChartStateLabels } from './ChartState';
import './Chart.css';
import { useLocale } from '../../behaviors/LocaleProvider';
import { formatAxisNumber, formatNumber } from '../../behaviors/locale';

interface AreaTooltipPayloadEntry {
  value?: number;
  color?: string;
  dataKey?: string;
  name?: string;
  [key: string]: unknown;
}

interface AreaTooltipProps {
  /** The locale the values are written in. */
  locale: string;
  valueFormatter?: (value: number) => string;
  active?: boolean;
  payload?: AreaTooltipPayloadEntry[];
  label?: string | number;
}

export interface AreaSeriesConfig {
  /** Key in data for this series */
  dataKey: string;
  /** Display name (shown in tooltip and legend) */
  label: string;
  /** Area stroke / fill colour — CSS value */
  color?: string;
  /** Fill opacity (0–1) */
  fillOpacity?: number;
}

/** Props owned by AreaChart itself; everything else falls through to the root div. */
type AreaChartOwnProps = {
  /** The BCP 47 locale the values, tooltips and value axis are written in, such as `de-DE`. Defaults to the nearest LocaleProvider's, else `en-US`. */
  locale?: string;
  /** Array of data objects */
  data: Record<string, unknown>[];
  /** Key in data for x-axis values */
  xKey?: string;
  /** One or more area series to render */
  series: AreaSeriesConfig[];
  /** Whether areas stack on top of each other */
  stacked?: boolean;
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
  /** Marks points on the category axis with a dashed line across the plot and a few words over it: where today falls in a schedule, when a term renews. `at` is one of the `xKey` values; one that is not in the data draws nothing. */
  markers?: ChartMarker[];
  /** Y-axis tick formatter, such as a currency or a percent. Defaults to a short number in the chart's locale. */
  yAxisFormatter?: (value: number) => string;
  /** Show the legend under a multi-series chart */
  showLegend?: boolean;
  /** Writes a value in the tooltip, such as a currency or a percent. Defaults to the full number in the chart's locale. */
  valueFormatter?: (value: number) => string;
  /** Strip the card chrome (border, padding, fill) when the chart sits inside another panel that supplies the surface */
  bare?: boolean;
  /**
   * Called when the active point changes: with the row of `data` under the
   * pointer or the keyboard cursor and its index, and with `null, null` once
   * neither is on the plot. For a headline figure that follows the cursor.
   */
  onActiveChange?: ChartActiveHandler;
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

export interface AreaChartProps
  extends AreaChartOwnProps,
    Omit<React.ComponentPropsWithoutRef<'div'>, keyof AreaChartOwnProps | 'children'> {}

function getCSSVar(name: string, fallback: string): string {
  // A var() reference resolves live in SVG paint, so the chart follows a
  // theme switch without re-rendering; the fallback covers SSR markup and
  // token-less consumers.
  return `var(${name}, ${fallback})`;
}

function AreaTooltip({ locale, valueFormatter, active, payload, label }: AreaTooltipProps) {
  if (!active || !payload?.length) return null;

  return (
    <div className="ds-chart__tooltip">
      <div className="ds-chart__tooltip-label">{label}</div>
      {payload.map((entry, i) => (
        <div key={i} className="ds-chart__tooltip-row">
          <span className="ds-chart__tooltip-dot" style={{ backgroundColor: entry.color }} />
          <span className="ds-chart__tooltip-name">{entry.name}</span>
          <span className="ds-chart__tooltip-value">
            {(entry.value === undefined ? undefined : (valueFormatter?.(entry.value) ?? formatNumber(entry.value, locale)))}
          </span>
        </div>
      ))}
    </div>
  );
}

/**
 * Area chart built on Recharts with design-system tokens.
 * Supports multiple stacked or overlapping series with gradient fills.
 */
export const AreaChart = React.forwardRef<HTMLDivElement, AreaChartProps>(({
  data,
  xKey = 'label',
  series,
  stacked = false,
  title,
  subtitle,
  summaryItems,
  height = 350,
  showLegend = true,
  bare = false,
  loading = false,
  loadingLabel = 'Loading chart',
  error,
  onRetry,
  emptyState,
  stateLabels,
  drawingLabel,
  className = '',
  onActiveChange,
  yAxisFormatter,
  markers,
  locale: localeProp,
  valueFormatter,
  ...rest
}, ref) => {
  const locale = useLocale(localeProp);
  const formatTick = useCallback(
    (value: unknown) => (typeof value === 'number' ? formatAxisNumber(value, locale) : String(value)),
    [locale],
  );
  const titleId = useId();
  const subtitleId = useId();
  const animation = useChartAnimation(data, series.length);
  const baseClass = 'ds-chart';
  const classes = [baseClass, bare ? `${baseClass}--bare` : '', className]
    .filter(Boolean)
    .join(' ');

  const textSecondary = getCSSVar('--color-text-secondary', '#383838');

  // Ticks and legend read the caption type token, so a theme's type scale

  // reaches them. recharts sizes text through an SVG attribute, which cannot

  // hold var(), so the resolved number is read at render.

  const textSize = readTokenPx('--font-caption-size', '12px');
  const gridColor = getCSSVar('--color-divider', 'rgba(214, 214, 214, 0.5)');
  const seriesColors = getChartSeriesColors();

  const renderTooltip = useCallback(
    /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
    (props: any) => (
      <>
        {onActiveChange && (
          <ActiveReporter {...props} data={data} xKey={xKey} onActiveChange={onActiveChange} />
        )}
        <AreaTooltip {...props} locale={locale} valueFormatter={valueFormatter} />
      </>
    ),
    [locale, data, xKey, onActiveChange, valueFormatter],
  );

  const state = loading
    ? null
    : chartState({ height, error, onRetry, empty: data.length === 0, emptyState, labels: stateLabels });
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
        {state ?? <ChartSkeleton shape="area" height={height} loading={loading} loadingLabel={loadingLabel} />}
        {!loading && !state && <ChartFrame height={height}>
          <RechartsAreaChart title={drawingName} data={data} margin={{ top: markerHeadroom(markers, textSize, 8), right: 4, bottom: 0, left: -12 }}>
            <defs>
              {series.map((s, i) => {
                const color = s.color || seriesColors[i % seriesColors.length];
                return (
                  <linearGradient key={`grad-${s.dataKey}`} id={`area-gradient-${s.dataKey}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={color} stopOpacity={0.4} />
                    <stop offset="100%" stopColor={color} stopOpacity={0.05} />
                  </linearGradient>
                );
              })}
            </defs>
            <CartesianGrid vertical={false} stroke={gridColor} />
            <XAxis
              dataKey={xKey}
              minTickGap={CHART_MIN_TICK_GAP}
              tick={{ fill: textSecondary, fontSize: textSize }}
              tickLine={false}
              axisLine={{ stroke: gridColor }}
            />
            <YAxis
              allowDecimals={!allIntegers(data, series.map((s) => s.dataKey))}
              tickFormatter={yAxisFormatter ?? formatTick}
              tick={{ fill: textSecondary, fontSize: textSize }}
              tickLine={false}
              axisLine={false}
            />
            {chartMarkers(markers, { color: textSecondary, textSize })}
            <Tooltip content={renderTooltip} />
            {series.map((s, i) => (
              <Area
                key={s.dataKey}
                {...animation}
                type="monotone"
                dataKey={s.dataKey}
                name={s.label}
                stroke={s.color || seriesColors[i % seriesColors.length]}
                strokeWidth={2}
                fill={`url(#area-gradient-${s.dataKey})`}
                fillOpacity={s.fillOpacity ?? 1}
                stackId={stacked ? 'stack' : undefined}
              />
            ))}
            {showLegend && series.length > 1 && (
              <Legend
                {...chartLegendProps(textSecondary, textSize)}
              />
            )}
          </RechartsAreaChart>
        </ChartFrame>}
      </div>
    </div>
  );
});

AreaChart.displayName = 'AreaChart';
