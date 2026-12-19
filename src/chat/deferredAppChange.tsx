'use client';

/**
 * The app's change card, drawn by kind for ChatProvider. Its code loads when the
 * first card arrives, so a chat with no app behind it pays nothing for it.
 */

import { Suspense } from 'react';
import { deferComponent } from '../behaviors/deferComponent';
import type { AppPreview } from '../app/server';
import type { AppChangeCardProps } from './AppChangeCard';
import { APP_CHANGE_CARD_KIND, type AppChangeCardCopy } from './changeCard';
import type { ChatCardRenderers } from './context';

const DeferredAppChange = deferComponent<AppChangeCardProps>(() => import('./AppChangeCard').then((module) => module.AppChangeCard));

/** The renderer, in the host's words when it gives some. */
export const appRenderers = (copy?: Partial<AppChangeCardCopy>): ChatCardRenderers => ({
  [APP_CHANGE_CARD_KIND]: (data) => (
    <Suspense fallback={null}>
      <DeferredAppChange.Component change={data as AppPreview} copy={copy} />
    </Suspense>
  ),
});
