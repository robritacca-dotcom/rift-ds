'use client';

/**
 * The app's cards (a change to a record; a page opened or a control set), drawn by kind for ChatProvider. Their code loads when the
 * first card arrives, so a chat with no app behind it pays nothing for it.
 */

import { Suspense } from 'react';
import { deferComponent } from '../behaviors/deferComponent';
import type { AppPreview } from '../app/server';
import type { AppChangeCardProps } from './AppChangeCard';
import type { AppReceiptCardProps } from './AppReceiptCard';
import type { AppChartTableProps } from './AppChartTable';
import type { AppRecordCardProps } from './AppRecordCard';
import { APP_CHANGE_CARD_KIND, APP_CHART_CARD_KIND, APP_RECEIPT_CARD_KIND, APP_RECORD_CARD_KIND, type AppChangeCardCopy } from './changeCard';
import type { ChatCardKind } from './ChatCards';
import type { ChatCardRenderers } from './context';

const DeferredAppChange = deferComponent<AppChangeCardProps>(() => import('./AppChangeCard').then((module) => module.AppChangeCard));

const DeferredAppReceipt = deferComponent<AppReceiptCardProps>(() => import('./AppReceiptCard').then((module) => module.AppReceiptCard));

const DeferredAppRecord = deferComponent<AppRecordCardProps>(() => import('./AppRecordCard').then((module) => module.AppRecordCard));

const DeferredAppChartTable = deferComponent<AppChartTableProps>(() => import('./AppChartTable').then((module) => module.AppChartTable));

const DeferredChatCard = deferComponent<{ kind: ChatCardKind; data: unknown }>(() => import('./ChatCards').then((module) => module.ChatCardOfKind));
/* One kind for each of the library's AI cards (ChatCards.tsx owns the list): a tool returns the card's props, and the reply shows it. */
const BUILT_IN: ChatCardKind[] = ['chat-readout', 'chat-plan', 'chat-sources', 'chat-tool-call', 'chat-usage', 'chat-message', 'chat-interrupt'];
const builtIn: ChatCardRenderers = Object.fromEntries(
  BUILT_IN.map((kind) => [
    kind,
    (data: unknown) => (
      <Suspense fallback={null}>
        <DeferredChatCard.Component kind={kind} data={data} />
      </Suspense>
    ),
  ])
);

/** The renderers, in the host's words when it gives some. */
export const appRenderers = (copy?: Partial<AppChangeCardCopy>): ChatCardRenderers => ({
  ...builtIn,
  [APP_CHANGE_CARD_KIND]: (data) => (
    <Suspense fallback={null}>
      <DeferredAppChange.Component change={data as AppPreview} copy={copy} />
    </Suspense>
  ),
  [APP_RECEIPT_CARD_KIND]: (data) => (
    <Suspense fallback={null}>
      <DeferredAppReceipt.Component receipt={data as AppReceiptCardProps['receipt']} copy={copy} />
    </Suspense>
  ),
  /* One record, asked about by name. A host's renderer of this kind draws a kind of record its own way. */
  [APP_RECORD_CARD_KIND]: (data) => (
    <Suspense fallback={null}>
      <DeferredAppRecord.Component record={data as AppRecordCardProps['record']} copy={copy} />
    </Suspense>
  ),
  /* A chart's figures, as a table. A host that passes `chartRenderers` (rift-ds/chat/charts) draws the chart in its place. */
  [APP_CHART_CARD_KIND]: (data) => (
    <Suspense fallback={null}>
      <DeferredAppChartTable.Component spec={(data as AppChartTableProps).spec} rows={(data as AppChartTableProps).rows} copy={copy} />
    </Suspense>
  ),
});
