'use client';

import React, { useCallback, useId, useState } from 'react';
import {
  Radar,
  RadarChart as RechartsRadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import type { ChartSummaryItem } from './BarChart';
import { getChartSeriesColors, readTokenPx, chartLegendProps } from './palette';
import { useChartAnimation } from './useChartAnimation';
import { ChartSkeleton } from './ChartSkeleton';
import { chartState, type ChartStateLabels } from './ChartState';
import './Chart.css';
import { useLocale } from '../../behaviors/LocaleProvider';
import { formatAxisNumber, formatNumber } from '../../behaviors/locale';

interface RadarTooltipPayloadEntry {
  value?: number;
  color?: string;
  dataKey?: string;
  name?: string;
  [key: string]: unknown;
}

interface RadarTooltipProps {
  /** The locale the values are written in. */
  locale: string;
  valueFormatter?: (value: number) => string;
  active?: boolean;
  payload?: RadarTooltipPayloadEntry[];
  label?: string | number;
}

export interface RadarSeriesConfig {
  /** Key in data for this series */
  dataKey: string;
  /** Display name (shown in tooltip and legend) */
  label: string;
  /** Fill / stroke colour — CSS value */
  color?: string;
  /** Fill opacity (0–1) */
  fillOpacity?: number;
}

/** Props owned by RadarChart itself; everything else falls through to the root div. */
type RadarChartOwnProps = {
  /** The BCP 47 locale the values, tooltips and value axis are written in, such as `de-DE`. Defaults to the nearest LocaleProvider's, else `en-US`. */
  locale?: string;
  /** Array of data objects — each should have a category key and one or more value keys */
  data: Record<string, unknown>[];
  /** Key in data for the category labels on each axis */
  categoryKey?: string;
  /** One or more radar series to render */
  series: RadarSeriesConfig[];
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

export interface RadarChartProps
  extends RadarChartOwnProps,
    Omit<React.ComponentPropsWithoutRef<'div'>, keyof RadarChartOwnProps | 'children'> {}

function getCSSVar(name: string, fallback: string): string {
  // A var() reference resolves live in SVG paint, so the chart follows a
  // theme switch without re-rendering; the fallback covers SSR markup and
  // token-less consumers.
  return `var(${name}, ${fallback})`;
}

function RadarTooltip({ locale, valueFormatter, active, payload, label }: RadarTooltipProps) {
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
 * Radar chart built on Recharts with design-system tokens.
 * Renders one or more data series as filled polygons on a polar grid.
 */
export const RadarChart = React.forwardRef<HTMLDivElement, RadarChartProps>(({
  data,
  categoryKey = 'subject',
  series,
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

  /* The category labels sit outside the outer ring, so a narrow card leaves
     them no room at the sides at the usual 70% radius. Once the body is
     measured, the radius gives way toward the longest label (estimated at
     about 0.6em a character at the tick size), down to 45% so the chart
     stays readable, and a label that still has no room ends in an
     ellipsis at the chart's edge, its full name in the tooltip. */
  const [bodyWidth, setBodyWidth] = useState(0);
  const charWidth = textSize * 0.6;
  const labelRoom =
    Math.ceil(Math.max(0, ...data.map((d) => String(d[categoryKey] ?? '').length)) * charWidth) + 12;
  const half = Math.min(bodyWidth, height) / 2;
  const outerRadius =
    bodyWidth > 0 ? Math.min(half * 0.7, Math.max(half * 0.45, bodyWidth / 2 - labelRoom)) : '70%';
  const renderAngleTick = useCallback(
    /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
    (props: any) => {
      const { x, y, payload, textAnchor } = props as {
        x: number;
        y: number;
        payload: { value: unknown };
        textAnchor: 'start' | 'middle' | 'end';
      };
      const full = String(payload?.value ?? '');
      const room =
        bodyWidth <= 0
          ? Infinity
          : textAnchor === 'end'
            ? x - 2
            : textAnchor === 'start'
              ? bodyWidth - x - 2
              : 2 * Math.min(x, bodyWidth - x) - 4;
      const fits = Math.max(1, Math.floor(room / charWidth));
      const text = full.length > fits ? `${full.slice(0, Math.max(1, fits - 1))}…` : full;
      return (
        <text x={x} y={y} textAnchor={textAnchor} dominantBaseline="central" fill={textSecondary} fontSize={textSize}>
          {text !== full && <title>{full}</title>}
          {text}
        </text>
      );
    },
    [bodyWidth, charWidth, textSecondary, textSize],
  );

  const renderTooltip = useCallback(
    /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
    (props: any) => <RadarTooltip {...props} locale={locale} valueFormatter={valueFormatter} />,
    [locale, valueFormatter],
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
        {state ?? <ChartSkeleton shape="radar" height={height} loading={loading} loadingLabel={loadingLabel} />}
        {!loading && !state && <ResponsiveContainer width="100%" height={height} onResize={(width) => setBodyWidth(width)}>
          <RechartsRadarChart title={drawingName} data={data} cx="50%" cy="50%" outerRadius={outerRadius}>
            <PolarGrid stroke={gridColor} />
            <PolarAngleAxis dataKey={categoryKey} tick={renderAngleTick} />
            <PolarRadiusAxis
              tickFormatter={formatTick}
              tick={{ fill: textSecondary, fontSize: textSize }}
              axisLine={false}
              tickCount={5}
            />
            <Tooltip content={renderTooltip} />
            {series.map((s, i) => (
              <Radar
                key={s.dataKey}
                {...animation}
                name={s.label}
                dataKey={s.dataKey}
                stroke={s.color || seriesColors[i % seriesColors.length]}
                fill={s.color || seriesColors[i % seriesColors.length]}
                fillOpacity={s.fillOpacity ?? 0.3}
              />
            ))}
            {series.length > 1 && (
              <Legend
                {...chartLegendProps(textSecondary, textSize, true)}
              />
            )}
          </RechartsRadarChart>
        </ResponsiveContainer>}
      </div>
    </div>
  );
});

RadarChart.displayName = 'RadarChart';
