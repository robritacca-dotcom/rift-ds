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

/** The words a focus is called by, each defaulting to English: a label names it on a chip, a note is the composer's line. */
export interface ReaderFocusLabels {
  /** "3 rows of Orders". */
  rows: (count: number, table: string) => string;
  /** "All 493 rows of Orders". */
  allRows: (count: number, table: string) => string;
  /** A heading, as its section. */
  section: (heading: string) => string;
  noteRows: (label: string) => string;
  noteAllRows: (count: number, table: string) => string;
  /** A highlight, and where it sits. */
  noteText: (text: string, from?: string) => string;
  noteSection: (heading: string) => string;
  noteCode: (code: string) => string;
}

const DEFAULT_LABELS: ReaderFocusLabels = {
  rows: (count, table) => `${count} ${count === 1 ? 'row' : 'rows'} of ${table}`,
  allRows: (count, table) => `All ${count} rows of ${table}`,
  section: (heading) => `${heading} section`,
  noteRows: (label) => `Looking at ${label}`,
  noteAllRows: (count, table) => `Looking at all ${count} rows of ${table}`,
  noteText: (text, from) => (from ? `Looking at “${text}” · ${from}` : `Looking at “${text}”`),
  noteSection: (heading) => `Looking at the “${heading}” section`,
  noteCode: (code) => `Looking at the code “${code}”`,
};

/* A highlight past this is named by its first words. */
const MOST_WORDS = 48;
const firstWords = (text: string) => (text.length > MOST_WORDS ? `${text.slice(0, MOST_WORDS - 1).trimEnd()}…` : text);

/**
 * A focus in a few words, the composer's line for it, and an icon: `label` names it on a sent message's chip, `note` is the composer's whole line.
 * A highlight names where it sits after its words, so the reader sees what the chat took it to be (“476” · Active customers); a heading stands for its section; code and a table's cell wear their own icons; a long passage goes by its first words.
 */
export function readerFocusLabel(focus: ReaderFocus, words: Partial<ReaderFocusLabels> = {}): { label: string; note?: string; icon: string } {
  const say = { ...DEFAULT_LABELS, ...Object.fromEntries(Object.entries(words).filter(([, value]) => value !== undefined)) } as ReaderFocusLabels;
  if (focus.kind === 'rows') {
    const label = (focus.all ? say.allRows : say.rows)(focus.count, focus.label);
    return { label, note: focus.all ? say.noteAllRows(focus.count, focus.label) : say.noteRows(label), icon: 'table_rows' };
  }
  if (focus.kind === 'record') return { label: focus.label, icon: 'article' };
  const { text, kind, source, row, column, heading } = focus.selection;
  if (kind === 'heading') return { label: say.section(text), note: say.noteSection(text), icon: 'segment' };
  const short = firstWords(text);
  if (kind === 'code') return { label: short, note: say.noteCode(short), icon: 'code' };
  const from = source ?? ([row, column].filter(Boolean).join(' · ') || (heading === text ? undefined : heading));
  return { label: from ? `${short} · ${from}` : short, note: say.noteText(short, from), icon: kind === 'cell' ? 'table_rows' : 'format_quote' };
}
