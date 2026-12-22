'use client';

/**
 * What the reader points at, for anything under a ReaderFocusProvider
 * (readerFocus.tsx): the hooks, and the words for it. Apart from the provider
 * so the chat, which reads the focus and never listens for it, carries none of
 * the page-reading code.
 */
import { createContext, useContext, useEffect, useMemo, useSyncExternalStore } from 'react';
import type { ReaderFocus, ReaderFocusState, ReaderFocusStore, ReaderRecord } from './readerFocusState';

const NOTHING: ReaderFocusState = { focus: null, others: [] };
const never = () => () => {};
const readNothing = () => NOTHING;

export const ReaderFocusContext = createContext<ReaderFocusStore | null>(null);

export interface ReaderFocusValue extends ReaderFocusState {
  /** The state at this moment, for a request that goes out between renders. */
  read: () => ReaderFocusState;
  /** Back to the page as a whole, until the reader points again. */
  clear: () => void;
  /** Says the reader moved to another page: a highlight made on the last one is over. Call it as the route changes. */
  leave: () => void;
  /** Points at something again, such as the focus a sent message carried. */
  show: (focus: ReaderFocus) => void;
}

/** What the reader points at now. Outside a ReaderFocusProvider, always the page as a whole. */
export function useReaderFocus(): ReaderFocusValue {
  const store = useContext(ReaderFocusContext);
  const state = useSyncExternalStore(store?.subscribe ?? never, store?.read ?? readNothing, readNothing);
  /* The same functions for the provider's life, so an effect that clears on a page change never runs because the focus moved. */
  const acts = useMemo(
    () => ({
      read: store?.read ?? readNothing,
      clear: () => store?.send({ type: 'clear' }),
      leave: () => store?.send({ type: 'leave' }),
      show: (focus: ReaderFocus) => store?.send({ type: 'show', focus }),
    }),
    [store],
  );
  return useMemo(() => ({ ...state, ...acts }), [state, acts]);
}

/** Names the record the reader has open while the calling component is mounted; null when none is. */
export function useReaderRecord(record: ReaderRecord | null) {
  const store = useContext(ReaderFocusContext);
  const { id, label = '', kind } = record ?? {};
  useEffect(() => {
    store?.send({ type: 'record', record: id === undefined ? null : { id, label, ...(kind ? { kind } : {}) } });
  }, [store, id, label, kind]);
  useEffect(() => () => store?.send({ type: 'record', record: null }), [store]);
}

/** A focus in a few words and an icon, for the composer's note and a sent message's chip: “476” · Active customers, 3 rows of Orders, the open record's name. */
export function readerFocusLabel(focus: ReaderFocus, { rows = (count: number, table: string) => `${count} ${count === 1 ? 'row' : 'rows'} of ${table}` }: { /** Words a count of ticked rows. */ rows?: (count: number, table: string) => string } = {}): { label: string; icon: string } {
  if (focus.kind === 'rows') return { label: rows(focus.count, focus.label), icon: 'table_rows' };
  if (focus.kind === 'record') return { label: focus.label, icon: 'article' };
  const { text, source, row, column, heading } = focus.selection;
  const from = source ?? ([row, column].filter(Boolean).join(' · ') || (heading === text ? undefined : heading));
  return { label: from ? `“${text}” · ${from}` : `“${text}”`, icon: 'format_quote' };
}
