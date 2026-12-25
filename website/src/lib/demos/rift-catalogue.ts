/**
 * The Rift demo's own records beside its orders: the products it sells, the
 * customers it sells to, the storefronts it sells through, and the bank
 * accounts it pays with and is paid into (rift-accounts.ts). The ledger says
 * what each has sold (rollups.ts); this says what each is: a price, a
 * description, payment terms, a fee. Seeded, so the same on every visit, and
 * changed only by the actions in rift-record-actions.ts.
 *
 * Every record the demo can hold is here from the start, and `listed` says
 * whether the business has it: a shop or an account waits unlisted until it is
 * connected, and a deleted record is unlisted again. So adding and
 * deleting are edits like any other, undone the same way, and a store keeps ids
 * and picked values, never typed words, but for the few typed-text.ts lists
 * (/privacy).
 *
 * An id is the record's name as an address writes it, and no two records share
 * one (record-round-trip.test.ts), so a log names a record by its id alone. A
 * customer or a product a person adds takes a place instead ("own-customer-1"), as a saved report
 * does, and goes by the name they gave it, which its edit holds: read a name with
 * `nameNow`, and find a record by one with `recordIdNamed`, never by its slug. Pure,
 * and client-safe.
 */

import type { DataTableRow } from "rift-ds/components/DataTable/DataTable";
import { CATEGORIES, LEDGER_TODAY, PEOPLE, REGIONS, SEGMENTS, STOREFRONTS, ledgerRows, LIST_PRICES, PAYMENT_TERMS, creditOf } from "@/data/order-ledger";
import { ACCOUNT_ALERTS, ACCOUNT_SEEDS, ACCOUNT_USES, LINKED_THROUGH } from "./rift-accounts";
import { validateParams, type ParamSpec, type ParamValues } from "./engine/params";
import { CALENDAR_END, LONGEST_PLAN, NEW_PLAN, PLAN_IDS, PLAN_KINDS, PLAN_SEEDS, dayWords, planKind, planName, planWords } from "./rift-plans";
import { emailProblem, nameProblem, ownTerms, ownWords, phoneProblem } from "./typed-text";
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

/* What a new product, and a new customer, can be filed under: what this business has, then what other shops have. A start, not a limit: each takes the person's own words too. */
const PRODUCT_CATEGORIES = [...Object.keys(CATEGORIES), "Beauty and health", "Books and media", "Home and kitchen", "Pet supplies", "Sports and outdoors", "Tools and hardware", "Toys and games", "Vehicles and parts"];
const CUSTOMER_SEGMENTS = [...SEGMENTS, "Education", "Non-profit", "Reseller"];

/* What each product is, in a phrase its descriptions are built from. What it sells for is the ledger's (LIST_PRICES), so its orders and its page never disagree. */
const PRODUCT_SEEDS: Readonly<Record<string, { about: string }>> = {
  "Noise-cancelling headset": { about: "An over-ear headset that quiets a busy room on calls" },
  "4K monitor": { about: "A 27 inch 4K display with a stand that tilts and turns" },
  "Docking station": { about: "One cable to two screens, power and every port" },
  "Portable SSD": { about: "A pocket-sized 2 TB drive that shrugs off a drop" },
  Webcam: { about: "A sharp 1080p webcam with a privacy shutter" },
  "Standing desk": { about: "An electric desk that remembers four heights" },
  "Task chair": { about: "A mesh-backed chair with arms and lumbar that adjust" },
  "Filing cabinet": { about: "Three locking steel drawers on hidden casters" },
  "Conference table": { about: "A table for ten with power in the middle" },
  "Monitor arm": { about: "A gas-spring arm that frees the desk under a screen" },
  "Softshell jacket": { about: "A windproof work jacket with a fleece lining" },
  "Work boots": { about: "Waterproof boots with a composite toe" },
  "Merino base layer": { about: "A light wool layer that stays warm when damp" },
  "Hi-vis vest": { about: "A breathable vest with reflective tape front and back" },
  "Copy paper case": { about: "Ten reams of bright white 20 lb paper" },
  "Label printer tape": { about: "Five rolls of black-on-white laminated tape" },
  "Whiteboard kit": { about: "Markers, magnets, an eraser and cleaning spray" },
  "Archive boxes": { about: "Twelve lidded boxes that stack six high" },
  "Analytics seat": { about: "A year of reports and dashboards for one person" },
  "Backup licence": { about: "Nightly cloud backup for one server, for a year" },
  "Security suite": { about: "Endpoint protection for 25 devices, for a year" },
  "Design licence": { about: "A year of the full design toolset for one person" },
  "Pallet racking": { about: "A three-level bay rated for six pallets" },
  "Air compressor": { about: "A quiet 80 gallon compressor for shop tools" },
  "Forklift battery": { about: "A 36 volt battery that runs a full shift" },
  "Safety cabinet": { about: "A vented steel cabinet for flammable liquids" },
  "Coffee pallet": { about: "Forty cases of medium roast ground coffee" },
  "Snack assortment": { about: "Sixty single-serve snacks, sweet and salted" },
  "Bottled water case": { about: "Forty half-litre bottles of spring water" },
  "Tea selection": { about: "Eight black, green and herbal teas, 160 bags" },
};

/* What is true of everything in a category, for the products whose description says more. */
const CATEGORY_DETAILS: Readonly<Record<string, string>> = {
  Electronics: "Comes with a two-year warranty and works with Windows and macOS.",
  Furniture: "Ships flat, with tools and a five-year warranty.",
  Apparel: "Sizes XS to 3XL, machine washable.",
  "Office supplies": "Sold by the case, with free returns on unopened boxes.",
  Software: "Billed yearly, with onboarding and email support.",
  Industrial: "Delivered by freight, with installation on request.",
  Grocery: "At least six months of shelf life on arrival.",
};

const cents = (value: number) => Math.round(value * 100) / 100;

function productSeed(name: string, category: string, storefronts: string[]): Values {
  const { margin } = CATEGORIES[category];
  const price = LIST_PRICES[name];
  const about = `${PRODUCT_SEEDS[name].about}.`;
  return { name, listed: true, description: hashOf(name) % 2 ? `${about} ${CATEGORY_DETAILS[category]}` : about, category, price, cost: cents(price * (1 - margin)), storefronts };
}

/* ------------------------------------------------------------ customers */

export { PAYMENT_TERMS };
/** What a customer's credit limit was, as a share of what it is, before the year's one raise. */
export const CREDIT_STEPS = 0.5;

/** What each payment term means, in the words a shop owner would use: shown wherever one is picked or read. */
export const TERMS_MEAN: Readonly<Record<string, string>> = { "Due on receipt": "They pay as soon as they get the invoice", "Net 15": "They have 15 days to pay", "Net 30": "They have 30 days to pay", "Net 45": "They have 45 days to pay", "Net 60": "They have 60 days to pay" };
/** What a customer's less obvious fields mean, in a few words: under the field in the form, and after its name in the question. */
export const FIELD_MEANS: Readonly<Record<string, string>> = { segment: "what kind of customer", accountOwner: "who on your team looks after them", terms: "how long they have to pay", creditLimit: "the most they can owe you" };

/** What a payment term means, one of a person's own number of days included. */
export const termsMean = (terms: unknown): string | undefined => TERMS_MEAN[String(terms)] ?? (/^net \d+$/i.test(String(terms)) ? `They have ${String(terms).slice(4)} days to pay` : undefined);

/** The kinds a person can add one of by any name of their own. */
export type OwnKind = "customers" | "products";
export const isOwnKind = (kind: unknown): kind is OwnKind => kind === "customers" || kind === "products";
/** How many of each a person can add. */
export const MOST_OWN = 24;
const placesFor = (one: string, start: Values) => ({ one, /** What one nobody has named yet goes by. */ fresh: `New ${one}`, ids: Array.from({ length: MOST_OWN }, (_, at) => `own-${one}-${at + 1}`) as readonly string[], full: `The demo has room for ${MOST_OWN} ${one}s of your own, and it is full. Delete one first.`, start });
/** Where each is kept: its places, and what one holds until somebody says, which is nothing, since none of it is the app's to make up. */
export const OWN: Readonly<Record<OwnKind, ReturnType<typeof placesFor>>> = {
  customers: placesFor("customer", { contact: null, email: null, phone: null, segment: null, region: null, accountOwner: null, terms: null, creditLimit: null }),
  products: placesFor("product", { description: null, category: null, price: null, cost: null, storefronts: [] }),
};
/** Whether an id is a record a person added, whose name is theirs and which has no orders. */
export const isOwn = (id: unknown) => OWN.customers.ids.includes(String(id)) || OWN.products.ids.includes(String(id));
/** The one usual value a new customer has: the business's standard terms. It is shown already picked, in the form and in the question, and never filled in unseen. */
export const USUAL_TERMS = "Net 30";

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

/* What it may owe and how long it has are the ledger's too, which decides by them what is still unpaid. */
function customerSeed(name: string, segment: string, region: string, accountOwner: string): Values {
  return { name, listed: true, segment, region, ...contactOf(name), accountOwner, ...creditOf(name, segment) };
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
    for (const name of names) products.set(slugOf(name), productSeed(name, category, inOrder(soldOn.get(name) ?? [])));
  /* The places for the customers and products a person adds. What each is, is written when one is. */
  for (const [kind, held] of [["customers", customers], ["products", products]] as const) for (const id of OWN[kind].ids) held.set(id, { id, name: OWN[kind].fresh, listed: false, ...OWN[kind].start });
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
  products: OWN.products.ids.map((id) => ({ value: id, label: OWN.products.fresh })),
  customers: OWN.customers.ids.map((id) => ({ value: id, label: OWN.customers.fresh })),
  storefronts: STOREFRONT_OPTIONS.filter(({ label }) => !(STOREFRONTS as readonly string[]).includes(label)),
  accounts: ACCOUNT_SEEDS.filter(({ listed }) => !listed).map(({ name }) => ({ value: slugOf(name), label: name })),
  reports: SAVED_IDS.map((id) => ({ value: id, label: UNSAVED_NAME })),
  plans: PLAN_IDS.slice(PLAN_SEEDS.length).map((id) => ({ value: id, label: NEW_PLAN })),
};

/* ------------------------------------------------------------ the fields a change may write */

const field = {
  description: { kind: "text", label: "Description", description: "What the product is, as its page says it. The person's own words, or yours when they ask you to write it, saying only what they told you or the record shows.", maxLength: 300, singleLine: true, check: nameProblem, optional: true },
  productName: { kind: "text", label: "Product name", description: "What the product is called, exactly as the person said it. A new one always needs it; one with orders keeps the name they carry.", maxLength: 60, singleLine: true, check: nameProblem, optional: true },
  category: { kind: "choice", label: "Category", description: "The category it is filed under. Its past orders move with it.", options: asOptions(PRODUCT_CATEGORIES), other: ownWords, optional: true },
  price: { kind: "amount", label: "Price", description: "The list price in US dollars, for orders from now on. Past orders keep what was paid.", min: "0.01", max: "1000000000", optional: true },
  cost: { kind: "amount", label: "Cost", description: "What one costs the business, in US dollars.", min: "0", max: "1000000000", optional: true },
  customerName: { kind: "text", label: "Customer name", description: "What the customer is called, exactly as the person said it. A new one always needs it; one with orders keeps the name they carry.", maxLength: 60, singleLine: true, check: nameProblem, optional: true },
  contact: { kind: "text", label: "Contact", description: "The person to reach at the customer, as given; never one you made up.", maxLength: 60, singleLine: true, check: nameProblem, optional: true },
  email: { kind: "text", label: "Email", description: "The contact's email address, as given; never one you made up. Nothing is sent to it.", maxLength: 100, singleLine: true, check: emailProblem, optional: true },
  phone: { kind: "text", label: "Phone", description: "The contact's phone number, as given; never one you made up.", maxLength: 40, singleLine: true, check: phoneProblem, optional: true },
  segment: { kind: "choice", label: "Segment", description: "The kind of customer. Its past orders move with it.", options: asOptions(CUSTOMER_SEGMENTS), other: ownWords, optional: true },
  region: { kind: "choice", label: "Region", description: "Where the customer is based. An order keeps the region it shipped to.", options: asOptions(Object.keys(REGIONS)), other: ownWords, optional: true },
  accountOwner: { kind: "choice", label: "Account owner", description: "The person who looks after the account.", options: asOptions(PEOPLE), other: ownWords, optional: true },
  terms: { kind: "choice", label: "Payment terms", description: "How long the customer has to pay, in days: a number of weeks or months said is counted, so 2 weeks is Net 14 and never the nearest on the list.", options: asOptions(PAYMENT_TERMS), other: ownTerms, optional: true },
  creditLimit: { kind: "amount", label: "Credit limit", description: "The most the customer may owe at once, in US dollars.", min: "0", max: "10000000", optional: true },
  fee: { kind: "number", label: "Fee %", description: "The share of each sale the storefront keeps, as a percentage, from its next payout on.", min: 0, max: 50, optional: true },
  payout: { kind: "choice", label: "Payouts", description: "How often the storefront pays out.", options: asOptions(PAYOUTS), optional: true },
  into: { kind: "choice", label: "Paid into", description: "The bank account its payouts go to, from the next one on.", options: asOptions(PAID_INTO), optional: true },
  status: { kind: "choice", label: "Status", description: "Open sells; Paused keeps the storefront and stops new orders.", options: asOptions(STOREFRONT_STATUSES), optional: true },
  use: { kind: "choice", label: "Used for", description: "What the account is for.", options: asOptions(ACCOUNT_USES), other: ownWords, optional: true },
  owner: { kind: "choice", label: "Looked after by", description: "The person responsible for the account.", options: asOptions(PEOPLE), other: ownWords, optional: true },
  spendLimit: { kind: "amount", label: "Monthly budget", description: "What the person means to spend from the account in a month, in US dollars: the page warns near it and past it, and nothing is stopped at the bank. It is for a whole month: a cap on one payment or on who can pay is not something this app can set, so say so and change nothing. Moving money between the business's own accounts does not count.", min: "0", max: "100000000", optional: true },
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
  kind: { kind: "choice", label: "Plan", description: "What it is: a follow-up with a customer, a promotion or a restock of a product, or anything else they are planning, in their own short words (Trade show).", options: PLAN_KINDS.map(({ value, label }) => ({ value, label })), other: ownWords, optional: true },
  about: { kind: "record", label: "About", description: "The customer a follow-up is with, or the product a promotion or a restock is of, by its exact name. Leave it out for a plan of their own kind that is about neither.", entity: PLAN_SUBJECT, check: (id: string) => (planSubject(id) ? null : "must be one of the business's customers or products, by its exact name"), optional: true },
  date: { kind: "date", label: "Date", description: `The day it is on, or starts on, as YYYY-MM-DD: ${LEDGER_TODAY} to ${CALENDAR_END}.`, min: LEDGER_TODAY, max: CALENDAR_END, optional: true },
  days: { kind: "number", label: "Days", description: "How many days it runs, 1 when it is a single day.", min: 1, max: LONGEST_PLAN, optional: true },
} as const satisfies ParamSpec;

/** What can be set on each kind of record: the one list the form, Rift AI's tool, an agent's preview, the readout and the record's own page are drawn from. */
export const CATALOGUE_FIELDS = {
  products: { name: field.productName, category: field.category, description: field.description, price: field.price, cost: field.cost },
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
export const NOT_GIVEN = "Not set";
/** A field's value as a person reads it: money, a percentage, or the choice's own words. `called` is what a plan is told of the records a person added (recordNow). */
export function fieldText(kind: CatalogueKind, name: string, value: unknown, called?: unknown): string {
  const spec = (CATALOGUE_FIELDS[kind] as ParamSpec)[name];
  if (kind === "reports") return name === "name" ? String(value) : settingLabel(name as ReportField, value);
  if (kind === "plans" && value == null) return "Not set";
  if (isOwnKind(kind) && value == null) return NOT_GIVEN;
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
    return checked.ok && (checked.params.about || !planKind(checked.params.kind).on) && checked.params.date ? { ...clean, ...planFields(checked.params) } : clean;
  }
  if (kind === "products" && Array.isArray(edit.storefronts)) clean.storefronts = STOREFRONT_OPTIONS.map(({ value }) => value).filter((id) => (edit.storefronts as unknown[]).includes(id));
  for (const [name, spec] of Object.entries(CATALOGUE_FIELDS[kind] as ParamSpec)) {
    /* A name is only ever given to a record a person added: a seeded one's is on its orders. */
    if (!(name in edit) || (name === "name" && !isOwn(id))) continue;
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
  return { kind, about: given.about ?? null, date: given.date, days: Math.round(Number(given.days)) || 1, name: planName(kind, aboutName(given.about, given.called), given.date) };
}

/* What a plan is about, by the name a person gave it when it is one they added. */
const aboutName = (about: unknown, called?: unknown): string => (about == null ? "" : (called as Record<string, string> | undefined)?.[String(about)] ?? String(seededRecord(String(about))?.name ?? about));

/** The names of the customers and products a person has added, by id, as the edits leave them, one deleted since included unless `listed`; undefined when there are none. */
export function calledIn(edits: FlatEdits, listed = false): Record<string, string> | undefined {
  const named = [...OWN.customers.ids, ...OWN.products.ids].flatMap((id) => (edits[id]?.name && (!listed || edits[id].listed) ? [[id, String(edits[id].name)] as const] : []));
  return named.length ? Object.fromEntries(named) : undefined;
}

/** What a new customer's or product's edit holds: every field, blank where nothing was given, so nothing is left of one that had its place before. One deleted and added again, given no name, comes back as it was. */
export function ownFields(kind: OwnKind, values: Values, params: Values = {}): Values {
  const given = fieldsFrom(kind, params);
  if (!isOwn(values.id) || !given.name) return { listed: true, ...given };
  return { listed: true, ...OWN[kind].start, ...given };
}

/** Where one of this name goes: the one that has it now or had it before it was deleted, or the first place free. Undefined when there is no room. */
export const ownPlace = (kind: OwnKind, name: string, edits: FlatEdits = {}): string | undefined =>
  recordIdNamed(kind, name, edits) ?? OWN[kind].ids.find((id) => !catalogueRecord(id, edits)!.listed && sameName(String(catalogueRecord(id, edits)!.name), name)) ?? recordIdNamed(kind, OWN[kind].fresh, edits);

/** What an add is given, before it is checked: the name it was asked for by, wherever that was put. */
export const ownAsked = (kind: OwnKind, named: readonly string[], params: unknown): Values => {
  const given = typeof params === "object" && params !== null ? (params as Values) : {};
  const name = given.name ?? named.find((each) => !sameName(each.trim(), OWN[kind].fresh));
  return name === undefined ? given : { ...given, name };
};

/** One to add, from its checked params: the place it takes, and what it is given there. One the demo held before keeps the name it had. */
export function ownToAdd(kind: OwnKind, params: ParamValues = {}, edits: FlatEdits = {}): { id: string; params: ParamValues } | { problem: string } {
  const { name, ...rest } = params;
  if (!name) return { problem: `Give the ${OWN[kind].one} a name.` };
  const id = ownPlace(kind, String(name), edits);
  if (!id) return { problem: OWN[kind].full };
  return { id, params: sameName(String(catalogueRecord(id, edits)!.name), String(name)) ? rest : params };
}

/** Why one can't go by a name as things stand: another one does, or the app keeps it for something. Null when it can. */
function ownNameProblem(own: OwnKind, name: string, edits: FlatEdits, self?: string): string | null {
  const slug = slugOf(name);
  const { one } = OWN[own];
  const label = CATALOGUE_FIELDS[own].name.label;
  const taken = (by: string) => `${label} cannot be "${name}": ${by} is called that.`;
  if (Object.values(OWN).some(({ fresh }) => sameName(name, fresh)) || isOwn(slug) || slug === "none" || /^ord-\d/.test(slug)) return `${label} cannot be "${name}", which the app uses itself.`;
  const kind = kindOfId(slug);
  if (kind) return taken(kind === own ? `${catalogueRecord(slug, edits)!.listed ? `another ${one}` : `a ${one} you deleted`}` : slug === DIRECT_SALES_ID ? "the app's own list of sales" : `one of your ${kind}`);
  /* A plan finds a customer or a product by its name alone, so the two never share one. */
  const other = ([own, own === "customers" ? "products" : "customers"] as const).find((each) => listedRecords(each, edits).some(({ id, values }) => id !== self && isOwn(id) && (sameName(String(values.name), name) || (slug !== "" && slugOf(String(values.name)) === slug))));
  return other ? taken(other === own ? `another ${one}` : `one of your ${other}`) : null;
}

/* What is one record's own, so it is set for one at a time. */
const PERSONAL: Readonly<Record<OwnKind, readonly string[]>> = { customers: ["name", "contact", "email", "phone"], products: ["name", "description"] };

/* Why customers or products can't be added or changed as an action would leave them. */
function ownProblem(kind: OwnKind, adding: boolean, params: ParamValues, edits: FlatEdits, ids: readonly string[]): string | null {
  const { one, fresh } = OWN[kind];
  const spec = CATALOGUE_FIELDS[kind] as ParamSpec;
  const itsOwn = (name: unknown) => `${spec.name.label} cannot be changed for ${String(name)}: its orders carry it.`;
  if (adding) {
    if (ids.length !== 1) return ids.length ? `Add one ${one} at a time.` : null;
    const now = catalogueRecord(ids[0], edits);
    if (now?.listed) return `${String(now.name)} is already one of your ${kind}.`;
    if (!isOwn(ids[0])) return params.name ? itsOwn(now?.name) : null;
    return params.name ? ownNameProblem(kind, String(params.name), edits, ids[0]) : sameName(String(now?.name), fresh) ? `Give the ${one} a name.` : null;
  }
  const personal = PERSONAL[kind].filter((name) => params[name] !== undefined);
  if (!personal.length) return null;
  if (ids.length > 1) return `Give ${personal.map((name) => spec[name].label.toLowerCase()).join(" and ")} to one ${one} at a time.`;
  if (params.name && ids[0] && !isOwn(ids[0])) return itsOwn(nameNow(ids[0], edits));
  return params.name ? ownNameProblem(kind, String(params.name), edits, ids[0]) : null;
}

/** The answers of their own people have given a field so far, as the edits leave them: what a list offers beside its own choices, so a category typed once is picked the next time. */
export function ownChoices(kind: CatalogueKind, name: string, edits: FlatEdits = {}, listed?: readonly { value: string }[]): string[] {
  const spec = (CATALOGUE_FIELDS[kind] as ParamSpec)[name];
  if (spec?.kind !== "choice" || !spec.other) return [];
  const known = new Set((listed ?? spec.options).map(({ value }) => value));
  const found = Object.entries(edits).flatMap(([id, edit]) => (typeof edit[name] === "string" && !known.has(edit[name]) && !id.startsWith("ORD-") && kindOfId(id) === kind && catalogueRecord(id, edits)!.listed ? [edit[name]] : []));
  return [...new Set(found)];
}

/** Params as a model or a person gives them: a record named by its name is its id, and an answer someone gave before, in any case, is that one again. */
export const namedIds = (spec: ParamSpec | undefined, params: unknown, edits: FlatEdits = {}): unknown => {
  if (typeof params !== "object" || params === null || !spec) return params;
  const idOf = (name: string) => recordIdNamed("customers", name, edits) ?? recordIdNamed("products", name, edits) ?? (kindOfId(slugOf(name)) ? slugOf(name) : name);
  const again = (name: string, value: string) => CATALOGUE_KINDS.filter((kind) => (CATALOGUE_FIELDS[kind] as ParamSpec)[name]?.label === spec[name].label).flatMap((kind) => ownChoices(kind, name, edits)).find((each) => sameName(each, value.trim())) ?? value;
  return Object.fromEntries(Object.entries(params).map(([name, value]) => {
    const kind = spec[name];
    /* A model may give a choice by the words the person read, a storefront's name for its id. */
    const picked = (each: unknown) => (kind?.kind === "choice" && typeof each === "string" ? (kind.options.find(({ label }) => sameName(label, each.trim()))?.value ?? each) : each);
    if (kind?.kind === "choice" && !kind.other) return [name, Array.isArray(value) ? value.map(picked) : picked(value)];
    return [name, typeof value !== "string" ? value : kind?.kind === "record" ? idOf(value) : kind?.kind === "choice" && kind.other ? again(name, value) : value];
  }));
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
    if (on && !plan.about) return `Say which ${on === "customers" ? "customer the follow-up is with" : `product the ${label.toLowerCase()} is of`}.`;
    if (on && planSubject(plan.about) !== on) return `A ${label.toLowerCase()} is ${on === "customers" ? "with a customer" : "of a product"}, and ${about} is a ${on === "customers" ? "product" : "customer"}.`;
    if (plan.about && (adding || params.about) && !catalogueRecord(String(plan.about), edits)?.listed) return `${about} is not in your ${planSubject(plan.about)} now.`;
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
  /* A new product goes on storefronts the business has. */
  const away = action === "add-product" && Array.isArray(params?.storefronts) ? params.storefronts.find((id) => !catalogueRecord(String(id), edits)?.listed) : undefined;
  if (away) return `${storefrontName.get(String(away)) ?? String(away)} is not one of the storefronts the business has. Add it first (add-storefront).`;
  for (const kind of ["customers", "products"] as const) if (action === `add-${OWN[kind].one}` || action === `edit-${OWN[kind].one}`) return ownProblem(kind, action.startsWith("add-"), params ?? {}, edits, ids);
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
 * customer or a product a person added is named by the name that one goes by now, and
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

/** What to say when an add names a storefront or an account the app does not connect to: one is a service to connect, never a name to type. */
export const cannotAdd = (kind: Exclude<CatalogueKind, OwnKind>, names: readonly string[], edits: FlatEdits = {}) =>
  `${names.slice(0, 5).join(", ")} cannot be connected here. The ${kind} there are to connect: ${waitingRecords(kind, edits).map(({ label }) => label).join(", ") || "none left"}.`;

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

/** A table's rows for a kind: what the orders add up to for each record the business has, with the record's own fields; a record with no order in the table's months has its fields and no sales, so the list holds everyone the business knows. */
export function catalogueRows(kind: CatalogueKind, ledger: readonly unknown[], summed: readonly DataTableRow[], blank: Values): DataTableRow[] {
  const edits = editsOf(ledger);
  const sums = new Map(summed.map((row) => [row.id, row.values]));
  return listedRecords(kind, edits).flatMap(({ id, values }) => {
    const name = String(values.name);
    const sales = sums.get(name);
    return [{ id: name, values: { ...blank, ...sales, ...values, [NAME_COLUMN[kind]]: name, ...(kind === "products" ? { storefronts: sellsOn(values, edits) } : {}) } }];
  });
}

/** Columns with the answers people gave of their own beside each one's choices, so a table is filtered by those too. An order's category and segment are its product's and its customer's. */
export function columnsNow<C extends { key: string; options?: readonly { value: string; label: string }[] }>(table: CatalogueKind | "orders", columns: readonly C[], edits: FlatEdits): C[] {
  const fieldOf = (key: string): [CatalogueKind, string] => (table !== "orders" ? [table, key] : key === "category" ? ["products", key] : ["customers", key]);
  return columns.map((column) => {
    if (!column.options || (table === "orders" && !["category", "segment", "accountOwner"].includes(column.key))) return column;
    const own = ownChoices(...fieldOf(column.key), edits, column.options);
    return own.length ? { ...column, options: [...column.options, ...own.map((value) => ({ value, label: value }))] } : column;
  });
}

/** The column that carries a record's name, in its table and on an order. */
export const NAME_COLUMN: Readonly<Record<CatalogueKind, string>> = { products: "product", customers: "customer", storefronts: "storefront", accounts: "account", reports: "report", plans: "plan" };

/** Where each kind a person makes is kept: its places, and what the first free one is asked for by. */
export const PLACES: Readonly<Record<MadeKind, { ids: readonly string[]; fresh: string }>> = { reports: { ids: SAVED_IDS, fresh: UNSAVED_NAME }, plans: { ids: PLAN_IDS, fresh: NEW_PLAN } };

/**
 * The id of the record a person or a model names. Anything seeded is its name as
 * a slug; a customer or a product a person added, a saved report or a plan is found by the
 * name it goes by, or by its id, and "New customer", "New product", "New report" or "New plan"
 * is the first place that is free. A plan is
 * found without its day too, when only one reads that way. Undefined when there is none.
 */
export function recordIdNamed(kind: CatalogueKind, name: string, edits: FlatEdits = {}): string | undefined {
  const slug = slugOf(name);
  if (isOwnKind(kind)) {
    if (sameName(name.trim(), OWN[kind].fresh)) return OWN[kind].ids.find((id) => !catalogueRecord(id, edits)!.listed);
    const own = OWN[kind].ids.filter((id) => edits[id]?.listed === true);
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
