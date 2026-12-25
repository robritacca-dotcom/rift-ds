/**
 * What the reader is pointing at, worked out from everything they have
 * pointed with: a highlight, the rows ticked in each table, and the record
 * they have open, or failing that the panel beside the page by its title.
 * ReaderFocusProvider (readerFocus.tsx) feeds it from the page.
 *
 * One rule: the last thing the reader did is the focus, and when it goes (the
 * highlight collapses, the panel closes) the focus falls back to the latest
 * of what is still there, never to nothing while rows are still ticked.
 * Clearing puts everything there aside until the reader points again. Pure
 * and free of React, so the rule is tested on its own.
 */
import type { TickedRows } from '../behaviors/tickedRows';
import type { ChatSelection } from './selectionContext';

/** Where in a table a highlight sits. */
export interface ReaderPlace {
  /** The table's id, when it is a DataTable. */
  table?: string;
  /** The row's id, when it is a DataTable. */
  row?: string;
  /** What names the row: its first cell with words. */
  rowName?: string;
  /** The ids of the rows a highlight runs across, when it holds more than one of a DataTable's. */
  rows?: string[];
  /** The column's key, when it is a DataTable and the highlight sits in one cell. */
  column?: string;
}

/** The record the reader has open. */
export interface ReaderRecord {
  /** Its id in the host's data. A panel known only by its title has that title here, equal to `label`. */
  id: string;
  /** What it is called, as the reader knows it. */
  label: string;
  /** What kind of thing it is: "customer", "invoice". */
  kind?: string;
}

/** One thing the reader points at. */
export type ReaderFocus =
  | { kind: 'text'; selection: ChatSelection; place: ReaderPlace; /** Where it is on the page, to paint it while it is held. */ range: Range }
  | ({ kind: 'rows' } & TickedRows)
  | ({ kind: 'record' } & Omit<ReaderRecord, 'kind'> & { recordKind?: string });

export type ReaderFocusEvent =
  | { type: 'text'; focus: Extract<ReaderFocus, { kind: 'text' }> | null }
  | { type: 'rows'; owner: object; rows: TickedRows | null }
  | { type: 'record'; record: ReaderRecord | null }
  /** A panel open beside the page, by its title: what is open when no `record` names it. */
  | { type: 'panel'; owner: object; label: string | null }
  /** Points at something again that the page may no longer hold, such as a sent message's focus. */
  | { type: 'show'; focus: ReaderFocus }
  /** The reader's own "back to the page". */
  | { type: 'clear' }
  /** The reader moved to another page: what they highlighted there, or cleared there, is over. */
  | { type: 'leave' };

export interface ReaderFocusState {
  /** What the reader points at now, or null for the page as a whole. */
  focus: ReaderFocus | null;
  /** What else is still ticked or open, latest first. */
  others: readonly ReaderFocus[];
}

/* A letter or digit of a script that parts its words with spaces; where a script does not, a highlight is kept as it was made. */
const LETTER = '(?![\\p{Script=Han}\\p{Script=Hiragana}\\p{Script=Katakana}\\p{Script=Thai}\\p{Script=Lao}\\p{Script=Khmer}])[\\p{L}\\p{N}]';
const WORD = `(?:${LETTER}|[-'\u2019.,/&@_](?=${LETTER}))*`;
const AFTER = new RegExp(`^${WORD}%?`, 'u');
const BEFORE = new RegExp(`^${WORD}[$\u20ac\u00a3]?`, 'u');
const JOINS = new RegExp(`^(?:${LETTER}|[-'\u2019.,/&@_$\u20ac\u00a3])$`, 'u');
const reversed = (text: string) => [...text].reverse().join('');

/**
 * How far a highlight has to grow to hold whole words, as the characters to
 * add at each end: a drag seldom lands on a word's edge, and "$11,81" or
 * "id-mark" asks a model about a fragment. `before` and `after` are the text
 * the highlight's first and last text nodes hold outside it; of `text` only
 * the first and last characters are read, so a highlight that ends on a space
 * ends there.
 */
export function wordEdges(before: string, text: string, after: string): { start: number; end: number } {
  const letters = [...text];
  const start = JOINS.test(letters[0] ?? '') ? (BEFORE.exec(reversed(before))?.[0].length ?? 0) : 0;
  const end = JOINS.test(letters.at(-1) ?? '') ? (AFTER.exec(after)?.[0].length ?? 0) : 0;
  return { start, end };
}

const NOTHING: ReaderFocusState = { focus: null, others: [] };
const sameRows = (a: TickedRows, b: TickedRows) => a.table === b.table && a.count === b.count && a.ids.length === b.ids.length && a.ids.every((id, at) => id === b.ids[at]);

/** The focus and what feeds it, outside React: `send` an event, `read` the state, `subscribe` to its changes. */
export function createReaderFocus() {
  let turn = 0;
  let cleared = 0;
  type Held<T> = { at: number; value: T };
  let text: Held<ReaderFocus> | null = null;
  let record: Held<ReaderFocus> | null = null;
  let shown: Held<ReaderFocus> | null = null;
  const panels = new Map<object, Held<ReaderFocus>>();
  const tables = new Map<object, Held<Extract<ReaderFocus, { kind: 'rows' }>>>();
  let state = NOTHING;
  const listeners = new Set<() => void>();

  const settle = () => {
    /* The record a host names says what its panel holds, so the panel's own title adds nothing. */
    const held = [text, record, shown, ...(record ? [] : panels.values()), ...tables.values()].filter((entry): entry is Held<ReaderFocus> => entry !== null && entry.at > cleared).sort((a, b) => b.at - a.at);
    const [focus = null, ...rest] = held.map((entry) => entry.value);
    /* Something shown again by hand says what it is alone; a copy of what is still ticked adds nothing. */
    const others = rest.filter((entry) => entry !== shown?.value && entry.kind !== 'text');
    if (focus === state.focus && others.length === state.others.length && others.every((entry, at) => entry === state.others[at])) return;
    state = focus ? { focus, others } : NOTHING;
    for (const listener of listeners) listener();
  };

  const send = (event: ReaderFocusEvent) => {
    if (event.type === 'text') {
      text = event.focus && { at: ++turn, value: event.focus };
      if (event.focus) shown = null;
    } else if (event.type === 'rows') {
      const { owner, rows } = event;
      const before = tables.get(owner);
      if (!rows || rows.count === 0) tables.delete(owner);
      else if (before && sameRows(before.value, rows)) {
        /* The same ticks under a changed filter or name: still what they were, so the reader has not pointed again. */
        if (before.value.all !== rows.all || before.value.label !== rows.label) tables.set(owner, { at: before.at, value: { kind: 'rows', ...rows } });
      } else {
        tables.set(owner, { at: ++turn, value: { kind: 'rows', ...rows } });
        shown = null;
      }
    } else if (event.type === 'record') {
      const next = event.record;
      if (!next) record = null;
      else if (record?.value.kind !== 'record' || record.value.id !== next.id || record.value.recordKind !== next.kind) {
        record = { at: ++turn, value: { kind: 'record', id: next.id, label: next.label, ...(next.kind ? { recordKind: next.kind } : {}) } };
        shown = null;
      }
    } else if (event.type === 'panel') {
      const { owner, label } = event;
      const before = panels.get(owner)?.value;
      if (!label) panels.delete(owner);
      else if (before?.kind !== 'record' || before.label !== label) {
        panels.set(owner, { at: ++turn, value: { kind: 'record', id: label, label } });
        shown = null;
      }
    } else if (event.type === 'show') {
      shown = { at: ++turn, value: event.focus };
    } else if (event.type === 'clear') {
      text = null;
      shown = null;
      cleared = turn;
    } else {
      text = null;
      shown = null;
      cleared = 0;
    }
    settle();
  };

  return {
    send,
    read: () => state,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}

export type ReaderFocusStore = ReturnType<typeof createReaderFocus>;
