'use client';

import React, { useCallback, useId } from 'react';
import {
  RadialBarChart as RechartsRadialBarChart,
  RadialBar,
  Tooltip,
  ResponsiveContainer,
  Legend,
  PolarAngleAxis,
} from 'recharts';
import type { ChartSummaryItem } from './BarChart';
import { getChartSeriesColors, readTokenPx, chartLegendProps } from './palette';
import { useChartAnimation } from './useChartAnimation';
import { ChartSkeleton } from './ChartSkeleton';
import { chartState, allZero, type ChartStateLabels } from './ChartState';
import './Chart.css';
import { useLocale } from '../../behaviors/LocaleProvider';
import { formatNumber } from '../../behaviors/locale';

interface RadialTooltipPayloadEntry {
  value?: number;
  payload?: { name?: string; fill?: string; [key: string]: unknown };
  [key: string]: unknown;
}

interface RadialTooltipProps {
  /** The locale the values are written in. */
  locale: string;
  valueFormatter?: (value: number) => string;
  active?: boolean;
  payload?: RadialTooltipPayloadEntry[];
}

export interface RadialDataItem {
  /** Display name */
  name: string;
  /** Numeric value */
  value: number;
  /** Ring fill colour */
  color?: string;
}

/** Props owned by RadialChart itself; everything else falls through to the root div. */
type RadialChartOwnProps = {
  /** The BCP 47 locale the values, tooltips and value axis are written in, such as `de-DE`. Defaults to the nearest LocaleProvider's, else `en-US`. */
  locale?: string;
  /** Array of data items — each renders as a concentric ring */
  data: RadialDataItem[];
  /** Maximum value for the radial scale (100 = percentage) */
  maxValue?: number;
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
  /** Inner radius of the innermost ring */
  innerRadius?: number;
  /** Outer radius of the outermost ring */
  outerRadius?: number;
  /** Show legend */
  showLegend?: boolean;
  /** Headline printed in the donut hole, e.g. "46%"; pairs best with showLegend false, since the legend shifts the rings above centre */
  centerLabel?: string;
  /** Small caption under the centre headline */
  centerSublabel?: string;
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

export interface RadialChartProps
  extends RadialChartOwnProps,
    Omit<React.ComponentPropsWithoutRef<'div'>, keyof RadialChartOwnProps | 'children'> {}

function getCSSVar(name: string, fallback: string): string {
  // A var() reference resolves live in SVG paint, so the chart follows a
  // theme switch without re-rendering; the fallback covers SSR markup and
  // token-less consumers.
  return `var(${name}, ${fallback})`;
}

function RadialTooltip({ locale, valueFormatter, active, payload }: RadialTooltipProps) {
  if (!active || !payload?.length) return null;
  const entry = payload[0];

  return (
    <div className="ds-chart__tooltip">
      <div className="ds-chart__tooltip-row">
        <span
          className="ds-chart__tooltip-dot"
          style={{ backgroundColor: entry.payload?.fill }}
        />
        <span className="ds-chart__tooltip-name">{entry.payload?.name}</span>
        <span className="ds-chart__tooltip-value">
          {(entry.value === undefined ? undefined : (valueFormatter?.(entry.value) ?? formatNumber(entry.value, locale)))}
        </span>
      </div>
    </div>
  );
}

/**
 * Radial bar chart built on Recharts with design-system tokens.
 * Each data item renders as a concentric ring — great for
 * progress indicators and comparative gauges.
 */
export const RadialChart = React.forwardRef<HTMLDivElement, RadialChartProps>(({
  data,
  maxValue = 100,
  title,
  subtitle,
  summaryItems,
  height = 350,
  innerRadius = 40,
  outerRadius = 140,
  showLegend = true,
  centerLabel,
  centerSublabel,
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
  const bgColor = getCSSVar('--color-bg-container-primary', '#FFFFFF');

  /* Recharts RadialBarChart needs fill on each data item */
  const chartData = data.map((item, i) => ({
    ...item,
    fill: item.color || defaultColors[i % defaultColors.length],
  }));

  const renderTooltip = useCallback(
    /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
    (props: any) => <RadialTooltip {...props} locale={locale} valueFormatter={valueFormatter} />,
    [locale, valueFormatter],
  );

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
        {state ?? <ChartSkeleton shape="radial" height={height} loading={loading} loadingLabel={loadingLabel} />}
        {!loading && !state && <ResponsiveContainer width="100%" height={height}>
          <RechartsRadialBarChart title={drawingName}
            cx="50%"
            cy="50%"
            innerRadius={innerRadius}
            outerRadius={outerRadius}
            data={chartData}
            startAngle={90}
            endAngle={-270}
            barSize={16}
          >
            <PolarAngleAxis type="number" domain={[0, maxValue]} tick={false} />
            <RadialBar
              {...animation}
              background={{ fill: bgColor }}
              dataKey="value"
              cornerRadius={8}
            />
            <Tooltip content={renderTooltip} />
            {showLegend && (
              <Legend
                verticalAlign="bottom"
                {...chartLegendProps(textSecondary, textSize, true)}
                {...({ payload: chartData.map((d) => ({
                  value: d.name,
                  type: 'circle' as const,
                  color: d.fill,
                  /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
                })) } as any)}
              />
            )}
          </RechartsRadialBarChart>
        </ResponsiveContainer>}
        {centerLabel && (
          <div className={`${baseClass}__radial-center`}>
            <span className={`${baseClass}__radial-center-value`}>{centerLabel}</span>
            {centerSublabel && (
              <span className={`${baseClass}__radial-center-sub`}>{centerSublabel}</span>
            )}
          </div>
        )}
      </div>
    </div>
  );
});

RadialChart.displayName = 'RadialChart';
