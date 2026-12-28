'use client';

/**
 * rift-ds/chat/charts: the drawing of the charts an app's assistant makes
 * (draw_chart, rift-ds/app). Without it ChatProvider shows a chart's figures as
 * a table; pass `chartRenderers` to its `renderers` and the same card draws the
 * chart itself, in the system's series colours:
 *
 *   <ChatProvider endpoint="/api/chat" renderers={chartRenderers}>
 *
 * Its own subpath because the charts need recharts, an optional peer that
 * rift-ds/chat never pulls in. The drawing's code loads with the first chart.
 */

import { Suspense, type ReactNode } from 'react';
import { deferComponent } from '../behaviors/deferComponent';
import { MessageCard } from '../components/MessageCard/MessageCard';
import { Skeleton } from '../components/Skeleton/Skeleton';
import type { ChartKind, ChartSpec } from '../app/chart';
import type { AppChartDrawingProps } from './AppChartDrawing';
import { APP_CHART_CARD_KIND } from './changeCard';
import type { AppChartRows } from '../app/tools';
import { ChartRowsButton } from './ChartRowsButton';
import type { ChatCardRenderers } from './context';

const drawing = deferComponent<AppChartDrawingProps>(() => import('./AppChartDrawing').then((module) => module.AppChartDrawing));
/* The room the plot will take, so the reply does not jump when it is drawn. */
const WAIT_HEIGHT = '240px';

/* The mark in the header's corner, by the kind of chart: each name written out whole, since the site's icon font is cut to the names its source spells. */
const KIND_ICON: Record<ChartKind, string> = {
  line: 'show_chart',
  area: 'area_chart',
  bar: 'bar_chart',
  'stacked-bar': 'stacked_bar_chart',
  combo: 'query_stats',
  donut: 'donut_large',
  radial: 'data_usage',
  treemap: 'dashboard',
  radar: 'radar',
  scatter: 'scatter_plot',
  funnel: 'filter_alt',
  calendar: 'calendar_month',
  gauge: 'speed',
};

export interface AppChartCardProps {
  /** The chart, as the server planned it. */
  spec: ChartSpec;
  /** Buttons for the card's foot: the way to the rows a chart counts, say. Compact Buttons, which the host words and wires. */
  actions?: ReactNode;
}

/**
 * A chart in a reply, as one of the chat's cards: its title in the header
 * every card shares, then the chart itself with no frame of its own, on the
 * card's surface and inside its inset, then a rule and what it measures.
 */
export function AppChartCard({ spec, actions }: AppChartCardProps) {
  return (
    <MessageCard title={spec.title} icon={KIND_ICON[spec.kind]} actions={actions}>
      <Suspense fallback={<Skeleton variant="rectangular" height={WAIT_HEIGHT} />}>
        <drawing.Component spec={spec} bare />
      </Suspense>
      {spec.subtitle ? <p className="ds-chat-card-caption">{spec.subtitle}</p> : null}
    </MessageCard>
  );
}

/** The chart card, drawn. Spread it into ChatProvider's `renderers`. */
// eslint-disable-next-line react-refresh/only-export-components -- a map of renderers, as deferredAppChange's is
export const chartRenderers: ChatCardRenderers = {
  [APP_CHART_CARD_KIND]: (data) => {
    const { spec, rows } = data as { spec: ChartSpec; rows?: AppChartRows };
    return <AppChartCard spec={spec} actions={rows ? <ChartRowsButton rows={rows} /> : undefined} />;
  },
};

export { AppChartDrawing, type AppChartDrawingProps } from './AppChartDrawing';
export { ChartRowsButton, type ChartRowsButtonProps } from './ChartRowsButton';
export type { AppChartRows } from '../app/tools';
export type { ChartSpec } from '../app/chart';
