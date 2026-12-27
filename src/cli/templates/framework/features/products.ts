/**
 * Products: an example feature, and the pattern for yours. This file is all a
 * feature needs. The assistant can find these records and propose these actions,
 * an agent over MCP can too, each action has a row on Permissions, and every
 * change lands in Activity.
 */
import { defineEntity, defineFeature } from 'rift-ds/app';

export type Product = { name: string; price: string; stock: number; status: 'active' | 'archived' };

const records = defineEntity<Product>('products', {
  one: 'product',
  many: 'products',
  name: (product) => product.name,
  /* Where one product is shown, so the assistant can open it by name. */
  page: (id) => `/products/${id}`,
  fields: {
    name: 'Name',
    price: { label: 'Price', format: 'money', currency: 'USD' },
    stock: { label: 'Stock', format: 'number' },
    status: { label: 'Status', options: { active: 'Active', archived: 'Archived' } },
  },
  /* Where a test app starts. A real one reads its own database (server/app.ts) and drops this. */
  sample: [
    { id: 'mug', values: { name: 'Stoneware mug', price: '24.00', stock: 40, status: 'active' } },
    { id: 'poster', values: { name: 'Risograph poster', price: '32.00', stock: 6, status: 'active' } },
    { id: 'tote', values: { name: 'Canvas tote', price: '18.00', stock: 0, status: 'active' } },
    { id: 'pin', values: { name: 'Enamel pin', price: '9.00', stock: 120, status: 'archived' } },
  ],
});

export const products = defineFeature({
  id: 'products',
  label: 'Products',
  icon: 'inventory_2',
  path: '/products',
  about: 'What the shop sells, what it costs and how many are left.',
  records: [records],
  prompts: [
    { say: 'Raise the mug to $28', action: 'edit-product', records: ['mug'], params: { price: '28.00' } },
    { say: 'Add a $12 sticker pack', action: 'create-product', params: { name: 'Sticker pack', price: '12.00', stock: 50 } },
    { say: 'Archive the tote', action: 'archive-product', records: ['tote'] },
  ],
  actions: [
    records.action({
      id: 'create-product',
      label: 'Create product',
      description: 'Adds a new product to the shop.',
      done: 'created',
      icon: 'add_box',
      params: {
        name: { kind: 'text', label: 'Name', description: 'What the product is called.', maxLength: 80 },
        price: { kind: 'amount', label: 'Price', description: 'What it sells for, in USD.', min: '0.01' },
        stock: { kind: 'number', label: 'Stock', description: 'How many there are to sell.', min: 0 },
      },
      defaults: () => ({ stock: 0 }),
      create: ({ name, price, stock }) => ({ name, price, stock, status: 'active' }),
    }),
    records.action({
      id: 'edit-product',
      label: 'Edit product',
      description: 'Changes a product: its name, its price or its stock. Anything left out stays as it is.',
      done: 'updated',
      icon: 'edit',
      params: {
        name: { kind: 'text', label: 'Name', description: 'What the product is called.', maxLength: 80 },
        price: { kind: 'amount', label: 'Price', description: 'What it sells for, in USD.', min: '0.01' },
        stock: { kind: 'number', label: 'Stock', description: 'How many there are to sell.', min: 0 },
      },
      apply: (_product, params) => params,
    }),
    records.action({
      id: 'archive-product',
      label: 'Archive product',
      description: 'Takes a product off sale without deleting it.',
      done: 'archived',
      icon: 'archive',
      destructive: true,
      skip: (product) => (product.status === 'archived' ? 'already archived' : null),
      apply: () => ({ status: 'archived' }),
    }),
  ],
});
