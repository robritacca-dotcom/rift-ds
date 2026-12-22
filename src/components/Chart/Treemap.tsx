'use client';

import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import {
  Treemap as RechartsTreemap,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import type { ChartSummaryItem } from './BarChart';
import { getChartSeriesColors, readTokenPx } from './palette';
import { useChartAnimation } from './useChartAnimation';
import { ChartSkeleton } from './ChartSkeleton';
import { chartState, type ChartStateLabels } from './ChartState';
import './Chart.css';
import { useLocale } from '../../behaviors/LocaleProvider';
import { formatNumber } from '../../behaviors/locale';

interface TreemapTooltipPayloadEntry {
  value?: number;
  name?: string;
  payload?: Record<string, unknown>;
  [key: string]: unknown;
}

interface TreemapTooltipProps {
  /** The locale the values are written in. */
  locale: string;
  valueFormatter?: (value: number) => string;
  active?: boolean;
  payload?: TreemapTooltipPayloadEntry[];
  sizeLabel: string;
}

export interface TreemapDataItem {
  /** Display name for the node */
  name: string;
  /** Numeric size — determines rectangle area */
  size: number;
  /** Optional fill colour */
  color?: string;
  /** Nested children for hierarchical data */
  children?: TreemapDataItem[];
  [key: string]: unknown;
}

/** Props owned by Treemap itself; everything else falls through to the root div. */
type TreemapOwnProps = {
  /** The BCP 47 locale the values, tooltips and value axis are written in, such as `de-DE`. Defaults to the nearest LocaleProvider's, else `en-US`. */
  locale?: string;
  /** Hierarchical data — each item needs `name` and `size` (or `children`) */
  data: TreemapDataItem[];
  /** Key used for sizing rectangles */
  dataKey?: string;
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
  /** The tooltip's name for a tile's value. Defaults to "Size". */
  sizeLabel?: string;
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
  /** Additional CSS classes on the wrapper */
  className?: string;
};

export interface TreemapProps
  extends TreemapOwnProps,
    Omit<React.ComponentPropsWithoutRef<'div'>, keyof TreemapOwnProps | 'children'> {}

function getCSSVar(name: string, fallback: string): string {
  // A var() reference resolves live in SVG paint, so the chart follows a
  // theme switch without re-rendering; the fallback covers SSR markup and
  // token-less consumers.
  return `var(${name}, ${fallback})`;
}

// ── Readable labels ─────────────────────────────────────────────────────────
// A cell's fill is any colour — a series token, or whatever a consumer
// passes — so no single text token reads on all of them. The label picks,
// per cell, whichever of the two opposite-polarity text tokens contrasts
// more with the colour the cell actually paints (text-primary and
// text-on-inverse are dark/light in one theme and light/dark in the other).
// The measurement is client-side; the server markup carries text-primary.

type LabelTone = 'primary' | 'on-inverse';
type Rgb = [number, number, number];

let colorProbe: CanvasRenderingContext2D | null | undefined;

/** Any CSS colour string to sRGB channels, via the canvas normaliser. */
function toRgb(value: string): Rgb | null {
  const input = value.trim();
  if (!input || input === 'none') return null;
  if (colorProbe === undefined) {
    colorProbe = document.createElement('canvas').getContext('2d');
  }
  if (!colorProbe) return null;
  colorProbe.fillStyle = '#000000';
  colorProbe.fillStyle = input;
  const out = String(colorProbe.fillStyle);
  if (out.startsWith('#')) {
    return [1, 3, 5].map((i) => parseInt(out.slice(i, i + 2), 16)) as Rgb;
  }
  const m = out.match(/rgba?\(([^)]+)\)/);
  if (!m) return null;
  const [r, g, b] = m[1].split(/[\s,/]+/).map(Number);
  return [r, g, b];
}

const luminance = ([r, g, b]: Rgb) => {
  const lin = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
};

const contrast = (a: Rgb, b: Rgb) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (hi + 0.05) / (lo + 0.05);
};

/** WCAG AA for the labels' size (12px semibold is not "large" text). */
const AA_TEXT = 4.5;

interface LabelStyle {
  tone: LabelTone;
  /**
   * A mid-tone fill can sit below AA with both tokens — near-black and
   * near-white both land around 4.3:1 on a fill near 22% luminance. Then
   * the label wears a halo in the opposite token, so the text reads
   * against its halo rather than the fill.
   */
  halo: boolean;
}

function pickLabelStyle(rect: SVGRectElement): LabelStyle {
  const style = getComputedStyle(rect);
  const fill = toRgb(style.fill);
  const primary = toRgb(style.getPropertyValue('--color-text-primary'));
  const onInverse = toRgb(style.getPropertyValue('--color-text-on-inverse'));
  if (!fill || !primary || !onInverse) return { tone: 'primary', halo: false };
  const primaryRatio = contrast(primary, fill);
  const onInverseRatio = contrast(onInverse, fill);
  const tone = primaryRatio >= onInverseRatio ? 'primary' : 'on-inverse';
  return { tone, halo: Math.max(primaryRatio, onInverseRatio) < AA_TEXT };
}

/**
 * Bumps whenever the root element's theme could have changed — a
 * `data-theme` flip, a `data-brand` preset, or overrides written to its
 * inline style — so every cell re-measures its fill.
 */
function useThemeVersion(): number {
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const observer = new MutationObserver(() => setVersion((v) => v + 1));
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'data-brand', 'style', 'class'],
    });
    return () => observer.disconnect();
  }, []);
  return version;
}

/**
 * A tile's name cut to the tile's width, ending in an ellipsis, so it never runs
 * over its neighbour; null when too little of it would show to be worth reading.
 * The average width of a letter at the title tier's weight is about 0.6em.
 */
function fitTileLabel(name: string, width: number): string | null {
  const room = Math.floor((width - 12) / (readTokenPx('--font-caption-size', '12px') * 0.6));
  if (name.length <= room) return name;
  return room >= 5 ? `${name.slice(0, room - 1).trimEnd()}…` : null;
}

/* eslint-disable-next-line @typescript-eslint/no-explicit-any */
function TreemapContent(props: any) {
  const { x, y, width, height, name, index, color, themeVersion } = props;
  const rectRef = useRef<SVGRectElement>(null);
  const [label, setLabel] = useState<LabelStyle>({ tone: 'primary', halo: false });

  const seriesColors = getChartSeriesColors();
  const fill = color || seriesColors[index % seriesColors.length];
  const visible = width >= 4 && height >= 4;
  const tileLabel = fitTileLabel(String(name ?? ''), width);
  const showLabel = width > 50 && height > 28 && tileLabel !== null;

  useEffect(() => {
    if (!showLabel || !rectRef.current) return;
    setLabel(pickLabelStyle(rectRef.current));
  }, [fill, showLabel, themeVersion]);

  if (!visible) return null;

  const primaryText = getCSSVar('--color-text-primary', '#1A1A1A');
  const onInverseText = getCSSVar('--color-text-on-inverse', '#F1F1F1');
  const textColor = label.tone === 'primary' ? primaryText : onInverseText;
  const haloColor = label.tone === 'primary' ? onInverseText : primaryText;

  return (
    <g>
      <rect
        ref={rectRef}
        x={x}
        y={y}
        width={width}
        height={height}
        rx={4}
        ry={4}
        style={{ fill, stroke: getCSSVar('--color-bg-container-primary', '#FFFFFF'), strokeWidth: 2 }}
      />
      {showLabel && (
        <text
          x={x + width / 2}
          y={y + height / 2}
          textAnchor="middle"
          dominantBaseline="central"
          style={{
            fill: textColor,
            // The tile label reads as a small title: the caption size at the
            // title tier's weight, both from the type tokens.
            fontSize: 'var(--font-caption-size)',
            fontWeight: 'var(--font-title-body-weight)' as React.CSSProperties['fontWeight'],
            ...(label.halo && {
              stroke: haloColor,
              strokeWidth: 3,
              strokeLinejoin: 'round' as const,
              paintOrder: 'stroke',
            }),
          }}
        >
          {tileLabel}
          {tileLabel !== name && <title>{name}</title>}
        </text>
      )}
    </g>
  );
}

function TreemapTooltip({ locale, valueFormatter, active, payload, sizeLabel }: TreemapTooltipProps) {
  if (!active || !payload?.length) return null;
  const entry = payload[0];

  return (
    <div className="ds-chart__tooltip">
      <div className="ds-chart__tooltip-label">{entry.name}</div>
      <div className="ds-chart__tooltip-row">
        <span className="ds-chart__tooltip-name">{sizeLabel}</span>
        <span className="ds-chart__tooltip-value">
          {(entry.value === undefined ? undefined : (valueFormatter?.(entry.value) ?? formatNumber(entry.value, locale)))}
        </span>
      </div>
    </div>
  );
}

/**
 * Treemap chart built on Recharts with design-system tokens.
 * Displays hierarchical data as nested coloured rectangles sized by value.
 */
export const Treemap = React.forwardRef<HTMLDivElement, TreemapProps>(({
  data,
  dataKey = 'size',
  title,
  subtitle,
  summaryItems,
  height = 350,
  bare = false,
  sizeLabel = 'Size',
  loading = false,
  loadingLabel = 'Loading chart',
  error,
  onRetry,
  emptyState,
  stateLabels,
  className = '',
  locale: localeProp,
  valueFormatter,
  ...rest
}, ref) => {
  const locale = useLocale(localeProp);
  const titleId = useId();
  const subtitleId = useId();
  const animation = useChartAnimation(data);
  const themeVersion = useThemeVersion();
  const baseClass = 'ds-chart';
  const classes = [baseClass, bare ? `${baseClass}--bare` : '', className]
    .filter(Boolean)
    .join(' ');

  const renderTooltip = useCallback(
    /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
    (props: any) => <TreemapTooltip {...props} locale={locale} valueFormatter={valueFormatter} sizeLabel={sizeLabel} />,
    [sizeLabel, locale, valueFormatter],
  );

  const state = loading
    ? null
    : chartState({ height, error, onRetry, empty: data.length === 0, emptyState, labels: stateLabels });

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
        {state ?? <ChartSkeleton shape="treemap" height={height} loading={loading} loadingLabel={loadingLabel} />}
        {!loading && !state && <ResponsiveContainer width="100%" height={height}>
          <RechartsTreemap
            {...animation}
            data={data}
            dataKey={dataKey}
            aspectRatio={4 / 3}
            content={<TreemapContent themeVersion={themeVersion} />}
          >
            <Tooltip content={renderTooltip} />
          </RechartsTreemap>
        </ResponsiveContainer>}
      </div>
    </div>
  );
});

Treemap.displayName = 'Treemap';
