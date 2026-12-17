/**
 * Fernwork Studio's records through a visit's changes: the seeded ledger
 * (data/studio-ledger.ts) with a log of changes replayed over it by the demo
 * engine (lib/demos/engine/records.ts), the same way on the page, in Rift AI's
 * tools and in a store an agent changes over MCP. Every reader takes the ledger
 * from `studioLedgerAt`, so a payment recorded anywhere shows on the invoice,
 * the client, the tables and the home figures at once.
 *
 * - **Planning** (`proposeStudio`) is the one dry run for every caller: which of
 *   the named invoices the action applies to and why it leaves the rest, the
 *   params filled and checked against each one, the readout of what it will
 *   do, and the events an apply appends. It changes nothing.
 * - **Derived, never stored**: an invoice's paid, balance and status follow
 *   from its payments, so recording a payment is a created payment and nothing
 *   else, and its undo is that payment removed.
 * - **Sanitising** (`sanitiseStudioEvents`) rebuilds a log a browser sent from
 *   what it names: known actions, real records, params checked again, and a
 *   created record's values made again from its source and params, never taken
 *   as sent.
 *
 * Client-safe: pure, over the seed.
 */

import { compareDecimal, formatMoney, subtractDecimal, sumDecimal } from "rift-ds/format";
import { skippedText } from "rift-ds/chat/actions";
import { nextId, replayRecords, type ChangeSource, type RecordEvent, type RecordModel, type RecordValues } from "@/lib/demos/engine/records";
import { validateParams, type ParamValues } from "@/lib/demos/engine/params";
import { STUDIO_CURRENCY, STUDIO_LOCALE, daysOverdue, invoiceStatus, studioLedger, type StudioInvoice, type StudioLedger, type StudioPayment } from "@/data/studio-ledger";
import { STUDIO_ACTIONS, isStudioAction, optionLabel, type StudioActionId } from "./actions";

/** The kinds of record a change can touch, the invoices first (a change that names none is theirs). */
export const STUDIO_ENTITIES = ["invoices", "payments"] as const;

const indexes = new WeakMap<StudioLedger, Map<string, Map<string, RecordValues>>>();
function indexOf(seed: StudioLedger) {
  let index = indexes.get(seed);
  if (!index) {
    index = new Map([
      ["invoices", new Map(seed.invoices.map((row) => [row.id, row as unknown as RecordValues]))],
      ["payments", new Map(seed.payments.map((row) => [row.id, row as unknown as RecordValues]))],
    ]);
    indexes.set(seed, index);
  }
  return index;
}

/** The engine's view of the studio's records, over a seed. */
export function studioModel(seed: StudioLedger): RecordModel {
  const index = indexOf(seed);
  return {
    entities: STUDIO_ENTITIES,
    valuesOf: (entity, id) => index.get(entity)?.get(id),
    apply: (action, values, params) => (isStudioAction(action) ? STUDIO_ACTIONS[action].apply(values, params) : {}),
    links: { payments: { invoice: "invoices" } },
  };
}

const ledgers = new Map<string, { events: readonly RecordEvent[]; ledger: StudioLedger }>();

/**
 * The studio's records as of `today` with these changes made: the seed itself
 * when there are none. An invoice that gained or lost a payment has its paid,
 * balance and status worked out again from its payments.
 */
export function studioLedgerAt(today: string, events: readonly RecordEvent[] = []): StudioLedger {
  const seed = studioLedger(today);
  if (!events.length) return seed;
  /* The page asks for the same ledger on every render; one entry per today is enough. */
  const cached = ledgers.get(today);
  if (cached && cached.events === events) return cached.ledger;
  const { state } = replayRecords(events, studioModel(seed));
  const edited = <T extends { id: string }>(entity: string, rows: T[]): T[] => {
    const edits = state.edits[entity] ?? {};
    const created = Object.entries(state.created[entity] ?? {}).map(([id, values]) => ({ ...values, ...edits[id], id }) as unknown as T);
    return [...rows.map((row) => (edits[row.id] ? ({ ...row, ...edits[row.id] } as T) : row)), ...created];
  };
  const payments = edited<StudioPayment>("payments", seed.payments);
  const touched = new Set(Object.values(state.created.payments ?? {}).map((values) => String(values.invoice)));
  const invoices = edited<StudioInvoice>("invoices", seed.invoices).map((invoice) => {
    if (!touched.has(invoice.id) || invoice.state === "void" || invoice.state === "draft") return invoice;
    const paid = sumDecimal(payments.filter((payment) => payment.invoice === invoice.id).map((payment) => payment.amount));
    const balance = subtractDecimal(invoice.total, paid);
    const state = compareDecimal(balance, "0") <= 0 ? "paid" : compareDecimal(paid, "0") > 0 ? "partly paid" : invoice.state;
    return { ...invoice, paid, balance, state };
  });
  const ledger: StudioLedger = { ...seed, invoices, payments };
  ledgers.set(today, { events, ledger });
  return ledger;
}

/** An invoice as an action reads it: its stored values with its status as a reader sees it and the day it is. */
export const actionValues = (invoice: StudioInvoice, today: string): RecordValues => ({ ...invoice, status: invoiceStatus(invoice, today), today });

/* ------------------------------------------------------------ readouts */

/** What a change will do or did, as a card, a toast and an agent read it. */
export interface StudioReadout {
  title: string;
  facts: [label: string, value: string][];
}

const money = (amount: string) => formatMoney(amount, { currency: STUDIO_CURRENCY, locale: STUDIO_LOCALE });
const date = (value: string) => new Date(`${value}T00:00:00Z`).toLocaleDateString(STUDIO_LOCALE, { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const STATUS_WORDS: Record<string, string> = { draft: "Draft", sent: "Sent", viewed: "Viewed", "partly paid": "Partly paid", overdue: "Overdue", paid: "Paid", void: "Void" };
const word = (status: string) => STATUS_WORDS[status] ?? status;

/* "Draft 3", or one invoice's status alone. */
function statuses(invoices: StudioInvoice[], today: string) {
  const counts = new Map<string, number>();
  for (const invoice of invoices) {
    const status = word(invoiceStatus(invoice, today));
    counts.set(status, (counts.get(status) ?? 0) + 1);
  }
  return invoices.length === 1 ? [...counts.keys()][0] : [...counts].map(([status, count]) => `${status} ${count}`).join(" · ");
}

const named = (ids: string[], noun: string) => (ids.length === 1 ? ids[0] : `${ids.length} ${noun}`);

/** A change in words, read from the invoices before it and after it: `will` for a proposal, `did` once made. */
export function studioReadout(action: StudioActionId, ids: string[], params: ParamValues, before: StudioLedger, after: StudioLedger, skipped: Record<string, number> = {}, tense: "will" | "did" = "did"): StudioReadout {
  const pick = (ledger: StudioLedger) => ids.flatMap((id) => ledger.invoices.find((invoice) => invoice.id === id) ?? []);
  const [was, now] = [pick(before), pick(after)];
  const left = skippedText(skipped);
  const leftAlone = left ? ([["Left alone", left]] as [string, string][]) : [];
  const owed = (invoices: StudioInvoice[]) => money(sumDecimal(invoices.map((invoice) => invoice.balance)));
  if (action === "send") {
    return {
      title: `${named(ids, "invoices")} ${tense === "did" ? "sent" : "to send"}`,
      facts: [
        ["Status", `${statuses(was, before.today)} → ${statuses(now, after.today)}`],
        ...(now.length === 1 ? ([["Due", date(now[0].due)]] as [string, string][]) : []),
        ["Total", money(sumDecimal(was.map((invoice) => invoice.total)))],
        ["Note", optionLabel("send", "template", params.template)],
        ...leftAlone,
      ],
    };
  }
  if (action === "remind") {
    const late = was.map((invoice) => daysOverdue(invoice, before.today)).filter(Boolean);
    return {
      title: `${tense === "did" ? "Reminder sent" : "Reminder"}: ${named(ids, "invoices")}`,
      facts: [
        ["Tone", optionLabel("remind", "template", params.template)],
        ["Owed", owed(was)],
        ...(late.length ? ([["Overdue", late.length === was.length && was.length === 1 ? `${late[0]} days` : `${late.length} of ${was.length}, up to ${Math.max(...late)} days`]] as [string, string][]) : []),
        ...leftAlone,
      ],
    };
  }
  return {
    title: `${money(String(params.amount))} ${tense === "did" ? "recorded on" : "on"} ${ids[0]}`,
    facts: [
      ["Balance", `${owed(was)} → ${owed(now)}`],
      ["Status", `${statuses(was, before.today)} → ${statuses(now, after.today)}`],
      ["Paid on", date(String(params.paidOn))],
      ["Method", optionLabel("record-payment", "method", params.method)],
      ...leftAlone,
    ],
  };
}

/** The undo of a change in words: the records it touched, from what it left them as back to what they are again. */
export function studioUndoReadout(ids: string[], before: StudioLedger, after: StudioLedger): StudioReadout {
  const pick = (ledger: StudioLedger) => ids.flatMap((id) => ledger.invoices.find((invoice) => invoice.id === id) ?? []);
  const [was, now] = [pick(before), pick(after)];
  return {
    title: `${named(ids, "invoices")} restored`,
    facts: [
      ["Status", `${statuses(was, before.today)} → ${statuses(now, after.today)}`],
      ["Balance", `${money(sumDecimal(was.map((invoice) => invoice.balance)))} → ${money(sumDecimal(now.map((invoice) => invoice.balance)))}`],
    ],
  };
}

/* ------------------------------------------------------------ planning */

export type StudioProposal =
  | { ok: false; problems: string[] }
  | {
      ok: true;
      action: StudioActionId;
      /** The invoices it changes or records against. */
      ids: string[];
      skipped: Record<string, number>;
      /** The params as checked, every default filled. */
      params: ParamValues;
      /** What it will do. */
      readout: StudioReadout;
      /** What an apply appends to the log. */
      events: RecordEvent[];
      /** The records as the change would leave them, for the readout once made. */
      after: StudioLedger;
    };

/** Who makes a change and when: the log's fields besides the change itself. */
export interface StudioMeta {
  source: ChangeSource;
  client?: string;
  at: number;
  newId: () => string;
  group?: string;
}

/** The most invoices one change may name. */
export const MAX_STUDIO_TARGETS = 200;

/**
 * The one dry run: what this action would do to these invoices, given the log
 * so far and the params a caller sent (any left out filled from the record and
 * today, then all checked against each record). Changes nothing.
 */
export function proposeStudio(today: string, events: readonly RecordEvent[], action: StudioActionId, rawIds: readonly string[], rawParams: unknown, meta: StudioMeta): StudioProposal {
  const row = STUDIO_ACTIONS[action];
  if (!row) return { ok: false, problems: [`No action ${action}.`] };
  const before = studioLedgerAt(today, events);
  const byId = new Map(before.invoices.map((invoice) => [invoice.id, invoice]));
  const named = [...new Set(rawIds)].slice(0, MAX_STUDIO_TARGETS);
  const unknown = named.filter((id) => !byId.has(id));
  if (unknown.length) return { ok: false, problems: [`No invoice ${unknown.slice(0, 3).join(", ")}.`] };
  if (!named.length) return { ok: false, problems: ["Name the invoices."] };
  if (row.single && named.length > 1) return { ok: false, problems: [`${row.label} acts on one invoice at a time.`] };

  const ids: string[] = [];
  const skipped: Record<string, number> = {};
  for (const id of named) {
    const reason = row.skip(actionValues(byId.get(id)!, today));
    if (reason) skipped[reason] = (skipped[reason] ?? 0) + 1;
    else ids.push(id);
  }
  if (!ids.length) return { ok: true, action, ids, skipped, params: {}, readout: { title: "", facts: [] }, events: [], after: before };

  /* The params as sent, any left out filled from the first record, then checked against every record they apply to. */
  const given = rawParams && typeof rawParams === "object" && !Array.isArray(rawParams) ? (rawParams as Record<string, unknown>) : {};
  const filled = { ...row.defaults(actionValues(byId.get(ids[0])!, today), today), ...Object.fromEntries(Object.entries(given).filter(([, value]) => value !== undefined && value !== null && value !== "")) };
  let params: ParamValues = {};
  for (const id of ids) {
    const checked = validateParams(row.params, filled, actionValues(byId.get(id)!, today));
    if (!checked.ok) return { ok: false, problems: checked.problems };
    params = checked.params;
  }

  const who = { source: meta.source, ...(meta.client ? { client: meta.client } : {}), at: meta.at, ...(meta.group ? { group: meta.group } : {}) };
  let out: RecordEvent[];
  if (row.creates) {
    const { entity, prefix, build } = row.creates;
    const existing = before[entity].map((record) => record.id);
    out = ids.map((id) => ({ kind: "create", id: meta.newId(), action, entity, record: nextId(existing, prefix), values: build(byId.get(id)! as unknown as RecordValues, params), from: id, params, ...who }));
  } else {
    out = [{ kind: "change", id: meta.newId(), action, entity: row.entity, ids, params, ...who }];
  }
  const after = studioLedgerAt(today, [...events, ...out]);
  return { ok: true, action, ids, skipped, params, readout: studioReadout(action, ids, params, before, after, skipped, "will"), events: out, after };
}

/** What one logged change did, in words, read from the log either side of it: for a change made elsewhere (an agent's) as the page announces it. */
export function studioEventReadout(today: string, events: readonly RecordEvent[], id: string): StudioReadout | null {
  const at = events.findIndex((event) => event.id === id && event.kind !== "undo");
  const event = events[at];
  if (!event || event.kind === "undo" || !isStudioAction(event.action)) return null;
  return studioReadout(event.action, touchedBy(event), event.params ?? {}, studioLedgerAt(today, events.slice(0, at)), studioLedgerAt(today, events.slice(0, at + 1)), {}, "did");
}

/** The invoices a logged change touched: the ones it edited, or the one a created record was made from. */
export const touchedBy = (event: RecordEvent): string[] => (event.kind === "change" ? event.ids : event.kind === "create" && event.from ? [event.from] : []);

/* ------------------------------------------------------------ sanitising */

const CHANGE_ID = /^[A-Za-z0-9-]{8,64}$/;
const MAX_EVENTS_IN = 200;

/**
 * A log as a browser sent it, rebuilt: each change planned again over the log
 * kept so far, from its action, its records and its params, so only a change
 * the action could make is kept, with the values it would write; each undo kept
 * when it names a change that stands.
 */
export function sanitiseStudioEvents(value: unknown, today: string, sources: readonly ChangeSource[] = ["bar", "chat"]): RecordEvent[] {
  if (!Array.isArray(value)) return [];
  const kept: RecordEvent[] = [];
  for (const entry of value.slice(0, MAX_EVENTS_IN)) {
    const event = (entry ?? {}) as Record<string, unknown>;
    if (typeof event.id !== "string" || !CHANGE_ID.test(event.id) || kept.some((done) => done.id === event.id)) continue;
    const source = sources.includes(event.source as ChangeSource) ? (event.source as ChangeSource) : sources[0];
    const at = typeof event.at === "number" && Number.isFinite(event.at) ? event.at : Date.now();
    const group = typeof event.group === "string" && CHANGE_ID.test(event.group) ? event.group : undefined;
    if (event.kind === "undo") {
      if (typeof event.change !== "string") continue;
      const { applied } = replayRecords(kept, studioModel(studioLedger(today)));
      if (applied.has(event.change)) kept.push({ kind: "undo", id: event.id, change: event.change, source, at });
      continue;
    }
    if ((event.kind !== "change" && event.kind !== "create") || !isStudioAction(event.action)) continue;
    const ids = event.kind === "change" ? (Array.isArray(event.ids) ? event.ids.filter((id): id is string => typeof id === "string") : []) : typeof event.from === "string" ? [event.from] : [];
    const planned = proposeStudio(today, kept, event.action, ids, event.params, { source, at, group, newId: () => event.id as string });
    if (planned.ok && planned.events.length === 1) kept.push(planned.events[0]);
  }
  return kept;
}

/** The log as an assistant and the Activity list read it: each change's action, how many invoices, who made it, and whether it was undone. */
export function studioLog(today: string, events: readonly RecordEvent[]) {
  return replayRecords(events, studioModel(studioLedger(today))).log;
}
