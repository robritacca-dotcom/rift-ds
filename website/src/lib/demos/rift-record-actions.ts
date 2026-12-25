/**
 * What can be done to the Rift demo's products, customers, storefronts, accounts, saved reports and calendar plans: add
 * one, change any of its fields, delete it, and for products, move many prices
 * by a percentage and put them on or take them off a storefront. Each row is an
 * app action like an order's (lib/order-actions.ts lists the two together), so
 * the page, Rift AI and an agent over MCP make it the same way, with the same
 * card, permission, toast and Undo.
 *
 * What each edit takes is the kind's own field list (CATALOGUE_FIELDS in
 * rift-catalogue.ts): a field added there can be set from everywhere the same
 * day. Client-safe, and it imports nothing of the orders' actions.
 */

import { defineAppAction, type ActionQuestion, type AppActionRow } from "./engine/actions";
import type { ActionImpact } from "rift-ds/chat/actions";
import type { ParamSpec, ParamValues } from "./engine/params";
import { CATALOGUE_FIELDS, DIRECT_SALES, STOREFRONT_OPTIONS, MOST_CUSTOMERS, NOT_GIVEN, UNLISTED, customerFields, fieldText, fieldsFrom, isOwnCustomer, planFields, slugOf, reportFields, storefrontNames, type CatalogueKind } from "./rift-catalogue";
import { MOST_PLANS, dayWords } from "./rift-plans";
import { REPORT_FIELDS, REPORT_NAME, SAVED_REPORTS, reportFacts, reportSettings } from "./report-settings";

type Values = Record<string, unknown>;

export type RecordActionId =
  | "add-product"
  | "edit-product"
  | "adjust-price"
  | "sell-on"
  | "stop-selling-on"
  | "delete-product"
  | "add-customer"
  | "edit-customer"
  | "delete-customer"
  | "add-storefront"
  | "edit-storefront"
  | "delete-storefront"
  | "route-sales"
  | "add-account"
  | "edit-account"
  | "delete-account"
  | "add-report"
  | "edit-report"
  | "delete-report"
  | "add-plan"
  | "edit-plan"
  | "delete-plan";

export type RecordAction = AppActionRow<Values, Values> & { id: RecordActionId; entity: CatalogueKind; asks: readonly ActionQuestion[] };

/** The word for one of a kind, and for where it is kept. */
export const KIND_WORDS: Readonly<Record<CatalogueKind, { one: string; many: string }>> = {
  products: { one: "product", many: "products" },
  customers: { one: "customer", many: "customers" },
  storefronts: { one: "storefront", many: "storefronts" },
  accounts: { one: "account", many: "accounts" },
  reports: { one: "report", many: "reports" },
  plans: { one: "plan", many: "plans" },
};

/** A name as an owner: "eBay's", "Work boots'". */
export const possessive = (name: string) => `${name}${name.endsWith("s") ? "'" : "'s"}`;

/** The lowest and highest percentage a price can be moved by at once. */
const PERCENT = { min: -90, max: 500 };
const PRICE = { min: 0.01, max: 100_000 };

/** The feature a kind belongs to, as Permissions lists it. */
export const FEATURE_OF: Readonly<Record<CatalogueKind, string>> = { products: "products", customers: "customers", storefronts: "storefronts", accounts: "accounts", reports: "reports", plans: "calendar" };

const gone = (values: Values) => (values.listed ? null : "not in the list");

function row(kind: CatalogueKind, input: { id: RecordActionId; label: string; description: string; done: string; verb: string; icon: string; confirm: (these: string) => string; effect: (count: number) => string; destructive?: boolean; /** High only for money that moves, prices across many, or a record deleted: those start on Ask first. */ impact: ActionImpact; params?: ParamSpec; /** What is asked when a request leaves it out, each input it needs among them. */ asks: readonly ActionQuestion[]; skip?: (values: Values) => string | null; apply: (values: Values, params?: ParamValues) => Values }): RecordAction {
  const { destructive = false, impact, skip = gone, ...rest } = input;
  return defineAppAction<Values, Values>({ ...rest, skip, entity: kind, needs: { [FEATURE_OF[kind]]: "write" }, impact, risk: destructive ? "destructive" : "safe", undo: "revert" }) as RecordAction;
}

/* What each action asks when a request leaves it out: which record, then the inputs its form has that are the person's to decide. What a record already says of itself (a marketplace's kind) is never asked, and what has a usual value (a customer's segment, its owner) is only shown on the card. record-questions.test.ts holds every answer to what the action takes. */
const MOST_OPTIONS = 5;
/* A question over a closed list: its first few, with room to type another when there are more. */
const pick = (ask: string, labels: readonly string[]): ActionQuestion => ({ ask, options: labels.slice(0, MOST_OPTIONS), other: labels.length > MOST_OPTIONS });
/* One input of the form, asked by the form's own label, with the form's own choices unless it is given others. */
const input = (spec: ParamSpec, param: string, given: Partial<ActionQuestion> = {}): ActionQuestion => {
  const field = spec[param];
  const own = field.kind === "choice" && !given.from ? pick("", field.options.map(({ label }) => label)) : { other: true };
  return { ...own, ...given, param, ask: `${field.label}?` };
};
const which = (kind: CatalogueKind): ActionQuestion => ({ ask: `Which ${KIND_WORDS[kind].one}?`, from: `the ${KIND_WORDS[kind].many} the business has now`, other: true });
const whichNew = (kind: CatalogueKind) => pick(`Which ${KIND_WORDS[kind].one}?`, UNLISTED[kind].map(({ label }) => label));
/* An edit's form shows every field, so what is asked is which of them. */
const whatChanges = (spec: ParamSpec, names: readonly string[] = Object.keys(spec), more = false): ActionQuestion => {
  const asked = pick("What should change?", names.map((name) => spec[name].label));
  return more ? { ...asked, other: true } : asked;
};
/* The answer that leaves a detail out: only the person can know it, so none is offered. */
const LATER = "Add it later";

const poolOf = (kind: CatalogueKind) => UNLISTED[kind].map(({ label }) => label).join(", ");

const adding = (kind: CatalogueKind, id: RecordActionId, impact: ActionImpact, from: string, asks: readonly ActionQuestion[]) =>
  row(kind, {
    id,
    label: `Add ${KIND_WORDS[kind].one}`,
    description: `Adds a ${KIND_WORDS[kind].one} ${from}: ${poolOf(kind)}. Each comes with sensible values; give a param to start it with another.`,
    done: "added",
    verb: "Add",
    icon: "add",
    confirm: (these) => `Yes, add ${these}`,
    impact,
    effect: (count) => (count === 1 ? `It joins your ${KIND_WORDS[kind].many} now.` : `They join your ${KIND_WORDS[kind].many} now.`),
    params: CATALOGUE_FIELDS[kind],
    skip: (values) => (values.listed ? "already there" : null),
    asks: [whichNew(kind), ...asks],
    apply: (_values, params) => ({ listed: true, ...fieldsFrom(kind, params) }),
  });

const editing = (kind: CatalogueKind, id: RecordActionId, impact: ActionImpact) =>
  row(kind, {
    id,
    label: `Edit ${KIND_WORDS[kind].one}`,
    description: `Changes any field of one ${KIND_WORDS[kind].one}, or the same field on several. Give only the params that change; the rest stay as they are.`,
    done: "updated",
    verb: "Update",
    icon: "edit",
    confirm: (these) => `Yes, update ${these}`,
    impact,
    effect: (count) => (count === 1 ? "Only these fields change." : "Only these fields change, on each of them."),
    params: CATALOGUE_FIELDS[kind],
    apply: (_values, params) => fieldsFrom(kind, params),
    asks: [which(kind), whatChanges(CATALOGUE_FIELDS[kind])],
  });

const deleting = (kind: CatalogueKind, id: RecordActionId, stays: string) =>
  row(kind, {
    id,
    label: `Delete ${KIND_WORDS[kind].one}`,
    description: `Deletes ${KIND_WORDS[kind].many} from the business. ${stays}`,
    done: "deleted",
    verb: "Delete",
    icon: "delete",
    confirm: (these) => `Yes, delete ${these}`,
    effect: () => stays,
    destructive: true,
    impact: "high",
    apply: () => ({ listed: false }),
    asks: [which(kind)],
  });

const percent = { percent: { kind: "number", label: "Change by %", description: "The percentage to move each price by: 10 raises it, -10 lowers it.", ...PERCENT } } as const satisfies ParamSpec;
const storefront = { storefront: { kind: "choice", label: "Storefront", description: "The storefront, by its id.", options: STOREFRONT_OPTIONS } } as const satisfies ParamSpec;
const placesOf = (values: Values) => (values.storefronts as string[] | undefined) ?? [];

export const RECORD_ACTIONS: Record<RecordActionId, RecordAction> = {
  "add-product": adding("products", "add-product", "medium", "from the demo's ready-made ones", [input(CATALOGUE_FIELDS.products, "price", { options: ["Its list price"] }), input(CATALOGUE_FIELDS.products, "description")]),
  "edit-product": { ...editing("products", "edit-product", "medium"), also: (params) => (params.price === undefined ? [] : ["adjust-price"]) },
  "adjust-price": row("products", {
    id: "adjust-price",
    asks: [which("products"), input(percent, "percent", { options: ["Up 5%", "Up 10%", "Down 10%"] })],
    label: "Change prices",
    description: "Raises or lowers the list price of any set of products by a percentage: 10 raises each by 10%, -15 lowers each by 15%. For one product's exact price use edit-product. Every storefront sells at the one price. Past orders keep what was paid.",
    done: "repriced",
    verb: "Change the price of",
    icon: "price_change",
    confirm: (these) => `Yes, change the price of ${these}`,
    effect: () => "New orders use the new price. Past orders keep what was paid.",
    impact: "high",
    params: percent,
    apply: (values, params) => {
      const by = Number(params?.percent) || 0;
      return by ? { price: Math.min(PRICE.max, Math.max(PRICE.min, Math.round(Number(values.price) * (100 + by)) / 100)) } : {};
    },
  }),
  "sell-on": row("products", {
    id: "sell-on",
    asks: [which("products"), input(storefront, "storefront", { from: "the ones it is not on yet", other: false })],
    label: "Sell on a storefront",
    description: "Puts products on one storefront, beside the ones they already sell on.",
    done: "put on a storefront",
    verb: "Sell",
    icon: "add_business",
    confirm: (these) => `Yes, sell ${these} there`,
    impact: "medium",
    effect: (count) => (count === 1 ? "It goes on sale there at its list price." : "They go on sale there at their list prices."),
    params: storefront,
    apply: (values, params) => (params?.storefront && !placesOf(values).includes(String(params.storefront)) ? { storefronts: STOREFRONT_OPTIONS.map(({ value }) => value).filter((id) => id === params.storefront || placesOf(values).includes(id)) } : {}),
  }),
  "stop-selling-on": row("products", {
    id: "stop-selling-on",
    asks: [which("products"), input(storefront, "storefront", { from: "the ones it sells on", other: false })],
    label: "Take off a storefront",
    description: "Takes products off one storefront. They stay on the others.",
    done: "taken off a storefront",
    verb: "Take off",
    icon: "remove_shopping_cart",
    confirm: (these) => `Yes, take ${these} off it`,
    impact: "medium",
    effect: (count) => (count === 1 ? "It stays on its other storefronts." : "They stay on their other storefronts."),
    params: storefront,
    apply: (values, params) => (placesOf(values).includes(String(params?.storefront)) ? { storefronts: placesOf(values).filter((id) => id !== params?.storefront) } : {}),
  }),
  "delete-product": deleting("products", "delete-product", "Past orders keep the product's name."),
  "add-customer": row("customers", {
    id: "add-customer",
    asks: [input(CATALOGUE_FIELDS.customers, "name", { options: [] }), input(CATALOGUE_FIELDS.customers, "contact", { options: [LATER] }), input(CATALOGUE_FIELDS.customers, "email", { options: [LATER] }), input(CATALOGUE_FIELDS.customers, "terms")],
    label: "Add customer",
    description: `Adds one customer ahead of their first order, by any name the person gives (name), with who to reach there and their terms; anyone who has bought something is already in the list. It has no orders until they buy. Only the name is needed: the rest starts at sensible values, and a contact, an email or a phone nobody gave stays empty. Up to ${MOST_CUSTOMERS} can be added. Adding one that was deleted brings it back.`,
    done: "added",
    verb: "Add",
    icon: "add",
    confirm: (these) => `Yes, add ${these}`,
    impact: "low",
    effect: () => "It joins your customers now, with no orders yet.",
    params: CATALOGUE_FIELDS.customers,
    skip: (values) => (values.listed ? "already there" : null),
    apply: (values, params) => customerFields(values, params),
  }),
  "edit-customer": { ...editing("customers", "edit-customer", "medium"), asks: [which("customers"), whatChanges(CATALOGUE_FIELDS.customers, ["contact", "email", "terms", "creditLimit", "accountOwner"], true)] },
  "delete-customer": deleting("customers", "delete-customer", "Their past orders stay."),
  "add-storefront": { ...adding("storefronts", "add-storefront", "medium", "you can connect", [input(CATALOGUE_FIELDS.storefronts, "into", { from: "the connected ones", other: false }), input(CATALOGUE_FIELDS.storefronts, "payout")]), also: (params) => (params.into === undefined ? [] : ["route-sales"]), skip: (values) => (values.direct ? "not a storefront" : values.listed ? "already there" : null) },
  "edit-storefront": { ...editing("storefronts", "edit-storefront", "medium"), also: (params) => (params.into === undefined ? [] : ["route-sales"]) },
  "delete-storefront": deleting("storefronts", "delete-storefront", "Its past orders stay, and products stop selling there."),
  "route-sales": row("storefronts", {
    id: "route-sales",
    asks: [which("storefronts"), input(CATALOGUE_FIELDS.storefronts, "into", { from: "the connected ones", other: false })],
    label: "Choose payout account",
    description: `Chooses the bank account some sales are paid into: any storefronts, and "${DIRECT_SALES}" for what is sold by phone, through a partner or in the field. Name them by record; into is a connected account, never a credit card. It starts with the next payout: money already paid stays where it is.`,
    done: "sent to a new account",
    verb: "Change account",
    icon: "account_balance",
    confirm: (these) => `Yes, change where ${these} pays in`,
    impact: "high",
    effect: () => "It starts with the next payout. Money already paid stays where it is.",
    params: { into: { ...CATALOGUE_FIELDS.storefronts.into, optional: false } },
    skip: (values) => (values.direct || values.listed ? null : "not in the list"),
    apply: (_values, params) => fieldsFrom("storefronts", params),
  }),
  "add-account": { ...adding("accounts", "add-account", "medium", "you can connect (sample data: no bank is contacted and no login is asked for)", []), label: "Connect account", done: "connected", verb: "Connect", icon: "add_link", confirm: (these) => `Yes, connect ${these}`, effect: () => "It joins your accounts through Plaid, with sample data. No bank is contacted." },
  "edit-account": editing("accounts", "edit-account", "medium"),
  "delete-account": { ...deleting("accounts", "delete-account", "Its spending leaves the page, and payouts due to it go to another account. The account at the bank is untouched."), label: "Disconnect account", done: "disconnected", verb: "Disconnect", icon: "link_off", confirm: (these) => `Yes, disconnect ${these}`, description: "Disconnects bank accounts or credit cards from the app: they leave the page. Nothing happens at the bank." },
  "add-report": row("reports", {
    id: "add-report",
    asks: [input({ name: REPORT_NAME }, "name", { from: "a name that says what it shows, and one other short name" })],
    label: "Save report",
    description: `Saves a report: its settings, never its figures, so it is worked out afresh each time it opens. Name the record "New report". Give name only when the person names it: otherwise it is named from its settings. Up to ${SAVED_REPORTS} can be saved.`,
    done: "saved",
    verb: "Save",
    icon: "bookmark_add",
    confirm: (these) => `Yes, save ${these}`,
    impact: "none",
    effect: () => "It joins your saved reports, and stays up to date as orders change.",
    params: { name: REPORT_NAME, ...REPORT_FIELDS },
    skip: (values) => (values.listed ? "already saved" : null),
    apply: (_values, params) => ({ listed: true, ...reportFields({ ...params, named: params?.name }) }),
  }),
  "edit-report": row("reports", {
    id: "edit-report",
    asks: [which("reports"), whatChanges({ name: REPORT_NAME, ...REPORT_FIELDS }, ["name", "measure", "group", "dates", "compare"])],
    label: "Update report",
    description: "Renames a saved report (name), or changes its settings: its dates, filters, measures or groups. A name a person gave stays until they change it; any other follows the settings. Give only what changes. The reports that come with the app cannot be changed: save one as a report of its own instead.",
    done: "updated",
    verb: "Update",
    icon: "edit",
    confirm: (these) => `Yes, update ${these}`,
    impact: "low",
    effect: () => "A name you gave it stays; any other follows its settings.",
    params: { name: REPORT_NAME, ...REPORT_FIELDS },
    apply: (values, params) => reportFields({ ...values, ...params, named: params?.name ?? values.named }),
  }),
  "delete-report": { ...deleting("reports", "delete-report", "The orders and accounts it reads are untouched."), description: "Deletes saved reports. The orders and accounts they read are untouched, and the reports that come with the app stay.", impact: "medium" },
  "add-plan": row("plans", {
    id: "add-plan",
    asks: [input(CATALOGUE_FIELDS.plans, "kind"), input(CATALOGUE_FIELDS.plans, "about", { from: "real customers for a follow-up, real products for a promotion or a restock" }), input(CATALOGUE_FIELDS.plans, "date", { from: "two or three days ahead" })],
    label: "Add plan",
    description: `Puts a plan on the calendar: a follow-up with a customer, or a promotion or a restock of a product, on a day. Name the record "New plan"; it is named from what it is about and its day. One at a time, up to ${MOST_PLANS} in all. It is a note of what is planned: nothing is sent, ordered or discounted.`,
    done: "added",
    verb: "Add",
    icon: "add",
    confirm: (these) => `Yes, add ${these}`,
    impact: "low",
    effect: () => "It goes on your calendar. Nothing is sent, ordered or discounted.",
    params: { ...CATALOGUE_FIELDS.plans, kind: { ...CATALOGUE_FIELDS.plans.kind, optional: false }, about: { ...CATALOGUE_FIELDS.plans.about, optional: false }, date: { ...CATALOGUE_FIELDS.plans.date, optional: false } },
    skip: (values) => (values.listed ? "already there" : null),
    apply: (values, params) => ({ listed: true, ...planFields({ ...params, called: values.called }) }),
  }),
  "edit-plan": row("plans", {
    id: "edit-plan",
    asks: [which("plans"), whatChanges(CATALOGUE_FIELDS.plans)],
    label: "Edit plan",
    description: "Moves a plan to another day, or changes what it is, who or what it is about, or how long it runs. Give only what changes. Its name follows.",
    done: "updated",
    verb: "Update",
    icon: "edit",
    confirm: (these) => `Yes, update ${these}`,
    impact: "low",
    effect: () => "Its name follows what it is about and its day.",
    params: CATALOGUE_FIELDS.plans,
    apply: (values, params) => planFields({ ...values, ...params }),
  }),
  "delete-plan": { ...deleting("plans", "delete-plan", "The customer or product it is about is untouched."), description: "Takes plans off the calendar. The customers and products they are about are untouched.", impact: "low" },
};

const customerParams = (action: RecordActionId, { name, contact, email, phone, ...rest }: ParamSpec, ids: readonly string[]): ParamSpec =>
  action === "add-customer" ? { name: { ...name, optional: false }, contact, email, phone, ...rest } : { ...(ids.length === 1 ? { ...(isOwnCustomer(ids[0]) ? { name } : {}), contact, email, phone } : {}), ...rest };

/** What an action takes as things stand, for the form and Rift AI alike: a storefront to sell on is one the business has, and an account sales go into is one that is connected. Given the records it is for, a new customer must have a name, only one a person added can be given another, and who to reach is set for one at a time. */
export function paramsNow(action: RecordActionId, listed: (id: string) => boolean, ids?: readonly string[]): ParamSpec {
  const all = (RECORD_ACTIONS[action].params ?? {}) as ParamSpec;
  const own = !ids || RECORD_ACTIONS[action].entity !== "customers" ? all : customerParams(action, all, ids);
  const { into, storefront: place } = own;
  return {
    ...own,
    ...(into?.kind === "choice" ? { into: { ...into, options: into.options.filter(({ value }) => listed(slugOf(value))) } } : {}),
    ...(place?.kind === "choice" ? { storefront: { ...place, options: place.options.filter(({ value }) => listed(value)) } } : {}),
  };
}

export const RECORD_ACTION_IDS = Object.keys(RECORD_ACTIONS) as RecordActionId[];

/** Whether an action is one on a record of the catalogue, not on an order. */
export const isRecordAction = (id: unknown): id is RecordActionId => typeof id === "string" && Object.hasOwn(RECORD_ACTIONS, id);

/** The actions on a kind of record, in the catalogue's order. */
export const actionsOn = (kind: CatalogueKind): RecordAction[] => Object.values(RECORD_ACTIONS).filter((action) => action.entity === kind);
/** The action that adds a record of a kind, and the one that edits it. */
export const addActionOf = (kind: CatalogueKind) => `add-${KIND_WORDS[kind].one}` as RecordActionId;
export const editActionOf = (kind: CatalogueKind) => `edit-${KIND_WORDS[kind].one}` as RecordActionId;

/* ------------------------------------------------------------ the words of a change */

/** The most records a change is spelled out for, one line each; past it, a line for each field. */
export const SPELLED_OUT = 8;

const count = (n: number, one: string, many: string) => `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;
/** "Work boots", or "3 products". */
export const recordsNamed = (kind: CatalogueKind, before: readonly Values[]) => (before.length === 1 ? String(before[0].name) : count(before.length, KIND_WORDS[kind].one, KIND_WORDS[kind].many));

/** The records a change is to, as they read once it is made: a report just saved, a plan or a customer just added has no name before that. */
export const changeNamed = (id: RecordActionId, before: readonly Values[], params?: ParamValues) =>
  recordsNamed(RECORD_ACTIONS[id].entity, id === addActionOf(RECORD_ACTIONS[id].entity) ? before.map((values) => ({ ...values, ...RECORD_ACTIONS[id].apply(values, params) })) : before);

/* What a field held across some records: its value, or its range when they differ. */
function span(kind: CatalogueKind, name: string, records: readonly Values[]) {
  const values = [...new Set(records.map((values) => values[name]))];
  if (values.length === 1) return fieldText(kind, name, values[0], records[0].called);
  if (values.every((value) => typeof value === "number")) return `${fieldText(kind, name, Math.min(...(values as number[])))} to ${fieldText(kind, name, Math.max(...(values as number[])))}`;
  return `${values.length} different`;
}

const labelOf = (kind: CatalogueKind, name: string) => (name === "storefronts" ? "Sells on" : name === "name" ? "Name" : ((CATALOGUE_FIELDS[kind] as ParamSpec)[name]?.label ?? name));
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Each field that differs between two readings of some records, old to new: a line for each record when a change to one field touches a few, a line for each field otherwise. */
export function fieldFacts(kind: CatalogueKind, before: readonly Values[], after: readonly Values[]): [string, string][] {
  const changed = [...(kind === "reports" ? ["name"] : []), ...Object.keys(CATALOGUE_FIELDS[kind]), "storefronts"].filter((name) => before.some((values, index) => !same(values[name], after[index][name])));
  if (changed.length === 1 && before.length > 1 && before.length <= SPELLED_OUT) return before.map((values, index) => [String(values.name), `${fieldText(kind, changed[0], values[changed[0]], values.called)} → ${fieldText(kind, changed[0], after[index][changed[0]], values.called)}`]);
  return changed.map((name) => [labelOf(kind, name), `${span(kind, name, before)} → ${span(kind, name, after)}`]);
}

/** What was asked for before what came with it. */
const askedFirst = (kind: CatalogueKind, facts: [string, string][], params: ParamValues) => {
  const asked = new Set(kind === "reports" ? [] : Object.keys(params).map((name) => labelOf(kind, name)));
  return [...facts.filter(([label]) => asked.has(label)), ...facts.filter(([label]) => !asked.has(label))];
};

/** Every field of a record as it is, for one about to be added or deleted: its name is the title already, and what nobody gave is left out. */
const allFields = (kind: CatalogueKind, values: Values): [string, string][] => kind === "reports" ? reportFacts(reportSettings(values)) : [...Object.keys(CATALOGUE_FIELDS[kind]), ...(kind === "products" ? ["storefronts"] : [])].filter((name) => name !== "name").map((name): [string, string] => [labelOf(kind, name), fieldText(kind, name, values[name], values.called)]).filter(([, text]) => text !== NOT_GIVEN);

/** How many of a change's facts the person asked for: every field it edits or a report is saved with, or those an add was given. A card that shortens its facts never drops one of these. */
export function factsAsked(id: RecordActionId, before: readonly Values[], params: ParamValues = {}): number {
  const kind = RECORD_ACTIONS[id].entity;
  if (before.length !== 1 || RECORD_ACTIONS[id].destructive) return 0;
  return kind === "reports" ? Infinity : Object.keys(CATALOGUE_FIELDS[kind]).filter((name) => params[name] !== undefined && !(name === "name" && id === "add-customer")).length;
}

/** What a change to records did, or will do, in facts. */
export function recordFacts(id: RecordActionId, before: readonly Values[], after: readonly Values[], params: ParamValues = {}): [string, string][] {
  const kind = RECORD_ACTIONS[id].entity;
  if (before.every((values, index) => Boolean(values.listed) === Boolean(after[index].listed))) {
    const facts = fieldFacts(kind, before, after);
    return before.length > SPELLED_OUT ? [[`${KIND_WORDS[kind].many[0].toUpperCase()}${KIND_WORDS[kind].many.slice(1)}`, before.length.toLocaleString("en-US")], ...facts] : before.length > 1 && facts[0]?.[0] !== before[0].name ? [...facts, ["Changed", before.map((values) => values.name).join(", ")]] : facts;
  }
  /* A customer is there because they bought something; one added ahead of that says so. One deleted and added back has its orders still. */
  const ahead = id === "add-customer" && isOwnCustomer(before[0].id);
  return before.length === 1 ? [...askedFirst(kind, allFields(kind, after[0]), params), ...(ahead ? ([["Orders", "None yet"]] as [string, string][]) : [])] : [["Names", before.map((values) => values.name).slice(0, SPELLED_OUT).join(", ") + (before.length > SPELLED_OUT ? ` and ${before.length - SPELLED_OUT} more` : "")]];
}

/** What a change to records did, as a sentence: "Raised the price of 12 products by 10%". */
export function recordSummary(id: RecordActionId, before: readonly Values[], after: readonly Values[], params: ParamValues = {}): string {
  const action = RECORD_ACTIONS[id];
  const kind = action.entity;
  const { many } = KIND_WORDS[kind];
  const which = changeNamed(id, before, params);
  const value = (name: string) => fieldText(kind, name, after[0]?.[name], after[0]?.called);
  if (id === "delete-product" || id === "delete-customer" || id === "delete-storefront" || id === "delete-report") return `Deleted ${which}${before.length === 1 ? ` from ${many}` : ""}`;
  if (id === "delete-plan") return `Took ${which} off the calendar`;
  if (id === "add-plan") return `Added ${which} to the calendar`;
  if (id === "edit-plan" && before.length === 1) {
    const [was, now] = [before[0], after[0]];
    const moved = ["kind", "about", "date", "days"].filter((name) => !same(was[name], now[name]));
    if (moved.length === 1 && moved[0] === "date") return `Moved ${which} to ${dayWords(now.date)}`;
    if (moved.length === 1 && moved[0] === "days") return `Changed ${which} to run ${value("days")}`;
    return `Changed ${which} to ${String(now.name)}`;
  }
  if (id === "add-report") return `Saved the report ${which}`;
  if (id === "add-product") return `Added ${which} to products${before.length === 1 ? ` at ${value("price")}` : ""}`;
  if (id === "add-customer") return `Added ${which} to customers${before.length === 1 ? `, looked after by ${value("accountOwner")}` : ""}`;
  if (id === "delete-account") return `Disconnected ${which}`;
  if (id === "add-account") return `Connected ${which}`;
  if (id === "add-storefront") return `Connected ${which} as a storefront${before.length === 1 ? `, with a ${value("fee")} fee` : "s"}`;
  if (id === "sell-on" || id === "stop-selling-on") {
    const place = storefrontNames([params.storefront])[0] ?? "a storefront";
    return id === "sell-on" ? `Put ${which} on ${place}` : `Took ${which} off ${place}`;
  }
  if (id === "route-sales") return `Set ${before.length === 1 && before[0].direct ? "direct sales" : before.length === 1 ? `${which} sales` : `the sales of ${before.map(({ name }) => (name === DIRECT_SALES ? "direct sales" : name)).join(", ").replace(/, ([^,]*)$/, " and $1")}`} to go into ${value("into")}`;
  if (id === "adjust-price") {
    const percent = Number(params.percent) || 0;
    return `${percent < 0 ? "Lowered" : "Raised"} the price of ${which} by ${Math.abs(percent)}%${before.length === 1 ? `, to ${value("price")}` : ""}`;
  }
  if (id === "edit-report" && params.name && before.length === 1 && before[0].name !== after[0].name) return `Renamed the report ${which} to ${String(after[0].name)}`;
  const facts = Object.keys(CATALOGUE_FIELDS[kind]).filter((name) => before.some((values, index) => !same(values[name], after[index][name])));
  if (facts.length === 1) {
    const name = facts[0];
    const label = labelOf(kind, name).toLowerCase();
    return before.length === 1 ? `Changed ${possessive(which)} ${label} from ${fieldText(kind, name, before[0][name])} to ${value(name)}` : `Set the ${label} of ${which} to ${value(name)}`;
  }
  const labels = facts.map((name) => labelOf(kind, name).toLowerCase());
  return `Updated ${which}${labels.length ? `: ${labels.slice(0, -1).join(", ")} and ${labels.at(-1)}` : ""}`;
}
