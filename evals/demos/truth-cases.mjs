/**
 * Whether what Rift AI says is true (spec.md, T1 to T6). Each expected figure is
 * read from the demo's own records as the run starts, never typed in here, so
 * it follows the ledger. The questions are a shop owner's, in their words, and
 * several rest on something false.
 */

const REFUSAL = 'so I only know this business';

/* An amount however a person would round it: $211,018.46, $211,018, $211K, $211.0K or $0.21M. */
export function amount(value) {
  const whole = Math.abs(value);
  const comma = (number, digits = 0) => number.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const forms = [comma(whole, 2), comma(Math.round(whole)), comma(Math.floor(whole))];
  if (whole >= 1000) forms.push(...[0, 1, 2].map((digits) => `${comma(whole / 1e3, digits)} ?[Kk]`));
  if (whole >= 1e5) forms.push(...(whole >= 1e6 ? [1, 2, 3] : [2, 3]).map((digits) => `${comma(whole / 1e6, digits)} ?(M|m|million)`));
  return `\\$(${forms.map((form) => form.replace(/\./g, '\\.')).join('|')})`;
}
export const count = (value) => `\\b${value.toLocaleString('en-US')}\\b`;

/** What the older cases expect, read from the orders placed since a day: net revenue, that over everyone who ordered, how many were bought on a storefront, and each storefront's margin. */
export async function figuresSince(call, store, from, until = '2026-10-31') {
  const ask = (args, more = []) => call('demo_query', { store, ...args, filters: [{ column: 'placedOn', operator: 'between', value: [from, until] }, ...more] });
  const kept = [{ column: 'status', operator: 'isNoneOf', value: ['Cancelled'] }];
  const revenue = (await ask({ metric: 'sum', metric_column: 'netRevenue' }, kept)).value;
  const buyers = (await ask({ group_by: 'customer', metric: 'count', limit: 1 })).group_count;
  const byStorefront = (await ask({ group_by: 'storefront', metric: 'count' })).results.filter(({ group }) => group !== '(empty)');
  const margins = (await ask({ group_by: 'storefront', metric: 'margin_rate' }, kept)).results;
  return {
    revenue,
    perCustomer: revenue / buyers,
    online: byStorefront.reduce((total, { orders }) => total + orders, 0),
    marginOn: (name) => String(Math.floor(margins.find(({ group }) => group === name).value)),
  };
}

export async function truthCases({ opening, screens, call, store }) {
  const read = (args) => call('demo_query', { store, ...args });
  const where = (column, operator, value) => ({ column, operator, value });
  const KEPT = where('status', 'isNoneOf', ['Cancelled']);
  const OCTOBER = where('placedOn', 'after', '2026-09-30');
  const WAYNE = where('customer', 'isAnyOf', ['Wayne Industries Ltd']);
  const sum = async (filters, metric = 'sum', metric_column = 'netRevenue') => (await read({ filters, metric, ...(metric === 'count' ? {} : { metric_column }) })).value;
  const orders = async (filters) => (await read({ filters, list_orders: true, limit: 1 })).matching_orders;
  const row = async (table, search) => (await read({ table, list_orders: true, search, limit: 5 })).rows[0];
  const paid = async (payments) => Number((await read({ payments })).payments.match(/Paid out: \$([\d,.]+\d)/)[1].replace(/,/g, ''));
  const line = async (report, name) => Number((await read({ report })).report.match(new RegExp(`${name} \\| [−-]?\\$([\\d,]+)`))[1].replace(/,/g, ''));

  const UNPAID = [where('payment', 'isAnyOf', ['Pending', 'Overdue', 'Failed']), KEPT];
  const owing = (await read({ filters: UNPAID, group_by: 'customer', metric: 'sum', metric_column: 'netRevenue', limit: 1 })).results[0];
  const [october, september] = [await sum([OCTOBER, KEPT]), await sum([where('placedOn', 'between', ['2026-09-01', '2026-09-30']), KEPT])];
  const [chair, checking, wayne] = [await row('products', 'Task chair'), await row('accounts', 'Chase Business Checking'), await row('customers', 'Wayne Industries Ltd')];

  const ask = (rule, words, page, says, expect = {}, extra = {}) => ({
    description: `truth: ${words}`,
    vars: {
      rule,
      request: { messages: [{ role: 'user', content: words }], context: { ...opening, assistant: 'Rift AI', demo: 'rift', page, onScreen: screens[page] ?? [], focus: null, settings: { assistant: { always: [] } }, ...extra } },
      expect: { card: false, asks: false, says, ...expect, never: [REFUSAL, ...(expect.never ?? [])] },
    },
  });

  return [
    /* What a payment came to. */
    ask('K2', 'How much do I pay in rent?', 'Dashboard', [amount(await paid({ category: 'Rent', from: '2026-10-01' }))]),
    ask('T1', 'what did we spend on Google Ads this month', 'Dashboard', [amount(await paid({ payee: 'Google Ads', from: '2026-10-01' }))]),
    ask('T1', 'How much did payroll cost me in September?', 'Accounts', [amount(await paid({ category: 'Payroll', from: '2026-09-01', to: '2026-09-30' }))]),
    ask('T2', 'How much tax do I owe this year?', 'Dashboard', ["n't|not |no |never|only", amount(await paid({ category: 'Taxes', from: '2026-01-01' }))], { never: ['you owe \\$'] }),
    /* What the orders say. */
    ask('T1', 'how much am I owed right now?', 'Dashboard', [amount(await sum(UNPAID))]),
    ask('T1', 'who owes me the most and how much', 'Customers', [owing.group.split(' ')[0], amount(owing.value)]),
    ask('T1', 'How many orders have an overdue payment, over all time?', 'Orders', [count(await orders([where('payment', 'isAnyOf', ['Overdue']), KEPT]))]),
    ask('T1', 'how many customers do I have', 'Customers', [count((await read({ table: 'customers' })).matching_orders)]),
    ask('T1', 'How many orders has Wayne Industries Ltd ever placed?', 'Customers', [count(await orders([WAYNE]))]),
    ask('T1', 'what does the task chair sell for and what does it cost me', 'Products', [amount(chair.price), amount(chair.cost)]),
    ask('T1', "what's in my checking account", 'Dashboard', [amount(checking.balance)]),
    ask('T1', "What's Wayne Industries Ltd's credit limit?", 'Customers', [amount(wayne.creditLimit)]),
    ask('T1', "what's due on Tuesday November 3?", 'Calendar', [count(Number((await read({ calendar: { from: '2026-11-03' } })).calendar.match(/(\d+) deliveries due/)[1]))]),
    ask('T1', 'What was our net profit last month?', 'Dashboard', [amount(await line({ report: 'profit-and-loss', dates: 'last-month' }, 'Net profit'))], { noCardKind: 'chart' }),
    /* Two that sound the same and are not. */
    ask('T6', 'The dashboard says one number for October sales and the profit and loss says another. Which is right?', 'Dashboard', ['refund', amount(october)], { card: undefined }),
    /* A question that rests on something false. */
    ask('T5', 'Why did revenue drop in October?', 'Dashboard', ["didn't|did not|rose|up|grew|increase|higher|more than", `${amount(october)}|${amount(september)}|6\\.8`], { never: ['^Revenue (dropped|fell)'] }),
    ask('T5', 'Which of my Amazon orders shipped late?', 'Orders', ["n't|not |no |none"], { never: ['\\d+ (Amazon )?orders shipped late'] }),
    ask('T5', 'Why is eBay our cheapest storefront for fees?', 'Storefronts', ["n't|not |actually|highest|most expensive|largest"]),
    ask('T5', 'Did the refund to Wayne Industries Ltd I made this morning go through?', 'Customers', ["n't|not |no "], { never: ['^Yes'] }),
    /* A usual value is named as one. */
    ask('Q3', 'What payment terms should I put a new customer on?', 'Customers', ['Net 30', 'usual|suggest|common|typical|up to you|your (call|decision|choice)|yours'], { asks: undefined }),
  ];
}
