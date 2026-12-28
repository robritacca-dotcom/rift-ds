/**
 * What an action can say of itself beyond its params and what it writes:
 * whose permission it goes by with the values it was given, the lines its
 * card lists, and its own words for what was done.
 */
import { describe, expect, it } from 'vitest';
import { defineApp, defineEntity, defineFeature, type ChangeFact } from './index';
import { createAppServer, createMemoryStore, createOverlayData, type AppPreview, type NothingToChange } from './server';

const ADA = { id: 'ada', name: 'Ada' };
type Product = { name: string; price: string; category: string };
type Order = { status: string; payment: string; total: string; refund: string | null };

function shop() {
  const products = defineEntity<Product>('products', { one: 'product', many: 'products', name: (row) => row.name, fields: { price: { label: 'Price', format: 'money', currency: 'USD' }, category: 'Category' } });
  const orders = defineEntity<Order>('orders', { one: 'order', many: 'orders', name: (_row, id) => id });
  const reprice = products.action({ id: 'adjust-price', label: 'Change prices', description: 'Changes prices by a percentage.', done: 'repriced', icon: 'sell', impact: 'high', params: { percent: { kind: 'number', label: 'Percent', description: 'How much.' } }, apply: (row, params) => ({ price: (Number(row.price) * (1 + Number(params.percent) / 100)).toFixed(2) }) });
  const edit = products.action({
    id: 'edit-product',
    label: 'Edit product',
    description: 'Changes a product.',
    done: 'updated',
    icon: 'edit',
    impact: 'low',
    params: { price: { kind: 'amount', label: 'Price', description: 'Its price.', optional: true }, category: { kind: 'text', label: 'Category', description: 'Its category.', optional: true } },
    /* An edit that sets a price is a price change too; one that does not is not. */
    usesWhen: (params) => (params.price ? ['adjust-price'] : []),
    apply: (_row, params) => ({ ...(params.price ? { price: params.price } : {}), ...(params.category ? { category: params.category } : {}) }),
  });
  const cancel = orders.action({
    id: 'cancel',
    label: 'Cancel orders',
    description: 'Cancels orders, refunding the paid ones.',
    done: 'cancelled',
    icon: 'cancel',
    impact: 'low',
    wording: { done: (name, change) => `${name} cancelled, ${change.changes.filter((one) => one.kind === 'edit' && one.after.refund).length} refunded` },
    facts: ({ records, changes }): ChangeFact[] => {
      const from = new Map<string, number>();
      for (const record of records) from.set(String(record.values.status), (from.get(String(record.values.status)) ?? 0) + 1);
      const refunded = changes.flatMap((one) => (one.kind === 'edit' && one.after.refund ? [Number(one.after.refund)] : []));
      return [
        { label: 'Status', value: `${[...from].map(([status, count]) => `${status} ${count}`).join(' · ')} → Cancelled ${records.length}` },
        ...(refunded.length ? [{ label: 'Refund', value: `$${refunded.reduce((sum, one) => sum + one, 0).toFixed(2)} across ${refunded.length} orders` }] : []),
      ];
    },
    skip: (row) => (row.status === 'Cancelled' ? 'already cancelled' : null),
    apply: (row) => ({ status: 'Cancelled', ...(row.payment === 'Paid' ? { payment: 'Refunded', refund: row.total } : {}) }),
  });
  const app = defineApp({ name: 'Shop', features: [defineFeature({ id: 'products', label: 'Products', records: [products], actions: [reprice, edit] }), defineFeature({ id: 'orders', label: 'Orders', records: [orders], actions: [cancel] })] });
  const store = createMemoryStore();
  const seed = {
    products: [{ id: 'chair', values: { name: 'Task chair', price: '524.00', category: 'Furniture' } }],
    orders: [
      { id: 'ORD-1', values: { status: 'Placed', payment: 'Paid', total: '100.00', refund: null } },
      { id: 'ORD-2', values: { status: 'Placed', payment: 'Unpaid', total: '40.00', refund: null } },
      { id: 'ORD-3', values: { status: 'Picking', payment: 'Paid', total: '60.50', refund: null } },
    ],
  };
  return createAppServer({ app, data: createOverlayData(app, store, { seed }), store, person: () => ADA });
}
const made = (value: AppPreview | NothingToChange): AppPreview => {
  if ('nothing' in value) throw new Error('nothing to change');
  return value;
};

describe('a permission that depends on the values given', () => {
  it('makes an edit that sets no price at once, and holds one that does where price changes wait', async () => {
    const server = shop();
    /* Edit is always allowed, and a change of category is made as soon as it is proposed. */
    const category = made(await server.preview(ADA, { action: 'edit-product', ids: ['chair'], params: { category: 'Office' }, source: 'assistant' }));
    expect(category.step).toEqual({ step: 'apply' });
    /* A price is a price change, which asks first: the same action now waits on its card. */
    const price = made(await server.preview(ADA, { action: 'edit-product', ids: ['chair'], params: { price: '249.00' }, source: 'assistant' }));
    expect(price.step).toEqual({ step: 'confirm' });
    /* Blocking price changes blocks the edit that makes one, and leaves the other edit alone. */
    await server.setPermission(ADA, 'assistant', 'adjust-price', 'blocked');
    expect(made(await server.preview(ADA, { action: 'edit-product', ids: ['chair'], params: { price: '249.00' }, source: 'assistant' })).step).toEqual({ step: 'refuse', by: 'adjust-price' });
    expect(made(await server.preview(ADA, { action: 'edit-product', ids: ['chair'], params: { category: 'Seating' }, source: 'assistant' })).step).toEqual({ step: 'apply' });
  });

  it('lets Always allow on the card cover every action the change went by', async () => {
    const server = shop();
    const price = made(await server.preview(ADA, { action: 'edit-product', ids: ['chair'], params: { price: '249.00' }, source: 'assistant' }));
    await server.answer(ADA, price.id, 'always');
    const next = made(await server.preview(ADA, { action: 'edit-product', ids: ['chair'], params: { price: '199.00' }, source: 'assistant' }));
    expect(next.step).toEqual({ step: 'apply' });
  });
});

describe('an action’s own facts and words', () => {
  it('lists what the action says of a change over many records, and words what was done from the change itself', async () => {
    const server = shop();
    const cancelled = made(await server.preview(ADA, { action: 'cancel', ids: ['ORD-1', 'ORD-2', 'ORD-3'], source: 'page' }));
    expect(cancelled.facts).toEqual([
      { label: 'Status', value: 'Placed 2 · Picking 1 → Cancelled 3' },
      { label: 'Refund', value: '$160.50 across 2 orders' },
    ]);
    expect(cancelled.done).toBe('3 orders cancelled, 2 refunded');
    /* The log's line is the same sentence. */
    await server.confirm(ADA, cancelled.id);
    expect((await server.log(ADA))[0].title).toBe('3 orders cancelled, 2 refunded');
  });

  it('falls back to the fields that moved where an action lists nothing of its own', async () => {
    const server = shop();
    const price = made(await server.preview(ADA, { action: 'adjust-price', ids: ['chair'], params: { percent: 10 }, source: 'page' }));
    expect(price.facts).toEqual([{ label: 'Price', value: '$524.00 → $576.40' }]);
  });
});
