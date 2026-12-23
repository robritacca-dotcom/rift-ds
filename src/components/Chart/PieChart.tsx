'use client';

import React, { useCallback, useId } from 'react';
import {
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import type { ChartSummaryItem } from './BarChart';
import { getChartSeriesColors, readTokenPx, chartLegendProps } from './palette';
import { useChartAnimation } from './useChartAnimation';
import { ChartSkeleton } from './ChartSkeleton';
import { chartState, allZero, type ChartStateLabels } from './ChartState';
import './Chart.css';
import { useLocale } from '../../behaviors/LocaleProvider';
import { formatNumber } from '../../behaviors/locale';

interface PieChartTooltipPayloadEntry {
  value?: number;
  name?: string;
  payload?: { fill?: string; [key: string]: unknown };
  [key: string]: unknown;
}

interface PieChartTooltipProps {
  /** The locale the values are written in. */
  locale: string;
  valueFormatter?: (value: number) => string;
  active?: boolean;
  payload?: PieChartTooltipPayloadEntry[];
}

export interface PieSlice {
  /** Display name */
  name: string;
  /** Numeric value */
  value: number;
  /** Slice fill colour */
  color?: string;
}

/** Props owned by PieChart itself; everything else falls through to the root div. */
type PieChartOwnProps = {
  /** The BCP 47 locale the values, tooltips and value axis are written in, such as `de-DE`. Defaults to the nearest LocaleProvider's, else `en-US`. */
  locale?: string;
  /** Array of slices */
  data: PieSlice[];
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
  /** Inner radius for a donut (0 for a solid pie): pixels, or a percentage of the room the plot has, such as `'60%'`, so the hole scales with the chart. */
  innerRadius?: number | string;
  /** Outer radius: pixels, or a percentage of the room the plot has once the header and legend take theirs. Defaults to `'90%'`, so the pie fits any `height` without running into its legend. */
  outerRadius?: number | string;
  /** Show legend */
  showLegend?: boolean;
  /** Writes a value in the tooltip, such as a currency or a percent. Defaults to the full number in the chart's locale. */
  valueFormatter?: (value: number) => string;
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

export interface PieChartProps
  extends PieChartOwnProps,
    Omit<React.ComponentPropsWithoutRef<'div'>, keyof PieChartOwnProps | 'children'> {}

function getCSSVar(name: string, fallback: string): string {
  // A var() reference resolves live in SVG paint, so the chart follows a
  // theme switch without re-rendering; the fallback covers SSR markup and
  // token-less consumers.
  return `var(${name}, ${fallback})`;
}

function PieChartTooltip({ locale, valueFormatter, active, payload }: PieChartTooltipProps) {
  if (!active || !payload?.length) return null;
  const entry = payload[0];

  return (
    <div className="ds-chart__tooltip">
      <div className="ds-chart__tooltip-row">
        <span
          className="ds-chart__tooltip-dot"
          style={{ backgroundColor: entry.payload?.fill }}
        />
        <span className="ds-chart__tooltip-name">{entry.name}</span>
        <span className="ds-chart__tooltip-value">
          {(entry.value === undefined ? undefined : (valueFormatter?.(entry.value) ?? formatNumber(entry.value, locale)))}
        </span>
      </div>
    </div>
  );
}

/**
 * Pie / donut chart built on Recharts with design-system tokens.
 * Set innerRadius > 0 for a donut variant.
 */
export const PieChart = React.forwardRef<HTMLDivElement, PieChartProps>(({
  data,
  title,
  subtitle,
  summaryItems,
  height = 350,
  innerRadius = 0,
  outerRadius = '90%',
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
  locale: localeProp,
  valueFormatter,
  ...rest
}, ref) => {
  const locale = useLocale(localeProp);
  const titleId = useId();
  const subtitleId = useId();
  const animation = useChartAnimation(data);
  const baseClass = 'ds-chart';
  const classes = [baseClass, bare ? `${baseClass}--bare` : '', className]
    .filter(Boolean)
    .join(' ');
  const defaultColors = getChartSeriesColors();
  const textSecondary = getCSSVar('--color-text-secondary', '#383838');
  // Ticks and legend read the caption type token, so a theme's type scale
  // reaches them. recharts sizes text through an SVG attribute, which cannot
  // hold var(), so the resolved number is read at render.
  const textSize = readTokenPx('--font-caption-size', '12px');

  const renderTooltip = useCallback(
    /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
    (props: any) => <PieChartTooltip {...props} locale={locale} valueFormatter={valueFormatter} />,
    [locale, valueFormatter],
  );

  // The placeholder's hole, in its viewBox units (a radius of 50): a percentage
  // maps straight across, and pixels are read against the chart's height,
  // the side that bounds the pie in all but a very narrow box.
  const skeletonHole =
    typeof innerRadius === 'string'
      ? (parseFloat(innerRadius) / 100) * 50 || 0
      : height > 0
        ? (innerRadius * 100) / height
        : 0;

  const state = loading
    ? null
    : chartState({ height, error, onRetry, empty: allZero(data, 'value'), emptyState, labels: stateLabels });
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
        {state ?? <ChartSkeleton shape="pie" height={height} loading={loading} loadingLabel={loadingLabel} hole={skeletonHole} />}
        {!loading && !state && <ResponsiveContainer width="100%" height={height}>
          <RechartsPieChart title={drawingName}>
            <Pie
              rootTabIndex={-1}
              {...animation}
              data={data}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={innerRadius}
              outerRadius={outerRadius}
              strokeWidth={2}
              stroke="var(--color-bg-container-primary)"
            >
              {data.map((slice, i) => (
                <Cell
                  key={slice.name}
                  fill={slice.color || defaultColors[i % defaultColors.length]}
                />
              ))}
            </Pie>
            <Tooltip content={renderTooltip} />
            {showLegend && (
              <Legend
                verticalAlign="bottom"
                {...chartLegendProps(textSecondary, textSize, true)}
              />
            )}
          </RechartsPieChart>
        </ResponsiveContainer>}
      </div>
    </div>
  );
});

PieChart.displayName = 'PieChart';
