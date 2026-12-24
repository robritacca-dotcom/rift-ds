/** A small shop, the app the tests and stories declare: one feature to start with, and a second to add. Fictional. */
import { defineApp, defineEntity, defineFeature } from '../app/index';

export type Product = { name: string; price: string; stock: number; status: 'active' | 'archived' };

export const products = defineEntity<Product>('products', {
  one: 'product',
  many: 'products',
  name: (product) => product.name,
  fields: { name: 'Name', price: { label: 'Price', format: 'money', currency: 'USD' }, stock: { label: 'Stock', format: 'number' }, status: { label: 'Status', options: { active: 'Active', archived: 'Archived' } } },
  nextId: (ids) => `p-${Math.max(0, ...ids.map((id) => Number(id.slice(2)))) + 1}`,
  sample: [
    { id: 'p-1', values: { name: 'Mug', price: '15.00', stock: 40, status: 'active' } },
    { id: 'p-2', values: { name: 'Poster', price: '30.00', stock: 0, status: 'active' } },
    { id: 'p-3', values: { name: 'Tote', price: '22.00', stock: 12, status: 'archived' } },
  ],
});

const PRODUCT_PARAMS = {
  name: { kind: 'text', label: 'Name', description: 'What it is called.', maxLength: 60 },
  price: { kind: 'amount', label: 'Price', description: 'What it sells for, in USD.', min: '0.01' },
  stock: { kind: 'number', label: 'Stock', description: 'How many there are.', min: 0 },
} as const;

/** All a builder writes for a Products page. */
export const catalogue = defineFeature({
  id: 'products',
  label: 'Products',
  icon: 'inventory_2',
  path: '/products',
  about: 'What the shop sells.',
  records: [products],
  prompts: [{ say: 'Raise the mug to $18', action: 'edit-product', records: ['p-1'], params: { price: '18.00' } }],
  actions: [
    products.action({
      id: 'create-product',
      label: 'Create product',
      description: 'Adds a new product to the shop.',
      done: 'created',
      icon: 'add',
      params: PRODUCT_PARAMS,
      defaults: () => ({ stock: 0 }),
      create: ({ name, price, stock }) => ({ name, price, stock, status: 'active' }),
    }),
    products.action({
      id: 'edit-product',
      label: 'Edit product',
      description: 'Changes a product: its name, price or stock.',
      done: 'updated',
      icon: 'edit',
      params: PRODUCT_PARAMS,
      skip: (product) => (product.status === 'archived' ? 'archived' : null),
      apply: (_product, params) => params,
    }),
  ],
});

type Order = { product: string; quantity: number; status: 'open' | 'shipped' };
const orders = defineEntity<Order>('orders', { one: 'order', many: 'orders', fields: { product: 'Product', quantity: 'Quantity', status: 'Status' }, sample: [{ id: 'o-1', values: { product: 'p-1', quantity: 2, status: 'open' } }] });

/** A second feature, added later: an action across two kinds of record, and one that cannot be undone. */
export const ordering = defineFeature({
  id: 'orders',
  label: 'Orders',
  icon: 'receipt_long',
  path: '/orders',
  records: [orders],
  actions: [
    orders.action({
      id: 'ship-order',
      label: 'Ship order',
      description: 'Marks open orders as shipped and takes what they hold out of stock.',
      done: 'shipped',
      icon: 'local_shipping',
      uses: ['edit-product'],
      skip: (order) => (order.status === 'open' ? null : 'already shipped'),
      apply: () => ({ status: 'shipped' }),
      find: (all) => all.filter((order) => order.values.status === 'open').map((order) => order.id),
      reads: ['products'],
      also: ({ records, all }) =>
        records.flatMap(({ values }) => {
          const product = all<Product>('products').find((row) => row.id === values.product);
          return product ? [{ entity: 'products', id: product.id, set: { stock: product.values.stock - values.quantity } }] : [];
        }),
    }),
    orders.action({ id: 'email-customer', label: 'Email customer', description: 'Emails the customer about their order.', done: 'emailed', icon: 'mail', undo: { irreversible: 'the email has gone.' }, apply: () => ({ status: 'shipped' }) }),
  ],
});

export const shop = defineApp({ name: 'Corner Shop', permissionsPath: '/permissions', features: [catalogue] });
export const biggerShop = defineApp({ name: 'Corner Shop', features: [catalogue, ordering] });
