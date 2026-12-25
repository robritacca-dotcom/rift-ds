/**
 * The year of changes the Rift demo opens with, so Activity shows a business at
 * work instead of an empty page. Every line is an agent's, Rift AI's or an
 * outside one's, with the person it worked for. It is seeded like the orders, and
 * read off them: a line says an order was cancelled, refunded or shipped only
 * where the seeded order is, on the day the order says so, and a price was raised
 * or a customer's terms were changed to what the record holds now. So a line and
 * its record never disagree.
 *
 * It is history, not the visit's log: nothing here is held in a store, sent, or
 * counted by the bell, and it cannot be undone. A change made in the visit goes on
 * top of it. The orders stop at LEDGER_TODAY, so each day is as many days before
 * today as it was before then. Client-safe.
 */

import type { AppLogEntry } from "rift-ds/app/server";
import { LEDGER_TODAY, PRICE_RISES, ledgerRows } from "@/data/order-ledger";
import { ORDER_ACTIONS, orderFacts, readoutFor, undoReadoutFor, type OrderActionId, type RiftActionId } from "@/lib/order-actions";
import { CREDIT_STEPS, PAYMENT_TERMS, listedRecords } from "./rift-catalogue";
import type { RecordActionId } from "./rift-record-actions";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
/** How many changes the year holds: with a visit's own, still inside the 200 lines Activity lists. */
const CHANGES = 165;

export interface HistoryAgent {
  name: string;
  /** Days before today it was connected, and, for one since disconnected, when it stopped. */
  joined: number;
  left?: number;
  /** The people it works for: an agent never acts for nobody. */
  people: readonly string[];
  /** What it was used for. */
  actions: readonly RiftActionId[];
}

/** The outside agents that made changes over the year. */
export const HISTORY_AGENTS: readonly HistoryAgent[] = [
  { name: "Claude", joined: 352, people: ["Priya Nair", "Hugo Martin"], actions: ["fulfil", "cancel", "refund", "adjust-price", "edit-customer", "sell-on", "edit-product"] },
  { name: "ChatGPT", joined: 290, people: ["Grace Lin"], actions: ["fulfil", "refund", "edit-customer", "sell-on"] },
  { name: "Cursor", joined: 180, people: ["Sam Choi"], actions: ["fulfil", "adjust-price", "edit-product"] },
];
/** The people who worked through Rift AI, the assistant inside the app. */
const RIFT_AI_PEOPLE = ["Priya Nair", "Grace Lin", "Hugo Martin", "Rosa Vidal"] as const;

/** One line of the history, with the records it touched, so a list can offer to show them. */
export interface HistoryLine {
  entry: AppLogEntry;
  ids: string[];
}

/** The same draw every time, so the history does not change between two looks. */
function draws(seed: number) {
  let at = seed;
  return () => {
    at = (at * 1_664_525 + 1_013_904_223) % 4_294_967_296;
    return at / 4_294_967_296;
  };
}

type Values = Record<string, unknown>;
type Row = { id: string; values: Values };
/** What a line may be about: an action that stands, or a refund of an order still paid, which must have been taken back. */
type Kind = OrderActionId | "refund-undone";

const dayAfter = (day: unknown, days: number) => new Date(Date.parse(String(day)) + days * DAY).toISOString().slice(0, 10);

/* The orders each kind of change could have been made to, by the day it would have been made. */
function ordersByDay(): Record<Kind, Map<string, Row[]>> {
  const found: Record<Kind, Map<string, Row[]>> = { fulfil: new Map(), cancel: new Map(), refund: new Map(), "refund-undone": new Map() };
  const add = (kind: Kind, day: string, row: Row) => {
    const held = found[kind].get(day);
    if (held) held.push(row);
    else found[kind].set(day, [row]);
  };
  for (const row of ledgerRows() as Row[]) {
    const { status, payment, shippedOn, deliveredOn, placedOn } = row.values;
    if (shippedOn) add("fulfil", String(shippedOn), row);
    if (status === "Cancelled") add("cancel", dayAfter(placedOn, 1), row);
    if (status === "Returned") add("refund", dayAfter(deliveredOn, 4), row);
    if (status === "Delivered" && payment === "Paid") add("refund-undone", dayAfter(deliveredOn, 2), row);
  }
  return found;
}

/* An order as it stood before the change that left it as it is. */
const before = (kind: Kind, values: Values): Values =>
  kind === "fulfil" ? { ...values, status: "Picking", shippedOn: "" } : kind === "cancel" ? { ...values, status: "Placed", payment: "Paid", refund: 0 } : { ...values, payment: "Paid", refund: 0 };

/** A change the year made to a record that is not an order: what it was, and the record as it stood before it. */
interface RecordChange {
  action: RecordActionId;
  ids: string[];
  was: Values[];
  params: Values;
}

/* The changes there could have been to the catalogue, each ending at what the record holds now. */
function recordChanges(draw: () => number): RecordChange[] {
  const products = listedRecords("products");
  const customers = listedRecords("customers");
  const changes: RecordChange[] = [];
  const rises: RecordChange[] = [];
  for (const [category, { percent }] of Object.entries(PRICE_RISES)) {
    const own = products.filter(({ values }) => values.category === category);
    rises.push({ action: "adjust-price", ids: own.map(({ id }) => id), was: own.map(({ values }) => ({ ...values, price: Math.round((Number(values.price) / (1 + percent / 100)) * 100) / 100 })), params: { percent } });
  }
  for (const { id, values } of products) {
    const place = (values.storefronts as string[]).at(-1);
    if (place && draw() < 0.35) changes.push({ action: "sell-on", ids: [id], was: [{ ...values, storefronts: (values.storefronts as string[]).filter((one) => one !== place) }], params: { storefront: place } });
    /* The ones whose description says more than what it is had the rest added. */
    const [first, more] = String(values.description).split(/(?<=\.) /);
    if (more && draw() < 0.4) changes.push({ action: "edit-product", ids: [id], was: [{ ...values, description: first }], params: { description: values.description } });
  }
  for (const { id, values } of customers) {
    if (draw() > 0.12) continue;
    const terms = PAYMENT_TERMS.indexOf(values.terms as (typeof PAYMENT_TERMS)[number]);
    if (draw() < 0.5 && terms > 1) changes.push({ action: "edit-customer", ids: [id], was: [{ ...values, terms: PAYMENT_TERMS[terms - 1] }], params: { terms: values.terms } });
    else changes.push({ action: "edit-customer", ids: [id], was: [{ ...values, creditLimit: Number(values.creditLimit) * CREDIT_STEPS }], params: { creditLimit: String(values.creditLimit) } });
  }
  /* The price rises are taken first: the orders were charged by them, so every one is in the log. */
  return [...changes.sort(() => draw() - 0.5), ...rises];
}

const AREA_OF: Readonly<Partial<Record<RiftActionId, string>>> = { "edit-customer": "Customers", "adjust-price": "Products", "edit-product": "Products", "sell-on": "Products" };

const factsOf = (facts: [string, string][]) => facts.map(([label, value]) => ({ label, value }));

function makeHistory(startOfToday: number): HistoryLine[] {
  const draw = draws(7);
  const orders = ordersByDay();
  const catalogue = recordChanges(draws(11));
  const offset = startOfToday - Date.parse(LEDGER_TODAY);
  const taken = new Set<string>();
  const lines: HistoryLine[] = [];
  for (let index = 0; index < CHANGES; index += 1) {
    /* Busier lately, quiet at weekends, and inside a working day. */
    let daysAgo = 1 + Math.floor(Math.pow(draw(), 1.35) * 358);
    const weekday = new Date(startOfToday - daysAgo * DAY).getUTCDay();
    if ((weekday === 0 || weekday === 6) && draw() < 0.75) daysAgo += 2;
    let at = startOfToday - daysAgo * DAY + (13 + draw() * 8) * HOUR;
    const day = new Date(startOfToday - daysAgo * DAY - offset).toISOString().slice(0, 10);

    const what = draw();
    const who = draw();
    const approved = draw() < 0.5 ? ("always" as const) : ("once" as const);
    /* Who made it: an outside agent that was connected then and does this, or Rift AI; and whom it worked for. */
    const makerOf = (action: RiftActionId) => {
      const agents = HISTORY_AGENTS.filter((agent) => agent.joined > daysAgo && (agent.left ?? 0) < daysAgo && agent.actions.includes(action));
      const agent = who < 0.72 ? agents[Math.floor((who / 0.72) * agents.length)] : undefined;
      const people = agent?.people ?? RIFT_AI_PEOPLE;
      const person = people[Math.floor(draw() * people.length)];
      return agent ? { person, source: "agent" as const, client: agent.name, permission: approved } : { person, source: "assistant" as const, client: "Rift AI", permission: approved };
    };

    if (what > 0.74) {
      const change = catalogue.pop();
      if (!change) continue;
      const { action, ids, was, params } = change;
      /* On the day the orders' prices changed. */
      if (action === "adjust-price") {
        const raised = Math.round((Date.parse(LEDGER_TODAY) - Date.parse(PRICE_RISES[String(was[0].category)].on)) / DAY);
        at += (daysAgo - raised) * DAY;
        daysAgo = raised;
      }
      const { summary, facts } = readoutFor({ action, ids, skipped: {}, params }, was);
      lines.push({ ids, entry: { id: `history-${ids[0]}-${action}`, action, title: summary, at: new Date(at).toISOString(), ...makerOf(action), facts: factsOf(facts), category: AREA_OF[action]!, undoable: false } });
      continue;
    }

    const kind: Kind = what < 0.36 ? "fulfil" : what < 0.5 ? "cancel" : what < 0.7 ? "refund" : "refund-undone";
    const action: OrderActionId = kind === "refund-undone" ? "refund" : kind;
    const free = (orders[kind].get(day) ?? []).filter((row) => !taken.has(row.id));
    const count = draw() < 0.55 ? 1 : 2 + Math.floor(draw() * 5);
    const rows = free.slice(0, kind === "refund-undone" ? 1 : count);
    if (!rows.length) continue;
    for (const row of rows) taken.add(row.id);

    const ids = rows.map((row) => row.id);
    const was = rows.map((row) => before(kind, row.values));
    const { summary, facts } = readoutFor({ action, ids, skipped: {} }, was);
    const undone = kind === "refund-undone";
    const id = `history-${ids[0]}-${action}`;
    const made = makerOf(action);
    const detail = (of: [string, string][]) => factsOf([...of, ...orderFacts(was)]);
    lines.push({ ids, entry: { id, action, title: summary, at: new Date(at).toISOString(), ...made, facts: detail(facts), ...(undone ? { undone: true } : {}), category: "Orders", undoable: false } });
    if (undone) {
      const after = was.map((values) => ({ ...values, ...ORDER_ACTIONS.refund.apply(values) }));
      lines.push({ ids, entry: { id: `${id}-undo`, action, title: `Undid: ${summary.charAt(0).toLowerCase()}${summary.slice(1)}`, at: new Date(at + HOUR / 6).toISOString(), ...made, facts: detail(undoReadoutFor(after, was).facts), undoes: id, category: "Orders", undoable: false } });
    }
  }
  return lines.sort((a, b) => b.entry.at.localeCompare(a.entry.at));
}

let held: { day: number; lines: HistoryLine[] } | null = null;

/** The seeded year of changes before today, newest first. Worked out once a day. */
export function riftHistory(now = Date.now()): HistoryLine[] {
  const day = Math.floor(now / DAY) * DAY;
  if (held?.day !== day) held = { day, lines: makeHistory(day) };
  return held.lines;
}

const by = ({ client, person }: AppLogEntry) => `${client}, for ${person}`;

/** The history as an assistant or an agent reads it: how many changes each made in the year, and the latest of them. How long ago, never a date: the orders' today is LEDGER_TODAY, and Activity's is the reader's. */
export function historySummary(latest: number, now = Date.now()) {
  const lines = riftHistory(now);
  const made: Record<string, number> = {};
  for (const { entry } of lines) if (!entry.undoes) made[by(entry)] = (made[by(entry)] ?? 0) + 1;
  return { made, latest: lines.slice(0, latest).map(({ entry }) => ({ days_ago: Math.ceil((now - Date.parse(entry.at)) / DAY), change: entry.title, by: by(entry), undone: Boolean(entry.undone) })) };
}
