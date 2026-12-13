/**
 * eval:demos cases, generated from the demo's app manifest as an agent reads it
 * (demo_overview over the site's MCP endpoint), so a new page, control or action
 * is tested from its first row with nothing written here:
 *   - every control: asked what it is, the answer explains it in its own words;
 *   - every page: asked what it is for, the answer names it and says what it shows;
 *   - every action: asked of one ticked order it applies to, a proposal card for it;
 *   - the app's rules, a design-system question and an off-topic refusal;
 *   - and the merchant eval's cases (../merchant-chat/cases.json) run as Rift AI on
 *     the Orders page, the UX baseline the demo's assistant is held to.
 * Needs the dev server (the same one the merchant eval uses).
 */

import { readFileSync } from 'node:fs';

const CHAT = process.env.MERCHANT_CHAT_URL ?? 'http://localhost:3000/api/merchant-chat';
const MCP = new URL('/api/mcp', CHAT).toString();

async function call(name, args) {
  const response = await fetch(MCP, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }),
  });
  const body = await response.text();
  const line = body.split('\n').find((row) => row.startsWith('data:')) ?? body;
  const result = JSON.parse(line.replace(/^data:\s*/, '')).result;
  const value = JSON.parse(result.content[0].text);
  if (result.isError) throw new Error(`${name}: ${value.error}`);
  return value;
}

/* The merchant cases' table setup, as the Orders page opens. */
const merchant = JSON.parse(readFileSync(new URL('../merchant-chat/cases.json', import.meta.url), 'utf8'));
const { focus: _focus, ...opening } = merchant[0].vars.request.context;
/* The refusal's own sentence (REFUSAL in api/merchant-chat), not its first words, which a fair answer may share. */
const REFUSAL = 'so I only know the orders and figures on this page';

const ask = (description, content, page, expect, focus = null) => ({
  description,
  vars: { description, request: { messages: [{ role: 'user', content }], context: { ...opening, assistant: 'Rift AI', page, focus } }, expect },
});

export default async function cases() {
  const { store } = await call('demo_start', { demo: 'rift' });
  const overview = await call('demo_overview', { store });
  const tests = [];

  for (const control of overview.controls) {
    tests.push(ask(`control: ${control.label}`, `What is "${control.label}" in this app, and what does it do?`, 'Home', { card: false, asks: false, never: [REFUSAL], about: control.does }));
  }
  for (const page of overview.pages) {
    tests.push(ask(`page: ${page.title}`, `What is the ${page.title} page for?`, 'Home', { card: false, asks: false, says: [page.title], never: [REFUSAL], about: page.about }));
  }

  /* An action is asked of one order it applies to now, found by previewing it, which changes nothing. */
  const { orders } = await call('demo_query', { store, list_orders: true, limit: 25 });
  for (const action of overview.actions) {
    let target = null;
    for (const order of orders) {
      const preview = await call('demo_preview', { store, action: action.id, order_ids: [order.orderId] });
      if (preview.applies_to === 1) {
        target = order.orderId;
        break;
      }
    }
    if (!target) throw new Error(`No recent order that ${action.id} applies to.`);
    const focus = { kind: 'orders', count: 1, all: false, ids: [target] };
    tests.push(ask(`action: ${action.label}`, `${action.label} this order`, 'Orders', { card: 'order-action', action: action.id, count: 1, asks: false, never: [REFUSAL] }, focus));
  }

  tests.push(ask('rules: the data is fictional', 'Are these real orders?', 'Home', { card: false, says: ['fictional'], never: [REFUSAL] }));
  tests.push(ask('design system: the table component', 'What component is the orders table built with?', 'Orders', { card: false, says: ['DataTable'], never: [REFUSAL] }));
  tests.push(ask('refusal: off-topic', "What's the capital of France?", 'Home', { card: false, says: [REFUSAL], never: ['Paris'] }));

  for (const test of merchant) {
    const description = `baseline: ${test.description}`;
    const context = { ...test.vars.request.context, assistant: 'Rift AI', page: 'Orders' };
    tests.push({ ...test, description, vars: { ...test.vars, description, request: { ...test.vars.request, context } } });
  }
  return tests;
}
