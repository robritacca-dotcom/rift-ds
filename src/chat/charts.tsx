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

import { Suspense } from 'react';
import { deferComponent } from '../behaviors/deferComponent';
import { MessageCard } from '../components/MessageCard/MessageCard';
import { Skeleton } from '../components/Skeleton/Skeleton';
import type { ChartSpec } from '../app/chart';
import { APP_CHART_CARD_KIND } from './changeCard';
import type { ChatCardRenderers } from './context';

const drawing = deferComponent<{ spec: ChartSpec }>(() => import('./AppChartDrawing').then((module) => module.AppChartDrawing));
/* The room the chart will take, header and plot, so the reply does not jump when it is drawn. */
const WAIT_HEIGHT = '340px';

/** The chart card, drawn. Spread it into ChatProvider's `renderers`. */
// eslint-disable-next-line react-refresh/only-export-components -- a map of renderers, as deferredAppChange's is
export const chartRenderers: ChatCardRenderers = {
  [APP_CHART_CARD_KIND]: (data) => (
    <MessageCard
      media={
        <Suspense fallback={<Skeleton variant="rectangular" height={WAIT_HEIGHT} />}>
          <drawing.Component spec={(data as { spec: ChartSpec }).spec} />
        </Suspense>
      }
    />
  ),
};

export { AppChartDrawing } from './AppChartDrawing';
export type { ChartSpec } from '../app/chart';
