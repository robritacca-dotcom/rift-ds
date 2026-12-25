import { describe, expect, it } from 'vitest';
import { createReaderFocus, wordEdges, type ReaderFocus } from './readerFocusState';
import { readerFocusForRequest, readerFocusLines, sanitiseReaderFocus } from './readerFocusContext';
import type { ChatSelection } from './selectionContext';

const text = (words: string, more: Partial<ChatSelection> = {}): Extract<ReaderFocus, { kind: 'text' }> => ({ kind: 'text', selection: { text: words, kind: 'cell', ...more }, place: {}, range: {} as Range });
const ticks = (table: string, ids: string[], all = false) => ({ table, label: table, ids, count: ids.length, all });
const orders = {};
const customers = {};

describe('createReaderFocus', () => {
  it('follows the last thing pointed at', () => {
    const focus = createReaderFocus();
    focus.send({ type: 'rows', owner: orders, rows: ticks('orders', ['a']) });
    focus.send({ type: 'text', focus: text('476') });
    expect(focus.read().focus?.kind).toBe('text');
    expect(focus.read().others.map((entry) => entry.kind)).toEqual(['rows']);
    focus.send({ type: 'rows', owner: orders, rows: ticks('orders', ['a', 'b']) });
    expect(focus.read().focus).toMatchObject({ kind: 'rows', count: 2 });
  });

  it('names an open panel by its title, until a record says what it holds', () => {
    const focus = createReaderFocus();
    const panel = {};
    focus.send({ type: 'panel', owner: panel, label: 'Refunded 3 orders' });
    expect(focus.read().focus).toMatchObject({ kind: 'record', label: 'Refunded 3 orders' });
    focus.send({ type: 'record', record: { id: 'x', label: 'Zenith', kind: 'customer' } });
    expect(focus.read()).toMatchObject({ focus: { label: 'Zenith' }, others: [] });
    focus.send({ type: 'record', record: null });
    focus.send({ type: 'panel', owner: panel, label: 'Shipped 6 orders' });
    expect(focus.read().focus).toMatchObject({ label: 'Shipped 6 orders' });
    focus.send({ type: 'panel', owner: panel, label: null });
    expect(focus.read().focus).toBeNull();
  });

  it('falls back to what is still ticked or open, never to nothing', () => {
    const focus = createReaderFocus();
    focus.send({ type: 'rows', owner: customers, rows: ticks('customers', ['Acme']) });
    focus.send({ type: 'record', record: { id: 'x', label: 'Zenith', kind: 'customer' } });
    focus.send({ type: 'text', focus: text('hi') });
    focus.send({ type: 'text', focus: null });
    expect(focus.read().focus).toMatchObject({ kind: 'record', label: 'Zenith', recordKind: 'customer' });
    focus.send({ type: 'record', record: null });
    expect(focus.read().focus).toMatchObject({ kind: 'rows', ids: ['Acme'] });
    focus.send({ type: 'rows', owner: customers, rows: null });
    expect(focus.read()).toEqual({ focus: null, others: [] });
  });

  it('works out "every row" afresh when a filter changes, without counting it as pointing', () => {
    const focus = createReaderFocus();
    focus.send({ type: 'rows', owner: orders, rows: ticks('orders', ['a', 'b'], true) });
    focus.send({ type: 'text', focus: text('hi') });
    focus.send({ type: 'rows', owner: orders, rows: ticks('orders', ['a', 'b'], false) });
    expect(focus.read().focus?.kind).toBe('text');
    expect(focus.read().others[0]).toMatchObject({ all: false });
  });

  it('stays cleared until the reader points again', () => {
    const focus = createReaderFocus();
    focus.send({ type: 'rows', owner: orders, rows: ticks('orders', ['a']) });
    focus.send({ type: 'clear' });
    expect(focus.read().focus).toBeNull();
    focus.send({ type: 'rows', owner: orders, rows: ticks('orders', ['a'], true) });
    expect(focus.read().focus).toBeNull();
    focus.send({ type: 'rows', owner: orders, rows: ticks('orders', ['a', 'b']) });
    expect(focus.read().focus).toMatchObject({ count: 2 });
  });

  it('drops a highlight on leaving the page, and keeps a record opened for the next', () => {
    const focus = createReaderFocus();
    focus.send({ type: 'text', focus: text('hi') });
    focus.send({ type: 'record', record: { id: 'x', label: 'Zenith' } });
    focus.send({ type: 'leave' });
    expect(focus.read()).toMatchObject({ focus: { kind: 'record' }, others: [] });
  });

  it('shows a sent focus again until something newer', () => {
    const focus = createReaderFocus();
    focus.send({ type: 'rows', owner: orders, rows: ticks('orders', ['b']) });
    focus.send({ type: 'show', focus: { kind: 'rows', ...ticks('customers', ['Acme']) } });
    expect(focus.read().focus).toMatchObject({ table: 'customers' });
    focus.send({ type: 'rows', owner: orders, rows: ticks('orders', ['b', 'c']) });
    expect(focus.read().focus).toMatchObject({ table: 'orders' });
  });

  it('tells nobody when nothing changed', () => {
    const focus = createReaderFocus();
    let heard = 0;
    focus.subscribe(() => (heard += 1));
    focus.send({ type: 'rows', owner: orders, rows: ticks('orders', ['a']) });
    focus.send({ type: 'rows', owner: orders, rows: ticks('orders', ['a']) });
    focus.send({ type: 'text', focus: null });
    expect(heard).toBe(1);
  });
});

describe('wordEdges', () => {
  const grown = (before: string, text: string, after: string) => {
    const { start, end } = wordEdges(before, text, after);
    return before.slice(before.length - start) + text + after.slice(0, end);
  };
  it('grows a sloppy highlight to the words it landed in', () => {
    expect(grown('M', 'id-mark', 'et and more')).toBe('Mid-market');
    expect(grown('', '$11,81', '6,455')).toBe('$11,816,455');
    expect(grown('$', '304', ',130.')).toBe('$304,130');
    expect(grown('ORD-', '10', '00545')).toBe('ORD-1000545');
    expect(grown('up 3', '4.', '1% on')).toBe('34.1%');
  });
  it('leaves a clean highlight, and one that ends between words, alone', () => {
    expect(grown('Every ', 'customer', ' who')).toBe('customer');
    expect(grown('(', 'customer', '. Then')).toBe('customer');
    expect(grown('one', ' two ', 'three')).toBe(' two ');
    expect(grown('東京', '都', '庁')).toBe('都');
  });
});

describe('the focus on its way to a model', () => {
  const sent = () => {
    const focus = createReaderFocus();
    focus.send({ type: 'rows', owner: orders, rows: ticks('orders', ['a', 'b']) });
    focus.send({ type: 'text', focus: { ...text('Consumer', { column: 'Segment', row: 'Acme' }), place: { table: 'customers', row: 'acme-1', rowName: 'Acme', column: 'segment' } } });
    return JSON.parse(JSON.stringify(readerFocusForRequest(focus.read())));
  };

  it('survives the trip, and says to look here first rather than only here', () => {
    const lines = readerFocusLines(sanitiseReaderFocus(sent())!).join('\n');
    expect(lines).toContain('where to start, not a limit');
    expect(lines).not.toContain('keep the whole answer on it');
    expect(lines).toContain('"acme-1"');
    expect(lines).toContain('the "Segment" column of the row for "Acme"');
    expect(lines).toContain('Still ticked or open');
  });

  it('keeps known fields only, capped', () => {
    expect(sanitiseReaderFocus({ focus: { kind: 'other' } })).toBeNull();
    expect(sanitiseReaderFocus({ focus: { kind: 'rows', table: 't', ids: [], count: 0 } })).toBeNull();
    const kept = sanitiseReaderFocus({ focus: { kind: 'rows', table: 't', ids: ['a', 'a', 4, 'b\u0000'], count: 1, extra: true } });
    expect(kept).toEqual({ focus: { kind: 'rows', table: 't', label: 't', ids: ['a', 'b'], count: 2, all: false } });
  });
});
