/**
 * The merchant sales template's and the labs bench's table: a seeded order ledger, the same rows on the server and in
 * the browser, so what the route counts is what the table shows. No JSX, so
 * the API route can import it. The numbers lean on each other on purpose
 * (carriers differ in lateness, categories in margin and returns), so a
 * question asked of the data has a real answer to find. Orders arrive at a
 * steady growth, so no one month dwarfs the year the merchant sales charts draw.
 */

import type { DataTableColumn, DataTableOption, DataTableRow } from 'rift-ds/components/DataTable/DataTable';

type StatusRole = NonNullable<DataTableOption['status']>;

export const ROW_COUNT = 20_000;
/** The ledger's "today": dates are generated back from here, and the model is told it. */
export const LEDGER_TODAY = '2026-10-30';

export const REGIONS: Record<string, string[]> = {
  'North America': ['United States', 'Canada', 'Mexico'],
  Europe: ['Germany', 'France', 'United Kingdom', 'Spain', 'Italy', 'Netherlands', 'Sweden', 'Poland'],
  'Asia Pacific': ['Japan', 'Australia', 'Singapore', 'India', 'South Korea', 'Indonesia'],
  'Latin America': ['Brazil', 'Argentina', 'Chile', 'Colombia'],
  'Middle East & Africa': ['United Arab Emirates', 'South Africa', 'Saudi Arabia', 'Nigeria'],
};
const WAREHOUSES = ['Reno', 'Memphis', 'Rotterdam', 'Leipzig', 'Singapore', 'Osaka', 'Sao Paulo', 'Dubai'];
/** Each carrier's chance of a late delivery and its usual days in transit. */
const CARRIERS: Record<string, { late: number; transit: number }> = {
  Northline: { late: 0.06, transit: 3 },
  'Blue Parcel': { late: 0.11, transit: 4 },
  Swiftway: { late: 0.09, transit: 2 },
  Meridian: { late: 0.27, transit: 6 },
  Harbourlink: { late: 0.17, transit: 8 },
  'Atlas Freight': { late: 0.21, transit: 7 },
};
const SERVICES = ['Economy', 'Standard', 'Express', 'Overnight', 'Freight'];
const CHANNELS = ['Web', 'Mobile app', 'Marketplace', 'Field sales', 'Partner', 'Phone'];
/** Where an online order was bought: the business's own website, or a shop it keeps on another site. */
export const STOREFRONTS = ['Website', 'Shopify', 'TikTok Shop', 'Instagram', 'eBay'] as const;
/*
 * What sells where, by product category and online channel, as each storefront's share: work gear and
 * software through the business's own site, clothing and snacks through the social shops, equipment on
 * eBay. A storefront goes with the channel the order already has, and phone, partner and field orders have none.
 */
type Shares = Partial<Record<(typeof STOREFRONTS)[number], number>>;
const STOREFRONT_MIX: Record<string, { Web: Shares; 'Mobile app': Shares; Marketplace: Shares }> = {
  Electronics: { Web: { Website: 60, Shopify: 40 }, 'Mobile app': { 'TikTok Shop': 45, Instagram: 25, Website: 30 }, Marketplace: { eBay: 75, 'TikTok Shop': 15, Shopify: 10 } },
  Furniture: { Web: { Website: 70, Shopify: 30 }, 'Mobile app': { Instagram: 55, 'TikTok Shop': 15, Website: 30 }, Marketplace: { eBay: 70, Shopify: 30 } },
  Apparel: { Web: { Website: 35, Shopify: 65 }, 'Mobile app': { 'TikTok Shop': 50, Instagram: 45, Website: 5 }, Marketplace: { eBay: 45, 'TikTok Shop': 35, Shopify: 20 } },
  'Office supplies': { Web: { Website: 50, Shopify: 50 }, 'Mobile app': { 'TikTok Shop': 35, Instagram: 25, Website: 40 }, Marketplace: { eBay: 65, Shopify: 35 } },
  Software: { Web: { Website: 85, Shopify: 15 }, 'Mobile app': { Website: 100 }, Marketplace: { Shopify: 100 } },
  Industrial: { Web: { Website: 90, Shopify: 10 }, 'Mobile app': { Website: 100 }, Marketplace: { eBay: 100 } },
  Grocery: { Web: { Website: 40, Shopify: 60 }, 'Mobile app': { 'TikTok Shop': 60, Instagram: 30, Website: 10 }, Marketplace: { 'TikTok Shop': 60, Shopify: 40 } },
};
/* Nobody buys a pallet order in a video feed: past this, the social shops are out. */
const SOCIAL_LIMIT = 15_000;
/* Read off the order's own number rather than the seeded draws, so every other value in the ledger stays as it was. */
function storefrontOf(channel: string, category: string, net: number, index: number): string {
  const shares = STOREFRONT_MIX[category][channel as 'Web'];
  if (!shares) return '';
  const mix = Object.entries(shares).filter(([name]) => net <= SOCIAL_LIMIT || (name !== 'TikTok Shop' && name !== 'Instagram'));
  if (!mix.length) return 'Website';
  let at = ((Math.imul(index + 1, 2654435761) >>> 0) / 4294967296) * mix.reduce((all, [, share]) => all + share, 0);
  return (mix.find(([, share]) => (at -= share) < 0) ?? mix[0])[0];
}
export const SEGMENTS = ['Enterprise', 'Mid-market', 'Small business', 'Consumer', 'Public sector'];
/** Each category's margin, return rate, price level and products. */
export const CATEGORIES: Record<string, { margin: number; returns: number; price: number; products: string[] }> = {
  Electronics: { margin: 0.18, returns: 0.14, price: 420, products: ['Noise-cancelling headset', '4K monitor', 'Docking station', 'Portable SSD', 'Webcam'] },
  Furniture: { margin: 0.31, returns: 0.08, price: 610, products: ['Standing desk', 'Task chair', 'Filing cabinet', 'Conference table', 'Monitor arm'] },
  Apparel: { margin: 0.46, returns: 0.22, price: 75, products: ['Softshell jacket', 'Work boots', 'Merino base layer', 'Hi-vis vest'] },
  'Office supplies': { margin: 0.38, returns: 0.03, price: 34, products: ['Copy paper case', 'Label printer tape', 'Whiteboard kit', 'Archive boxes'] },
  Software: { margin: 0.74, returns: 0.01, price: 890, products: ['Analytics seat', 'Backup licence', 'Security suite', 'Design licence'] },
  Industrial: { margin: 0.24, returns: 0.05, price: 1250, products: ['Pallet racking', 'Air compressor', 'Forklift battery', 'Safety cabinet'] },
  Grocery: { margin: 0.12, returns: 0.02, price: 48, products: ['Coffee pallet', 'Snack assortment', 'Bottled water case', 'Tea selection'] },
};
const cents = (value: number) => Math.round(value * 100) / 100;
/** A list price against its category's: to the dollar, a cent short of it under a hundred, as a shop would. */
export const priceAt = (category: string, at: number) => {
  const price = CATEGORIES[category].price * at;
  return cents(price < 100 ? Math.round(price) - 0.01 : Math.round(price / 5) * 5 - 1);
};
/* Each product's price against its category's. */
const PRICED_AT: Readonly<Record<string, number>> = {
  'Noise-cancelling headset': 0.72,
  '4K monitor': 1.31,
  'Docking station': 0.62,
  'Portable SSD': 0.66,
  'Webcam': 0.61,
  'Standing desk': 1.32,
  'Task chair': 0.86,
  'Filing cabinet': 0.63,
  'Conference table': 1.46,
  'Monitor arm': 0.61,
  'Softshell jacket': 1.38,
  'Work boots': 1.46,
  'Merino base layer': 0.92,
  'Hi-vis vest': 0.61,
  'Copy paper case': 1.41,
  'Label printer tape': 0.82,
  'Whiteboard kit': 0.97,
  'Archive boxes': 1.09,
  'Analytics seat': 1.05,
  'Backup licence': 0.65,
  'Security suite': 1.35,
  'Design licence': 0.83,
  'Pallet racking': 0.88,
  'Air compressor': 1.36,
  'Forklift battery': 1.48,
  'Safety cabinet': 0.74,
  'Coffee pallet': 1.47,
  'Snack assortment': 0.94,
  'Bottled water case': 0.63,
  'Tea selection': 0.81,
};
/** What each product sells for now: every order since its last price rise was charged this, before its discount. */
export const LIST_PRICES: Readonly<Record<string, number>> = Object.fromEntries(Object.entries(CATEGORIES).flatMap(([category, { products }]) => products.map((name) => [name, priceAt(category, PRICED_AT[name])])));
/** The one rise each category's prices had in the year, by how much and the day: orders before it paid the old price, and the Activity log has it on that day. */
export const PRICE_RISES: Readonly<Record<string, { percent: number; on: string }>> = {
  Electronics: { percent: 4, on: '2026-03-10' },
  Furniture: { percent: 5, on: '2026-05-19' },
  Apparel: { percent: 3, on: '2026-08-25' },
  'Office supplies': { percent: 8, on: '2026-02-04' },
  Software: { percent: 6, on: '2026-07-01' },
  Industrial: { percent: 2, on: '2026-04-14' },
  Grocery: { percent: 10, on: '2026-06-09' },
};
/** What a product cost to buy on a day. */
export const priceOn = (product: string, category: string, day: string) => (day < PRICE_RISES[category].on ? cents(LIST_PRICES[product] / (1 + PRICE_RISES[category].percent / 100)) : LIST_PRICES[product]);

export const PAYMENT_TERMS = ['Due on receipt', 'Net 15', 'Net 30', 'Net 45', 'Net 60'] as const;
export const CREDIT_BY_SEGMENT: Readonly<Record<string, number>> = { Enterprise: 250_000, 'Mid-market': 80_000, 'Small business': 20_000, Consumer: 2_000, 'Public sector': 150_000 };
/* A steady number from a name. */
const hashOf = (text: string) => {
  let hash = 2166136261;
  for (let at = 0; at < text.length; at += 1) hash = Math.imul(hash ^ text.charCodeAt(at), 16777619);
  return hash >>> 0;
};
/** How long a customer has to pay and the most it may owe, steady from its name. */
export function creditOf(name: string, segment: string) {
  const hash = hashOf(name);
  return { terms: segment === 'Consumer' ? PAYMENT_TERMS[0] : PAYMENT_TERMS[1 + (hash % 4)], creditLimit: CREDIT_BY_SEGMENT[segment] * (1 + (hash % 3) / 2) };
}
/** The days terms give a customer to pay. */
export const termDays = (terms: unknown) => Number(/^Net (\d+)$/i.exec(String(terms))?.[1] ?? 0);

export const PEOPLE = ['Ada Okafor', 'Ben Larsen', 'Chloe Tan', 'Diego Ramos', 'Elif Kaya', 'Farah Aziz', 'Grace Lin', 'Hugo Martin', 'Ines Costa', 'Jonas Weber', 'Kira Sato', 'Liam Byrne', 'Maya Patel', 'Noor Haddad', 'Owen Reid', 'Priya Nair', 'Quinn Ellis', 'Rosa Vidal', 'Sam Choi', 'Tara Novak'];
const CUSTOMER_A = ['Acme', 'Northwind', 'Globex', 'Initech', 'Umbrella', 'Stark', 'Wayne', 'Hooli', 'Vandelay', 'Soylent', 'Tyrell', 'Cyberdyne', 'Massive', 'Pied Piper', 'Wonka', 'Oscorp', 'Sterling', 'Dunder', 'Aperture', 'Gringotts', 'Monarch', 'Zenith', 'Bluth', 'Paper Street', 'Halcyon'];
const CUSTOMER_B = ['Industries', 'Logistics', 'Retail', 'Holdings', 'Group', 'Labs', 'Supply', 'Partners', 'Systems', 'Foods', 'Energy', 'Health'];
const PROMOS = ['SPRING10', 'BULK15', 'LOYAL5', 'WELCOME20', 'CLEARANCE30', 'PARTNER12'];
const TAGS = ['gift', 'fragile', 'hazmat', 'bulk', 'priority-client', 'renewal', 'cross-border', 'backorder', 'white-glove', 'first-order'];

const ORDER_STATUSES = [
  { value: 'Placed', status: 'neutral' },
  { value: 'Picking', status: 'info' },
  { value: 'Shipped', status: 'info' },
  { value: 'Delivered', status: 'positive' },
  { value: 'Delayed', status: 'warning' },
  { value: 'Returned', status: 'warning' },
  { value: 'Cancelled', status: 'error' },
] as const;
const PAYMENT_STATUSES = [
  { value: 'Paid', status: 'positive' },
  { value: 'Pending', status: 'info' },
  { value: 'Overdue', status: 'warning' },
  { value: 'Refunded', status: 'neutral' },
  { value: 'Failed', status: 'error' },
] as const;
const RISK_LEVELS = [
  { value: 'Low', status: 'positive' },
  { value: 'Medium', status: 'warning' },
  { value: 'High', status: 'error' },
] as const;

const asOptions = (values: readonly string[]) => values.map((value) => ({ value, label: value }));
const withLabels = (values: readonly { value: string; status: StatusRole }[]) =>
  values.map((option) => ({ ...option, label: option.value }));

export const LEDGER_COLUMNS = [
  { key: 'orderId', header: 'Order', type: 'text', rowHeader: true, sortable: true, width: '130px', pin: 'start' },
  { key: 'placedOn', header: 'Placed', type: 'date', sortable: true, width: '130px' },
  { key: 'customer', header: 'Customer', sortable: true, groupable: true, width: '220px' },
  { key: 'segment', header: 'Segment', sortable: true, groupable: true, width: '150px', options: asOptions(SEGMENTS) },
  { key: 'status', header: 'Status', type: 'status', sortable: true, groupable: true, width: '130px', options: withLabels(ORDER_STATUSES) },
  { key: 'payment', header: 'Payment', type: 'status', sortable: true, groupable: true, width: '130px', options: withLabels(PAYMENT_STATUSES) },
  { key: 'risk', header: 'Risk', type: 'status', sortable: true, groupable: true, width: '110px', options: withLabels(RISK_LEVELS) },
  { key: 'region', header: 'Region', sortable: true, groupable: true, width: '180px', options: asOptions(Object.keys(REGIONS)) },
  { key: 'country', header: 'Country', sortable: true, groupable: true, width: '170px', options: asOptions(Object.values(REGIONS).flat()) },
  { key: 'category', header: 'Category', sortable: true, groupable: true, width: '150px', options: asOptions(Object.keys(CATEGORIES)) },
  { key: 'product', header: 'Product', sortable: true, groupable: true, width: '210px' },
  { key: 'carrier', header: 'Carrier', sortable: true, groupable: true, width: '140px', options: asOptions(Object.keys(CARRIERS)) },
  { key: 'netRevenue', header: 'Net revenue', type: 'currency', sortable: true, width: '180px', aggregate: 'sum', format: { fractionDigits: 0 } },
  { key: 'marginPct', header: 'Margin %', type: 'number', sortable: true, width: '110px', aggregate: 'avg', format: { fractionDigits: 1 } },
  { key: 'daysLate', header: 'Days late', type: 'number', sortable: true, width: '110px', aggregate: 'avg', format: { fractionDigits: 1 } },
  { key: 'accountOwner', header: 'Account owner', type: 'person', sortable: true, groupable: true, width: '180px', options: asOptions(PEOPLE), defaultHidden: true },
  { key: 'salesRep', header: 'Sales rep', type: 'person', sortable: true, groupable: true, width: '180px', options: asOptions(PEOPLE), defaultHidden: true },
  { key: 'promisedOn', header: 'Promised', type: 'date', sortable: true, width: '130px', defaultHidden: true },
  { key: 'shippedOn', header: 'Shipped', type: 'date', sortable: true, width: '130px', defaultHidden: true },
  { key: 'deliveredOn', header: 'Delivered', type: 'date', sortable: true, width: '130px', defaultHidden: true },
  { key: 'city', header: 'Ship-to code', type: 'text', sortable: true, width: '120px', defaultHidden: true },
  { key: 'warehouse', header: 'Warehouse', sortable: true, groupable: true, width: '130px', options: asOptions(WAREHOUSES), defaultHidden: true },
  { key: 'service', header: 'Service', sortable: true, groupable: true, width: '120px', options: asOptions(SERVICES), defaultHidden: true },
  { key: 'channel', header: 'Channel', sortable: true, groupable: true, width: '130px', options: asOptions(CHANNELS), defaultHidden: true },
  { key: 'storefront', header: 'Storefront', sortable: true, groupable: true, width: '140px', options: asOptions(STOREFRONTS), defaultHidden: true },
  { key: 'sku', header: 'SKU', type: 'text', sortable: true, width: '130px', defaultHidden: true },
  { key: 'units', header: 'Units', type: 'number', sortable: true, width: '90px', aggregate: 'sum', format: { fractionDigits: 0 }, defaultHidden: true },
  { key: 'unitPrice', header: 'Unit price', type: 'currency', sortable: true, width: '110px', aggregate: 'avg', format: { fractionDigits: 2 }, defaultHidden: true },
  { key: 'discountPct', header: 'Discount %', type: 'number', sortable: true, width: '110px', aggregate: 'avg', defaultHidden: true },
  { key: 'grossRevenue', header: 'Gross revenue', type: 'currency', sortable: true, width: '130px', aggregate: 'sum', format: { fractionDigits: 0 }, defaultHidden: true },
  { key: 'cost', header: 'Cost', type: 'currency', sortable: true, width: '110px', aggregate: 'sum', format: { fractionDigits: 0 }, defaultHidden: true },
  { key: 'margin', header: 'Margin', type: 'currency', sortable: true, width: '110px', aggregate: 'sum', format: { fractionDigits: 0 }, defaultHidden: true },
  { key: 'tax', header: 'Tax', type: 'currency', sortable: true, width: '100px', aggregate: 'sum', format: { fractionDigits: 0 }, defaultHidden: true },
  { key: 'shippingCost', header: 'Shipping cost', type: 'currency', sortable: true, width: '130px', aggregate: 'sum', format: { fractionDigits: 0 }, defaultHidden: true },
  { key: 'refund', header: 'Refund', type: 'currency', sortable: true, width: '100px', aggregate: 'sum', format: { fractionDigits: 0 }, defaultHidden: true },
  { key: 'fulfilment', header: 'Fulfilment', type: 'progress', sortable: true, width: '130px', aggregate: 'avg', defaultHidden: true },
  { key: 'onTime', header: 'On time', type: 'checkbox', sortable: true, width: '90px', defaultHidden: true },
  { key: 'returned', header: 'Returned', type: 'checkbox', sortable: true, width: '100px', defaultHidden: true },
  { key: 'expedited', header: 'Expedited', type: 'checkbox', sortable: true, width: '100px', defaultHidden: true },
  { key: 'tags', header: 'Tags', type: 'tags', width: '200px', options: asOptions(TAGS), defaultHidden: true },
  { key: 'promo', header: 'Promo', sortable: true, groupable: true, width: '130px', options: asOptions(PROMOS), defaultHidden: true },
  { key: 'daysToShip', header: 'Days to ship', type: 'number', sortable: true, width: '120px', aggregate: 'avg', format: { fractionDigits: 1 }, defaultHidden: true },
  { key: 'transitDays', header: 'Transit days', type: 'number', sortable: true, width: '120px', aggregate: 'avg', format: { fractionDigits: 1 }, defaultHidden: true },
  { key: 'weightKg', header: 'Weight (kg)', type: 'number', sortable: true, width: '110px', aggregate: 'sum', format: { fractionDigits: 0 }, defaultHidden: true },
  { key: 'nps', header: 'NPS', type: 'number', sortable: true, width: '80px', aggregate: 'avg', format: { fractionDigits: 1 }, defaultHidden: true },
  { key: 'tickets', header: 'Tickets', type: 'number', sortable: true, width: '90px', aggregate: 'sum', format: { fractionDigits: 0 }, defaultHidden: true },
  { key: 'fraudScore', header: 'Fraud score', type: 'number', sortable: true, width: '110px', aggregate: 'avg', format: { fractionDigits: 1 }, defaultHidden: true },
  { key: 'tracking', header: 'Tracking', type: 'link', width: '240px', defaultHidden: true },
] as const satisfies readonly DataTableColumn[];

/**
 * The rules a chart of the ledger keeps, the page's own: its money leaves out
 * cancelled orders, as the figures on the page do, and a funnel of its status
 * runs through these stages, a delayed order having shipped and a returned one
 * having been delivered. (lib/demos/engine/chart.ts reads them.)
 */
export const LEDGER_CHART = {
  leaveOut: { measures: ['netRevenue', 'grossRevenue', 'margin', 'marginPct', 'margin_rate', 'cost', 'refund'], column: 'status', values: ['Cancelled'], note: 'Cancelled orders left out', included: 'Cancelled orders are counted too' },
  /* Bought on no storefront: by phone, through a partner or in the field. */
  blanks: { storefront: 'Direct sales' },
  rates: { of: 'onTime', column: 'status', values: ['Delivered', 'Returned'], note: 'Finished orders only' },
  stages: { column: 'status', order: ['Placed', 'Picking', 'Shipped', 'Delivered'], reached: { Delayed: 'Shipped', Returned: 'Delivered' } },
} as const;

export const COLUMN_KEYS = LEDGER_COLUMNS.map((col) => col.key) as string[];

/* mulberry32: small, fast, and the same on the server and in the browser. */
const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const MS_PER_DAY = 86_400_000;
const TODAY_MS = Date.parse(`${LEDGER_TODAY}T00:00:00Z`);
/* Order dates run back DAYS from today, to the first of November two years before, so the year the charts compare against is a whole one, thinning by GROWTH a month the further back they go (a truncated exponential). */
const DAYS = 729;
const GROWTH = 0.045;
const AGE_DECAY = Math.log(1 + GROWTH) / 30;
const AGE_SPREAD = 1 - Math.exp(-AGE_DECAY * DAYS);
/* How old an unpaid order is, in days, before some are settled, and how fast the rest are after that. */
const UNPAID_FROM = 30;
const UNPAID_DECAY = 35;
const isoDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);

function makeRows(): DataTableRow[] {
  const random = seeded(20261030);
  const pick = <T,>(list: readonly T[]) => list[Math.floor(random() * list.length)];

  // A long tail of customers, some far larger than the rest, as real ledgers have.
  const drawn = Array.from({ length: 2_400 }, (_, index) => ({
    name: `${pick(CUSTOMER_A)} ${pick(CUSTOMER_B)} ${index % 7 === 0 ? 'International' : index % 5 === 0 ? 'Co' : 'Ltd'}`,
    segment: pick(SEGMENTS),
    owner: pick(PEOPLE),
    region: pick(Object.keys(REGIONS)),
  }));
  /* A name drawn twice is the same customer: one segment, region and account owner, its first. */
  const byName = new Map<string, (typeof drawn)[number]>();
  for (const customer of drawn) if (!byName.has(customer.name)) byName.set(customer.name, customer);
  const customers = drawn.map((customer) => byName.get(customer.name)!);
  const categoryNames = Object.keys(CATEGORIES);
  const carrierNames = Object.keys(CARRIERS);

  const rows: DataTableRow[] = new Array(ROW_COUNT);
  for (let index = 0; index < ROW_COUNT; index += 1) {
    const customer = customers[Math.floor(Math.pow(random(), 2.2) * customers.length)];
    const country = pick(REGIONS[customer.region]);
    const categoryName = pick(categoryNames);
    const category = CATEGORIES[categoryName];
    const product = pick(category.products);
    const carrierName = pick(carrierNames);
    const carrier = CARRIERS[carrierName];
    const service = pick(SERVICES);

    /* Steady growth: each month takes about GROWTH more orders than the one before, so no month dwarfs its neighbours. */
    const age = Math.floor(-Math.log(1 - random() * AGE_SPREAD) / AGE_DECAY);
    const placed = TODAY_MS - age * MS_PER_DAY;
    const daysToShip = Math.round(random() * 4 * 10) / 10;
    const transit = Math.max(1, Math.round(carrier.transit + (random() - 0.4) * 4));
    const promised = placed + (daysToShip + carrier.transit + 2) * MS_PER_DAY;
    const isLate = random() < carrier.late;
    /* On time is any day up to the promise, by how long the carrier took. */
    const delivered = isLate ? promised + Math.ceil(random() * 14) * MS_PER_DAY : Math.min(promised, placed + (daysToShip + transit) * MS_PER_DAY);

    /* How much was bought, as money first: the units are what that comes to at the price of the day. */
    const spend = (1 + Math.floor(Math.pow(random(), 3) * 200)) * category.price * (0.6 + random() * 0.9);
    const unitPrice = priceOn(product, categoryName, isoDay(placed));
    const units = Math.max(1, Math.round(spend / unitPrice));
    const promo = random() < 0.28 ? pick(PROMOS) : '';
    const discountPct = promo ? Number(promo.match(/\d+/)![0]) : random() < 0.2 ? Math.floor(random() * 10) : 0;
    const gross = cents(units * unitPrice);
    const net = cents(gross * (1 - discountPct / 100));
    const cost = cents(gross * (1 - category.margin) * (0.98 + random() * 0.04));
    const margin = cents(net - cost);
    const returned = random() < category.returns;

    // Recent orders are still moving; the rest have finished, one way or the other, once their delivery day has come.
    let status: string;
    if (random() < 0.025) status = 'Cancelled';
    else if (age < 2) status = 'Placed';
    else if (age < 4) status = 'Picking';
    else if (delivered > TODAY_MS) status = promised < TODAY_MS ? 'Delayed' : 'Shipped';
    else status = returned ? 'Returned' : 'Delivered';
    const finished = status === 'Delivered' || status === 'Returned';
    const moving = finished || status === 'Shipped' || status === 'Delayed';
    /* Late as of today: a finished order by when it came, an open one by how far past its promise it is. */
    const daysLate = finished && isLate ? Math.round((delivered - promised) / MS_PER_DAY) : status === 'Delayed' ? Math.ceil((TODAY_MS - promised) / MS_PER_DAY) : 0;
    const late = daysLate > 0;

    const payRoll = random();
    /* Most of what is unpaid is recent: an older order has had time to be settled, so few are still owed. */
    const settled = age > UNPAID_FROM && ((index * 2_654_435_761) % 1_000) / 1_000 >= Math.exp((UNPAID_FROM - age) / UNPAID_DECAY);
    /* What is owed is settled below, once every order is known. */
    const payment =
      status === 'Returned' || status === 'Cancelled'
        ? 'Refunded'
        : settled ? 'Paid' : payRoll < 0.8 ? 'Paid' : payRoll < 0.92 ? 'Pending' : payRoll < 0.98 ? 'Overdue' : 'Failed';
    const fraudScore = Math.round(Math.pow(random(), 4) * 1000) / 10;

    const tags: string[] = [];
    if (random() < 0.3) tags.push(pick(TAGS));
    if (random() < 0.08) {
      const extra = pick(TAGS);
      if (!tags.includes(extra)) tags.push(extra);
    }

    const orderId = `ORD-${String(1_000_000 + index)}`;
    rows[index] = {
      id: orderId,
      values: {
        orderId,
        placedOn: isoDay(placed),
        customer: customer.name,
        segment: customer.segment,
        status,
        payment,
        risk: '',
        region: customer.region,
        country,
        category: categoryName,
        product,
        carrier: carrierName,
        netRevenue: net,
        marginPct: net > 0 ? Math.round((margin / net) * 1000) / 10 : 0,
        daysLate,
        accountOwner: customer.owner,
        salesRep: pick(PEOPLE),
        promisedOn: isoDay(promised),
        shippedOn: moving ? isoDay(placed + daysToShip * MS_PER_DAY) : '',
        deliveredOn: finished ? isoDay(delivered) : '',
        city: `${country.slice(0, 2).toUpperCase()}-${100 + Math.floor(random() * 900)}`,
        warehouse: pick(WAREHOUSES),
        service,
        channel: pick(CHANNELS),
        /* The draw is spent whatever the code is, so every order after this one keeps its own. */
        sku: `${categoryName.slice(0, 3).toUpperCase()}-${1000 + (hashOf(product) % 9000) + 0 * random()}`,
        units,
        unitPrice,
        discountPct,
        grossRevenue: gross,
        cost,
        margin,
        tax: cents(net * 0.08),
        shippingCost: cents(4 + units * (service === 'Overnight' ? 2.4 : service === 'Express' ? 1.5 : 0.7)),
        refund: 0,
        fulfilment: status === 'Placed' ? 5 : status === 'Picking' ? 30 : status === 'Cancelled' ? 0 : finished ? 100 : 70,
        onTime: moving && !late,
        returned: status === 'Returned',
        expedited: service === 'Express' || service === 'Overnight',
        tags,
        promo,
        /* Nothing is timed, tracked or rated before it happens. */
        daysToShip: moving ? daysToShip : null,
        transitDays: finished ? Math.round((Date.parse(isoDay(delivered)) - Date.parse(isoDay(placed + daysToShip * MS_PER_DAY))) / MS_PER_DAY) : null,
        weightKg: cents(units * (0.4 + random() * 6)),
        nps: ((score) => (finished ? score : null))(Math.max(0, Math.min(10, Math.round(8.5 - daysLate * 0.45 + (random() - 0.5) * 4)))),
        tickets: late || returned ? Math.floor(random() * 5) : random() < 0.05 ? 1 : 0,
        fraudScore,
        tracking: moving ? `https://track.example.com/${orderId}` : '',
      },
    };
    rows[index].values.storefront = storefrontOf(String(rows[index].values.channel), categoryName, net, index);
  }
  /* Numbered in the order they were placed, as a shop's orders are. */
  rows.sort((a, b) => String(a.values.placedOn).localeCompare(String(b.values.placedOn)));
  rows.forEach((row, index) => {
    const orderId = `ORD-${1_000_000 + index}`;
    row.id = orderId;
    row.values.orderId = orderId;
    if (row.values.tracking) row.values.tracking = `https://track.example.com/${orderId}`;
  });
  /* A storefront takes the money as it ships, so only a customer billed directly owes any: pending until its terms run out, overdue after, and paid up front once it owes all it may. */
  const owed = new Map<string, number>();
  for (const { values } of rows) {
    const [customer, net] = [String(values.customer), Number(values.netRevenue)];
    if (values.payment !== 'Paid' && values.payment !== 'Refunded') {
      const { terms, creditLimit } = creditOf(customer, String(values.segment));
      const owes = (owed.get(customer) ?? 0) + net;
      if (values.storefront) values.payment = values.shippedOn ? 'Paid' : values.payment === 'Failed' ? 'Failed' : 'Pending';
      else if (owes > creditLimit) values.payment = 'Paid';
      else {
        owed.set(customer, owes);
        if (values.payment !== 'Failed') values.payment = (TODAY_MS - Date.parse(String(values.placedOn))) / MS_PER_DAY > termDays(terms) ? 'Overdue' : 'Pending';
      }
    }
    if (values.payment === 'Refunded') values.refund = net;
    const fraudScore = Number(values.fraudScore);
    values.risk = fraudScore > 60 || values.payment === 'Failed' ? 'High' : fraudScore > 25 || values.payment === 'Overdue' || Number(values.daysLate) > 0 ? 'Medium' : 'Low';
  }
  /* A tag that is not true of its order comes off: a first order is the customer's first, and a priority client is a business. */
  const first = new Map<string, string>();
  for (const { values } of rows) {
    const [name, day] = [String(values.customer), String(values.placedOn)];
    if (day < (first.get(name) ?? '9')) first.set(name, day);
  }
  for (const { values } of rows) values.tags = (values.tags as string[]).filter((tag) => (tag !== 'first-order' || values.placedOn === first.get(String(values.customer))) && (tag !== 'priority-client' || values.segment !== 'Consumer'));
  return rows;
}

let cached: DataTableRow[] | undefined;
/** The ledger's rows, generated once per process. */
export const ledgerRows = () => (cached ??= makeRows());

/** The rows when this visit has already built them, or null: what tells a screen it has nothing to load. Always null on the server, whose page is drawn before any visit. */
export const builtLedgerRows = () => (typeof window === "undefined" ? null : (cached ?? null));
