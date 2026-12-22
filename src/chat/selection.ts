'use client';

/**
 * What the reader highlights on a page, for a chat that follows it.
 *
 * `useSelectionFocus` hears the document's selection inside one root (the
 * page a chat sits beside, never the chat's own panel) and reports each
 * highlight as its text, its range and the smallest element that holds all
 * of it, which is where a host reads what the highlight came from: a
 * `data-chat-source` on a card or a figure, a table's `tr[data-row]` and
 * `[data-col]`. A selection outside the root leaves the last one standing, so
 * clicking into the composer keeps it; a click that collapses a highlight
 * inside the root, or lets it go on the page's empty space, reports null.
 *
 * `describeSelection` reads what a highlight is about from the page's own
 * structure (its section, paragraph, code example or table row; the shape
 * is `ChatSelection`, selectionContext.ts), for the request a host sends.
 *
 * `useHeldHighlight` repaints a range through the CSS Custom Highlight API
 * while it is the chat's context, because typing moves the browser's one
 * selection into the composer and the page's highlight goes with it. It is
 * drawn in `::highlight(ds-chat-focus)` on `--color-chat-context-bg`, the
 * context note's own fill, so the page and the note read as one thing. A
 * browser without the API shows no held highlight; nothing else changes.
 */

import { useEffect, useRef, type RefObject } from 'react';
import { DEFAULT_PAGE_CONTROL_LIMIT, DEFAULT_SELECTION_LIMITS, type ChatSelection, type PageControl, type SelectionControl, type SelectionLimits } from './selectionContext';
import './selection.css';

/** A highlight inside the root, as a chat reads it. */
export interface SelectedText {
  /** The words, whitespace collapsed, with icon ligature names and visually hidden copies left out. */
  text: string;
  /** A copy of the range, for `useHeldHighlight` to repaint. */
  range: Range;
  /** The smallest element that holds all of the highlight: where its source is read. */
  holder: Element;
}

/** The attribute a host puts on an element to name what a highlight inside it is about. */
export const CHAT_SOURCE_ATTRIBUTE = 'data-chat-source';

/* What stands for a figure: an element the host named, or the library's own Stat, which its label names. */
const FIGURE = `[${CHAT_SOURCE_ATTRIBUTE}], .ds-stat`;

/** The highlight name `useHeldHighlight` paints, styled in selection.css. */
export const HELD_HIGHLIGHT_NAME = 'ds-chat-focus';

/*
 * Text the selection holds that the reader never saw as words: an icon is a
 * ligature, its name text to the selection but a glyph on the page, and a
 * visually hidden copy is there for a screen reader alone. Visible text
 * marked aria-hidden stays: an animated figure draws its digits that way
 * beside a hidden twin, and a highlight of the digits alone is the figure.
 */
const UNSEEN_SELECTOR = '[class*="material-symbols"], .ds-visually-hidden';

const elementOf = (node: Node | null) => (node instanceof Element ? node : node?.parentElement ?? null);

/* The range pulled in to the words it holds: a triple click ends at the start of the next block, which would make that block, or the whole row, part of what the highlight sits in. */
function trimmed(range: Range): Range {
  const ends = range.cloneRange();
  const top = range.commonAncestorContainer;
  if (top.nodeType === Node.TEXT_NODE) return ends;
  const walker = document.createTreeWalker(top, NodeFilter.SHOW_TEXT, (node) => (range.intersectsNode(node) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP));
  let first: Text | null = null;
  let last: Text | null = null;
  for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
    const from = node === range.startContainer ? range.startOffset : 0;
    const to = node === range.endContainer ? range.endOffset : node.length;
    if (!node.data.slice(from, to).trim()) continue;
    first ??= node;
    last = node;
  }
  if (!first || !last) return ends;
  if (first !== range.startContainer) ends.setStart(first, 0);
  if (last !== range.endContainer) ends.setEnd(last, last.length);
  return ends;
}

/* Whether a selection with no place at all was let go on the page: a press on empty space takes the focus with it, where one into a field or onto a button leaves the focus there. */
const letGoOn = (root: Element) => {
  const active = document.activeElement;
  return !active || active === document.body || active.contains(root);
};

/** Reads the current selection as a highlight inside `root`, null when it is empty, or undefined when it is elsewhere. */
export function readSelection(root: Element): SelectedText | null | undefined {
  const selection = document.getSelection();
  const anchor = elementOf(selection?.anchorNode ?? null);
  if (!selection) return undefined;
  if (!anchor) return letGoOn(root) ? null : undefined;
  if (!root.contains(anchor)) return undefined;
  if (selection.isCollapsed || !selection.rangeCount) return null;
  const range = trimmed(selection.getRangeAt(0));
  const hidden = [...root.querySelectorAll(UNSEEN_SELECTOR)].filter((node) => range.intersectsNode(node));
  const words = hidden.reduce((rest, node) => rest.replace(node.textContent ?? '', ' '), selection.toString());
  const text = words.replace(/\s+/g, ' ').trim();
  const holder = elementOf(range.commonAncestorContainer);
  if (!text || !holder) return null;
  /* A drag that ran off the page, into the chat say, is no one thing on it. */
  if (!root.contains(holder)) return undefined;
  return { text, range, holder };
}

/**
 * Calls `onSelect` with each highlight the reader makes inside `root`, and with
 * null when one inside it collapses. A selection outside the root is ignored.
 */
export function useSelectionFocus(root: RefObject<Element | null>, onSelect: (selected: SelectedText | null) => void) {
  const callback = useRef(onSelect);
  useEffect(() => {
    callback.current = onSelect;
  });
  useEffect(() => {
    const onSelectionChange = () => {
      if (!root.current) return;
      const selected = readSelection(root.current);
      if (selected !== undefined) callback.current(selected);
    };
    document.addEventListener('selectionchange', onSelectionChange);
    return () => document.removeEventListener('selectionchange', onSelectionChange);
  }, [root]);
}

/** Paints `range` as the held highlight while it is set, and clears it when it is not. */
export function useHeldHighlight(range: Range | null) {
  useEffect(() => {
    if (typeof CSS === 'undefined' || !('highlights' in CSS)) return;
    if (!range || !range.startContainer.isConnected) {
      CSS.highlights.delete(HELD_HIGHLIGHT_NAME);
      return;
    }
    CSS.highlights.set(HELD_HIGHLIGHT_NAME, new Highlight(range));
    return () => {
      CSS.highlights.delete(HELD_HIGHLIGHT_NAME);
    };
  }, [range]);
}

export interface DescribeSelectionOptions {
  /** Elements whose text is never the page's own, such as a live demo: matched against each ancestor. */
  ignore?: string;
  /** How much of each part is kept, in characters: the same limits `sanitiseSelection` holds the route to, so nothing the page sends is cut again or refused. */
  limits?: Partial<SelectionLimits>;
}

const HEADINGS = 'h1, h2, h3, h4, h5, h6';
const PROSE = 'p, li, dd, blockquote, figcaption';
const clean = (text: string | null | undefined) => (text ?? '').replace(/\s+/g, ' ').trim();
/* An element's words, with what the reader never saw as words left out, as readSelection leaves it out of the highlight. */
const wordsOf = (node: Element, within?: Element) => {
  const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
  let words = '';
  for (let text = walker.nextNode(); text; text = walker.nextNode()) {
    const unseen = text.parentElement?.closest(UNSEEN_SELECTOR);
    /* Asked from a hidden element, only what is hidden within it counts. */
    if (!unseen || (within && (unseen === within || !within.contains(unseen)))) words += ` ${text.textContent ?? ''}`;
  }
  return clean(words);
};
/* A stacked table hides its header row and writes each column's name in the cell: the name is the header's to say, and the hidden header still says it. */
const STACK_LABEL = '.ds-data-table__stack-label';
const cellWords = (cell: Element) => {
  const label = cell.querySelector(STACK_LABEL);
  const words = wordsOf(cell);
  const name = label ? clean(label.textContent) : '';
  return name && words.startsWith(name) ? words.slice(name.length).trim() : words;
};
const headerWords = (header: Element) => wordsOf(header) || (header.closest('.ds-visually-hidden') ? wordsOf(header, header) : '');
const levelOf = (heading: Element) => Number(heading.tagName.slice(1));
const ignored = (node: Element, root: Element, ignore?: string) => Boolean(ignore && node.closest(ignore) && root.contains(node.closest(ignore)));

/* The heading a node sits under: the nearest one before it in the page, at any level. */
function headingAbove(node: Element, root: Element, ignore?: string): Element | null {
  let found: Element | null = null;
  for (const heading of root.querySelectorAll(HEADINGS)) {
    if (ignored(heading, root, ignore)) continue;
    if (heading.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING || heading.contains(node)) found = heading;
    else break;
  }
  return found;
}

/* A heading's section: its prose, and the figures and cards the host marked, up to the next heading at its level or above, in page order. */
function sectionText(heading: Element, root: Element, ignore: string | undefined, max: number): string {
  const level = levelOf(heading);
  const parts: string[] = [];
  let started = false;
  for (const node of root.querySelectorAll(`${HEADINGS}, ${PROSE}, ${FIGURE}`)) {
    if (node === heading) {
      started = true;
      continue;
    }
    if (!started || ignored(node, root, ignore) || node.parentElement?.closest(PROSE)) continue;
    /* A marked card is read whole, its own heading with it. */
    const card = node.parentElement?.closest(FIGURE);
    if (card && !card.contains(heading)) continue;
    if (node.matches(HEADINGS) && levelOf(node) <= level) break;
    parts.push(wordsOf(node));
    if (parts.join('\n').length >= max) break;
  }
  return parts.filter(Boolean).join('\n').slice(0, max);
}

/**
 * What a highlight is about, read from the page's structure: a heading
 * brings its section, words in a paragraph the paragraph and the heading
 * above, a piece of a code block the whole example, and a table cell its column's
 * header and its row (named by its first cell with words and no control).
 * A highlight on a link or a button brings `control`. The nearest `data-chat-source` rides along as `source`, and words outside
 * any paragraph bring that element's whole text. Text under `ignore` never counts as the page's. Each part is
 * capped to `limits` (`DEFAULT_SELECTION_LIMITS` by default), so a select-all of a long page still fits a request.
 */
export function describeSelection(selected: SelectedText, root: Element, { ignore, limits }: DescribeSelectionOptions = {}): ChatSelection {
  const caps = { ...DEFAULT_SELECTION_LIMITS, ...limits };
  const read = readStructure(selected, root, ignore, caps.around);
  const control = readControl(selected.holder, root, caps.label);
  /* Every part capped, so a select-all of a long page still fits a request. */
  const capped: ChatSelection = { text: read.text.slice(0, caps.text), kind: read.kind };
  for (const [key, max] of [['source', caps.label], ['heading', caps.label], ['around', caps.around], ['column', caps.label], ['row', caps.label]] as const) {
    const value = read[key]?.slice(0, max);
    if (value) capped[key] = value;
  }
  if (control) capped.control = control;
  return capped;
}

const CONTROLS = 'a[href], button, [role="button"], [role="link"]';
const POPUP_VALUES = ['menu', 'dialog', 'listbox', 'tree', 'grid'] as const;

/**
 * Every visible link and button inside `root`, in page order, each with the
 * heading of the section it sits in: what a person sees they can press, for
 * a chat that answers about the screen whether or not anything is
 * highlighted. Controls under `ignore` are left out, a name and destination
 * seen once is listed once, and the list stops at `limit`.
 */
export function readPageControls(root: Element, { ignore, limit = DEFAULT_PAGE_CONTROL_LIMIT, limits }: { ignore?: string; limit?: number; limits?: Partial<SelectionLimits> } = {}): PageControl[] {
  const max = { ...DEFAULT_SELECTION_LIMITS, ...limits }.label;
  const seen = new Set<string>();
  const controls: PageControl[] = [];
  for (const node of root.querySelectorAll(CONTROLS)) {
    if (controls.length >= limit) break;
    if (ignored(node, root, ignore) || node.closest('[hidden], [inert], [aria-hidden="true"]') || node.getClientRects().length === 0) continue;
    const control = readControl(node, root, max);
    if (!control) continue;
    const key = `${control.role}|${control.name}|${control.href ?? ''}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const heading = headingAbove(node, root, ignore);
    const section = heading ? wordsOf(heading).slice(0, max) : '';
    controls.push(section ? { ...control, section } : control);
  }
  return controls;
}

/* The link or button the highlight sits on, inside the root: its role, its name, where a link goes, and what it opens. */
function readControl(holder: Element, root: Element, max: number): SelectionControl | undefined {
  const control = holder.closest(CONTROLS);
  if (!control || !root.contains(control)) return undefined;
  const role = control.matches('a[href], [role="link"]') ? 'link' : 'button';
  const name = clean(control.getAttribute('aria-label')) || wordsOf(control);
  if (!name) return undefined;
  const read: SelectionControl = { role, name: name.slice(0, max) };
  const href = role === 'link' ? control.getAttribute('href') : null;
  if (href) read.href = href.slice(0, max);
  if (role === 'link' && control.getAttribute('target') === '_blank') read.newTab = true;
  const popup = control.getAttribute('aria-haspopup');
  const opens = popup === 'true' ? 'menu' : POPUP_VALUES.find((value) => value === popup);
  if (opens) read.popup = opens;
  return read;
}

/* A cell's header: by the column key DataTable gives both, else by its place in the row. */
function headerOf(cell: Element, row: Element): Element | undefined {
  const table = row.closest('table');
  const key = cell.getAttribute('data-col');
  const keyed = key ? table?.querySelector(`thead [data-col="${CSS.escape(key)}"]`) : null;
  return keyed ?? table?.querySelector('thead tr')?.children[[...row.children].indexOf(cell)] ?? undefined;
}

/* A whole row in words, each cell after its header. */
function rowText(row: Element): string {
  return [...row.children]
    .map((node) => {
      const words = cellWords(node);
      const header = headerOf(node, row);
      const name = words && header && header !== node ? headerWords(header) : '';
      return name ? `${name}: ${words}` : words;
    })
    .filter(Boolean)
    .join('; ');
}

/* What the highlight sits in, read from the page's structure, before any cap. */
function readStructure(selected: SelectedText, root: Element, ignore: string | undefined, maxAround: number): ChatSelection {
  const { text, holder } = selected;
  /* The host's own name wins; a Stat outside one is named by its label. */
  const stat = holder.closest('.ds-stat');
  const marked = holder.closest(`[${CHAT_SOURCE_ATTRIBUTE}]`) ?? (stat && !ignored(stat, root, ignore) ? stat : null);
  const label = marked?.querySelector('.ds-stat__label-text') ?? marked?.querySelector('.ds-stat__label');
  const source = marked?.getAttribute(CHAT_SOURCE_ATTRIBUTE) ?? (marked && label ? wordsOf(label) : undefined);
  const base = { text, ...(source ? { source } : {}) };
  const heading = holder.closest(HEADINGS);
  if (heading) {
    return { ...base, kind: 'heading', heading: wordsOf(heading), around: sectionText(heading, root, ignore, maxAround) || undefined };
  }
  const above = headingAbove(holder, root, ignore);
  const section = above ? { heading: wordsOf(above) } : {};
  /* A code example is a block; inline code in a sentence reads with its paragraph. */
  const example = holder.closest('pre');
  if (example) return { ...base, ...section, kind: 'code', around: wordsOf(example).slice(0, maxAround) || undefined };
  const cell = holder.closest('td, th');
  const row = holder.closest('tr');
  /* Across several rows, each of them, as far as they fit. */
  if (!row && holder.closest('table')) {
    const rows = [...holder.querySelectorAll('tbody tr')].filter((node) => selected.range.intersectsNode(node));
    const lines: string[] = [];
    for (const node of rows) {
      if (lines.join('\n').length >= maxAround) break;
      lines.push(rowText(node));
    }
    return { ...base, ...section, kind: 'cell', around: lines.join('\n').slice(0, maxAround) || undefined };
  }
  if (row) {
    const header = cell ? headerOf(cell, row) : undefined;
    /* The row's name: its first cell with words and no control, so a selection checkbox never names it. */
    const first = [...row.children].find((node) => wordsOf(node) && !node.querySelector('input, button, [role="checkbox"]'));
    const whole = rowText(row);
    return {
      ...base,
      ...section,
      kind: 'cell',
      column: header && header !== cell ? headerWords(header) || undefined : undefined,
      row: first && first !== cell ? cellWords(first) || undefined : undefined,
      around: whole.slice(0, maxAround) || undefined,
    };
  }
  /* Words bring their paragraph; outside one, an element the host marked brings its whole text (a card's label, figure and change). */
  const paragraph = holder.closest(PROSE) ?? marked;
  const words = paragraph && !ignored(paragraph, root, ignore) ? wordsOf(paragraph) : '';
  return { ...base, ...section, kind: 'prose', around: words && words !== text ? words.slice(0, maxAround) : undefined };
}
