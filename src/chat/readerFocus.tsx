'use client';

/**
 * A chat that follows the reader, with nothing wired by hand.
 *
 * `ReaderFocusProvider` goes once around the page and its chat, and that is
 * the whole of it: every DataTable whose rows can be ticked reports its ticks,
 * every highlight on the page is read with what it sits in, a docked Drawer
 * names itself by its title, and `useReaderRecord` says which record that is. A ChatProvider under it
 * sends what the reader points at with every request, its widget names it over
 * the composer, and createChatHandler checks it and tells the model to look
 * there first. The last thing pointed at wins, falling back to what is still
 * ticked or open (readerFocusState.ts owns the rule).
 *
 * A host that words or sends the focus its own way reads it with
 * `useReaderFocus`, turns ChatProvider's `followReader` off, and has
 * `readerFocusLabel`, `readerFocusForRequest`, `sanitiseReaderFocus` and
 * `readerFocusLines` to do it with (readerFocusContext.ts).
 *
 * The page is looked up as each highlight is made, never held from mount, so
 * a panel that opens later and a page the router swaps in are both heard. The
 * chat's own words are never the page's.
 */
import React, { useCallback, useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import { OpenPanelContext, type OpenPanelListener } from '../behaviors/openPanel';
import { TickedRowsContext, type TickedRowsListener } from '../behaviors/tickedRows';
import { describeSelection, readSelection, useHeldHighlight, type SelectedText } from './selection';
import { createReaderFocus, wordEdges, type ReaderFocus, type ReaderFocusStore, type ReaderPlace } from './readerFocusState';
import { ReaderFocusContext } from './useReaderFocus';

const PAGE = 'main, .ds-app-layout__seat';
const CHAT = '.ds-chat-widget, .ds-chat-launcher__panel, .ds-composer';

export interface ReaderFocusProviderProps {
  /** The page the reader is on, such as its path. When it changes, a highlight made on the last page is over; ticked rows and an open record go with the tables and panels that hold them. */
  page?: string | null;
  /** The page and its chat. */
  children?: React.ReactNode;
  /** Where a highlight counts as the page's, as a CSS selector: `main` and the app shell's docked panel by default. */
  within?: string;
  /** What never names or describes a highlight, as a CSS selector: a live demo inside a docs page, say. The highlight itself still counts. */
  ignore?: string;
  /** Whether rows ticked in a table count. On by default; turn it off where the tables are only examples. */
  tickedRows?: boolean;
}

/* Where in a table a highlight sits: the ids DataTable puts on its rows and cells, and the row's own name. */
function placeOf({ holder, range }: SelectedText, rowName?: string): ReaderPlace {
  const row = holder.closest<HTMLElement>('tbody tr');
  if (!row) {
    /* Across rows: each one the highlight touches. */
    const across = holder.closest<HTMLElement>('table[data-table]');
    const rows = across ? [...across.querySelectorAll<HTMLElement>('tbody tr[data-row]')].filter((entry) => range.intersectsNode(entry)).map((entry) => entry.dataset.row!) : [];
    return across && rows.length ? { table: across.dataset.table, rows } : {};
  }
  const table = row.closest<HTMLElement>('table[data-table]')?.dataset.table;
  const place: ReaderPlace = {};
  if (table) place.table = table;
  const id = row.dataset.row ?? row.dataset.rowId;
  if (id) place.row = id;
  if (rowName) place.rowName = rowName;
  const column = holder.closest<HTMLElement>('[data-col]')?.dataset.col;
  if (column) place.column = column;
  return place;
}

/* The highlight grown to whole words, so a sloppy drag asks about the word it landed in. */
function wholeWords(selected: SelectedText): SelectedText {
  const { startContainer: first, startOffset, endContainer: last, endOffset } = selected.range;
  if (!(first instanceof Text) || !(last instanceof Text)) return selected;
  const { start, end } = wordEdges(first.data.slice(0, startOffset), `${first.data[startOffset] ?? ''}${last.data[endOffset - 1] ?? ''}`, last.data.slice(endOffset));
  if (!start && !end) return selected;
  const range = selected.range.cloneRange();
  range.setStart(first, startOffset - start);
  range.setEnd(last, endOffset + end);
  return { ...selected, range, text: `${first.data.slice(startOffset - start, startOffset)}${selected.text}${last.data.slice(endOffset, endOffset + end)}` };
}

function read(selected: SelectedText, root: Element, ignore?: string): Extract<ReaderFocus, { kind: 'text' }> {
  const selection = describeSelection(selected, root, { ignore });
  /* A row's own name is not said twice in the description; the place always has it. */
  const inRow = selection.kind === 'cell' && selected.holder.closest('tbody tr');
  const rowName = inRow ? (selection.row ?? selection.around?.split('; ')[0]?.replace(/^[^:]*: /, '')) : undefined;
  return { kind: 'text', selection, place: placeOf(selected, rowName), range: selected.range };
}

/** Follows what the reader points at in everything under it: ticked rows, highlighted text, the open record and the panel open beside the page. */
export function ReaderFocusProvider({ children, page, within = PAGE, ignore, tickedRows = true }: ReaderFocusProviderProps) {
  const store = useMemo(() => createReaderFocus(), []);
  const onTicks = useCallback<TickedRowsListener>((owner, rows) => store.send({ type: 'rows', owner, rows }), [store]);

  const onPanel = useCallback<OpenPanelListener>((owner, label) => store.send({ type: 'panel', owner, label }), [store]);

  const lastPage = useRef(page);
  useEffect(() => {
    if (lastPage.current === page) return;
    lastPage.current = page;
    store.send({ type: 'leave' });
  }, [store, page]);

  useEffect(() => {
    let frame = 0;
    /* Read once a frame: a drag fires far more often than the note can change. */
    const onSelectionChange = () => {
      frame ||= requestAnimationFrame(() => {
        frame = 0;
        const node = document.getSelection()?.anchorNode ?? null;
        const at = node instanceof Element ? node : node?.parentElement;
        const root = at ? at.closest(within) : document.querySelector(within);
        if (!root || at?.closest(CHAT)) return;
        const selected = readSelection(root);
        if (selected === undefined) return;
        store.send({ type: 'text', focus: selected && read(wholeWords(selected), root, ignore) });
      });
    };
    document.addEventListener('selectionchange', onSelectionChange);
    return () => {
      document.removeEventListener('selectionchange', onSelectionChange);
      cancelAnimationFrame(frame);
    };
  }, [store, within, ignore]);

  return (
    <ReaderFocusContext.Provider value={store}>
      <TickedRowsContext.Provider value={tickedRows ? onTicks : null}>
        <OpenPanelContext.Provider value={onPanel}>
          <HeldFocus store={store} />
          {children}
        </OpenPanelContext.Provider>
      </TickedRowsContext.Provider>
    </ReaderFocusContext.Provider>
  );
}

/* The highlight painted while it is what the reader points at, apart from the page so it renders alone. */
function HeldFocus({ store }: { store: ReaderFocusStore }) {
  const { focus } = useSyncExternalStore(store.subscribe, store.read, store.read);
  useHeldHighlight(focus?.kind === 'text' ? focus.range : null);
  return null;
}
