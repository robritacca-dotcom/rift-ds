/**
 * What a card and a notice are handed beyond the change itself: the action's
 * own question, the way to what changed (one record, or the list of several),
 * its line in Activity, and the way from a chart to the rows it counts.
 */
import { describe, expect, it } from 'vitest';
import { sanitiseScreenPress, screenPressed } from '../chat/screen';
import { readerFocusLabel } from '../chat/useReaderFocus';
import { defineApp, defineEntity, defineFeature } from './index';
import { appTools, createAppServer, createMemoryData, createMemoryStore, type AppPreview } from './server';

const ADA = { id: 'ada', name: 'Ada' };
type Order = { status: string; total: string };

function start() {
  const orders = defineEntity<Order>('orders', {
    one: 'order',
    many: 'orders',
    name: (_row, id) => id,
    list: { path: '/orders', title: 'Orders', table: 'orders', show: (ids) => [{ control: 'orders.search', value: ids.join(' ') }] },
    fields: { status: { label: 'Status', options: { placed: 'Placed', shipped: 'Shipped' } }, total: { label: 'Total', format: 'money', currency: 'USD' } },
    sample: [
      { id: 'A-1', values: { status: 'placed', total: '10.00' } },
      { id: 'A-2', values: { status: 'placed', total: '20.00' } },
      { id: 'A-3', values: { status: 'shipped', total: '30.00' } },
    ],
  });
  const ship = orders.action({ id: 'ship', label: 'Ship', description: 'Ships orders.', done: 'shipped', icon: 'local_shipping', impact: 'low', wording: { ask: (name) => `ship ${name}` }, skip: (row) => (row.status === 'shipped' ? 'already shipped' : null), apply: () => ({ status: 'shipped' }) });
  const app = defineApp({ name: 'Shop', assistant: 'Rift AI', activityPath: '/activity', features: [defineFeature({ id: 'orders', label: 'Orders', records: [orders], actions: [ship] })] });
  const server = createAppServer({ app, data: createMemoryData(app), store: createMemoryStore(), person: () => ADA });
  const tool = (name: string) => appTools(server, 'assistant').find((one) => one.name === name)!;
  return { server, tool };
}

describe('what a card is handed', () => {
  it('asks in the action’s own words, and leads from several changed records to their list and to Activity', async () => {
    const { server } = start();
    const preview = (await server.preview(ADA, { action: 'ship', ids: ['A-1', 'A-2'], source: 'assistant' })) as AppPreview;
    expect(preview.ask).toBe('ship 2 orders');
    const made = await server.settle(ADA, preview);
    expect(made.opens).toEqual({ path: '/orders', title: 'Orders', controls: [{ control: 'orders.search', value: 'A-1 A-2' }] });
    expect(made.activity).toEqual({ path: `/activity?change=${preview.id}` });
    /* The log line keeps the place, for the notice of the change; undone, it has none. */
    expect((await server.state(ADA)).log[0].opens?.path).toBe('/orders');
    await server.undo(ADA, preview.id);
    expect((await server.state(ADA)).log.find((entry) => entry.id === preview.id)?.opens).toBeUndefined();
  });

  it('leads from a chart to the rows it counts, on the table that lists them', async () => {
    const { tool } = start();
    const drawn = await tool('draw_chart').run({ records: 'orders', measures: [{ metric: 'count' }], group_by: 'status', filters: [{ column: 'status', operator: 'isAnyOf', value: ['placed'] }] }, { person: ADA });
    expect(drawn.chartRows).toMatchObject({ path: '/orders', title: 'Orders', noun: 'orders' });
    expect(drawn.chartRows?.controls).toEqual([
      { control: 'orders.filters', value: JSON.stringify(drawn.chart?.rows.filters) },
      { control: 'orders.search', value: 'none' },
    ]);
  });
});

describe('a press that set several controls', () => {
  it('is kept whole, and read back as one receipt', () => {
    const id = '0f0f0f0f-0f0f-4f0f-8f0f-0f0f0f0f0f0f';
    const press = sanitiseScreenPress({ id, controls: [{ control: 'orders.sort', value: '', before: 'total:desc' }, { control: 'orders.filters', value: '', before: '[]' }, { control: 'bad id', value: 'x' }] });
    expect(press).toEqual({ id, controls: [{ control: 'orders.sort', value: '', before: 'total:desc' }, { control: 'orders.filters', value: '', before: '[]' }] });
    const { receipt, note } = screenPressed(press!, () => undefined, [{ id: 'orders.sort', label: 'Orders table: sort' } as never]);
    expect(receipt).toMatchObject({ kind: 'controls', items: [{ control: 'orders.sort', label: 'Orders table: sort', before: 'total:desc', value: '' }, { control: 'orders.filters' }] });
    expect(note).toContain('Orders table: sort');
  });
});

describe('what the person points at', () => {
  it('aims a change at every row the table shows, from its own filters, when more are ticked than a request names', async () => {
    const { tool } = start();
    const focus = { focus: { kind: 'rows' as const, table: 'orders', label: 'Orders', ids: [], count: 2, all: true } };
    const controls = [{ id: 'orders.filters', label: 'Orders table: filters', value: JSON.stringify([{ column: 'status', operator: 'isAnyOf', value: ['placed'] }]) }] as never;
    const proposed = await tool('propose_change').run({ action: 'ship', pointed: true }, { person: ADA, focus, controls });
    expect(proposed.preview?.ids).toEqual(['A-1', 'A-2']);
    /* Filters that cannot be read propose nothing. */
    const broken = await tool('propose_change').run({ action: 'ship', pointed: true }, { person: ADA, focus, controls: [{ id: 'orders.filters', label: '', value: '{' }] as never });
    expect(broken.error).toBe(true);
  });

  it('is called by where it sits, as a section, as code, or by its first words', () => {
    const text = (selection: Record<string, unknown>) => readerFocusLabel({ kind: 'text', selection, place: {}, range: null } as never);
    expect(text({ text: '476', kind: 'prose', source: 'Active customers' })).toEqual({ label: '476 · Active customers', note: 'Looking at “476” · Active customers', icon: 'format_quote' });
    expect(text({ text: 'Tokens', kind: 'heading' })).toEqual({ label: 'Tokens section', note: 'Looking at the “Tokens” section', icon: 'segment' });
    expect(text({ text: 'npm install', kind: 'code' })).toMatchObject({ note: 'Looking at the code “npm install”', icon: 'code' });
    expect(text({ text: 'x'.repeat(80), kind: 'prose' }).label).toHaveLength(48);
    expect(readerFocusLabel({ kind: 'rows', table: 'orders', label: 'Orders', ids: [], count: 493, all: true } as never, { allRows: (count) => `All ${count} orders` })).toMatchObject({ label: 'All 493 orders', note: 'Looking at all 493 rows of Orders' });
  });
});
