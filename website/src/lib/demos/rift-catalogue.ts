/**
 * The Rift demo's own records beside its orders: the products it sells, the
 * customers it sells to, the storefronts it sells through, and the bank
 * accounts it pays with and is paid into (rift-accounts.ts). The ledger says
 * what each has sold (rollups.ts); this says what each is: a price, a
 * description, payment terms, a fee. Seeded, so the same on every visit, and
 * changed only by the actions in rift-record-actions.ts.
 *
 * Every record the demo can hold is here from the start, and `listed` says
 * whether the business has it: a ready-made product or shop waits unlisted
 * until it is added, and a deleted record is unlisted again. So adding and
 * deleting are edits like any other, undone the same way, and a store keeps ids
 * and picked values, never typed words, but for the few typed-text.ts lists: the
 * name a person gives a saved report, and who a customer is and how to reach
 * them (/privacy).
 *
 * An id is the record's name as an address writes it, and no two records share
 * one (record-round-trip.test.ts), so a log names a record by its id alone. A
 * customer a person adds takes a place instead ("own-customer-1"), as a saved report
 * does, and goes by the name they gave it, which its edit holds: read a name with
 * `nameNow`, and find a record by one with `recordIdNamed`, never by its slug. Pure,
 * and client-safe.
 */

import type { DataTableRow } from "rift-ds/components/DataTable/DataTable";
import { CATEGORIES, LEDGER_TODAY, PEOPLE, REGIONS, SEGMENTS, STOREFRONTS, ledgerRows } from "@/data/order-ledger";
import { ACCOUNT_ALERTS, ACCOUNT_SEEDS, ACCOUNT_USES, LINKED_THROUGH } from "./rift-accounts";
import { validateParams, type ParamSpec, type ParamValues } from "./engine/params";
import { CALENDAR_END, LONGEST_PLAN, NEW_PLAN, PLAN_IDS, PLAN_KINDS, PLAN_SEEDS, dayWords, planKind, planName, planWords } from "./rift-plans";
import { emailProblem, nameProblem, phoneProblem } from "./typed-text";
import { REPORT_DEFAULTS, REPORT_FIELDS, REPORT_IDS, REPORT_NAME, SAVED_IDS, UNSAVED_NAME, reportName, reportSettings, reportWords, settingLabel, type ReportField, type ReportSettings } from "./report-settings";

type Values = Record<string, unknown>;

/** The kinds of record this holds, as the actions and the pages name them. */
export const CATALOGUE_KINDS = ["products", "customers", "storefronts", "accounts", "reports", "plans"] as const;
export type CatalogueKind = (typeof CATALOGUE_KINDS)[number];
/** The kinds a person makes rather than picks: a saved report and a plan. Each has a pool of places, "New report" or "New plan" being the first one free, and a name written from the rest of the record. */
export type MadeKind = "reports" | "plans";
export const isMade = (kind: unknown): kind is MadeKind => kind === "reports" || kind === "plans";
/** The kinds whose table lists their records alone, so its rows are changed by filter: all but the ones a person makes, which are listed their own way. */
export type TabledKind = Exclude<CatalogueKind, MadeKind>;
export const TABLED_KINDS = CATALOGUE_KINDS.filter((kind): kind is TabledKind => !isMade(kind));
/** Every kind of record a change in the demo can be about. */
export type RiftEntity = "orders" | CatalogueKind;

/** A name as an address writes it: "Acme Foods Co" is `acme-foods-co`. */
export const slugOf = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const asOptions = (values: readonly string[]) => values.map((value) => ({ value, label: value }));

/* ------------------------------------------------------------ storefronts */

export const STOREFRONT_KINDS = ["Own site", "Online store", "Social shop", "Marketplace"] as const;
export const STOREFRONT_STATUSES = ["Open", "Paused"] as const;
export const PAYOUTS = ["Daily", "Weekly", "Every two weeks", "Monthly"] as const;

/* The five the orders were bought on come first and are listed; the rest can be added. */
const STOREFRONT_SEEDS: readonly { name: string; kind: (typeof STOREFRONT_KINDS)[number]; fee: number; payout: (typeof PAYOUTS)[number]; /** The account it pays into; the main one unless given. */ into?: string }[] = [
  { name: "Website", kind: "Own site", fee: 2.9, payout: "Daily", into: "Stripe Balance" },
  { name: "Shopify", kind: "Online store", fee: 2.6, payout: "Daily" },
  { name: "TikTok Shop", kind: "Social shop", fee: 6, payout: "Weekly" },
  { name: "Instagram", kind: "Social shop", fee: 5, payout: "Weekly" },
  { name: "eBay", kind: "Marketplace", fee: 12.9, payout: "Daily" },
  { name: "Etsy", kind: "Marketplace", fee: 6.5, payout: "Weekly" },
  { name: "Pinterest", kind: "Social shop", fee: 5, payout: "Weekly" },
  { name: "Facebook", kind: "Social shop", fee: 5, payout: "Weekly" },
  { name: "WooCommerce", kind: "Online store", fee: 2.9, payout: "Daily" },
  { name: "BigCommerce", kind: "Online store", fee: 2.6, payout: "Every two weeks" },
];

/** The account the orders' money comes into and the bills are paid from. */
export const MAIN_ACCOUNT = "Chase Business Checking";
/** The accounts money can be paid into: all but the credit cards. */
const PAID_INTO = ACCOUNT_SEEDS.filter(({ type }) => type !== "Credit card").map(({ name }) => name);

/** Everything sold without a storefront, whose money goes where its own setting says. */
export const DIRECT_SALES = "Direct sales";
export const DIRECT_SALES_ID = "direct-sales";

/** Every storefront there is to sell on, by id and name, listed or not. */
export const STOREFRONT_OPTIONS = STOREFRONT_SEEDS.map(({ name }) => ({ value: slugOf(name), label: name }));
const storefrontName = new Map(STOREFRONT_OPTIONS.map(({ value, label }) => [value, label]));

/* ------------------------------------------------------------ products */

export const DESCRIPTION_STYLES = [
  { value: "short", label: "Short" },
  { value: "detailed", label: "Detailed" },
  { value: "promotional", label: "Promotional" },
] as const;

/* What each product is, in a phrase its descriptions are built from, and its price against its category's. */
const PRODUCT_SEEDS: Readonly<Record<string, { about: string; at: number }>> = {
  "Noise-cancelling headset": { about: "An over-ear headset that quiets a busy room on calls", at: 0.72 },
  "4K monitor": { about: "A 27 inch 4K display with a stand that tilts and turns", at: 1.31 },
  "Docking station": { about: "One cable to two screens, power and every port", at: 0.62 },
  "Portable SSD": { about: "A pocket-sized 2 TB drive that shrugs off a drop", at: 0.66 },
  Webcam: { about: "A sharp 1080p webcam with a privacy shutter", at: 0.61 },
  "Standing desk": { about: "An electric desk that remembers four heights", at: 1.32 },
  "Task chair": { about: "A mesh-backed chair with arms and lumbar that adjust", at: 0.86 },
  "Filing cabinet": { about: "Three locking steel drawers on hidden casters", at: 0.63 },
  "Conference table": { about: "A table for ten with power in the middle", at: 1.46 },
  "Monitor arm": { about: "A gas-spring arm that frees the desk under a screen", at: 0.61 },
  "Softshell jacket": { about: "A windproof work jacket with a fleece lining", at: 1.38 },
  "Work boots": { about: "Waterproof boots with a composite toe", at: 1.46 },
  "Merino base layer": { about: "A light wool layer that stays warm when damp", at: 0.92 },
  "Hi-vis vest": { about: "A breathable vest with reflective tape front and back", at: 0.61 },
  "Copy paper case": { about: "Ten reams of bright white 20 lb paper", at: 1.41 },
  "Label printer tape": { about: "Five rolls of black-on-white laminated tape", at: 0.82 },
  "Whiteboard kit": { about: "Markers, magnets, an eraser and cleaning spray", at: 0.97 },
  "Archive boxes": { about: "Twelve lidded boxes that stack six high", at: 1.09 },
  "Analytics seat": { about: "A year of reports and dashboards for one person", at: 1.05 },
  "Backup licence": { about: "Nightly cloud backup for one server, for a year", at: 0.65 },
  "Security suite": { about: "Endpoint protection for 25 devices, for a year", at: 1.35 },
  "Design licence": { about: "A year of the full design toolset for one person", at: 0.83 },
  "Pallet racking": { about: "A three-level bay rated for six pallets", at: 0.88 },
  "Air compressor": { about: "A quiet 80 gallon compressor for shop tools", at: 1.36 },
  "Forklift battery": { about: "A 36 volt battery that runs a full shift", at: 1.48 },
  "Safety cabinet": { about: "A vented steel cabinet for flammable liquids", at: 0.74 },
  "Coffee pallet": { about: "Forty cases of medium roast ground coffee", at: 1.47 },
  "Snack assortment": { about: "Sixty single-serve snacks, sweet and salted", at: 0.94 },
  "Bottled water case": { about: "Forty half-litre bottles of spring water", at: 0.63 },
  "Tea selection": { about: "Eight black, green and herbal teas, 160 bags", at: 0.81 },
};

/* What the business's supplier carries that it does not sell yet. */
const SUPPLIER_SEEDS: readonly { name: string; category: string; about: string; at: number }[] = [
  { name: "Conference speaker", category: "Electronics", about: "A room speaker with six microphones", at: 0.76 },
  { name: "Laptop stand", category: "Electronics", about: "A folding aluminium stand that lifts a screen to eye level", at: 0.14 },
  { name: "Acoustic panel", category: "Furniture", about: "A felt panel that takes the echo out of a room", at: 0.31 },
  { name: "Lounge chair", category: "Furniture", about: "A low upholstered chair for a waiting area", at: 1.15 },
  { name: "Insulated gloves", category: "Apparel", about: "Grippy gloves lined for cold storage", at: 0.52 },
  { name: "Shipping labels", category: "Office supplies", about: "A thousand thermal labels on a roll", at: 0.88 },
  { name: "Scheduling seat", category: "Software", about: "A year of shift planning for one manager", at: 0.27 },
  { name: "Hand truck", category: "Industrial", about: "A folding truck rated for 300 kilograms", at: 0.19 },
  { name: "Dock leveller", category: "Industrial", about: "A hydraulic plate that bridges dock and trailer", at: 2.4 },
  { name: "Sparkling water case", category: "Grocery", about: "Twenty-four cans in four flavours", at: 0.58 },
];

const CATEGORY_LINES: Readonly<Record<string, { detail: string; hook: string }>> = {
  Electronics: { detail: "Comes with a two-year warranty and works with Windows and macOS.", hook: "Upgrade the desk you work at every day." },
  Furniture: { detail: "Ships flat, with tools and a five-year warranty.", hook: "Make the room somewhere people want to work." },
  Apparel: { detail: "Sizes XS to 3XL, machine washable.", hook: "Built for the weather you actually get." },
  "Office supplies": { detail: "Sold by the case, with free returns on unopened boxes.", hook: "Stock up once and stop running out." },
  Software: { detail: "Billed yearly, with onboarding and email support.", hook: "Get set up this afternoon." },
  Industrial: { detail: "Delivered by freight, with installation on request.", hook: "Made for a floor that never stops." },
  Grocery: { detail: "At least six months of shelf life on arrival.", hook: "Keep the break room full." },
};

/** A product's description in one of its written styles. */
export function describeProduct(values: Values): string {
  const { detail, hook } = CATEGORY_LINES[String(values.category)] ?? CATEGORY_LINES.Electronics;
  const about = `${String(values.about)}.`;
  return values.description === "detailed" ? `${about} ${detail}` : values.description === "promotional" ? `${hook} ${about}` : about;
}

const cents = (value: number) => Math.round(value * 100) / 100;

function productSeed(name: string, category: string, about: string, at: number, listed: boolean, storefronts: string[], style: string): Values {
  const { price, margin } = CATEGORIES[category];
  /* Priced as a shop would: to the dollar, a cent short of it under a hundred. */
  const listPrice = price * at < 100 ? Math.round(price * at) - 0.01 : Math.round((price * at) / 5) * 5 - 1;
  return { name, listed, about, description: style, category, price: cents(listPrice), cost: cents(listPrice * (1 - margin)), storefronts };
}

/* ------------------------------------------------------------ customers */

export const PAYMENT_TERMS = ["Due on receipt", "Net 15", "Net 30", "Net 45", "Net 60"] as const;
/** What a customer's credit limit was, as a share of what it is, before the year's one raise. */
export const CREDIT_STEPS = 0.5;
const CREDIT: Readonly<Record<string, number>> = { Enterprise: 250_000, "Mid-market": 80_000, "Small business": 20_000, Consumer: 2_000, "Public sector": 150_000 };

/** What a customer's credit limit is unless it is given one, from its size. */
export const usualCredit = (segment: unknown) => CREDIT[String(segment)] ?? CREDIT["Small business"];

/** What a customer nobody has named yet goes by, and how many a person can add. */
export const NEW_CUSTOMER = "New customer";
export const MOST_CUSTOMERS = 24;
export const CUSTOMER_IDS: readonly string[] = Array.from({ length: MOST_CUSTOMERS }, (_, at) => `own-customer-${at + 1}`);
export const NO_CUSTOMER_ROOM = `The demo has room for ${MOST_CUSTOMERS} customers of your own, and it is full. Delete one first.`;
/** Whether an id is a customer a person added, whose name is theirs and who has bought nothing. */
export const isOwnCustomer = (id: unknown) => CUSTOMER_IDS.includes(String(id));
/* What one starts as until it is told otherwise. Who to reach there is nobody's to make up. */
const CUSTOMER_START: Values = { contact: null, email: null, phone: null, segment: "Small business", region: "North America", accountOwner: PEOPLE[0], terms: "Net 30", creditLimit: CREDIT["Small business"] };

/* A steady number from a name, for the values the ledger has none of. */
const hashOf = (text: string) => {
  let hash = 2166136261;
  for (let at = 0; at < text.length; at += 1) hash = Math.imul(hash ^ text.charCodeAt(at), 16777619);
  return hash >>> 0;
};

/* Who to reach at a customer, invented from its name. Every address ends in .example and every number is one of those kept for fiction, so none can reach anyone. */
const CONTACT_FIRST = ["Alma", "Bruno", "Celia", "Dario", "Edith", "Felix", "Greta", "Hector", "Iris", "Julian", "Kezia", "Lars", "Mina", "Nico", "Opal", "Pavel", "Renata", "Silas", "Thea", "Viktor"];
const CONTACT_LAST = ["Abbott", "Bianchi", "Calder", "Dahl", "Esposito", "Fraser", "Gupta", "Holm", "Ito", "Jansen", "Kovacs", "Lindqvist", "Moreau", "Nakata", "Osei", "Petrov", "Rinaldi", "Suarez", "Tanaka", "Voss"];
function contactOf(name: string) {
  const hash = hashOf(`${name} contact`);
  const [first, last] = [CONTACT_FIRST[hash % CONTACT_FIRST.length], CONTACT_LAST[Math.floor(hash / 64) % CONTACT_LAST.length]];
  return { contact: `${first} ${last}`, email: `${first}.${last}@${slugOf(name)}.example`.toLowerCase(), phone: `(${200 + (Math.floor(hash / 4096) % 8) * 100 + 12}) 555-01${String(hash % 100).padStart(2, "0")}` };
}

function customerSeed(name: string, segment: string, region: string, accountOwner: string): Values {
  const hash = hashOf(name);
  const terms = segment === "Consumer" ? "Due on receipt" : PAYMENT_TERMS[1 + (hash % 4)];
  return { name, listed: true, segment, region, ...contactOf(name), accountOwner, terms, creditLimit: CREDIT[segment] * (1 + (hash % 3) / 2) };
}

/* ------------------------------------------------------------ all of them */

let seeds: Record<CatalogueKind, Map<string, Values>> | null = null;

function build(): Record<CatalogueKind, Map<string, Values>> {
  const products = new Map<string, Values>();
  const customers = new Map<string, Values>();
  /* Where each product has sold, and who each customer is, read off the orders so the two never disagree. */
  const soldOn = new Map<string, Set<string>>();
  for (const { values } of ledgerRows()) {
    const product = String(values.product);
    let places = soldOn.get(product);
    if (!places) soldOn.set(product, (places = new Set()));
    if (values.storefront) places.add(slugOf(String(values.storefront)));
    const customer = String(values.customer);
    const id = slugOf(customer);
    if (!customers.has(id)) customers.set(id, customerSeed(customer, String(values.segment), String(values.region), String(values.accountOwner)));
  }
  const inOrder = (places: Iterable<string>) => STOREFRONT_OPTIONS.map(({ value }) => value).filter((id) => [...places].includes(id));
  for (const [category, { products: names }] of Object.entries(CATEGORIES))
    for (const name of names) products.set(slugOf(name), productSeed(name, category, PRODUCT_SEEDS[name].about, PRODUCT_SEEDS[name].at, true, inOrder(soldOn.get(name) ?? []), DESCRIPTION_STYLES[hashOf(name) % 2].value));
  for (const { name, category, about, at } of SUPPLIER_SEEDS) products.set(slugOf(name), productSeed(name, category, about, at, false, ["website"], "short"));
  /* The places for the customers a person adds. Who each is, is written when one is. */
  for (const id of CUSTOMER_IDS) customers.set(id, { id, name: NEW_CUSTOMER, listed: false, ...CUSTOMER_START });
  const storefronts = new Map(STOREFRONT_SEEDS.map(({ name, kind, fee, payout, into = MAIN_ACCOUNT }) => [slugOf(name), { name, listed: (STOREFRONTS as readonly string[]).includes(name), kind, fee, payout, into, status: "Open" } as Values]));
  /* What is sold by phone, through a partner or in the field: no storefront, so never listed as one, but its money goes into an account like any other's. */
  storefronts.set(DIRECT_SALES_ID, { name: DIRECT_SALES, direct: true, listed: false, kind: "Phone, partner and field sales", fee: 0, payout: "As paid", into: MAIN_ACCOUNT, status: "Open" });
  const accounts = new Map(ACCOUNT_SEEDS.map((seed) => [slugOf(seed.name), /* What it holds is worked out from what moved through it (rift-money.ts), so the record never carries a second figure. */ { ...seed, balance: undefined, connection: LINKED_THROUGH } as Values]));
  /* The places a report can be saved in. What it holds, and so its name, is written when one is (report-settings.ts). */
  const reports = new Map(SAVED_IDS.map((id) => [id, { id, name: UNSAVED_NAME, named: null, listed: false, ...REPORT_DEFAULTS.custom } as Values]));
  /* The calendar's plans, kept the same way: the ones it opens with, then the places left. */
  const plans = new Map(PLAN_IDS.map((id, at) => {
    const seed = PLAN_SEEDS[at];
    const about = seed && (products.get(seed.about) ?? customers.get(seed.about));
    return [id, (seed ? { id, listed: true, ...seed, name: planName(seed.kind, String(about?.name), seed.date) } : { id, listed: false, kind: PLAN_KINDS[0].value, about: null, date: null, days: 1, name: NEW_PLAN }) as Values];
  }));
  return { products, customers, storefronts, accounts, reports, plans };
}

const all = () => (seeds ??= build());

/** The kind of record an id names, or undefined for one the demo has not. */
export function kindOfId(id: string): CatalogueKind | undefined {
  return CATALOGUE_KINDS.find((kind) => all()[kind].has(id));
}

/** A record as it was seeded, before any change. */
export function seededRecord(id: string): Values | undefined {
  const kind = kindOfId(id);
  return kind && all()[kind].get(id);
}

let orders: Map<string, Values> | null = null;

/** Any record's seeded values by its id: an order's, or a product's, a customer's or a storefront's. The page, its store and its log all start from these. */
export const seededValues = (id: string): Values | undefined => (id.startsWith("ORD-") ? (orders ??= new Map(ledgerRows().map((row) => [row.id, row.values]))).get(id) : seededRecord(id));

/** Every id of a kind, listed or not, in its seeded order. */
export const catalogueIds = (kind: CatalogueKind): string[] => [...all()[kind].keys()];

/** The records of a kind that wait to be added, by id and name. No ledger is built to answer it, so a form's choices and a tool's description can be written anywhere. */
export const UNLISTED: Readonly<Record<CatalogueKind, readonly { value: string; label: string }[]>> = {
  products: SUPPLIER_SEEDS.map(({ name }) => ({ value: slugOf(name), label: name })),
  customers: CUSTOMER_IDS.map((id) => ({ value: id, label: NEW_CUSTOMER })),
  storefronts: STOREFRONT_OPTIONS.filter(({ label }) => !(STOREFRONTS as readonly string[]).includes(label)),
  accounts: ACCOUNT_SEEDS.filter(({ listed }) => !listed).map(({ name }) => ({ value: slugOf(name), label: name })),
  reports: SAVED_IDS.map((id) => ({ value: id, label: UNSAVED_NAME })),
  plans: PLAN_IDS.slice(PLAN_SEEDS.length).map((id) => ({ value: id, label: NEW_PLAN })),
};

/* ------------------------------------------------------------ the fields a change may write */

const field = {
  description: { kind: "choice", label: "Description", description: "Which of the product's written descriptions its page shows: short says what it is, detailed adds the specifics, promotional opens with a line that sells.", options: DESCRIPTION_STYLES, optional: true },
  category: { kind: "choice", label: "Category", description: "The category it is filed under. Its past orders move with it.", options: asOptions(Object.keys(CATEGORIES)), optional: true },
  price: { kind: "amount", label: "Price", description: "The list price in US dollars, for orders from now on. Past orders keep what was paid.", min: "0.01", max: "100000", optional: true },
  cost: { kind: "amount", label: "Cost", description: "What one costs the business, in US dollars.", min: "0", max: "100000", optional: true },
  customerName: { kind: "text", label: "Customer name", description: "What the customer is called, exactly as the person said it. A new one always needs it; one with orders keeps the name they carry.", maxLength: 60, singleLine: true, check: nameProblem, optional: true },
  contact: { kind: "text", label: "Contact", description: "The person to reach at the customer, as given; never one you made up.", maxLength: 60, singleLine: true, check: nameProblem, optional: true },
  email: { kind: "text", label: "Email", description: "The contact's email address, as given; never one you made up. Nothing is sent to it.", maxLength: 100, singleLine: true, check: emailProblem, optional: true },
  phone: { kind: "text", label: "Phone", description: "The contact's phone number, as given; never one you made up.", maxLength: 40, singleLine: true, check: phoneProblem, optional: true },
  segment: { kind: "choice", label: "Segment", description: "The kind of customer. Its past orders move with it.", options: asOptions(SEGMENTS), optional: true },
  region: { kind: "choice", label: "Region", description: "Where the customer is based. An order keeps the region it shipped to.", options: asOptions(Object.keys(REGIONS)), optional: true },
  accountOwner: { kind: "choice", label: "Account owner", description: "The person who looks after the account.", options: asOptions(PEOPLE), optional: true },
  terms: { kind: "choice", label: "Payment terms", description: "How long the customer has to pay.", options: asOptions(PAYMENT_TERMS), optional: true },
  creditLimit: { kind: "amount", label: "Credit limit", description: "The most the customer may owe at once, in US dollars.", min: "0", max: "10000000", optional: true },
  fee: { kind: "number", label: "Fee %", description: "The share of each sale the storefront keeps, as a percentage, from its next payout on.", min: 0, max: 50, optional: true },
  payout: { kind: "choice", label: "Payouts", description: "How often the storefront pays out.", options: asOptions(PAYOUTS), optional: true },
  into: { kind: "choice", label: "Paid into", description: "The bank account its payouts go to, from the next one on.", options: asOptions(PAID_INTO), optional: true },
  status: { kind: "choice", label: "Status", description: "Open sells; Paused keeps the storefront and stops new orders.", options: asOptions(STOREFRONT_STATUSES), optional: true },
  use: { kind: "choice", label: "Used for", description: "What the account is for.", options: asOptions(ACCOUNT_USES), optional: true },
  owner: { kind: "choice", label: "Looked after by", description: "The person responsible for the account.", options: asOptions(PEOPLE), optional: true },
  spendLimit: { kind: "amount", label: "Monthly spending limit", description: "The most that may leave the account in a month, in US dollars. Moving money between the business's own accounts does not count.", min: "0", max: "100000000", optional: true },
  alerts: { kind: "choice", label: "Alerts", description: "Which payments its person is told about.", options: asOptions(ACCOUNT_ALERTS), optional: true },
} as const satisfies ParamSpec;

/** The kind of record a plan can be about, from its id; undefined for anything else. */
export const planSubject = (id: unknown) => {
  const kind = typeof id === "string" ? kindOfId(id) : undefined;
  return kind === "customers" || kind === "products" ? kind : undefined;
};

/** The entity a plan's `about` names, for a form's list: a customer or a product, whichever its kind is on. */
export const PLAN_SUBJECT = "customers or products";
/* What a plan holds. What it is about is an id the demo holds, never a word someone typed, wherever the param comes from. */
const PLAN_FIELDS = {
  kind: { kind: "choice", label: "Plan", description: "What it is: a follow-up with a customer, or a promotion or a restock of a product.", options: PLAN_KINDS.map(({ value, label }) => ({ value, label })), optional: true },
  about: { kind: "record", label: "About", description: "The customer a follow-up is with, or the product a promotion or a restock is of, by its exact name.", entity: PLAN_SUBJECT, check: (id: string) => (planSubject(id) ? null : "must be one of the business's customers or products, by its exact name"), optional: true },
  date: { kind: "date", label: "Date", description: `The day it is on, or starts on, as YYYY-MM-DD: ${LEDGER_TODAY} to ${CALENDAR_END}.`, min: LEDGER_TODAY, max: CALENDAR_END, optional: true },
  days: { kind: "number", label: "Days", description: "How many days it runs, 1 when it is a single day.", min: 1, max: LONGEST_PLAN, optional: true },
} as const satisfies ParamSpec;

/** What can be set on each kind of record: the one list the form, Rift AI's tool, an agent's preview, the readout and the record's own page are drawn from. */
export const CATALOGUE_FIELDS = {
  products: { price: field.price, cost: field.cost, category: field.category, description: field.description },
  customers: { name: field.customerName, contact: field.contact, email: field.email, phone: field.phone, segment: field.segment, region: field.region, accountOwner: field.accountOwner, terms: field.terms, creditLimit: field.creditLimit },
  storefronts: { status: field.status, fee: field.fee, payout: field.payout, into: field.into },
  accounts: { use: field.use, owner: field.owner, spendLimit: field.spendLimit, alerts: field.alerts },
  reports: REPORT_FIELDS,
  plans: PLAN_FIELDS,
} as const satisfies Record<CatalogueKind, ParamSpec>;

const money = (value: unknown) => {
  const amount = Number(value) || 0;
  return amount.toLocaleString("en-US", { style: "currency", currency: "USD", minimumFractionDigits: Number.isInteger(amount) ? 0 : 2, maximumFractionDigits: 2 });
};

/** What a field nobody has filled in reads as. */
export const NOT_GIVEN = "Not given";
/** A field's value as a person reads it: money, a percentage, or the choice's own words. `called` is what a plan is told of the customers a person added (recordNow). */
export function fieldText(kind: CatalogueKind, name: string, value: unknown, called?: unknown): string {
  const spec = (CATALOGUE_FIELDS[kind] as ParamSpec)[name];
  if (kind === "reports") return name === "name" ? String(value) : settingLabel(name as ReportField, value);
  if (kind === "plans" && value == null) return "Not set";
  if (kind === "customers" && value == null) return NOT_GIVEN;
  if (name === "about") return aboutName(value, called);
  if (kind === "plans" && name === "date") return dayWords(value);
  if (name === "days") return `${Number(value)} ${Number(value) === 1 ? "day" : "days"}`;
  if (name === "storefronts") return storefrontNames(value).join(", ") || "None";
  if (spec?.kind === "amount") return money(value);
  if (name === "fee") return `${Number(value)}%`;
  if (spec?.kind === "choice") return spec.options.find((option) => option.value === value)?.label ?? String(value);
  return String(value);
}

/** The names of storefronts, from their ids. */
export const storefrontNames = (ids: unknown): string[] => (Array.isArray(ids) ? ids.flatMap((id) => storefrontName.get(String(id)) ?? []) : []);

/** Validated params as the record keeps them: an amount as a number, everything else as it is. */
export const fieldsFrom = (kind: CatalogueKind, params: Values = {}): Values =>
  Object.fromEntries(Object.entries(params).flatMap(([name, value]) => {
    const spec = (CATALOGUE_FIELDS[kind] as ParamSpec)[name];
    return spec && value != null ? [[name, spec.kind === "amount" ? cents(Number(value)) : value]] : [];
  }));

/** An edit to one of these records as a browser sent it, kept only where a change could have written it. */
export function cleanEdit(kind: CatalogueKind, edit: Values, id?: string): Values {
  const clean: Values = {};
  if (typeof edit.listed === "boolean") clean.listed = edit.listed;
  /* A report's name is worked out here too, from its settings and the name it was given once that is checked, never taken from what was sent. */
  if (kind === "reports") return Object.keys(REPORT_FIELDS).some((name) => name in edit) ? { ...clean, ...reportFields(edit) } : clean;
  if (kind === "plans") {
    const checked = validateParams(PLAN_FIELDS, Object.fromEntries(Object.keys(PLAN_FIELDS).flatMap((name) => (name in edit ? [[name, edit[name]]] : []))));
    return checked.ok && checked.params.about && checked.params.date ? { ...clean, ...planFields(checked.params) } : clean;
  }
  if (kind === "products" && Array.isArray(edit.storefronts)) clean.storefronts = STOREFRONT_OPTIONS.map(({ value }) => value).filter((id) => (edit.storefronts as unknown[]).includes(id));
  for (const [name, spec] of Object.entries(CATALOGUE_FIELDS[kind] as ParamSpec)) {
    /* A name is only ever given to a customer a person added: a seeded one's is on its orders. */
    if (!(name in edit) || (name === "name" && !isOwnCustomer(id))) continue;
    const checked = validateParams({ [name]: spec }, { [name]: edit[name] });
    if (checked.ok) Object.assign(clean, fieldsFrom(kind, checked.params));
  }
  return clean;
}

/** What a saved report keeps: every setting, the name a person gave it (`named`, null when none did), and the name it goes by, which is that one or the one its settings give it. */
export function reportFields(given: Values): Values {
  const settings = reportSettings(given);
  const suggested = reportName(settings);
  const checked = validateParams({ name: REPORT_NAME }, { name: given.named });
  const named = checked.ok && checked.params.name && checked.params.name !== suggested ? String(checked.params.name) : null;
  return { ...settings, named, name: named ?? suggested };
}

/** What a plan keeps: what it is, who or what it is about, when, and the name those give it. */
export function planFields(given: Values): Values {
  const kind = planKind(given.kind).value;
  return { kind, about: given.about, date: given.date, days: Math.round(Number(given.days)) || 1, name: planName(kind, aboutName(given.about, given.called), given.date) };
}

/* What a plan is about, by the name a person gave it when it is a customer of theirs. */
const aboutName = (about: unknown, called?: unknown): string => (called as Record<string, string> | undefined)?.[String(about)] ?? String(seededRecord(String(about))?.name ?? about);

/** The names of the customers a person has added, by id, as the edits leave them, one deleted since included unless `listed`; undefined when there are none. */
export function calledIn(edits: FlatEdits, listed = false): Record<string, string> | undefined {
  const named = CUSTOMER_IDS.flatMap((id) => (edits[id]?.name && (!listed || edits[id].listed) ? [[id, String(edits[id].name)] as const] : []));
  return named.length ? Object.fromEntries(named) : undefined;
}

/** What a new customer's edit holds: everything, so nothing is left of one that had its place before. One deleted and added again, given no name, comes back as it was. */
export function customerFields(values: Values, params: Values = {}): Values {
  const given = fieldsFrom("customers", params);
  if (!isOwnCustomer(values.id) || !given.name) return { listed: true, ...given };
  return { listed: true, ...CUSTOMER_START, ...(given.segment ? { creditLimit: usualCredit(given.segment) } : {}), ...given };
}

/** Where a customer of this name goes: the one that has it now or had it before it was deleted, or the first place free. Undefined when there is no room. */
export const customerPlace = (name: string, edits: FlatEdits = {}): string | undefined =>
  recordIdNamed("customers", name, edits) ?? CUSTOMER_IDS.find((id) => !catalogueRecord(id, edits)!.listed && sameName(String(catalogueRecord(id, edits)!.name), name)) ?? recordIdNamed("customers", NEW_CUSTOMER, edits);

/** What an add of a customer is given, before it is checked: the name it was asked for by, wherever that was put. */
export const customerAsked = (named: readonly string[], params: unknown): Values => {
  const given = typeof params === "object" && params !== null ? (params as Values) : {};
  const name = given.name ?? named.find((each) => !sameName(each.trim(), NEW_CUSTOMER));
  return name === undefined ? given : { ...given, name };
};

/** A customer to add, from its checked params: the place it takes, and what it is given there. One the demo held before keeps the name it had. */
export function customerToAdd(params: ParamValues = {}, edits: FlatEdits = {}): { id: string; params: ParamValues } | { problem: string } {
  const { name, ...rest } = params;
  if (!name) return { problem: "Give the customer a name." };
  const id = customerPlace(String(name), edits);
  if (!id) return { problem: NO_CUSTOMER_ROOM };
  return { id, params: sameName(String(catalogueRecord(id, edits)!.name), String(name)) ? rest : params };
}

/** Why a customer can't go by a name as things stand: another one does, or the app keeps it for something. Null when it can. */
function customerNameProblem(name: string, edits: FlatEdits, own?: string): string | null {
  const slug = slugOf(name);
  const taken = (by: string) => `Customer name cannot be "${name}": ${by} is called that.`;
  if (sameName(name, NEW_CUSTOMER) || isOwnCustomer(slug) || slug === "none" || /^ord-\d/.test(slug)) return `Customer name cannot be "${name}", which the app uses itself.`;
  const kind = kindOfId(slug);
  if (kind) return taken(kind === "customers" ? `${catalogueRecord(slug, edits)!.listed ? "another customer" : "a customer you deleted"}` : slug === DIRECT_SALES_ID ? "the app's own list of sales" : `one of your ${kind}`);
  const other = listedRecords("customers", edits).some(({ id, values }) => id !== own && isOwnCustomer(id) && (sameName(String(values.name), name) || (slug !== "" && slugOf(String(values.name)) === slug)));
  return other ? taken("another customer") : null;
}

/* Why customers can't be added or changed as an action would leave them. */
function customerProblem(action: string, params: ParamValues, edits: FlatEdits, ids: readonly string[]): string | null {
  if (action === "add-customer") {
    if (ids.length !== 1) return ids.length ? "Add one customer at a time." : null;
    const now = catalogueRecord(ids[0], edits);
    if (now?.listed) return `${String(now.name)} is already one of your customers.`;
    if (!isOwnCustomer(ids[0])) return params.name ? `Customer name cannot be changed for ${String(now?.name)}: its orders carry it.` : null;
    return params.name ? customerNameProblem(String(params.name), edits, ids[0]) : sameName(String(now?.name), NEW_CUSTOMER) ? "Give the customer a name." : null;
  }
  const personal = (["name", "contact", "email", "phone"] as const).filter((name) => params[name] !== undefined);
  if (!personal.length) return null;
  if (ids.length > 1) return `Give ${personal.map((name) => field[name === "name" ? "customerName" : name].label.toLowerCase()).join(" and ")} to one customer at a time.`;
  if (params.name && ids[0] && !isOwnCustomer(ids[0])) return `Customer name cannot be changed for ${nameNow(ids[0], edits)}: its orders carry it.`;
  return params.name ? customerNameProblem(String(params.name), edits, ids[0]) : null;
}

/** Params as a model or a person gives them, with a record named by its name turned into its id. */
export const namedIds = (spec: ParamSpec | undefined, params: unknown, edits: FlatEdits = {}): unknown => {
  if (typeof params !== "object" || params === null || !spec) return params;
  const idOf = (name: string) => recordIdNamed("customers", name, edits) ?? (kindOfId(slugOf(name)) ? slugOf(name) : name);
  return Object.fromEntries(Object.entries(params).map(([name, value]) => [name, spec[name]?.kind === "record" && typeof value === "string" ? idOf(value) : value]));
};

/* Why plans can't stand as an action would leave them: about the wrong kind of record or one that has gone, or the same as another. */
function planProblem(action: string, params: ParamValues, edits: FlatEdits, ids: readonly string[]): string | null {
  const adding = action === "add-plan";
  if (adding && ids.length > 1) return "Add one plan at a time.";
  const others = new Set(listedRecords("plans", edits).filter(({ id }) => !ids.includes(id)).map(({ values }) => String(values.name)));
  for (const id of ids.length ? ids : [""]) {
    const plan = planFields({ ...(adding ? {} : catalogueRecord(id, edits)), ...params, called: calledIn(edits) });
    const { on, label } = planKind(plan.kind);
    const about = nameNow(String(plan.about), edits);
    if (planSubject(plan.about) !== on) return `A ${label.toLowerCase()} is ${on === "customers" ? "with a customer" : "of a product"}, and ${about} is a ${on === "customers" ? "product" : "customer"}.`;
    if ((adding || params.about) && !catalogueRecord(String(plan.about), edits)?.listed) return `${about} is not in your ${on} now.`;
    if (others.has(String(plan.name))) return `${String(plan.name)} is already on the calendar.`;
    others.add(String(plan.name));
  }
  return null;
}

/* Two names a reader would take for one: the same letters in another case. */
const sameName = (a: string, b: string) => a.localeCompare(b, "en", { sensitivity: "accent" }) === 0;

/** Why a report can't go by a name as things stand: another one does, or the app keeps it for something. Null when it can. */
export function reportNameProblem(name: string, edits: FlatEdits = {}, own?: string): string | null {
  if (sameName(name, UNSAVED_NAME) || SAVED_IDS.includes(slugOf(name))) return `Name cannot be "${name}", which the app uses itself.`;
  if (REPORT_IDS.some((id) => sameName(name, reportWords(id).title))) return `Name cannot be "${name}": a report that comes with the demo is called that.`;
  return listedRecords("reports", edits).some(({ id, values }) => id !== own && sameName(name, String(values.name))) ? `Name cannot be "${name}": another saved report is called that.` : null;
}

/** What saving a report is given: one nobody has named is named with its dates when its short name is one already there. */
export function savingParams(action: string, params: ParamValues | undefined, edits: FlatEdits = {}, ids: readonly string[] = []): ParamValues | undefined {
  if ((action !== "add-report" && action !== "edit-report") || params?.naming === "dated") return params;
  const own = action === "edit-report" ? ids[0] : undefined;
  if (params?.name || (own && catalogueRecord(own, edits)?.named)) return params;
  const name = reportName(reportSettings({ ...(own ? catalogueRecord(own, edits) : {}), ...params }));
  const taken = [...REPORT_IDS.map((id) => reportWords(id).title), ...listedRecords("reports", edits).filter(({ id }) => id !== own).map(({ values }) => String(values.name))];
  return taken.includes(name) ? { ...params, naming: "dated" } : params;
}

/** The name a report would be saved under if nobody gave it one. */
export const suggestedReportName = (settings: ReportSettings, edits: FlatEdits = {}) => reportName(reportSettings(savingParams("add-report", { ...settings }, edits) as unknown as Values));

/** What saving a report under a name is given: its settings alone when the name is the one they suggest, so it goes on following them. */
export const savingAs = (settings: ReportSettings, name: string, edits: FlatEdits = {}): ParamValues => (name === suggestedReportName(settings, edits) ? savingParams("add-report", { ...settings }, edits)! : { ...settings, name });

/** Why a change can't be made as things stand, for one that names a place the business does not have (an account not connected, a storefront not added), or gives a report a name that is taken. Null when it can. */
export function placeProblem(action: string, params: ParamValues | undefined, edits: FlatEdits = {}, ids: readonly string[] = []): string | null {
  if ((action === "add-report" || action === "edit-report") && params?.name) return ids.length > 1 ? "Name one report at a time." : reportNameProblem(String(params.name), edits, action === "edit-report" ? ids[0] : undefined);
  if ((action === "add-plan" || action === "edit-plan") && params) return planProblem(action, params, edits, ids);
  if ((action === "add-customer" || action === "edit-customer")) return customerProblem(action, params ?? {}, edits, ids);
  if (params?.into && !listedRecords("accounts", edits).some(({ values }) => values.name === params.into)) return `${String(params.into)} is not connected, so no sales can be paid into it. Connect it first (add-account).`;
  if (action === "sell-on" && params?.storefront && !catalogueRecord(String(params.storefront), edits)?.listed) return `${storefrontName.get(String(params.storefront)) ?? String(params.storefront)} is not one of the storefronts the business has. Add it first (add-storefront).`;
  return null;
}

/* ------------------------------------------------------------ the ledger, as edited */

export type FlatEdits = Readonly<Record<string, Values>>;

const editsBehind = new WeakMap<readonly unknown[], FlatEdits>();

/**
 * The ledger's rows with a visit's edits laid on them, on the page and on the
 * server alike: an order's own, and what a changed product or customer says of
 * its orders (a category, a segment, an owner). A price changes no order that was
 * already placed, and an order keeps the region it shipped to. The rows remember
 * the edits, so a table worked out from them reads the records through the same ones.
 */
export function layEdits<R extends { id: string; values: Values }>(rows: R[], edits: FlatEdits): R[] {
  const ids = Object.keys(edits);
  if (!ids.length) return rows;
  const over = { product: new Map<unknown, Values>(), customer: new Map<unknown, Values>() };
  for (const id of ids) {
    const kind = id.startsWith("ORD-") ? undefined : kindOfId(id);
    const edit = edits[id];
    if (kind === "products" && edit.category) over.product.set(seededRecord(id)!.name, { category: edit.category });
    if (kind === "customers" && (edit.segment || edit.accountOwner)) over.customer.set(seededRecord(id)!.name, { ...(edit.segment ? { segment: edit.segment } : {}), ...(edit.accountOwner ? { accountOwner: edit.accountOwner } : {}) });
  }
  const laid = rows.map((row) => {
    const product = over.product.get(row.values.product);
    const customer = over.customer.get(row.values.customer);
    const edit = edits[row.id];
    return product || customer || edit ? { ...row, values: { ...row.values, ...product, ...customer, ...edit } } : row;
  });
  editsBehind.set(laid, edits);
  return laid;
}

/** The edits some rows were laid with; none for the seeded ledger. */
export const editsOf = (rows: readonly unknown[]): FlatEdits => editsBehind.get(rows) ?? {};
/** Some of the rows, still knowing the edits all of them were laid with. */
export function someOf<R>(rows: readonly R[], keep: (row: R) => boolean): R[] {
  const some = rows.filter(keep);
  const edits = editsBehind.get(rows);
  if (edits) editsBehind.set(some, edits);
  return some;
}

/**
 * Any record as these edits leave it, an order's included. A plan about a
 * customer a person added is named by the name that customer goes by now, and
 * carries those names (`called`), so an action on it can write its next name.
 */
export function recordNow(id: string, edits: FlatEdits = {}): Values | undefined {
  const seed = seededValues(id);
  if (!seed) return undefined;
  const values = edits[id] ? { ...seed, ...edits[id] } : seed;
  const called = PLAN_IDS.includes(id) ? calledIn(edits) : undefined;
  return called ? { ...values, called, ...(values.about ? { name: planName(values.kind, aboutName(values.about, called), values.date) } : {}) } : values;
}

/** A record of the catalogue as these edits leave it. */
export const catalogueRecord = (id: string, edits: FlatEdits = {}): Values | undefined => (seededRecord(id) ? recordNow(id, edits) : undefined);

/** What a record goes by now: its own name, or the one a person gave it. */
export const nameNow = (id: string, edits: FlatEdits = {}): string => String(catalogueRecord(id, edits)?.name ?? id);

/** The records of a kind there are to add as the edits leave them: those the business has not got now, one it deleted among them. */
export const waitingRecords = (kind: CatalogueKind, edits: FlatEdits = {}): { value: string; label: string }[] =>
  catalogueIds(kind).flatMap((id) => {
    const values = catalogueRecord(id, edits);
    return values && !values.listed && !values.direct ? [{ value: id, label: String(values.name) }] : [];
  });

/** What to say when an add names a record the demo does not hold: a new one is picked, never named. */
export const cannotAdd = (kind: Exclude<CatalogueKind, "customers">, names: readonly string[], edits: FlatEdits = {}) =>
  `This demo cannot add ${names.slice(0, 5).join(", ")}: new ${kind} come from a ready-made list, and a name of your own is not kept. There is still: ${waitingRecords(kind, edits).map(({ label }) => label).join(", ") || "none left"}.`;

/** The records of a kind the business has now, by id. */
export const listedRecords = (kind: CatalogueKind, edits: FlatEdits = {}): { id: string; values: Values }[] =>
  catalogueIds(kind).flatMap((id) => {
    const values = catalogueRecord(id, edits)!;
    return values.listed ? [{ id, values }] : [];
  });

/** Everything whose sales go into an account: direct sales, then each storefront the business has. */
export const salesSources = (edits: FlatEdits = {}): { id: string; values: Values }[] => [{ id: DIRECT_SALES_ID, values: catalogueRecord(DIRECT_SALES_ID, edits)! }, ...listedRecords("storefronts", edits)];
/** The connected account some sales go into: the one chosen, or where they go while that one is disconnected. */
export function receivingAccount(into: unknown, edits: FlatEdits = {}): string {
  const banks = listedRecords("accounts", edits).filter(({ values }) => values.type !== "Credit card").map(({ values }) => String(values.name));
  return banks.includes(String(into)) ? String(into) : banks.includes(MAIN_ACCOUNT) ? MAIN_ACCOUNT : (banks[0] ?? MAIN_ACCOUNT);
}

/** The storefronts a product sells on now, by name: those it is put on that the business still has. */
export const sellsOn = (values: Values, edits: FlatEdits = {}): string[] => storefrontNames((values.storefronts as string[]).filter((id) => catalogueRecord(id, edits)?.listed));

/* ------------------------------------------------------------ the tables */

/** A table's rows for a kind: what the orders add up to for each record the business has, with the record's own fields; a record with no order yet has its fields and no sales. */
export function catalogueRows(kind: CatalogueKind, ledger: readonly unknown[], summed: readonly DataTableRow[], blank: Values): DataTableRow[] {
  const edits = editsOf(ledger);
  const sums = new Map(summed.map((row) => [row.id, row.values]));
  return listedRecords(kind, edits).flatMap(({ id, values }) => {
    const name = String(values.name);
    const sales = sums.get(name);
    /* A seeded record with no order in the table's span stays out of it, as it always has; one the reader added is there from the start. */
    if (kind === "customers" && !sales && edits[id]?.listed === undefined) return [];
    return [{ id: name, values: { ...blank, ...sales, ...values, [NAME_COLUMN[kind]]: name, ...(kind === "products" ? { storefronts: sellsOn(values, edits), description: describeProduct(values) } : {}) } }];
  });
}

/** The column that carries a record's name, in its table and on an order. */
export const NAME_COLUMN: Readonly<Record<CatalogueKind, string>> = { products: "product", customers: "customer", storefronts: "storefront", accounts: "account", reports: "report", plans: "plan" };

/** Where each kind a person makes is kept: its places, and what the first free one is asked for by. */
export const PLACES: Readonly<Record<MadeKind, { ids: readonly string[]; fresh: string }>> = { reports: { ids: SAVED_IDS, fresh: UNSAVED_NAME }, plans: { ids: PLAN_IDS, fresh: NEW_PLAN } };

/**
 * The id of the record a person or a model names. Anything seeded is its name as
 * a slug; a customer a person added, a saved report or a plan is found by the
 * name it goes by, or by its id, and "New customer", "New report" or "New plan"
 * is the first place that is free. A plan is
 * found without its day too, when only one reads that way. Undefined when there is none.
 */
export function recordIdNamed(kind: CatalogueKind, name: string, edits: FlatEdits = {}): string | undefined {
  const slug = slugOf(name);
  if (kind === "customers") {
    if (sameName(name.trim(), NEW_CUSTOMER)) return CUSTOMER_IDS.find((id) => !catalogueRecord(id, edits)!.listed);
    const own = CUSTOMER_IDS.filter((id) => edits[id]?.listed === true);
    const found = own.find((id) => sameName(nameNow(id, edits), name.trim())) ?? (slug ? own.find((id) => slugOf(nameNow(id, edits)) === slug) : undefined);
    if (found) return found;
  }
  if (!isMade(kind)) return kindOfId(slug) === kind ? slug : undefined;
  const { ids, fresh } = PLACES[kind];
  if (sameName(name.trim(), fresh)) return ids.find((id) => !catalogueRecord(id, edits)!.listed);
  if (ids.includes(slug)) return slug;
  /* As it is written first; then by its letters and numbers alone, when only one report reads that way (a name in another script has none). */
  const saved = listedRecords(kind, edits);
  const alike = slug ? saved.filter(({ values }) => slugOf(String(values.name)) === slug || (kind === "plans" && slugOf(planWords(values.kind, fieldText("plans", "about", values.about, values.called))) === slug)) : [];
  return (saved.find(({ values }) => sameName(String(values.name), name.trim())) ?? (alike.length === 1 ? alike[0] : undefined))?.id;
}
