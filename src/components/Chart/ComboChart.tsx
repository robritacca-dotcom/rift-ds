'use client';

import React, { useCallback, useId } from 'react';
import {
  ComposedChart as RechartsComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import type { ChartActiveHandler, ChartSummaryItem } from './BarChart';
import { ActiveReporter } from './ActiveReporter';
import { getChartSeriesColors, readTokenPx, allIntegers, CHART_MIN_TICK_GAP } from './palette';
import { useChartAnimation } from './useChartAnimation';
import { ChartFrame } from './ChartFrame';
import { chartMarkers, markerHeadroom, type ChartMarker } from './markers';
import { ChartSkeleton } from './ChartSkeleton';
import { chartState, type ChartStateLabels } from './ChartState';
import './Chart.css';
import { useLocale } from '../../behaviors/LocaleProvider';
import { formatAxisNumber, formatNumber } from '../../behaviors/locale';

interface ComboTooltipPayloadEntry {
  value?: number;
  color?: string;
  fill?: string;
  name?: string;
  [key: string]: unknown;
}

interface ComboTooltipProps {
  /** The locale the values are written in. */
  locale: string;
  valueFormatter?: (value: number) => string;
  secondaryValueFormatter?: (value: number) => string;
  lineKey?: string;
  active?: boolean;
  payload?: ComboTooltipPayloadEntry[];
  label?: string | number;
}

/** Props owned by ComboChart itself; everything else falls through to the root div. */
type ComboChartOwnProps = {
  /** The BCP 47 locale the values, tooltips and value axis are written in, such as `de-DE`. Defaults to the nearest LocaleProvider's, else `en-US`. */
  locale?: string;
  /** Array of data objects */
  data: Record<string, unknown>[];
  /** Key in data for x-axis values */
  xKey?: string;
  /** Key in data for the bar series */
  barKey: string;
  /** Display name for the bar series, shown in the tooltip; defaults to the key */
  barLabel?: string;
  /** Key in data for the line series */
  lineKey: string;
  /** Display name for the line series, shown in the tooltip; defaults to the key */
  lineLabel?: string;
  /** Bar fill colour (CSS value or token reference) */
  barColor?: string;
  /** Line stroke colour (CSS value or token reference) */
  lineColor?: string;
  /** Plot the line on its own right-hand y-axis, for series in different units */
  secondaryAxis?: boolean;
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
  /** Tick formatter for the bar series' axis, such as a currency. Defaults to a short number in the chart's locale. */
  yAxisFormatter?: (value: number) => string;
  /** Tick formatter for the line series' axis when `secondaryAxis` draws it, such as a percent. Defaults to a short number in the chart's locale. */
  secondaryAxisFormatter?: (value: number) => string;
  /** Writes the bar series' value in the tooltip, such as a currency or a percent. Defaults to the full number in the chart's locale. */
  valueFormatter?: (value: number) => string;
  /** Writes the line series' value in the tooltip, such as a currency or a percent. Defaults to `valueFormatter`. */
  secondaryValueFormatter?: (value: number) => string;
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

export interface ComboChartProps
  extends ComboChartOwnProps,
    Omit<React.ComponentPropsWithoutRef<'div'>, keyof ComboChartOwnProps | 'children'> {}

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
 * Custom tooltip rendered inside the chart on hover showing both series.
 */
function ComboTooltip({ locale, valueFormatter, secondaryValueFormatter, lineKey, active, payload, label }: ComboTooltipProps) {
  if (!active || !payload?.length) return null;

  return (
    <div className="ds-chart__tooltip">
      <div className="ds-chart__tooltip-label">{label}</div>
      {payload.map((entry, i) => (
        <div key={i} className="ds-chart__tooltip-row">
          <span
            className="ds-chart__tooltip-dot"
            style={{ backgroundColor: entry.color || entry.fill }}
          />
          <span className="ds-chart__tooltip-name">{entry.name}</span>
          <span className="ds-chart__tooltip-value">
            {(entry.value === undefined ? undefined : ((entry.dataKey === lineKey ? (secondaryValueFormatter ?? valueFormatter) : valueFormatter)?.(entry.value) ?? formatNumber(entry.value, locale)))}
          </span>
        </div>
      ))}
    </div>
  );
}

/**
 * Combo chart built on Recharts with design-system tokens: one bar series
 * with an overlaid line series, optionally on a second y-axis, for pairs
 * like monthly spend (bars) against ROAS (line). Part of the Chart component
 * family, sharing wrapper, header, tooltip, and summary-stat styles.
 */
export const ComboChart = React.forwardRef<HTMLDivElement, ComboChartProps>(({
  data,
  xKey = 'label',
  barKey,
  barLabel,
  lineKey,
  lineLabel,
  barColor,
  lineColor,
  secondaryAxis = true,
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
  onActiveChange,
  yAxisFormatter,
  markers,
  secondaryAxisFormatter,
  locale: localeProp,
  valueFormatter,
  secondaryValueFormatter,
  ...rest
}, ref) => {
  const locale = useLocale(localeProp);
  const formatTick = useCallback(
    (value: unknown) => (typeof value === 'number' ? formatAxisNumber(value, locale) : String(value)),
    [locale],
  );
  const titleId = useId();
  const subtitleId = useId();
  const animation = useChartAnimation(data, 2);
  const baseClass = 'ds-chart';
  const classes = [baseClass, bare ? `${baseClass}--bare` : '', className]
    .filter(Boolean)
    .join(' ');

  /* Resolve theme-aware colours once per render */
  const seriesColors = getChartSeriesColors();
  const resolvedBarColor = barColor || getCSSVar('--color-chart-series-1', '#0E6E8F');
  const resolvedLineColor = lineColor || seriesColors[1];
  const textSecondary = getCSSVar('--color-text-secondary', '#383838');
  // Ticks and legend read the caption type token, so a theme's type scale
  // reaches them. recharts sizes text through an SVG attribute, which cannot
  // hold var(), so the resolved number is read at render.
  const textSize = readTokenPx('--font-caption-size', '12px');
  const gridColor = getCSSVar('--color-divider', 'rgba(214, 214, 214, 0.5)');
  const cursorColor = getCSSVar('--color-bg-container-secondary', '#F1F1F1');

  const resolvedBarLabel = barLabel || barKey;
  const resolvedLineLabel = lineLabel || lineKey;

  const renderTooltip = useCallback(
    /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
    (props: any) => (
      <>
        {onActiveChange && (
          <ActiveReporter {...props} data={data} xKey={xKey} onActiveChange={onActiveChange} />
        )}
        <ComboTooltip {...props} locale={locale} valueFormatter={valueFormatter} secondaryValueFormatter={secondaryValueFormatter} lineKey={lineKey} />
      </>
    ),
    [locale, data, xKey, onActiveChange, valueFormatter, secondaryValueFormatter, lineKey],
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
        {state ?? <ChartSkeleton shape="combo" height={height} loading={loading} loadingLabel={loadingLabel} />}
        {!loading && !state && <ChartFrame height={height}>
          <RechartsComposedChart title={drawingName}
            data={data}
            margin={{ top: markerHeadroom(markers, textSize, 8), right: secondaryAxis ? -12 : 4, bottom: 0, left: -12 }}
          >
            <CartesianGrid vertical={false} stroke={gridColor} />
            <XAxis
              dataKey={xKey}
              minTickGap={CHART_MIN_TICK_GAP}
              tick={{ fill: textSecondary, fontSize: textSize }}
              tickLine={false}
              axisLine={{ stroke: gridColor }}
            />
            <YAxis
              allowDecimals={!allIntegers(data, secondaryAxis ? [barKey] : [barKey, lineKey])}
              tickFormatter={yAxisFormatter ?? formatTick}
              yAxisId="bar"
              tick={{ fill: textSecondary, fontSize: textSize }}
              tickLine={false}
              axisLine={false}
            />
            {secondaryAxis && (
              <YAxis
                allowDecimals={!allIntegers(data, [lineKey])}
                tickFormatter={secondaryAxisFormatter ?? formatTick}
                yAxisId="line"
                orientation="right"
                tick={{ fill: textSecondary, fontSize: textSize }}
                tickLine={false}
                axisLine={false}
              />
            )}
            {chartMarkers(markers, { color: textSecondary, textSize })}
            <Tooltip
              content={renderTooltip}
              cursor={{ fill: cursorColor, opacity: 0.4 }}
            />
            <Bar
              {...animation}
              className={`${baseClass}__bar`}
              yAxisId="bar"
              dataKey={barKey}
              name={resolvedBarLabel}
              fill={resolvedBarColor}
              radius={[3, 3, 0, 0]}
              maxBarSize={32}
            />
            <Line
              {...animation}
              yAxisId={secondaryAxis ? 'line' : 'bar'}
              type="monotone"
              dataKey={lineKey}
              name={resolvedLineLabel}
              stroke={resolvedLineColor}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, strokeWidth: 0 }}
            />
          </RechartsComposedChart>
        </ChartFrame>}
      </div>
    </div>
  );
});

ComboChart.displayName = 'ComboChart';
