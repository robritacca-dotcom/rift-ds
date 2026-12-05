'use client';

/**
 * What a message goes with while the widget's `context` is set: the
 * chip drawn above its bubble and the flag that has the transport record the
 * context the composer shows, always together, so what the reader saw and
 * what the model reads are a pair.
 *
 * The composer and the starters read it in ChatWidget; a follow-up chip and
 * a question's answers are sent from inside the thread, so the widget hands
 * it down through this context. Outside a widget, or with no `context`,
 * a message goes plain.
 */

import { createContext } from 'react';
import type { ChatSendOptions } from './useChat';

/** The send options a message takes from the widget's `context`. */
export type SentContext = Pick<ChatSendOptions, 'content' | 'keepContext'>;

/** Called at each send: the selector's state then, never at render. */
export const SentContextContext = createContext<() => SentContext>(() => ({}));
