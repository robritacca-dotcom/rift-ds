import React from 'react';

/** The drawing a chart's placeholder takes: one per chart type. */
export type ChartSkeletonShape =
  | 'area'
  | 'bar'
  | 'combo'
  | 'funnel'
  | 'line'
  | 'pie'
  | 'radar'
  | 'radial'
  | 'scatter'
  | 'stacked-bar'
  | 'treemap';

interface ChartSkeletonProps {
  /** Which chart's outline to draw. */
  shape: ChartSkeletonShape;
  /** The chart area's height in pixels, the box the placeholder holds while the chart is loading. */
  height: number;
  /** True while the host is still fetching: the placeholder holds the body and is announced. */
  loading: boolean;
  /** The accessible name announced while `loading`. */
  loadingLabel: string;
  /** The inner radius of a pie's hole, in viewBox units out of 50; 0 draws a full disc. */
  hole?: number;
}

/* Every drawing sits in a 100 by 100 viewBox. The cartesian ones stretch to
   the plot (preserveAspectRatio none, with non-scaling strokes so a line
   keeps its weight); the polar ones keep their proportions and centre. */

const GRID_ROWS = 'M0 0H100M0 25H100M0 50H100M0 75H100M0 100H100';
const GRID_COLUMNS = 'M0 0V100M25 0V100M50 0V100M75 0V100M100 0V100';

const BAR_HEIGHTS = [46, 72, 58, 88, 64, 78, 42];
const BAND = 100 / BAR_HEIGHTS.length;
const BAR_WIDTH = BAND * 0.6;
const BAR_INSET = BAND * 0.2;

const TREND = 'M0 70C8 62 12 42 20 46S34 72 42 60S58 22 66 32S84 54 100 26';

/* Each dot is a zero-length stroke with a round cap, so it stays a circle
   however far the plot is stretched. */
const DOTS =
  'M8 72h0M15 50h0M22 80h0M28 58h0M34 36h0M41 64h0M47 44h0M54 70h0M60 28h0M66 52h0M73 38h0M79 60h0M86 22h0M93 42h0';

const TILES: [number, number, number, number][] = [
  [0, 0, 46, 100],
  [46, 0, 54, 56],
  [46, 56, 30, 44],
  [76, 56, 24, 24],
  [76, 80, 24, 20],
];

const FUNNEL_WIDTHS = [100, 74, 50, 32, 32];

function ring(radius: number, radii?: number[]): string {
  const count = 6;
  return Array.from({ length: count }, (_, i) => {
    const angle = (Math.PI / 180) * (-90 + (360 / count) * i);
    const r = radii ? radii[i] : radius;
    return `${(50 + r * Math.cos(angle)).toFixed(2)},${(50 + r * Math.sin(angle)).toFixed(2)}`;
  }).join(' ');
}

function bars(stacked: boolean) {
  return BAR_HEIGHTS.map((h, i) => {
    const x = i * BAND + BAR_INSET;
    if (!stacked) {
      return <rect key={i} className="ds-chart__skeleton-mark" x={x} y={100 - h} width={BAR_WIDTH} height={h} />;
    }
    const lower = h * 0.58;
    return (
      <React.Fragment key={i}>
        <rect className="ds-chart__skeleton-mark" x={x} y={100 - lower} width={BAR_WIDTH} height={lower} />
        <rect
          className="ds-chart__skeleton-mark ds-chart__skeleton-mark--soft"
          x={x}
          y={100 - h}
          width={BAR_WIDTH}
          height={h - lower}
        />
      </React.Fragment>
    );
  });
}

function drawing(shape: ChartSkeletonShape, hole: number) {
  switch (shape) {
    case 'bar':
    case 'stacked-bar':
      return (
        <>
          <path className="ds-chart__skeleton-grid" d={GRID_ROWS} />
          {bars(shape === 'stacked-bar')}
        </>
      );
    case 'combo':
      return (
        <>
          <path className="ds-chart__skeleton-grid" d={GRID_ROWS} />
          <g className="ds-chart__skeleton-mark--soft">{bars(false)}</g>
          <path className="ds-chart__skeleton-line" d={TREND} />
        </>
      );
    case 'line':
      return (
        <>
          <path className="ds-chart__skeleton-grid" d={GRID_ROWS} />
          <path className="ds-chart__skeleton-line" d={TREND} />
        </>
      );
    case 'area':
      return (
        <>
          <path className="ds-chart__skeleton-grid" d={GRID_ROWS} />
          <path className="ds-chart__skeleton-mark ds-chart__skeleton-mark--soft" d={`${TREND}V100H0Z`} />
          <path className="ds-chart__skeleton-line" d={TREND} />
        </>
      );
    case 'scatter':
      return (
        <>
          <path className="ds-chart__skeleton-grid" d={GRID_ROWS + GRID_COLUMNS} />
          <path className="ds-chart__skeleton-dots" d={DOTS} />
        </>
      );
    case 'pie': {
      const inner = Math.min(Math.max(hole, 0), 40);
      return inner > 0 ? (
        <circle
          className="ds-chart__skeleton-ring"
          cx="50"
          cy="50"
          r={(45 + inner) / 2}
          strokeWidth={45 - inner}
        />
      ) : (
        <circle className="ds-chart__skeleton-mark" cx="50" cy="50" r="45" />
      );
    }
    case 'radial':
      return (
        <>
          <circle className="ds-chart__skeleton-ring" cx="50" cy="50" r="37" strokeWidth="5" />
          <circle className="ds-chart__skeleton-ring" cx="50" cy="50" r="28" strokeWidth="5" />
          <circle className="ds-chart__skeleton-ring" cx="50" cy="50" r="19" strokeWidth="5" />
        </>
      );
    case 'radar':
      return (
        <>
          <polygon className="ds-chart__skeleton-grid" points={ring(36)} />
          <polygon className="ds-chart__skeleton-grid" points={ring(24)} />
          <polygon className="ds-chart__skeleton-grid" points={ring(12)} />
          <polygon className="ds-chart__skeleton-mark" points={ring(0, [30, 20, 27, 16, 29, 22])} />
        </>
      );
    case 'treemap':
      return TILES.map(([x, y, width, height], i) => (
        <rect key={i} className="ds-chart__skeleton-mark ds-chart__skeleton-mark--tile" x={x} y={y} width={width} height={height} />
      ));
    case 'funnel':
      return FUNNEL_WIDTHS.slice(0, -1).map((top, i) => {
        const bottom = FUNNEL_WIDTHS[i + 1];
        const y0 = i * 25;
        const y1 = y0 + 25;
        return (
          <polygon
            key={i}
            className="ds-chart__skeleton-mark ds-chart__skeleton-mark--tile"
            points={`${50 - top / 2},${y0} ${50 + top / 2},${y0} ${50 + bottom / 2},${y1} ${50 - bottom / 2},${y1}`}
          />
        );
      });
  }
}

const POLAR: ReadonlySet<ChartSkeletonShape> = new Set(['pie', 'radar', 'radial']);
const PLOTTED: ReadonlySet<ChartSkeletonShape> = new Set(['area', 'bar', 'combo', 'line', 'scatter', 'stacked-bar']);

/**
 * The placeholder a chart draws in its body until its marks exist: the
 * outline of that chart type, in the Skeleton fill, pulsing.
 *
 * It covers two waits. recharts draws nothing until its container has been
 * measured in the browser, so server markup, and every frame before
 * hydration, would otherwise be an empty box: the placeholder is in that
 * markup, and Chart.css hides it the moment recharts mounts its wrapper,
 * with no state and no re-render. And while a host is still fetching, the
 * chart's `loading` prop holds the placeholder in place of the chart and
 * announces it.
 *
 * Internal to the chart family (a row of INTERNAL_PARTS): the charts are the
 * public surface, through `loading` and `loadingLabel`.
 */
export function ChartSkeleton({ shape, height, loading, loadingLabel, hole = 0 }: ChartSkeletonProps) {
  const classes = [
    'ds-chart__skeleton',
    PLOTTED.has(shape) ? 'ds-chart__skeleton--plotted' : '',
    loading ? 'ds-chart__skeleton--held' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const svg = (
    <svg
      className="ds-chart__skeleton-drawing"
      viewBox="0 0 100 100"
      preserveAspectRatio={POLAR.has(shape) ? 'xMidYMid meet' : 'none'}
      aria-hidden="true"
      focusable="false"
    >
      {drawing(shape, hole)}
    </svg>
  );

  if (loading) {
    return (
      <div className={classes} role="status" aria-label={loadingLabel} aria-busy="true" style={{ height }}>
        {svg}
      </div>
    );
  }

  return (
    <div className={classes} aria-hidden="true">
      {svg}
    </div>
  );
}
