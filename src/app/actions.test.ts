/**
 * What an action can say of itself beyond its params and what it writes:
 * whose permission it goes by with the values it was given, the lines its
 * card lists, and its own words for what was done.
 */
import { describe, expect, it } from 'vitest';
import { defineApp, defineEntity, defineFeature, type ChangeFact } from './index';
import { appTools, createAppServer, createMemoryStore, createOverlayData, type AppPreview, type NothingToChange } from './server';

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

/* The answers a change is asked for and what it may carry: only what the records allow, and only what the person said. */
describe('what a change may be given', () => {
  type Account = { name: string; kind: 'bank' | 'card' };
  type Storefront = { name: string; service: string; into: string | null };
  type Customer = { name: string; contact: string | null; segment: string | null; terms: string | null };
  const SERVICES = [{ value: 'etsy', label: 'Etsy' }, { value: 'ebay', label: 'eBay' }, { value: 'shopify', label: 'Shopify' }];
  const start = () => {
    const accounts = defineEntity<Account>('accounts', { one: 'account', many: 'accounts', name: (row) => row.name });
    const storefronts = defineEntity<Storefront>('storefronts', { one: 'storefront', many: 'storefronts', name: (row) => row.name });
    const customers = defineEntity<Customer>('customers', { one: 'customer', many: 'customers', name: (row) => row.name, fields: { name: 'Name', contact: 'Contact', segment: 'Segment', terms: 'Terms' } });
    const connect = storefronts.action({
      id: 'add-storefront',
      label: 'Connect a storefront',
      description: 'Connects a storefront.',
      done: 'connected',
      icon: 'storefront',
      impact: 'low',
      reads: ['accounts'],
      params: {
        service: { kind: 'choice', label: 'Storefront', description: 'Which service.', options: SERVICES },
        into: { kind: 'record', entity: 'accounts', label: 'Paid into', description: 'Where its sales are paid.', takes: (values: Record<string, unknown>) => (values.kind === 'card' ? 'is a credit card, and sales are paid into a bank account' : null) },
      },
      /* Only the services not yet connected. */
      offers: ({ all }) => ({ service: SERVICES.map((one) => one.value).filter((value) => !all<Storefront>('storefronts').some((row) => row.values.service === value)) }),
      create: ({ service, into }) => ({ name: SERVICES.find((one) => one.value === service)!.label, service, into }),
    });
    const add = customers.action({
      id: 'add-customer',
      label: 'Add customer',
      description: 'Adds a customer.',
      done: 'added',
      icon: 'person_add',
      impact: 'low',
      params: {
        name: { kind: 'text', label: 'Customer name', description: 'Who they are.', singleLine: true, said: true },
        contact: { kind: 'text', label: 'Contact', description: 'Who to ask for.', singleLine: true, optional: true, said: true },
        segment: { kind: 'choice', label: 'Segment', description: 'What kind of customer.', options: [{ value: 'Retail', label: 'Retail' }], other: { said: true }, optional: true },
        terms: { kind: 'choice', label: 'Terms', description: 'How long they have to pay.', options: [{ value: 'Net 30', label: 'Net 30' }, { value: 'Net 60', label: 'Net 60' }], optional: true },
      },
      create: ({ name, contact, segment, terms }) => ({ name, contact: contact ?? null, segment: segment ?? null, terms: terms ?? null }),
    });
    const app = defineApp({ name: 'Shop', features: [defineFeature({ id: 'money', label: 'Money', records: [accounts, storefronts], actions: [connect] }), defineFeature({ id: 'customers', label: 'Customers', records: [customers], actions: [add] })] });
    const store = createMemoryStore();
    const seed = {
      accounts: [{ id: 'chase', values: { name: 'Chase Checking', kind: 'bank' as const } }, { id: 'brex', values: { name: 'Brex Card', kind: 'card' as const } }],
      storefronts: [{ id: 'ebay', values: { name: 'eBay', service: 'ebay', into: 'chase' } }],
      customers: [],
    };
    const server = createAppServer({ app, data: createOverlayData(app, store, { seed }), store, person: () => ADA });
    const propose = appTools(server, 'assistant').find((tool) => tool.name === 'propose_change')!;
    return { server, propose };
  };
  const optionsOf = (result: Awaited<ReturnType<ReturnType<typeof start>['propose']['run']>>, id: string) => result.questions?.questions.find((question) => question.id === id)?.options.map((option) => option.value);

  it('asks with only the answers the records allow, and refuses one outside them', async () => {
    const { propose } = start();
    const asked = await propose.run({ action: 'add-storefront' }, { person: ADA });
    /* eBay is connected, so it is not offered; the card is no place to be paid, so it is not either. */
    expect(optionsOf(asked, 'service')).toEqual(['etsy', 'shopify']);
    expect(optionsOf(asked, 'into')).toEqual(['chase']);
    const again = await propose.run({ action: 'add-storefront', params: { service: 'ebay', into: 'Chase Checking' } }, { person: ADA });
    expect(again.error).toBe(true);
    expect(again.text).toContain('Storefront can be Etsy, Shopify');
    const card = await propose.run({ action: 'add-storefront', params: { service: 'etsy', into: 'Brex Card' } }, { person: ADA });
    expect(card.text).toContain('Paid into is a credit card');
    expect((await propose.run({ action: 'add-storefront', params: { service: 'etsy', into: 'chase' } }, { person: ADA })).preview?.status).toBe('confirmed');
  });

  it('keeps words of the person’s own only when they said them, and asks for the ones it needs', async () => {
    const { propose } = start();
    /* A name the person never gave is not a name: it is left out, and asked for. */
    const invented = await propose.run({ action: 'add-customer', params: { name: 'Acme Trading Co', terms: 'Net 30' } }, { person: ADA, said: ['add a customer on net 30 terms'] });
    expect(invented.preview).toBeUndefined();
    expect(invented.questions?.questions.map((question) => question.id)).toEqual(['name', 'contact', 'segment']);
    /* What was clear is said back before the rest is asked. */
    expect(invented.questions?.intro).toBe('So far I have Terms Net 30. A few more details. Skip any you don’t have.');

    /* Said, in any case and with a curly apostrophe or a straight one, it stands. A contact and a segment nobody said are left out, and said to be. */
    /* A name alone leaves most of the form blank: the rest is asked once, and nothing is made yet. */
    const partly = await propose.run({ action: 'add-customer', params: { name: "Bob's Burgers" } }, { person: ADA, said: ['Add a customer called bob’s burgers'] });
    expect(partly.preview).toBeUndefined();
    expect(partly.questions?.questions.map((question) => question.id)).not.toContain('name');
    expect(partly.questions?.intro).toMatch(/^So far I have Customer name Bob's Burgers\. /);
    /* Told that is all there is, or once they have answered, it is made as it stands. */
    const said = await propose.run({ action: 'add-customer', complete: true, params: { name: "Bob's Burgers", contact: 'Bob Belcher', segment: 'Restaurants' } }, { person: ADA, said: ['Add a customer called bob’s burgers, just the name'] });
    expect(said.preview?.params).toEqual({ name: "Bob's Burgers" });
    expect(JSON.parse(said.text)).toMatchObject({ made: true, left_out: ['Contact', 'Segment'], not_set: ['Contact', 'Segment', 'Terms'] });
    /* A value that is one of the list is not the person's own words, and needs no saying. */
    const listed = await propose.run({ action: 'add-customer', params: { name: 'Wayne Retail', segment: 'Retail' } }, { person: ADA, said: ['add Wayne Retail'] });
    expect(listed.preview?.params).toEqual({ name: 'Wayne Retail', segment: 'Retail' });
  });

  it('holds an outside agent to none of it: an agent’s own app asks its own person', async () => {
    const { server } = start();
    const tool = appTools(server, 'agent').find((one) => one.name === 'preview_change')!;
    const agent = await server.connect(ADA, 'Helper');
    const made = await tool.run({ action: 'add-customer', params: { name: 'Acme Trading Co' } }, { person: ADA, agent: { id: agent.id, name: 'Helper' }, said: [] });
    expect(made.preview?.params).toEqual({ name: 'Acme Trading Co' });
  });
});
