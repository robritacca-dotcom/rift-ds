import { writeFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { defineApp } from './index';
import { appTools, createAppServer, createMemoryStore, createOverlayData } from './server';
import { products } from '../cli/templates/framework/features/products';

it('scaffold edit with nothing said', async () => {
  const app = defineApp({ name: 'T', assistant: 'AI', features: [products] });
  const store = createMemoryStore();
  const server = createAppServer({ app, data: createOverlayData(app, store, { seed: { products: [{ id: 'mug', values: { name: 'Stoneware mug', price: '24.00', stock: 40, status: 'active' } }, { id: 'tote', values: { name: 'Canvas tote', price: '18.00', stock: 0, status: 'active' } }] } }), store, person: () => ({ id: 'p', name: 'P' }) } as never);
  const propose = appTools(server, 'assistant').find((tool) => tool.name === 'propose_change')!;
  const run = (input: Record<string, unknown>, said: string) => (propose as any).run(input, { person: { id: 'p', name: 'P' }, said: [said] });
  const a = await run({ action: 'edit-product', records: ['mug'] }, 'edit the mug');
  
  const b = await run({ action: 'edit-product' }, 'edit a product');
  writeFileSync('/private/tmp/claude-501/s/011017260763/scratchpad/probe.json', JSON.stringify({ a, b }, null, 1));
  expect(1).toBe(1);
});
