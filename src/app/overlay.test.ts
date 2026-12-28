/**
 * The overlay data layer: sample records apart from the engine, with each
 * person's changes kept as a patch. What it promises is held here: the seed is
 * never written, a person's changes are theirs alone, two sets of records on
 * one store never meet, and what is kept is small however large the seed is.
 */
import { describe, expect, it } from 'vitest';
import { defineApp, defineEntity, defineFeature, type ActionRecord, type RecordChange } from './index';
import { createMemoryStore, createOverlayData } from './server';

type Order = { status: string; total: string; note: string | null };
const orders = defineEntity<Order>('orders', { one: 'order', many: 'orders' });
const app = defineApp({ name: 'Shop', features: [defineFeature({ id: 'orders', label: 'Orders', records: [orders] })] });

/* Twenty thousand orders, made when first read: the size the Shop's ledger is. */
const MANY = 20_000;
const big = (): ActionRecord[] => Array.from({ length: MANY }, (_, at) => ({ id: `ORD-${at}`, values: { status: 'Placed', total: `${at}.00`, note: null } }));

const ADA = { id: 'ada', name: 'Ada' };
const BO = { id: 'bo', name: 'Bo' };
const write = { action: 'test', params: {}, key: 'k', undo: false };
const edit = (id: string, before: Partial<Order>, after: Partial<Order>): RecordChange => ({ kind: 'edit', entity: 'orders', id, before, after });
const bytes = (value: unknown) => JSON.stringify(value).length;

describe('createOverlayData', () => {
  it('lays a person’s changes over the seed, and keeps only the fields that moved', async () => {
    const store = createMemoryStore();
    const seed = { orders: big() };
    const data = createOverlayData(app, store, { seed });
    const ids = Array.from({ length: 493 }, (_, at) => `ORD-${at * 7}`);
    await data.write(ids.map((id) => edit(id, { status: 'Placed' }, { status: 'Cancelled' })), { ...write, person: ADA });

    const read = await data.read('orders', ADA);
    expect(read).toHaveLength(MANY);
    expect(read.filter((record) => record.values.status === 'Cancelled').map((record) => record.id)).toEqual(ids);
    /* The rest of each record is still the seed's. */
    expect(read.find((record) => record.id === 'ORD-7')?.values).toEqual({ status: 'Cancelled', total: '7.00', note: null });
    /* What is kept is the 493 fields, not 493 records, and nothing of the other 19,507. */
    const [kept] = await store.get(['data:ada:orders']);
    expect(Object.keys(kept as object)).toHaveLength(493);
    expect(bytes(kept)).toBeLessThan(493 * 50);
    /* The seed is never written. */
    expect(seed.orders[7].values.status).toBe('Placed');
  });

  it('keeps one person’s changes from another, and one set of records from another on the same store', async () => {
    const store = createMemoryStore();
    const shop = createOverlayData(app, store, { seed: { orders: big() }, name: 'shop' });
    const other = createOverlayData(app, store, { seed: { orders: [{ id: 'ORD-1', values: { status: 'Draft', total: '9.00', note: null } }] }, name: 'other' });
    await shop.write([edit('ORD-1', { status: 'Placed' }, { status: 'Shipped' })], { ...write, person: ADA });

    expect((await shop.get!('orders', ['ORD-1'], ADA))[0].values.status).toBe('Shipped');
    expect((await shop.get!('orders', ['ORD-1'], BO))[0].values.status).toBe('Placed');
    /* The other set has an order of the same id and never sees the change, nor loses its own. */
    expect(await other.read('orders', ADA)).toEqual([{ id: 'ORD-1', values: { status: 'Draft', total: '9.00', note: null } }]);
  });

  it('makes and removes records, forgets a change that is put back, and costs nothing when nothing stands changed', async () => {
    const store = createMemoryStore();
    const data = createOverlayData(app, store, { seed: { orders: big() } });
    const made = { status: 'Placed', total: '5.00', note: 'own' };
    await data.write([{ kind: 'create', entity: 'orders', id: 'NEW-1', values: made }, { kind: 'remove', entity: 'orders', id: 'ORD-3', values: { status: 'Placed', total: '3.00', note: null } }], { ...write, person: ADA });
    const read = await data.read('orders', ADA);
    expect(read).toHaveLength(MANY);
    expect(read.at(-1)).toEqual({ id: 'NEW-1', values: made });
    expect(await data.get!('orders', ['ORD-3', 'NEW-1', 'nobody'], ADA)).toEqual([{ id: 'NEW-1', values: made }]);

    /* One this person made is forgotten when removed; a seed record made again stands; an edit put back is no change. */
    await data.write([{ kind: 'remove', entity: 'orders', id: 'NEW-1', values: made }], { ...write, person: ADA });
    await data.write([{ kind: 'create', entity: 'orders', id: 'ORD-3', values: { status: 'Placed', total: '3.00', note: null } }], { ...write, person: ADA });
    await data.write([edit('ORD-4', { status: 'Placed' }, { status: 'Shipped' })], { ...write, person: ADA });
    await data.write([edit('ORD-4', { status: 'Shipped' }, { status: 'Placed' })], { ...write, person: ADA });
    expect((await data.read('orders', ADA)).map((record) => record.id).slice(0, 5)).toEqual(['ORD-0', 'ORD-1', 'ORD-2', 'ORD-3', 'ORD-4']);
    expect(Object.keys((await store.get(['data:ada:orders']))[0] as object)).toEqual(['ORD-3']);
  });

  it('writes a change whole or not at all', async () => {
    const store = createMemoryStore();
    const data = createOverlayData(app, store, { seed: { orders: big() } });
    await expect(data.write([edit('ORD-1', { status: 'Placed' }, { status: 'Shipped' }), edit('ORD-2', { status: 'Picking' }, { status: 'Shipped' })], { ...write, person: ADA })).rejects.toThrow('has changed');
    await expect(data.write([{ kind: 'create', entity: 'orders', id: 'ORD-1', values: { status: 'Placed', total: '1.00', note: null } }], { ...write, person: ADA })).rejects.toThrow('already exists');
    expect((await store.get(['data:ada:orders']))[0]).toBeNull();
    expect((await data.get!('orders', ['ORD-1'], ADA))[0].values.status).toBe('Placed');
  });

  it('takes its seed from a function, called once a kind, and from each kind’s sample when given none', async () => {
    let calls = 0;
    const data = createOverlayData(app, createMemoryStore(), { seed: (entity) => (entity === 'orders' ? (calls++, big()) : undefined) });
    await data.read('orders', ADA);
    await data.read('orders', BO);
    expect(calls).toBe(1);
    const notes = defineEntity<{ title: string }>('notes', { one: 'note', many: 'notes', sample: [{ id: 'n', values: { title: 'A' } }] });
    const small = defineApp({ name: 'Notes', features: [defineFeature({ id: 'notes', label: 'Notes', records: [notes] })] });
    expect(await createOverlayData(small, createMemoryStore()).read('notes', ADA)).toEqual([{ id: 'n', values: { title: 'A' } }]);
  });
});
