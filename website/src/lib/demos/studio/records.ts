/**
 * Fernwork Studio's records through a visit's changes: the seeded ledger
 * (data/studio-ledger.ts) with a log of changes replayed over it by the demo
 * engine (lib/demos/engine/records.ts), the same way on the page, in Rift AI's
 * tools and in a store an agent changes over MCP. Every reader takes the ledger
 * from `studioLedgerAt`, so a payment recorded anywhere shows on the invoice,
 * the client, the tables and the home figures at once.
 *
 * - **Planning** (`proposeStudio`) is the one dry run for every caller: which of
 *   the named records (invoices or estimates, as the action's row says) it
 *   applies to and why it leaves the rest, the params filled and checked
 *   against each one, the readout of what it will do, and the events an apply
 *   appends. It changes nothing.
 * - **One action, one change**: an action that edits its records and makes a
 *   new one (accepting an estimate marks it accepted and drafts an invoice)
 *   appends its events under one group, the first event's id, which names the
 *   change: it is undone whole (`undoStudioChange`), and not at all while
 *   something stands on what it made (a payment on the drafted invoice).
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
import { canRevert, currentValues, linkersOf, nextId, replayRecords, type ChangeSource, type RecordEvent, type RecordModel, type RecordValues } from "@/lib/demos/engine/records";
import { activityOf } from "@/lib/demos/engine/activity";
import type { Approved } from "@/lib/demos/engine/permissions";
import { demoById } from "@/data/demos";
import { setActivity, type StudioActivityRow } from "./tables";
import { validateParams, type ParamSpec, type ParamValues } from "@/lib/demos/engine/params";
import { STUDIO_CURRENCY,
  minutesOfDay,
  endOf as clockOfEnd,
  STUDIO_LOCALE,
  daysOverdue,
  estimateStatus,
  invoiceStatus,
  stageOf,
  studioLedger,
  type StudioClient,
  type StudioExpense,
  type StudioProject,
  type StudioTimeEntry,
  type StudioEstimate,
  type StudioInvoice,
  type StudioLedger,
  type StudioPayment,
} from "@/data/studio-ledger";
import { STUDIO_ACTIONS, isStudioAction, optionLabel, shiftMinutes, type StudioActionId } from "./actions";

/** The kinds of record a change can touch, the invoices first (a change that names none is theirs). */
export const STUDIO_ENTITIES = ["invoices", "payments", "estimates", "time", "expenses", "clients", "projects"] as const;
type Entity = (typeof STUDIO_ENTITIES)[number];

const indexes = new WeakMap<StudioLedger, Map<string, Map<string, RecordValues>>>();
function indexOf(seed: StudioLedger) {
  let index = indexes.get(seed);
  if (!index) {
    index = new Map(STUDIO_ENTITIES.map((entity) => [entity, new Map((seed[entity] as { id: string }[]).map((row) => [row.id, row as unknown as RecordValues]))]));
    indexes.set(seed, index);
  }
  return index;
}

/** The engine's view of the studio's records, over a seed. */
export function studioModel(seed: StudioLedger): RecordModel {
  const index = indexOf(seed);
  const model: RecordModel = {
    entities: STUDIO_ENTITIES,
    valuesOf: (entity, id) => index.get(entity)?.get(id),
    /* With what an edit reads of the records beside its own, as they stand: either may have been made in this visit. */
    apply: (action, values, params, state) => {
      if (!isStudioAction(action)) return {};
      const beside = (entity: Entity, id: unknown) => (state && typeof id === "string" ? currentValues(model, state, entity, id) : undefined);
      return STUDIO_ACTIONS[action].apply({ ...values, clientTerms: beside("clients", values.client)?.terms, projectName: beside("projects", values.project)?.name, projectClient: beside("projects", params?.project)?.client }, params);
    },
    /* A payment stands on its invoice; a project on its client; a document, time and an expense on the client and the project they name. */
    links: {
      payments: { invoice: "invoices" },
      projects: { client: "clients" },
      invoices: { client: "clients", project: "projects" },
      estimates: { client: "clients", project: "projects" },
      time: { project: "projects" },
      expenses: { project: "projects" },
    },
  };
  return model;
}

const ledgers = new Map<string, { events: readonly RecordEvent[]; length: number; ledger: StudioLedger }>();

/**
 * The studio's records as of `today` with these changes made: the seed itself
 * when there are none. An invoice that gained or lost a payment has its paid,
 * balance and status worked out again from its payments.
 */
export function studioLedgerAt(today: string, events: readonly RecordEvent[] = []): StudioLedger {
  if (!events.length) {
    const seed = studioLedger(today);
    setActivity(seed, () => []);
    return seed;
  }
  /* The page asks for the same ledger on every render; one entry per today is enough. */
  const cached = ledgers.get(today);
  /* By length too: a store's log grows in place, so the same array is not always the same log. */
  if (cached && cached.events === events && cached.length === events.length) return cached.ledger;
  const ledger = studioLedgerOf(today, events);
  const log = [...events];
  let rows: StudioActivityRow[] | null = null;
  setActivity(ledger, () => (rows ??= studioActivity(today, log)));
  ledgers.set(today, { events, length: events.length, ledger });
  return ledger;
}

/* The same, worked out afresh: for reading a log back change by change, which must not displace the page's own. */
function studioLedgerOf(today: string, events: readonly RecordEvent[]): StudioLedger {
  const seed = studioLedger(today);
  if (!events.length) return seed;
  const { state } = replayRecords(events, studioModel(seed));
  const edited = <T extends { id: string }>(entity: Entity, rows: T[]): T[] => {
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
  return { ...seed, clients: edited<StudioClient>("clients", seed.clients), projects: edited<StudioProject>("projects", seed.projects), invoices, payments, estimates: edited<StudioEstimate>("estimates", seed.estimates), time: edited<StudioTimeEntry & { removed?: boolean }>("time", seed.time).filter((entry) => !entry.removed), expenses: edited<StudioExpense>("expenses", seed.expenses) };
}

/** The records an action can act on, as it reads them: each kind's list in a ledger and its values with its status as a reader sees it and the day it is. */
const TARGETS = {
  invoices: { noun: "invoice", list: (ledger: StudioLedger) => ledger.invoices as { id: string }[], status: (record: unknown, today: string) => invoiceStatus(record as StudioInvoice, today) },
  estimates: { noun: "estimate", list: (ledger: StudioLedger) => ledger.estimates as { id: string }[], status: (record: unknown, today: string) => estimateStatus(record as StudioEstimate, today) },
  /* A client is never changed, only made from: a project, an invoice or an estimate. */
  clients: { noun: "client", list: (ledger: StudioLedger) => ledger.clients as { id: string }[], status: () => "client" },
  /* A project has time logged on it; an expense is moved between categories. */
  projects: { noun: "project", list: (ledger: StudioLedger) => ledger.projects as { id: string }[], status: (record: unknown) => (record as StudioProject).status },
  expenses: { noun: "expense", list: (ledger: StudioLedger) => ledger.expenses as { id: string }[], status: () => "expense" },
  /* A time entry is corrected while it is unbilled. */
  time: { noun: "time entry", list: (ledger: StudioLedger) => ledger.time as { id: string }[], status: (record: unknown) => ((record as StudioTimeEntry).billed ? "billed" : "unbilled") },
} as const;
type Target = keyof typeof TARGETS;
const targetOf = (action: StudioActionId) => STUDIO_ACTIONS[action].entity as Target;

/** A record as an action reads it: its stored values with its status as a reader sees it and the day it is. */
export const actionValues = (record: StudioInvoice | StudioEstimate | StudioClient | StudioProject | StudioExpense | StudioTimeEntry, today: string): RecordValues => ({
  ...record,
  status: record.id.startsWith("T-") ? ((record as StudioTimeEntry).billed ? "billed" : "unbilled") : record.id.startsWith("PR-") ? (record as StudioProject).status : record.id.startsWith("EXP-") ? "expense" : record.id.startsWith("CL-") ? "client" : record.id.startsWith("EST-") ? estimateStatus(record as StudioEstimate, today) : invoiceStatus(record as StudioInvoice, today),
  today,
});

/* ------------------------------------------------------------ readouts */

/** What a change will do or did, as a card, a toast and an agent read it. */
export interface StudioReadout {
  title: string;
  facts: [label: string, value: string][];
}

const money = (amount: string) => formatMoney(amount, { currency: STUDIO_CURRENCY, locale: STUDIO_LOCALE });
const date = (value: string) => new Date(`${value}T00:00:00Z`).toLocaleDateString(STUDIO_LOCALE, { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const STATUS_WORDS: Record<string, string> = {
  draft: "Draft",
  sent: "Sent",
  viewed: "Viewed",
  "partly paid": "Partly paid",
  overdue: "Overdue",
  paid: "Paid",
  void: "Void",
  accepted: "Accepted",
  declined: "Declined",
  expired: "Expired",
};
const word = (status: string) => STATUS_WORDS[status] ?? status;

/* "Draft 3", or one record's status alone. */
function statuses(records: (StudioInvoice | StudioEstimate)[], today: string) {
  const counts = new Map<string, number>();
  for (const record of records) {
    const status = word(String(actionValues(record, today).status));
    counts.set(status, (counts.get(status) ?? 0) + 1);
  }
  return records.length === 1 ? [...counts.keys()][0] : [...counts].map(([status, count]) => `${status} ${count}`).join(" · ");
}

const named = (ids: string[], noun: string) => (ids.length === 1 ? ids[0] : `${ids.length} ${noun}s`);
/* Invoices and estimates by id, as one ledger holds them. */
const recordsIn = (ledger: StudioLedger, ids: string[]) => ids.flatMap((id) => (ledger.invoices.find((row) => row.id === id) ?? ledger.estimates.find((row) => row.id === id)) ?? []);
const fact = (label: string, value: string): [string, string] => [label, value];

const clockFormat = new Intl.DateTimeFormat(STUDIO_LOCALE, { hour: "numeric", minute: "2-digit", timeZone: "UTC" });
/** A shift as a reader says it: "9:00 AM – 12:30 PM". */
const shiftText = (start: string, minutes: number) => {
  const at = (offset: number) => clockFormat.format(new Date(Date.UTC(2000, 0, 1, 0, offset)));
  return `${at(minutesOfDay(start))} – ${at(minutesOfDay(start) + minutes)}`;
};

/** What a time entry's edit moved, from → to, and only that: the client too when it moves with the project. */
function timeMoves(id: string, before: StudioLedger, after: StudioLedger): [string, string][] {
  const [old, edited] = [before.time.find((row) => row.id === id), after.time.find((row) => row.id === id)];
  if (!old || !edited) return [];
  const clock = (minutes: number) => `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;
  const name = (ledger: StudioLedger, list: "projects" | "clients", key: string) => ledger[list].find((row) => row.id === key)?.name ?? key;
  const service = (key: string) => before.services.find((row) => row.id === key)?.name ?? key;
  const moved = (label: string, from: string, to: string) => (from === to ? [] : [fact(label, `${from} → ${to}`)]);
  return [
    ...moved("Shift", shiftText(old.start, old.minutes), shiftText(edited.start, edited.minutes)),
    ...moved("Time", clock(old.minutes), clock(edited.minutes)),
    ...moved("Person", old.person, edited.person),
    ...moved("Date", date(old.date), date(edited.date)),
    ...moved("Work", service(old.service), service(edited.service)),
    ...moved("Project", name(before, "projects", old.project), name(after, "projects", edited.project)),
    ...moved("Client", name(before, "clients", old.client), name(after, "clients", edited.client)),
  ];
}

/** A change in words, read from the records before it and after it: `will` for a proposal, `did` once made. */
export function studioReadout(action: StudioActionId, ids: string[], params: ParamValues, before: StudioLedger, after: StudioLedger, skipped: Record<string, number> = {}, tense: "will" | "did" = "did"): StudioReadout {
  const was = recordsIn(before, ids) as StudioInvoice[];
  const now = recordsIn(after, ids) as StudioInvoice[];
  const left = skippedText(skipped);
  const leftAlone = left ? [fact("Left alone", left)] : [];
  const status = fact("Status", `${statuses(was, before.today)} → ${statuses(now, after.today)}`);
  const owed = (invoices: StudioInvoice[]) => money(sumDecimal(invoices.map((invoice) => invoice.balance)));
  const did = tense === "did";
  /* The document a change made: the one in the records after it and not before. */
  const made = <T extends { id: string }>(list: (ledger: StudioLedger) => T[]) => list(after).find((row) => !list(before).some((old) => old.id === row.id));
  const linesWord = (count: number) => `${count} line${count === 1 ? "" : "s"}`;
  const hoursText = (minutes: number) => `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;
  switch (action) {
    case "create-client": {
      const client = made((ledger) => ledger.clients);
      return {
        title: did ? `${String(params.client)} added` : `New client: ${String(params.client)}`,
        facts: client ? [fact("Contact", client.contact), fact("City", client.city), fact("Terms", `Net ${client.terms}`)] : [],
      };
    }
    case "create-project": {
      const project = made((ledger) => ledger.projects);
      const client = before.clients.find((row) => row.id === (project?.client ?? ids[0]));
      return {
        title: did ? `${String(params.name)} started for ${client?.name ?? ids[0]}` : `New project for ${client?.name ?? ids[0]}`,
        facts: [fact("Project", String(params.name)), fact("Status", "New → Planned")],
      };
    }
    case "move-project": {
      const moved = before.projects.filter((row) => ids.includes(row.id));
      const to = stageOf(params.status).label;
      const from = [...new Set(moved.map((row) => stageOf(row.status).label))].join(", ");
      const client = moved.length === 1 ? before.clients.find((row) => row.id === moved[0].client) : undefined;
      return {
        title: `${moved.length === 1 ? moved[0].name : `${moved.length} projects`} ${did ? "moved to" : "to move to"} ${to}`,
        facts: [...(client ? [fact("Client", client.name)] : []), fact("Status", `${from} → ${to}`), ...leftAlone],
      };
    }
    case "log-time": {
      const project = before.projects.find((row) => row.id === ids[0]);
      const service = before.services.find((row) => row.id === params.service);
      const logged = (ledger: StudioLedger) => ledger.time.filter((entry) => entry.project === ids[0] && !entry.billed).reduce((sum, entry) => sum + entry.minutes, 0);
      return {
        title: `${hoursText(shiftMinutes(params))} ${did ? "logged on" : "on"} ${project?.name ?? ids[0]}`,
        facts: [fact("Shift", shiftText(String(params.start), shiftMinutes(params))), fact("Person", String(params.person)), fact("Service", service?.name ?? String(params.service)), fact("Date", date(String(params.date))), fact("Unbilled", `${hoursText(logged(before))} → ${hoursText(logged(after))}`), ...leftAlone],
      };
    }
    case "delete-time": {
      const gone = before.time.filter((row) => ids.includes(row.id));
      const project = (id: string) => before.projects.find((row) => row.id === id)?.name ?? id;
      return {
        title: `${named(ids, "time entry").replace(/entrys$/, "entries")} ${did ? "deleted" : "to delete"}`,
        facts: [fact("Time", hoursText(gone.reduce((sum, row) => sum + row.minutes, 0))), ...(gone.length === 1 ? [fact("Project", project(gone[0].project)), fact("Person", gone[0].person), fact("Date", date(gone[0].date))] : []), ...leftAlone],
      };
    }
    case "edit-time":
      return { title: `${ids[0]} ${did ? "edited" : "to edit"}`, facts: [...timeMoves(ids[0], before, after), ...leftAlone] };
    case "add-expense": {
      const made = after.expenses.find((row) => !before.expenses.some((old) => old.id === row.id));
      const project = params.project ? before.projects.find((row) => row.id === params.project) : undefined;
      return {
        title: `${did && made ? `${made.id} added` : "New expense"}: ${String(params.vendor)}, ${money(String(params.amount))}`,
        facts: [fact("Category", made?.category ?? ""), fact("Date", date(String(params.date))), ...(project ? [fact("Project", project.name)] : []), fact("Receipt", params.receipt === "none" ? "None" : "On file")],
      };
    }
    case "categorise-expense": {
      const was = before.expenses.filter((row) => ids.includes(row.id));
      const from = [...new Set(was.map((row) => row.category))].join(", ");
      return {
        title: `${ids.length === 1 ? ids[0] : `${ids.length} expenses`} ${did ? "moved to" : "to move to"} ${String(params.category)}`,
        facts: [fact("Category", `${from} → ${String(params.category)}`), fact("Amount", money(sumDecimal(was.map((row) => row.amount)))), ...leftAlone],
      };
    }
    case "create-invoice":
    case "create-estimate": {
      const estimate = action === "create-estimate";
      const doc = (estimate ? made((ledger) => ledger.estimates) : made((ledger) => ledger.invoices)) as StudioInvoice | StudioEstimate | undefined;
      const client = before.clients.find((row) => row.id === (doc?.client ?? ids[0]));
      const project = before.projects.find((row) => row.id === (doc?.project ?? params.project));
      const noun = estimate ? "estimate" : "invoice";
      return {
        title: did && doc ? `${doc.id} drafted for ${client?.name ?? ids[0]}` : `New ${noun} for ${client?.name ?? ids[0]}`,
        facts: [
          ...(project ? [fact("Project", project.name)] : []),
          ...(doc ? [fact("Lines", linesWord(doc.lines.length)), fact("Total", money(doc.total))] : []),
          ...(doc ? [fact(estimate ? "Valid until" : "Due", date(estimate ? (doc as StudioEstimate).validUntil : (doc as StudioInvoice).due))] : []),
          fact("Status", "New → Draft"),
        ],
      };
    }
    case "edit-draft": {
      const [old, edited] = [was[0], now[0]];
      return {
        title: `${ids[0]} ${did ? "lines saved" : "lines to save"}`,
        facts: [fact("Lines", `${linesWord(old?.lines.length ?? 0)} → ${linesWord(edited?.lines.length ?? 0)}`), fact("Total", `${money(old?.total ?? "0")} → ${money(edited?.total ?? "0")}`), ...leftAlone],
      };
    }
    case "send":
      return {
        title: `${named(ids, "invoice")} ${did ? "sent" : "to send"}`,
        facts: [status, ...(now.length === 1 ? [fact("Due", date(now[0].due))] : []), fact("Total", money(sumDecimal(was.map((invoice) => invoice.total)))), fact("Note", optionLabel("send", "template", params.template)), ...leftAlone],
      };
    case "remind": {
      const late = was.map((invoice) => daysOverdue(invoice, before.today)).filter(Boolean);
      return {
        title: `${did ? "Reminder sent" : "Reminder"}: ${named(ids, "invoice")}`,
        facts: [
          fact("Tone", optionLabel("remind", "template", params.template)),
          fact("Owed", owed(was)),
          ...(late.length ? [fact("Overdue", late.length === was.length && was.length === 1 ? `${late[0]} days` : `${late.length} of ${was.length}, up to ${Math.max(...late)} days`)] : []),
          ...leftAlone,
        ],
      };
    }
    case "record-payment":
      return {
        title: `${money(String(params.amount))} ${did ? "recorded on" : "on"} ${ids[0]}`,
        facts: [fact("Balance", `${owed(was)} → ${owed(now)}`), status, fact("Paid on", date(String(params.paidOn))), fact("Method", optionLabel("record-payment", "method", params.method)), ...leftAlone],
      };
    case "void":
      return {
        title: `${named(ids, "invoice")} ${did ? "voided" : "to void"}`,
        facts: [status, fact("Owed", `${owed(was)} → ${owed(now)}`), fact("Reason", optionLabel("void", "reason", params.reason)), ...leftAlone],
      };
    case "accept-estimate": {
      const estimate = recordsIn(before, ids)[0] as unknown as StudioEstimate;
      const drafted = after.invoices.find((invoice) => invoice.estimate === ids[0] && !before.invoices.some((row) => row.id === invoice.id));
      return {
        title: `${ids[0]} ${did ? "accepted" : "to accept"}`,
        facts: [status, fact("Invoice", drafted ? `${drafted.id}, a draft for ${money(drafted.total)}` : `a draft for ${money(estimate.total)}`), fact("Accepted on", date(String(params.acceptedOn))), ...leftAlone],
      };
    }
    case "decline-estimate":
      return {
        title: `${named(ids, "estimate")} ${did ? "declined" : "to decline"}`,
        facts: [status, fact("Total", money(sumDecimal((was as unknown as StudioEstimate[]).map((estimate) => estimate.total)))), ...leftAlone],
      };
    case "chase-overdue": {
      const late = was.map((invoice) => daysOverdue(invoice, before.today));
      return {
        title: `${did ? "Reminders sent" : "Reminders"}: ${named(ids, "invoice")}`,
        facts: [
          fact("Tone", optionLabel("chase-overdue", "template", params.template)),
          fact("Owed", owed(was)),
          fact("Clients", String(new Set(was.map((invoice) => invoice.client)).size)),
          fact("Overdue", late.length === 1 ? `${late[0]} days` : `${Math.min(...late)} to ${Math.max(...late)} days`),
          ...leftAlone,
        ],
      };
    }
    case "bill-time": {
      const invoice = made((ledger) => ledger.invoices);
      const client = before.clients.find((row) => row.id === (invoice?.client ?? ids[0]));
      const unbilled = (ledger: StudioLedger) => ledger.time.filter((entry) => entry.client === client?.id && !entry.billed);
      const minutes = (ledger: StudioLedger) => unbilled(ledger).reduce((sum, entry) => sum + entry.minutes, 0);
      const entries = unbilled(before).length - unbilled(after).length;
      return {
        title: did && invoice ? `${invoice.id} billed to ${client?.name ?? ids[0]}` : `Bill ${client?.name ?? ids[0]}`,
        facts: [
          ...(invoice ? [fact("Project", before.projects.find((row) => row.id === invoice.project)?.name ?? invoice.project)] : []),
          fact("Time", `${hoursText(minutes(before) - minutes(after))} in ${entries} ${entries === 1 ? "entry" : "entries"}`),
          ...(invoice ? [fact("Total", money(invoice.total)), fact("Invoice", `New → ${word(invoice.state)}`), fact("Due", date(invoice.due))] : []),
          fact("Unbilled", `${hoursText(minutes(before))} → ${hoursText(minutes(after))}`),
        ],
      };
    }
    case "invoice-deposit": {
      const estimate = recordsIn(before, ids)[0] as unknown as StudioEstimate;
      const invoice = made((ledger) => ledger.invoices);
      return {
        title: `${ids[0]} ${did ? "accepted, deposit invoiced" : "to accept, with a deposit"}`,
        facts: [
          status,
          fact("Deposit", `${optionLabel("invoice-deposit", "deposit", params.deposit)} of ${money(estimate.total)}`),
          ...(invoice ? [fact("Invoice", `${invoice.id}, ${word(invoice.state).toLowerCase()} for ${money(invoice.total)}`), fact("Due", date(invoice.due))] : []),
          fact("Accepted on", date(String(params.acceptedOn))),
          ...leftAlone,
        ],
      };
    }
  }
}

/** What a record is called in words: a client or a project by its name, anything else by its id. */
const calledIn = (ledger: StudioLedger, id: string) => ledger.clients.find((row) => row.id === id)?.name ?? ledger.projects.find((row) => row.id === id)?.name ?? id;
/* What stands on a record, by its kind, when an undo is refused because of it. */
const STANDS_ON: Record<string, string> = { payments: "a payment", projects: "a project", invoices: "an invoice", estimates: "an estimate", time: "logged time", expenses: "an expense" };

/** The undo of a change in words: the records it touched, from what it left them as back to what they are again. */
export function studioUndoReadout(ids: string[], before: StudioLedger, after: StudioLedger): StudioReadout {
  /* A record of any kind the undo took away (an added expense, a drafted invoice): removed. */
  const holds = (ledger: StudioLedger, id: string) => [ledger.invoices, ledger.estimates, ledger.expenses, ledger.time, ledger.payments, ledger.clients, ledger.projects].some((list) => list.some((row) => row.id === id));
  const gone = ids.filter((id) => holds(before, id) && !holds(after, id));
  if (gone.length === ids.length && gone.length) return { title: `${gone.length === 1 ? calledIn(before, gone[0]) : `${gone.length} records`} removed`, facts: [] };
  const [was, now] = [recordsIn(before, ids), recordsIn(after, ids)];
  /* A time entry's edit taken back: what moved back. */
  if (ids.length === 1 && ids[0].startsWith("T-")) return { title: `${ids[0]} restored`, facts: timeMoves(ids[0], before, after) };
  if (!was.length) return { title: `${ids.length === 1 ? (before.projects.find((row) => row.id === ids[0])?.name ?? ids[0]) : `${ids.length} records`} restored`, facts: [] };
  const invoices = (list: typeof was) => list.filter((record): record is StudioInvoice => record.id.startsWith("INV-"));
  const owes = invoices(was).length > 0;
  if (was.length && !now.length) return { title: `${ids.length === 1 ? ids[0] : `${ids.length} records`} removed`, facts: [fact("Status", `${statuses(was, before.today)} → Removed`)] };
  const [from, to] = [statuses(was, before.today), statuses(now, after.today)];
  const kind = ids.every((id) => id.startsWith("INV-")) ? "invoices" : ids.every((id) => id.startsWith("EST-")) ? "estimates" : "records";
  return {
    title: `${ids.length === 1 ? ids[0] : `${ids.length} ${kind}`} restored`,
    /* Only what moved: taking back a reminder leaves the status and the balance as they were. */
    facts: [
      ...(from === to ? [] : [fact("Status", `${from} → ${to}`)]),
      ...(owes && invoices(was).some((invoice, index) => invoice.balance !== invoices(now)[index]?.balance) ? [fact("Balance", `${money(sumDecimal(invoices(was).map((invoice) => invoice.balance)))} → ${money(sumDecimal(invoices(now).map((invoice) => invoice.balance)))}`)] : []),
    ],
  };
}

/**
 * The record whose page the reader is on, in words for an assistant's context:
 * a document's status, client, project, lines and total (so "add a line to
 * this one" can be proposed whole), or a client's name and projects. Read from
 * the ledger, never from what a browser sent; null for an id it does not hold.
 */
export function studioRecordText(ledger: StudioLedger, kind: string, id: string): string | null {
  const clientName = (clientId: string) => ledger.clients.find((row) => row.id === clientId)?.name ?? clientId;
  const projectName = (projectId: string) => ledger.projects.find((row) => row.id === projectId)?.name ?? projectId;
  const unit = (service: string) => (ledger.services.find((row) => row.id === service)?.unit === "hour" ? " h" : "");
  if (kind === "invoice" || kind === "estimate") {
    const doc = kind === "invoice" ? ledger.invoices.find((row) => row.id === id) : ledger.estimates.find((row) => row.id === id);
    if (!doc) return null;
    const status = kind === "invoice" ? invoiceStatus(doc as StudioInvoice, ledger.today) : estimateStatus(doc as StudioEstimate, ledger.today);
    const lines = doc.lines.map((line) => `${line.service} ${line.quantity}${unit(line.service)} at ${line.rate}`).join("; ");
    return `${word(status)}, for ${clientName(doc.client)} (${doc.client}), project ${projectName(doc.project)} (${doc.project}); lines: ${lines}; total ${money(doc.total)}.`;
  }
  if (kind === "client") {
    const client = ledger.clients.find((row) => row.id === id);
    if (!client) return null;
    const projects = ledger.projects.filter((row) => row.client === id).map((row) => `${row.name} (${row.id}, ${row.status})`).join("; ");
    return `${client.name}, net ${client.terms}; projects: ${projects}.`;
  }
  if (kind === "project") {
    const project = ledger.projects.find((row) => row.id === id);
    if (!project) return null;
    const unbilled = ledger.time.filter((entry) => entry.project === id && !entry.billed).reduce((sum, entry) => sum + entry.minutes, 0);
    const people = new Map<string, number>();
    for (const entry of ledger.time) if (entry.project === id) people.set(entry.person, (people.get(entry.person) ?? 0) + entry.minutes);
    const worked = [...people].sort((a, b) => b[1] - a[1]).map(([person, minutes]) => `${person} ${Math.round(minutes / 6) / 10} h`).join(", ");
    return `${project.name}, ${project.status}, for ${clientName(project.client)} (${project.client}); worked on, over all its time, by ${worked || "nobody yet"}; unbilled time ${Math.floor(unbilled / 60)}:${String(unbilled % 60).padStart(2, "0")}.`;
  }
  if (kind === "time entry") {
    const entry = ledger.time.find((row) => row.id === id);
    if (!entry) return null;
    return `${entry.person}, ${entry.start} to ${clockOfEnd(entry)} (${entry.minutes} minutes) of ${entry.service} on ${projectName(entry.project)} (${entry.project}) for ${clientName(entry.client)}, on ${entry.date}; ${entry.billed ? "billed" : "not billed yet"}.`;
  }
  if (kind === "expense") {
    const expense = ledger.expenses.find((row) => row.id === id);
    if (!expense) return null;
    return `${expense.vendor}, ${money(expense.amount)}, in ${expense.category}, on ${expense.date}${expense.project ? `, for ${projectName(expense.project)}` : ""}; receipt ${expense.receipt ? "on file" : "missing"}.`;
  }
  return null;
}

/** A client named by its id or its exact name (case aside), as a reader or an agent may give it: its id, or the words back when it names none. */
export const studioClientId = (ledger: StudioLedger, named: string) =>
  ledger.clients.find((row) => row.id === named || row.name.toLowerCase() === named.trim().toLowerCase())?.id ?? named;

/** A project named by its id or its exact name (case aside): its id, or the words back when it names none. */
export const studioProjectId = (ledger: StudioLedger, named: string) =>
  ledger.projects.find((row) => row.id === named || row.name.toLowerCase() === named.trim().toLowerCase())?.id ?? named;

/* ------------------------------------------------------------ planning */

export type StudioProposal =
  | { ok: false; problems: string[] }
  | {
      ok: true;
      action: StudioActionId;
      /** The records it changes, records against or makes from. */
      ids: string[];
      skipped: Record<string, number>;
      /** The params as checked, every default filled. */
      params: ParamValues;
      /** What it will do. */
      readout: StudioReadout;
      /** What an apply appends to the log; several under one group, the first's id. */
      events: RecordEvent[];
      /** The records as the change would leave them, for the readout once made. */
      after: StudioLedger;
    };

/** Who makes a change and when: the log's fields besides the change itself. The first id `newId` gives names the change. */
export interface StudioMeta {
  source: ChangeSource;
  client?: string;
  at: number;
  newId: () => string;
  group?: string;
  /** The person it is made by or for, by their role's id, and how an assistant's or an agent's function was let through. */
  user?: string;
  approved?: Approved;
}

const whoOf = ({ source, client, at, user, approved }: StudioMeta) => ({ source, ...(client ? { client } : {}), at, ...(user ? { user } : {}), ...(approved ? { approved } : {}) });

/** The most records one change may name. */
export const MAX_STUDIO_TARGETS = 200;

/* The params checked, and each one that names a record found in the ledger by its id or its exact name, so one made a moment ago is as good as any and one that is not there is refused. */
function checkParams(spec: ParamSpec | undefined, filled: ParamValues, values: RecordValues, ledger: StudioLedger): ReturnType<typeof validateParams> {
  const checked = validateParams(spec, filled, values);
  if (!checked.ok) return checked;
  const params = { ...checked.params };
  for (const [name, kind] of Object.entries(spec ?? {})) {
    const given = params[name];
    if (kind.kind !== "record" || typeof given !== "string") continue;
    /* An exact name may be several records' (three projects are Booking flow): the record's own client's first. */
    const list = ledger[kind.entity as Target] as { id: string; name?: string; client?: string }[];
    const called = list.filter((row) => row.name?.toLowerCase() === given.trim().toLowerCase());
    const found = list.find((row) => row.id === given) ?? called.find((row) => row.client === values.id) ?? (called.length === 1 ? called[0] : undefined);
    if (!found) return { ok: false, problems: [called.length ? `${kind.label} could be ${called.map((row) => row.id).join(", ")}. Name one by its id.` : `${kind.label} ${given} is not in the studio's records.`] };
    params[name] = found.id;
  }
  return { ok: true, params };
}

/* An action on no record (add an expense): its params filled and checked against today alone, and the one record it makes. */
function proposeStandalone(today: string, events: readonly RecordEvent[], action: StudioActionId, rawParams: unknown, meta: StudioMeta, before: StudioLedger): StudioProposal {
  const row = STUDIO_ACTIONS[action];
  const given = rawParams && typeof rawParams === "object" && !Array.isArray(rawParams) ? (rawParams as Record<string, unknown>) : {};
  const filled = { ...row.defaults({ today }, today, before), ...Object.fromEntries(Object.entries(given).filter(([, value]) => value !== undefined && value !== null && value !== "")) };
  const checked = checkParams(row.params, filled, { today }, before);
  if (!checked.ok) return { ok: false, problems: checked.problems };
  const problem = row.check?.({ today }, checked.params, before);
  if (problem) return { ok: false, problems: [problem] };
  const { entity, prefix, build, width } = row.creates!;
  const record = nextId(before[entity].map((row) => row.id), prefix, width);
  const event: RecordEvent = { kind: "create", id: meta.newId(), action, entity, record, values: build({}, checked.params, before), params: checked.params, ...whoOf(meta), ...(meta.group ? { group: meta.group } : {}) };
  const after = studioLedgerAt(today, [...events, event]);
  return { ok: true, action, ids: [record], skipped: {}, params: checked.params, readout: studioReadout(action, [record], checked.params, before, after, {}, "will"), events: [event], after };
}

/**
 * The one dry run: what this action would do to these records, given the log
 * so far and the params a caller sent (any left out filled from the record and
 * today, then all checked against each record). Changes nothing.
 */
export function proposeStudio(today: string, events: readonly RecordEvent[], action: StudioActionId, rawIds: readonly string[], rawParams: unknown, meta: StudioMeta): StudioProposal {
  const row = STUDIO_ACTIONS[action];
  if (!row) return { ok: false, problems: [`No action ${action}.`] };
  const target = TARGETS[targetOf(action)];
  const before = studioLedgerAt(today, events);
  const byId = new Map(target.list(before).map((record) => [record.id, record as StudioInvoice | StudioEstimate | StudioClient | StudioProject | StudioExpense | StudioTimeEntry]));
  if (row.standalone) return proposeStandalone(today, events, action, rawParams, meta, before);
  /* A client may be named by its name: every caller (the chat, an agent) plans through here. */
  const sent = rawParams && typeof rawParams === "object" && !Array.isArray(rawParams) ? (rawParams as Record<string, unknown>) : {};
  const given = row.shorthand ? row.shorthand.read(sent, today, before) : sent;
  const over = (defaults: ParamValues) => ({ ...defaults, ...Object.fromEntries(Object.entries(given).filter(([, value]) => value !== undefined && value !== null && value !== "")) });
  /* A workflow that finds its own records, when none are named. */
  const found = !rawIds.length && row.find ? row.find(before, over(row.defaults({ today }, today, before))) : null;
  if (found && !found.length) return { ok: true, action, ids: [], skipped: {}, params: {}, readout: { title: "", facts: [] }, events: [], after: before };
  const named = found ?? rawIds;
  const asked = [...new Set(targetOf(action) === "clients" ? named.map((id) => studioClientId(before, id)) : targetOf(action) === "projects" ? named.map((id) => studioProjectId(before, id)) : named)].slice(0, MAX_STUDIO_TARGETS);
  const unknown = asked.filter((id) => !byId.has(id));
  if (unknown.length) return { ok: false, problems: [`No ${target.noun} ${unknown.slice(0, 3).join(", ")}.`] };
  if (!asked.length) return { ok: false, problems: [`Name the ${target.noun}s.`] };
  if (row.single && asked.length > 1) return { ok: false, problems: [`${row.label} acts on one ${target.noun} at a time.`] };

  const ids: string[] = [];
  const skipped: Record<string, number> = {};
  for (const id of asked) {
    const reason = row.skip(actionValues(byId.get(id)!, today));
    if (reason) skipped[reason] = (skipped[reason] ?? 0) + 1;
    else ids.push(id);
  }
  if (!ids.length) return { ok: true, action, ids, skipped, params: {}, readout: { title: "", facts: [] }, events: [], after: before };

  const unready = row.unready?.(actionValues(byId.get(ids[0])!, today), before);
  if (unready) return { ok: false, problems: [unready] };

  /* The params as sent, any left out filled from the first record, then checked against every record they apply to. */
  const filled = over(row.defaults(actionValues(byId.get(ids[0])!, today), today, before));
  let params: ParamValues = {};
  for (const id of ids) {
    const checked = checkParams(row.params, filled, actionValues(byId.get(id)!, today), before);
    if (!checked.ok) return { ok: false, problems: checked.problems };
    params = checked.params;
    const problem = row.check?.(actionValues(byId.get(id)!, today), params, before);
    if (problem) return { ok: false, problems: [problem] };
  }
  /* A skip that reads the params too (already in the category asked for) leaves those records alone. */
  if (row.skipWith) {
    for (const id of [...ids]) {
      const reason = row.skipWith(actionValues(byId.get(id)!, today), params, before);
      if (!reason) continue;
      skipped[reason] = (skipped[reason] ?? 0) + 1;
      ids.splice(ids.indexOf(id), 1);
    }
    if (!ids.length) return { ok: true, action, ids, skipped, params, readout: { title: "", facts: [] }, events: [], after: before };
  }

  /* What it writes to the records it acts on, if anything, then what it makes from each. */
  const who = whoOf(meta);
  const out: RecordEvent[] = [];
  if (Object.keys(row.apply(actionValues(byId.get(ids[0])!, today), params)).length) out.push({ kind: "change", id: meta.newId(), action, entity: row.entity, ids, params, ...who });
  if (row.creates) {
    const { entity, prefix, build } = row.creates;
    const existing = before[entity].map((record) => record.id);
    for (const id of ids) out.push({ kind: "create", id: meta.newId(), action, entity, record: nextId(existing, prefix, row.creates.width), values: build(byId.get(id)! as unknown as RecordValues, params, before), from: id, params, ...who });
  }
  /* A workflow's follow-on steps, over what it made and the records as they stood. */
  if (row.then) {
    const made = out.find((event) => event.kind === "create");
    for (const step of row.then({ source: actionValues(byId.get(ids[0])!, today), made: made?.kind === "create" ? made.record : undefined, params, ledger: before }))
      if (step.ids.length) out.push({ kind: "change", id: meta.newId(), ...step, ...who });
  }
  /* Several events are one change: grouped under the first one's id, so they are undone together. */
  const group = meta.group ?? (out.length > 1 ? out[0].id : undefined);
  const grouped = group ? out.map((event) => ({ ...event, group }) as RecordEvent) : out;
  const after = studioLedgerAt(today, [...events, ...grouped]);
  return { ok: true, action, ids, skipped, params, readout: studioReadout(action, ids, params, before, after, skipped, "will"), events: grouped, after };
}

/** The records a logged change is about: the ones it edited, or the one a created record was made from. A change of several events is about what its first touched. */
export const touchedBy = (event: RecordEvent): string[] =>
  event.kind === "change" ? event.ids : event.kind === "create" ? (event.from && !event.from.startsWith("CL-") ? [event.from] : [event.record]) : [];

/** The events that make up the change a log names by id: it, and every event of its group, in the order they were made. */
function changeEvents(events: readonly RecordEvent[], id: string): Exclude<RecordEvent, { kind: "undo" }>[] {
  const made = events.filter((event): event is Exclude<RecordEvent, { kind: "undo" }> => event.kind !== "undo");
  const first = made.find((event) => event.id === id);
  if (!first) return [];
  return first.group ? made.filter((event) => event.group === first.group) : [first];
}

/** What one logged change did, in words, read from the log either side of it: for a change made elsewhere (an agent's) as the page announces it. */
export function studioEventReadout(today: string, events: readonly RecordEvent[], id: string): StudioReadout | null {
  const parts = changeEvents(events, id);
  const first = parts[0];
  if (!first || !isStudioAction(first.action)) return null;
  const at = events.indexOf(first);
  const end = events.indexOf(parts[parts.length - 1]) + 1;
  return studioReadout(first.action, touchedBy(first), first.params ?? {}, studioLedgerAt(today, events.slice(0, at)), studioLedgerAt(today, events.slice(0, end)), {}, "did");
}

/**
 * The undo of the change a log names by id: an undo event for each of its
 * events still standing, latest first, so the change goes back whole. Refused,
 * with words to pass on, when it no longer stands or something stands on what
 * it made (a payment on an invoice it drafted). Changes nothing.
 */
export function undoStudioChange(today: string, events: readonly RecordEvent[], id: string, meta: StudioMeta): { ok: true; events: RecordEvent[]; ids: string[] } | { ok: false; problem: string } {
  const { state, applied } = replayRecords(events, studioModel(studioLedger(today)));
  const standing = changeEvents(events, id).filter((event) => applied.has(event.id));
  if (!standing.length) return { ok: false, problem: "That change has already been undone." };
  const blocked = standing.find((event) => !canRevert(studioModel(studioLedger(today)), state, applied.get(event.id)!));
  if (blocked && blocked.kind === "create") {
    const on = linkersOf(studioModel(studioLedger(today)), state, blocked.entity, blocked.record)[0]?.split(":")[0] ?? "payments";
    const what = STANDS_ON[on] ?? "another record";
    return { ok: false, problem: `${calledIn(studioLedgerAt(today, events), blocked.record)} has ${what} on it now, so this change cannot be undone until that ${what.replace(/^(an?|another|logged) /, "")} is.` };
  }
  /* A record this change made, changed since by another (a drafted invoice since sent): that one goes first, or its edits would outlive the record and land on the next one given its id. */
  const group = new Set(standing.map((event) => event.id));
  const madeHere = new Set(standing.flatMap((event) => (event.kind === "create" ? [event.record] : [])));
  const since = events.find((event) => event.kind === "change" && !group.has(event.id) && applied.has(event.id) && event.ids.some((record) => madeHere.has(record)));
  if (since && since.kind === "change") {
    const record = since.ids.find((id) => madeHere.has(id))!;
    const action = isStudioAction(since.action) ? STUDIO_ACTIONS[since.action].done : "changed";
    return { ok: false, problem: `${record} has been ${action} since it was made, so undo that change first.` };
  }
  const who = whoOf(meta);
  return { ok: true, events: [...standing].reverse().map((event) => ({ kind: "undo", id: meta.newId(), change: event.id, ...who, approved: undefined })), ids: touchedBy(standing[0]) };
}

/** The id that names each change still standing, oldest first: the first event of each, or of each group. */
export function standingChanges(today: string, events: readonly RecordEvent[]): Exclude<RecordEvent, { kind: "undo" }>[] {
  const { applied } = replayRecords(events, studioModel(studioLedger(today)));
  const seen = new Set<string>();
  return events.filter((event): event is Exclude<RecordEvent, { kind: "undo" }> => {
    if (event.kind === "undo" || !applied.has(event.id)) return false;
    const key = event.group ?? event.id;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/* ------------------------------------------------------------ sanitising */

const CHANGE_ID = /^[A-Za-z0-9-]{8,64}$/;
const MAX_EVENTS_IN = 200;

/**
 * A log as a browser sent it, rebuilt: each change planned again over the log
 * kept so far, from its action, its records and its params, so only a change
 * the action could make is kept, with the values it would write (the events of
 * one group planned once, from the first); each undo kept when it names a
 * change that stands.
 */
export function sanitiseStudioEvents(value: unknown, today: string, sources: readonly ChangeSource[] = ["bar", "chat"]): RecordEvent[] {
  if (!Array.isArray(value)) return [];
  const sent = value.slice(0, MAX_EVENTS_IN).map((entry) => (entry ?? {}) as Record<string, unknown>);
  const kept: RecordEvent[] = [];
  const groupsDone = new Set<string>();
  for (const event of sent) {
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
    if (group && groupsDone.has(group)) continue;
    const ids = event.kind === "change" ? (Array.isArray(event.ids) ? event.ids.filter((id): id is string => typeof id === "string") : []) : typeof event.from === "string" ? [event.from] : [];
    /* The ids it planned are the ones it sent, in order: this event's, then the rest of its group's. */
    const sentIds = [event.id, ...(group ? sent.filter((other) => other !== event && other.group === group && typeof other.id === "string" && CHANGE_ID.test(other.id)).map((other) => other.id as string) : [])];
    let next = 0;
    const planned = proposeStudio(today, kept, event.action, ids, event.params, { source, at, newId: () => sentIds[next++] ?? `${event.id}-${next}` });
    if (!planned.ok || !planned.events.length) continue;
    if (group) groupsDone.add(group);
    kept.push(...planned.events);
  }
  return kept;
}

/**
 * The latest changes in words, each once however many events it made, as Rift AI
 * and an agent are told what has changed: its own readout ("$100.00 recorded on
 * INV-0137"), so every kind of record is called what it is.
 */
export function studioChangeLog(today: string, events: readonly RecordEvent[], max = 20): (ReturnType<typeof studioLog>[number] & { text: string })[] {
  const companions = new Set(events.flatMap((event) => (event.kind !== "undo" && event.group && event.group !== event.id ? [event.id] : [])));
  return studioLog(today, events)
    .filter((entry) => !companions.has(entry.id))
    .slice(-max)
    .map((entry) => ({ ...entry, text: studioEventReadout(today, events, entry.id)?.title || `${entry.count} ${entry.count === 1 ? "record" : "records"} changed` }));
}

/** The log as an assistant and the Activity list read it: each change's action, how many records, who made it, and whether it was undone. */
export function studioLog(today: string, events: readonly RecordEvent[]) {
  return replayRecords(events, studioModel(studioLedger(today))).log;
}

/* ------------------------------------------------------------ activity */

const STUDIO = demoById("studio")!;
const APPROVED_WORDS: Record<Approved, string> = { once: "Allowed once", always: "Always allowed" };

/** The activity log in words, newest last: only what was really done to the demo, so it starts empty, fills with use and is empty again after a reset. Each change by its own readout, and each undo by what it put back. */
function studioActivity(today: string, events: readonly RecordEvent[]): StudioActivityRow[] {
  return activityOf(events, studioModel(studioLedger(today))).map((entry) => {
    const action = isStudioAction(entry.action) ? STUDIO_ACTIONS[entry.action] : null;
    const did = studioEventReadout(today, events, entry.change);
    const first = events.find((event) => event.id === entry.change);
    const records = first && first.kind !== "undo" ? touchedBy(first) : [];
    const readout = entry.kind === "undo" ? studioUndoReadout(records, studioLedgerOf(today, events.slice(0, entry.before)), studioLedgerOf(today, events.slice(0, entry.after))) : did;
    const changes = action ? Object.entries(action.needs).filter(([, level]) => level === "write").map(([feature]) => STUDIO.features.find((row) => row.id === feature)?.label ?? feature) : [];
    const facts: [string, string][] = [...(entry.kind === "undo" && readout?.title ? [["Now", readout.title] as [string, string]] : []), ...(readout?.facts ?? [])];
    return {
      id: entry.id,
      name: entry.change,
      action: entry.action,
      at: new Date(entry.at).toISOString(),
      change: entry.kind === "undo" ? `Undid: ${did?.title ?? entry.action}` : (did?.title ?? entry.action),
      detail: facts.map(([label, value]) => `${label} ${value}`).join(", "),
      facts,
      person: STUDIO.roles.find((role) => role.id === entry.user)?.person ?? STUDIO.roles[0].person,
      through: entry.source === "mcp" ? (entry.client ?? "An agent") : entry.source === "chat" ? "Rift AI" : "The page",
      area: changes.join(", "),
      allowed: entry.source === "bar" || !entry.approved ? null : APPROVED_WORDS[entry.approved],
      state: entry.kind === "undo" ? "undo" : entry.stands ? "stands" : "undone",
      records,
    };
  });
}
