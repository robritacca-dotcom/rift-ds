'use client';

import React, { useCallback, useId } from 'react';
import {
  BarChart as RechartsBarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { useChartAnimation } from './useChartAnimation';
import { ChartFrame } from './ChartFrame';
import { chartMarkers, markerHeadroom, type ChartMarker } from './markers';
import { ChartSkeleton } from './ChartSkeleton';
import { chartState, type ChartStateLabels } from './ChartState';
import './Chart.css';
import { ActiveReporter } from './ActiveReporter';
import { readTokenPx, allIntegers, rowNameWidth, CHART_MIN_TICK_GAP } from './palette';
import { useLocale } from '../../behaviors/LocaleProvider';
import { formatAxisNumber, formatNumber } from '../../behaviors/locale';

interface ChartTooltipPayloadEntry {
  value?: number;
  [key: string]: unknown;
}

interface ChartTooltipProps {
  /** The locale the values are written in. */
  locale: string;
  valueFormatter?: (value: number) => string;
  active?: boolean;
  payload?: ChartTooltipPayloadEntry[];
  label?: string | number;
  barColor: string;
  dataLabel: string;
}

/**
 * The `onActiveChange` callback of the charts drawn from one `data` array
 * over a shared x-axis (Area, Line, Bar, StackedBar, Combo): the active row
 * of `data` and its index, or `null, null` when no point is active.
 */
export type ChartActiveHandler = (
  datum: Record<string, unknown> | null,
  index: number | null,
) => void;

export interface ChartSummaryItem {
  /** Label shown above the value */
  label: string;
  /** Formatted value to display */
  value: string | number;
}

/** Props owned by BarChart itself; everything else falls through to the root div. */
type BarChartOwnProps = {
  /** The BCP 47 locale the values, tooltips and value axis are written in, such as `de-DE`. Defaults to the nearest LocaleProvider's, else `en-US`. */
  locale?: string;
  /** Array of data objects */
  data: Record<string, unknown>[];
  /** Key in data for x-axis values */
  xKey?: string;
  /** Key in data for y-axis values */
  yKey?: string;
  /** Display name for the data series (shown in tooltip) */
  dataLabel?: string;
  /**
   * Chart title, in the shared chart header; it also names the figure.
   * Note: this replaces the native `title` tooltip attribute, which the chart does not expose.
   */
  title?: string;
  /** Description text below the title */
  subtitle?: string;
  /** Summary stats displayed in the header */
  summaryItems?: ChartSummaryItem[];
  /** Bar fill colour — CSS value or token reference */
  barColor?: string;
  /** Chart area height in pixels */
  height?: number;
  /** Marks points on the category axis with a dashed line across the plot and a few words over it: where today falls in a schedule, when a term renews. `at` is one of the `xKey` values; one that is not in the data draws nothing. */
  markers?: ChartMarker[];
  /** Y-axis tick formatter, such as a currency or a percent. Defaults to a short number in the chart's locale. */
  yAxisFormatter?: (value: number) => string;
  /** Writes a value in the tooltip, such as a currency or a percent. Defaults to the full number in the chart's locale. */
  valueFormatter?: (value: number) => string;
  /**
   * Which way the bars run. `horizontal` lays each category on a row of its own with its name in full beside it:
   * use it for a ranking of long names, which columns on a narrow chart would thin out.
   */
  orientation?: 'vertical' | 'horizontal';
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

export interface BarChartProps
  extends BarChartOwnProps,
    Omit<React.ComponentPropsWithoutRef<'div'>, keyof BarChartOwnProps | 'children'> {}

/**
 * Reads a CSS custom property from the document root.
 * Falls back to the provided default if unavailable (e.g. SSR).
 */
function getCSSVar(name: string, fallback: string): string {
  // A var() reference resolves live in SVG paint, so the chart follows a
  // theme switch without re-rendering; the fallback covers SSR markup and
  // token-less consumers.
  return `var(${name}, ${fallback})`;
}

/**
 * Custom tooltip rendered inside the chart on hover.
 */
function ChartTooltip({
  locale, valueFormatter,
  active,
  payload,
  label,
  barColor,
  dataLabel,
}: ChartTooltipProps) {
  if (!active || !payload?.length) return null;

  return (
    <div className="ds-chart__tooltip">
      <div className="ds-chart__tooltip-label">{label}</div>
      {payload.map((entry, i) => (
        <div key={i} className="ds-chart__tooltip-row">
          <span className="ds-chart__tooltip-dot" style={{ backgroundColor: barColor }} />
          <span className="ds-chart__tooltip-name">{dataLabel}</span>
          <span className="ds-chart__tooltip-value">
            {(entry.value === undefined ? undefined : (valueFormatter?.(entry.value) ?? formatNumber(entry.value, locale)))}
          </span>
        </div>
      ))}
    </div>
  );
}

/**
 * Bar chart built on Recharts with design-system tokens.
 * Part of the Chart component family — shares wrapper, header,
 * tooltip, and summary-stat styles with future chart types.
 */
export const BarChart = React.forwardRef<HTMLDivElement, BarChartProps>(({
  data,
  xKey = 'label',
  yKey = 'value',
  dataLabel = 'Value',
  title,
  subtitle,
  summaryItems,
  barColor,
  height = 350,
  orientation = 'vertical',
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
  const animation = useChartAnimation(data);
  const baseClass = 'ds-chart';
  const classes = [baseClass, bare ? `${baseClass}--bare` : '', className]
    .filter(Boolean)
    .join(' ');

  /* Resolve theme-aware colours once per render */
  const resolvedBarColor = barColor || getCSSVar('--color-chart-series-1', '#0E6E8F');
  const textSecondary = getCSSVar('--color-text-secondary', '#383838');
  // Ticks and legend read the caption type token, so a theme's type scale
  // reaches them. recharts sizes text through an SVG attribute, which cannot
  // hold var(), so the resolved number is read at render.
  const textSize = readTokenPx('--font-caption-size', '12px');
  const gridColor = getCSSVar('--color-divider', 'rgba(214, 214, 214, 0.5)');
  const cursorColor = getCSSVar('--color-bg-container-secondary', '#F1F1F1');

  const renderTooltip = useCallback(
    /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
    (props: any) => (
      <>
        {onActiveChange && (
          <ActiveReporter {...props} data={data} xKey={xKey} onActiveChange={onActiveChange} />
        )}
        <ChartTooltip {...props} locale={locale} valueFormatter={valueFormatter} barColor={resolvedBarColor} dataLabel={dataLabel} />
      </>
    ),
    [resolvedBarColor, dataLabel, locale, data, xKey, onActiveChange, valueFormatter],
  );

  const state = loading
    ? null
    : chartState({ height, error, onRetry, empty: data.length === 0, emptyState, labels: stateLabels });
  const drawingName = drawingLabel ?? title ?? 'Chart';
  const horizontal = orientation === 'horizontal';
  const tick = { fill: textSecondary, fontSize: textSize };

  return (
    <div
      {...rest}
      ref={ref}
      className={classes}
      role="figure"
      aria-labelledby={title ? titleId : rest['aria-labelledby']}
      aria-describedby={subtitle ? subtitleId : rest['aria-describedby']}
    >
      {/* Header */}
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

      {/* Chart */}
      <div className={`${baseClass}__body`}>
        {state ?? <ChartSkeleton shape="bar" height={height} loading={loading} loadingLabel={loadingLabel} />}
        {!loading && !state && <ChartFrame height={height}>
          <RechartsBarChart
            title={drawingName}
            data={data}
            layout={horizontal ? 'vertical' : 'horizontal'}
            margin={horizontal ? { top: 0, right: 24, bottom: 0, left: 0 } : { top: markerHeadroom(markers, textSize, 8), right: 4, bottom: 0, left: -12 }}
          >
            <CartesianGrid
              vertical={horizontal}
              horizontal={!horizontal}
              stroke={gridColor}
              strokeDasharray=""
            />
            {horizontal ? (
              <XAxis
                type="number"
                allowDecimals={!allIntegers(data, [yKey])}
                minTickGap={CHART_MIN_TICK_GAP}
                interval="equidistantPreserveStart"
                tickFormatter={yAxisFormatter ?? formatTick}
                tick={tick}
                tickLine={false}
                axisLine={false}
              />
            ) : (
              <XAxis
                dataKey={xKey}
                minTickGap={CHART_MIN_TICK_GAP}
                tick={tick}
                tickLine={false}
                axisLine={{ stroke: gridColor }}
              />
            )}
            {horizontal ? (
              <YAxis
                type="category"
                dataKey={xKey}
                interval={0}
                width={rowNameWidth(data, xKey, textSize)}
                tick={tick}
                tickLine={false}
                axisLine={{ stroke: gridColor }}
              />
            ) : (
              <YAxis
                allowDecimals={!allIntegers(data, [yKey])}
                tickFormatter={yAxisFormatter ?? formatTick}
                tick={tick}
                tickLine={false}
                axisLine={false}
              />
            )}
            {chartMarkers(markers, { sideways: horizontal, color: textSecondary, textSize })}
            <Tooltip
              content={renderTooltip}
              cursor={{ fill: cursorColor, opacity: 0.4 }}
            />
            <Bar
              {...animation}
              className={`${baseClass}__bar`}
              dataKey={yKey}
              fill={resolvedBarColor}
              radius={horizontal ? [0, 3, 3, 0] : [3, 3, 0, 0]}
              maxBarSize={32}
            />
          </RechartsBarChart>
        </ChartFrame>}
      </div>
    </div>
  );
});

BarChart.displayName = 'BarChart';

export type { ChartStateLabels } from './ChartState';
