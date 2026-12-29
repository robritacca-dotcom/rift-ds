/**
 * The app `init app --ai` writes, asked the way a person would ask it. The scaffold's
 * own feature is the fixture, so what a fresh app's assistant asks is held here and
 * not only in the demos, whose actions are declared with more care than a first one.
 */
import { describe, expect, it } from 'vitest';
import { products } from '../cli/templates/framework/features/products';
import { defineApp, defineEntity } from './index';
import { appTools, createAppServer, createMemoryStore, createOverlayData } from './server';

const PERSON = { id: 'ada', name: 'Ada' };

function start() {
  const app = defineApp({ name: 'Shop', features: [products] });
  const store = createMemoryStore();
  const server = createAppServer({ app, data: createOverlayData(app, store), store, person: () => PERSON });
  const propose = appTools(server, 'assistant').find((tool) => tool.name === 'propose_change')!;
  return (input: Record<string, unknown>, said: string) => propose.run(input, { person: PERSON, said: [said] });
}

describe('a freshly scaffolded app', () => {
  it('asks which record, then what should change, then only that', async () => {
    const run = start();
    const which = await run({ action: 'edit-product' }, 'edit a product');
    expect(which.questions?.questions.map((question) => question.id)).toEqual(['record']);

    /* Every input keeps the product's own value when left out, so the whole form is never asked: one question, what to change. */
    const what = await run({ action: 'edit-product', records: ['mug'] }, 'edit the mug');
    expect(what.questions?.questions).toHaveLength(1);
    expect(what.questions?.questions[0]).toMatchObject({ id: 'change', prompt: 'What should change?' });
    expect(what.questions?.questions[0].options.map((option) => option.value)).toEqual(['name', 'price', 'stock']);

    const price = await run({ action: 'edit-product', records: ['mug'], asking: ['price'] }, 'Price');
    expect(price.questions?.questions.map((question) => question.id)).toEqual(['price']);

    const made = await run({ action: 'edit-product', records: ['mug'], params: { price: '28.00' } }, '28');
    expect(made.preview).toBeDefined();
    expect(made.questions).toBeUndefined();
  });

  it('asks a new record for what it has no starting value for, at once', async () => {
    const run = start();
    const asked = await run({ action: 'create-product' }, 'add a product');
    expect(asked.questions?.questions.map((question) => question.id)).toEqual(['name', 'price']);
  });

  it('writes a sample and a new record without the fields the app works out', () => {
    /* `total` is derived, and named so in the entity's type: neither the sample nor `create` is asked for it. */
    const lines = defineEntity<{ name: string; quantity: number; price: string; total: string }, 'total'>('lines', {
      one: 'line',
      many: 'lines',
      sample: [{ id: 'a', values: { name: 'Mug', quantity: 2, price: '4.00' } }],
      derive: { fields: ['total'], from: (records) => Object.fromEntries(records.map((record) => [record.id, { total: (record.values.quantity * Number(record.values.price)).toFixed(2) }])) },
    });
    const add = lines.action({
      id: 'add-line',
      label: 'Add line',
      description: 'Adds a line.',
      done: 'added',
      icon: 'add',
      params: { name: { kind: 'text', label: 'Name', description: 'What it is.' } },
      create: ({ name }) => ({ name, quantity: 1, price: '1.00' }),
    });
    expect(add.creates).toBe(true);
    expect(lines.sample[0].values).not.toHaveProperty('total');
  });
});
