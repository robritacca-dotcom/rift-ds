/**
 * Fernwork Studio's actions (plans/studio-demo.md, Phase 3): each one an app
 * action row (lib/demos/engine/actions.ts), written once and read by every
 * surface, the invoice page's buttons and their form, Rift AI's proposal card,
 * and an agent's demo_preview and demo_apply alike. A row says which records of
 * its entity (invoices, estimates, projects, clients or expenses) it applies to
 * and why it leaves the rest, what it takes (closed params,
 * lib/demos/engine/params.ts), and what it writes; lib/demos/studio/records.ts
 * plans, replays and words it.
 *
 * A workflow is a row like any other: its own edit or record, then its
 * follow-on steps (`then`) over what it made, and the records it finds for
 * itself when none are named (`find`). All of it is one change under one group,
 * so the form, the card, an agent's preview and the undo need nothing new.
 *
 * An edit's `apply` runs on a replay, so what it needs of the records beside its
 * own (a client's terms, a project's name) reaches it in its values, as
 * `clientTerms` and `projectName` (studioModel).
 *
 * Three kinds of change: one that edits the records it acts on (send, remind,
 * categorise); one that creates a record from the record it is about
 * (`creates`: a payment, whose invoice's paid, balance and status follow from
 * its payments; a time entry; a client's new project; a document drafted from a
 * client or an estimate); and one on no record at all (`standalone`: a new
 * client, an expense).
 * Nothing leaves the demo: "send" changes an invoice's state and says so, no
 * message goes anywhere.
 *
 * Client-safe: the page's form and the server's tools import the same rows.
 */

import { defineAppAction, type AppActionRow } from "@/lib/demos/engine/actions";
import type { ParamSpec, ParamValues } from "@/lib/demos/engine/params";
import { compareDecimal, documentTotals, multiplyDecimal } from "rift-ds/format";
import { EXPENSE_CATEGORIES, PROJECT_NAMES, PROJECT_STAGES, isActiveProject, stageOf, type StudioProject, STUDIO_PEOPLE, STUDIO_PROSPECTS, STUDIO_SERVICES, STUDIO_CURRENCY, VENDORS, addDays, clockOf, endOf, minutesOfDay, daysOverdue, mondayOf, studioLine, studioTotal, type StudioEstimateStatus, type StudioInvoiceStatus, type StudioInvoice, type StudioLedger, type StudioLine, type StudioTimeEntry } from "@/data/studio-ledger";

type Values = Record<string, unknown>;

/** The message an invoice goes out with, picked from a list: a store keeps the id, never words. */
export const SEND_TEMPLATES = [
  { value: "standard", label: "Standard note" },
  { value: "thanks", label: "Note with thanks" },
] as const;

/** A reminder's tone, picked from a list, each filled with the invoice's own figures. */
export const REMINDER_TEMPLATES = [
  { value: "friendly", label: "Friendly" },
  { value: "firm", label: "Firm" },
  { value: "final", label: "Final notice" },
] as const;

export const PAYMENT_METHODS = [
  { value: "transfer", label: "Bank transfer" },
  { value: "card", label: "Card" },
  { value: "cheque", label: "Cheque" },
] as const;

/** Why an invoice is voided, picked from a list. */
export const VOID_REASONS = [
  { value: "error", label: "Issued in error" },
  { value: "duplicate", label: "Duplicate" },
  { value: "cancelled", label: "Work cancelled" },
] as const;

export type StudioActionId = "create-client" | "create-project" | "move-project" | "log-time" | "edit-time" | "delete-time" | "add-expense" | "categorise-expense" | "create-invoice" | "create-estimate" | "edit-draft" | "send" | "remind" | "record-payment" | "void" | "accept-estimate" | "decline-estimate" | "chase-overdue" | "bill-time" | "invoice-deposit";

/** How a draft's lines change: the lines given join its own, or become all of them. */
export const EDIT_MODES = [
  { value: "add", label: "Add these lines" },
  { value: "replace", label: "Replace its lines" },
] as const;

/** The most lines one document holds. */
export const MAX_STUDIO_LINES = 12;

/**
 * A document's lines as an action takes them: a service from the catalogue, a
 * quantity, and a rate (the service's own when left out). The description is
 * written from the service and the project, so nothing typed is kept.
 */
export const LINES_PARAM = {
  kind: "lines",
  label: "Lines",
  description: "The line items, in order: each a service, a quantity (hours for an hourly service, units for a fixed fee) and, only when the person names one, a rate other than the service's own.",
  maxLines: MAX_STUDIO_LINES,
  fields: {
    service: {
      kind: "choice",
      label: "Service",
      /* Each service's unit and rate, from the catalogue, so a quantity reads right ("a half-day workshop" is 1). */
      description: `The service billed: ${STUDIO_SERVICES.map((service) => `${service.id} (${service.unit === "hour" ? `hourly, ${service.rate} CAD an hour` : `a fixed fee of ${service.rate} CAD ${service.id === "hosting" ? "a month" : "a half day"}`})`).join(", ")}.`,
      options: STUDIO_SERVICES.map((service) => ({ value: service.id, label: service.name })),
    },
    quantity: { kind: "amount", label: "Quantity", description: "Hours for an hourly service (12.5), units for a fixed fee (1).", min: "0.25", max: "999" },
    rate: { kind: "amount", label: "Rate", description: "The rate in CAD, when not the service's own.", min: "0", max: "99999", optional: true },
  },
} as const;

/** A document's lines from an action's params, for a project, by its name as the ledger has it. */
export function linesFrom(params: ParamValues, project: { name: string } = { name: "the project" }): StudioLine[] {
  const lines = Array.isArray(params.lines) ? (params.lines as Record<string, unknown>[]) : [];
  return lines.map((line, index) => studioLine(index, String(line.service), project, String(line.quantity), line.rate === undefined ? undefined : String(line.rate)));
}

/** A document's lines as an action's params take them back, for a form that edits them. */
export const linesParam = (lines: readonly StudioLine[]) => lines.map((line) => ({ service: line.service, quantity: line.quantity, rate: line.rate }));

/* Every lookup of a client or a project reads the ledger the change is planned over, never the seed: either may have been made in this visit. */
const projectIn = (ledger: StudioLedger, id: unknown) => ledger.projects.find((project) => project.id === id);
/* The category a vendor belongs to. */
const categoryOf = (vendor: unknown) => EXPENSE_CATEGORIES.find((category) => VENDORS[category].names.includes(String(vendor))) ?? "Office";
/* A client's project to bill by default: its active one, else its latest. */
const projectFor = (ledger: StudioLedger, client: unknown) => {
  const own = ledger.projects.filter((project) => project.client === client);
  return (own.find(isActiveProject) ?? own.at(-1))?.id;
};
const ownProject = (values: Values, params: ParamValues, ledger: StudioLedger) =>
  projectIn(ledger, params.project)?.client === values.id ? null : `That project is not ${String(values.name)}'s. Pick one of its own.`;

/* A document bills a project, so a client with none has nothing to draft against yet. */
const hasProject = (values: Values, ledger: StudioLedger) => ledger.projects.some((project) => project.client === values.id);
const needsProject = (values: Values, ledger: StudioLedger) => (hasProject(values, ledger) ? null : `${String(values.name)} has no project yet. Add one with New project first.`);

/** A record an action makes from the one it acts on: the entity, its ids' prefix, and its values from the source and the params. */
export interface StudioCreates {
  entity: "clients" | "projects" | "payments" | "invoices" | "estimates" | "time" | "expenses";
  prefix: string;
  /** Digits in its ids, when not four (clients and projects carry two, time entries five). */
  width?: number;
  build: (source: Values, params: ParamValues, ledger: StudioLedger) => Values;
}

/** A workflow's follow-on step: an edit to records of one kind, by an action's own row. */
export type StudioStep = { action: StudioActionId; entity: "invoices" | "time"; ids: string[]; params: ParamValues };

export type StudioAction = AppActionRow<Values, Values> & {
  id: StudioActionId;
  /** What it makes from each record it acts on, for an action that creates rather than edits. */
  creates?: StudioCreates;
  /** Acts on one record at a time, as an amount bounded by one invoice's balance must. */
  single?: boolean;
  /** A skip that reads the params as well as the record (already in the category asked for): the reason, or null. */
  skipWith?: (values: Values, params: ParamValues, ledger: StudioLedger) => string | null;
  /** The records it finds for itself when a caller names none (every invoice past due), given the params as sent over its defaults. */
  find?: (ledger: StudioLedger, params: ParamValues) => string[];
  /** A workflow's steps after its own, over the record it made and the ones beside it: part of the same change, undone with it. */
  then?: (at: { source: Values; made: string | undefined; params: ParamValues; ledger: StudioLedger }) => StudioStep[];
  /** Whether a page should offer it on this record, when that turns on more than the record (a client's unbilled time). */
  offered?: (values: Values, ledger: StudioLedger) => boolean;
  /** Why it cannot run on this record whatever its params, when that turns on more than the record (a client with no project to bill): said before the params are checked, so the reason is never "Project is required". */
  unready?: (values: Values, ledger: StudioLedger) => string | null;
  /** Acts on no record: it makes one from its params alone (a client, or an expense, which belongs to no one record). */
  standalone?: boolean;
  /** A check across the record and the params that no one param can make (a project of this client's): the problem, or null. */
  check?: (values: Values, params: ParamValues, ledger: StudioLedger) => string | null;
  /** What a caller in words may send that the page's form never does (a length in place of an end), and how it reads as the action's own params before they are filled and checked. */
  shorthand?: { params: ParamSpec; read: (given: ParamValues, today: string, ledger: StudioLedger) => ParamValues };
  /** The params a caller left out, filled from the record, today and the ledger before they are checked, so the log keeps them whole and a replay never reads today again. */
  defaults: (values: Values, today: string, ledger: StudioLedger) => ParamValues;
};

const statusOf = (values: Values) => values.status as StudioInvoiceStatus;
const estimateStatusOf = (values: Values) => values.status as StudioEstimateStatus;
const OPEN = new Set<StudioInvoiceStatus>(["sent", "viewed", "partly paid", "overdue"]);
const termsOf = (ledger: StudioLedger, client: unknown) => ledger.clients.find((row) => row.id === client)?.terms ?? 30;

/** A new client's payment terms, in days. */
export const TERMS_OPTIONS = [
  { value: "15", label: "Net 15" },
  { value: "30", label: "Net 30" },
  { value: "45", label: "Net 45" },
] as const;
const PROSPECT_OPTIONS = STUDIO_PROSPECTS.map(({ name }) => ({ value: name, label: name }));
const PROJECT_NAME_OPTIONS = PROJECT_NAMES.map((name) => ({ value: name, label: name }));

const CATEGORY_OPTIONS = EXPENSE_CATEGORIES.map((category) => ({ value: category, label: category }));
const VENDOR_OPTIONS = EXPENSE_CATEGORIES.flatMap((category) => VENDORS[category].names.map((name) => ({ value: name, label: name })));
const HOURLY_OPTIONS = STUDIO_SERVICES.filter((service) => service.unit === "hour").map((service) => ({ value: service.id, label: service.name }));

/** How long past due an invoice is before a chase takes it in. */
export const OVERDUE_OPTIONS = [
  { value: "1", label: "Any days" },
  { value: "30", label: "30 days or more" },
  { value: "60", label: "60 days or more" },
  { value: "90", label: "90 days or more" },
] as const;

/** Which unbilled time a bill takes in. */
export const BILL_PERIODS = [
  { value: "week", label: "This week" },
  { value: "all", label: "Everything unbilled" },
] as const;

/** Where a bill leaves its invoice. */
export const BILL_NEXT = [
  { value: "send", label: "Send it" },
  { value: "draft", label: "Leave it a draft" },
] as const;

export const DEPOSIT_OPTIONS = [
  { value: "25", label: "25%" },
  { value: "50", label: "50%" },
] as const;

/** The unbilled time a bill takes in: one project's, the first with any (an invoice bills one project), over the period up to the invoice's date. */
export function billedTime(ledger: StudioLedger, client: unknown, params: ParamValues): StudioTimeEntry[] {
  const until = String(params.issuedOn);
  const from = params.period === "all" ? "" : mondayOf(until);
  const open = ledger.time.filter((entry) => entry.client === client && !entry.billed && entry.date >= from && entry.date <= until);
  return open.filter((entry) => entry.project === open[0].project);
}

/** Whole minutes as the hours an invoice line bills. */
const hoursOf = (minutes: number) => String(Number((minutes / 60).toFixed(2)));

/** An estimate's deposit as one line: a share of its lines, before tax. */
function depositLine(estimate: Values, share: unknown): StudioLine {
  const { subtotal } = documentTotals({ lines: ((estimate.lines as StudioLine[]) ?? []).map(({ quantity, rate }) => ({ quantity, rate })), currency: STUDIO_CURRENCY });
  return { id: "L1", service: "deposit", description: `Deposit, ${String(share)}% of ${String(estimate.id)}`, quantity: "1", rate: multiplyDecimal(subtotal, String(Number(share) / 100), { fractionDigits: 2 }) };
}

/** Whether a receipt is on file for an added expense: the demo's one sample receipt, or none. */
export const RECEIPT_OPTIONS = [
  { value: "sample", label: "The sample receipt" },
  { value: "none", label: "No receipt" },
] as const;

/** A shift's start and end as an action takes them: times of day on the 24-hour clock, in quarter hours. */
const SHIFT_PARAMS = {
  start: { kind: "time", label: "Start", description: "When the work started, on the 24-hour clock in quarter hours: 09:00, 13:30.", min: "06:00", max: "22:00" },
  end: { kind: "time", label: "End", description: "When the work ended, on the 24-hour clock in quarter hours, after the start: 10:30 for an hour and a half from 09:00.", min: "06:15", max: "23:00" },
} as const;
/** A shift's length from its params, in whole minutes. */
export const shiftMinutes = (params: ParamValues) => minutesOfDay(String(params.end)) - minutesOfDay(String(params.start));
/* The end after the start, by at least a quarter hour, and no longer than a twelve-hour day. */
const shiftProblem = (params: ParamValues) => {
  const minutes = shiftMinutes(params);
  return minutes < 15 ? "End must be at least 15 minutes after the start." : minutes > 720 ? "End must be within 12 hours of the start." : null;
};
/** Where a new shift starts when none is named: after the person's last one that day, else 09:00. */
export function nextShiftStart(ledger: StudioLedger, person: unknown, date: unknown): string {
  const ends = ledger.time.filter((entry) => entry.person === person && entry.date === date).map((entry) => minutesOfDay(endOf(entry)));
  return clockOf(Math.min(Math.max(9 * 60, ...ends), 21 * 60));
}

/* A shift as people say it, "2.5 hours today": a length stands in for the times, which follow the person's last shift that day. The log keeps the start and end alone. */
const SHIFT_LENGTH: NonNullable<StudioAction["shorthand"]> = {
  params: {
    start: { ...SHIFT_PARAMS.start, description: `${SHIFT_PARAMS.start.description} Leave it out when the person names no time: it follows their last shift that day.`, optional: true },
    end: { ...SHIFT_PARAMS.end, description: "When the work ended, the same way. Leave it out when a length is given.", optional: true },
    minutes: { kind: "minutes", label: "Length", description: "How long it took, in whole minutes, in place of an end: 2.5 hours is 150. An hour when nothing says.", min: 15, max: 720, optional: true },
  },
  read: ({ minutes, ...given }, today, ledger) => {
    if (given.start && given.end && !minutes) return given;
    const length = minutes ? Number(minutes) : 60;
    const person = given.person || STUDIO_PEOPLE[0];
    const date = given.date || today;
    const latest = minutesOfDay(SHIFT_PARAMS.end.max);
    const start = given.start
      ? minutesOfDay(String(given.start))
      : given.end
        ? minutesOfDay(String(given.end)) - length
        : Math.max(0, Math.min(minutesOfDay(nextShiftStart(ledger, person, date)), latest - length));
    /* A length or a time that does not read is left for the check to refuse, in its own words. */
    if (!Number.isInteger(length) || !Number.isFinite(start) || start < 0 || start + length >= 24 * 60) return { ...given, start: given.start || "09:00", end: given.end || given.start || "09:00" };
    return { ...given, start: given.start || clockOf(start), end: given.end && !(given.start && minutes) ? given.end : clockOf(start + length) };
  },
};

/** An action's params as a caller in words sends them: its own, and any shorthand it reads. */
export const callerParams = (row: StudioAction): ParamSpec | undefined => (row.shorthand ? { ...row.params, ...row.shorthand.params } : row.params);

export const STUDIO_ACTIONS: Record<StudioActionId, StudioAction> = {
  "create-client": {
    ...defineAppAction<Values, Values>({
      id: "create-client",
      description:
        "Adds a client to the studio's books: the business, picked from a list (its contact, email and city come with it), and its payment terms (net 30 unless told otherwise). The demo keeps no typed names, so a business off the list cannot be added. The list holds only businesses that are not clients yet. It starts with no project; create-project adds its first. Acts on no record: record_ids stays empty.",
      label: "New client",
      done: "added",
      confirm: () => "Yes, add this client",
      verb: "Add client",
      effect: () => "The client is added to the studio's books, ready for its first project.",
      icon: "group_add",
      entity: "clients",
      needs: { clients: "write" },
      consequence: "minor",
      risk: "safe",
      undo: "revert",
      params: {
        client: { kind: "choice", label: "Client", description: "The business, from the list. Never pick one the person did not name.", options: PROSPECT_OPTIONS },
        terms: { kind: "choice", label: "Payment terms", description: "Days from an invoice's issue to its due date: 15, 30 or 45. 30 unless the person says otherwise.", options: TERMS_OPTIONS },
      },
      skip: () => null,
      apply: () => ({}),
    }),
    id: "create-client",
    standalone: true,
    check: (_values, params, ledger) => (ledger.clients.some((client) => client.name === params.client) ? `Client is already on the books: ${String(params.client)}.` : null),
    creates: {
      entity: "clients",
      prefix: "CL-",
      width: 2,
      build: (_source, params) => ({ ...STUDIO_PROSPECTS.find((prospect) => prospect.name === params.client), terms: Number(params.terms) }),
    },
    defaults: () => ({ terms: "30" }),
  },
  "create-project": {
    ...defineAppAction<Values, Values>({
      id: "create-project",
      description:
        "Starts a project for one client: what it is, picked from a list. It starts at Planned, with no time or invoices, ready to log time on, quote and bill. Acts on the client, by its id (CL-01), or by its name exactly as the person gives it: they mean a client already on the books, so propose it, and only the result can say there is none. A client has one project of each name.",
      label: "New project",
      done: "given a project",
      confirm: () => "Yes, start this project",
      verb: "Start project",
      effect: () => "The project is added at Planned, ready to log time on and bill.",
      icon: "create_new_folder",
      entity: "clients",
      needs: { projects: "write", clients: "read" },
      consequence: "minor",
      risk: "safe",
      undo: "revert",
      params: {
        name: { kind: "choice", label: "Project", description: "What the project is, from the list. Never pick one the person did not name.", options: PROJECT_NAME_OPTIONS },
      },
      skip: () => null,
      apply: () => ({}),
    }),
    id: "create-project",
    single: true,
    check: (values, params, ledger) => (ledger.projects.some((project) => project.client === values.id && project.name === params.name) ? `Project is already one of ${String(values.name)}'s: ${String(params.name)}.` : null),
    creates: {
      entity: "projects",
      prefix: "PR-",
      width: 2,
      build: (client, params) => ({ client: client.id, name: params.name, status: PROJECT_STAGES[0].value }),
    },
    defaults: () => ({}),
  },
  "move-project": {
    ...defineAppAction<Values, Values>({
      id: "move-project",
      description: `Moves projects to a stage of the studio's board: ${PROJECT_STAGES.map((stage) => stage.label).join(", ")}, in that order. Every stage but Complete is active. A complete project can move back. Saying what it is ready for names the stage (ready for review is In review), so never ask which. With no stage named it moves to the next one. Skips ones already there. Acts on the project, by its id (PR-01).`,
      label: "Move stage",
      done: "moved",
      confirm: (these) => `Yes, move ${these}`,
      verb: "Move",
      effect: (count) => (count === 1 ? "It moves to the stage, on the board and everywhere its status shows." : "They move to the stage, on the board and everywhere their status shows."),
      icon: "move_group",
      entity: "projects",
      needs: { projects: "write" },
      consequence: "minor",
      risk: "safe",
      undo: "revert",
      params: { status: { kind: "choice", label: "Stage", description: "The stage it moves to.", options: PROJECT_STAGES.map(({ value, label }) => ({ value, label })) } },
      skip: () => null,
      apply: (_values, params) => ({ status: params?.status }),
    }),
    id: "move-project",
    skipWith: (values, params) => (values.status === params.status ? `already ${stageOf(params.status).label}` : null),
    /* The next stage, or back one from the last. */
    defaults: (values) => {
      const at = PROJECT_STAGES.findIndex((stage) => stage.value === (values as Partial<StudioProject>).status);
      return { status: (PROJECT_STAGES[at + 1] ?? PROJECT_STAGES[at - 1]).value };
    },
  },
  "log-time": {
    ...defineAppAction<Values, Values>({
      id: "log-time",
      description:
        "Logs a shift on one active project: who did it, the hourly service, the day (today unless told otherwise), and when it started and ended, or just how long it took (\"90 minutes\", \"2.5 hours\"): with no time named it follows the person's last shift that day, so never ask for one. The entry is unbilled until invoiced. Acts on the project, by its id (PR-01). Skips complete projects.",
      label: "Log time",
      done: "logged",
      confirm: () => "Yes, log this time",
      verb: "Log",
      effect: () => "A time entry is added, unbilled.",
      icon: "timer",
      entity: "projects",
      needs: { time: "write", projects: "read" },
      consequence: "minor",
      risk: "safe",
      undo: "revert",
      params: {
        person: { kind: "choice", label: "Person", description: "Who did the work.", options: STUDIO_PEOPLE.map((person) => ({ value: person, label: person })) },
        service: { kind: "choice", label: "Service", description: "The hourly service the time was spent on.", options: HOURLY_OPTIONS },
        date: { kind: "date", label: "Date", description: "The day the work was done. Today unless the person names another day.", max: (values) => String(values.today) },
        ...SHIFT_PARAMS,
      },
      skip: (values) => (values.status === "complete" ? "complete" : null),
      apply: () => ({}),
    }),
    id: "log-time",
    single: true,
    shorthand: SHIFT_LENGTH,
    check: (_values, params) => shiftProblem(params),
    creates: {
      entity: "time",
      prefix: "T-",
      width: 5,
      build: (project, params) => ({ person: params.person, project: project.id, client: project.client, service: params.service, date: params.date, start: params.start, minutes: shiftMinutes(params), billed: false }),
    },
    /* The start after the first person's last shift today, an hour long: a caller naming another person or day names the times too. */
    defaults: (_values, today, ledger) => {
      const start = nextShiftStart(ledger, STUDIO_PEOPLE[0], today);
      return { person: STUDIO_PEOPLE[0], service: "design", date: today, start, end: clockOf(minutesOfDay(start) + 60) };
    },
  },
  "edit-time": {
    ...defineAppAction<Values, Values>({
      id: "edit-time",
      description:
        "Corrects one time entry: when it started and ended (24-hour clock, quarter hours), who did it, the day, the hourly service and the project (an active one, or the one it is on; the client follows the project). Give only what changes; the rest stays. Acts on the time entry, by its id (T-00042). Skips billed time, which is on an invoice.",
      label: "Edit time",
      done: "edited",
      confirm: () => "Yes, save these changes",
      verb: "Save",
      effect: () => "The time entry changes, and the project's hours and unbilled time follow.",
      icon: "edit_calendar",
      entity: "time",
      needs: { time: "write", projects: "read" },
      consequence: "minor",
      risk: "safe",
      undo: "revert",
      params: {
        person: { kind: "choice", label: "Person", description: "Who did the work.", options: STUDIO_PEOPLE.map((person) => ({ value: person, label: person })) },
        date: { kind: "date", label: "Date", description: "The day the work was done, up to today.", max: (values) => String(values.today) },
        ...SHIFT_PARAMS,
        service: { kind: "choice", label: "Work", description: "The hourly service the time was spent on.", options: HOURLY_OPTIONS },
        project: { kind: "record", entity: "projects", label: "Project", description: "The project it was spent on, by its id (PR-01) or its exact name. An active project, or the one it is on now." },
      },
      skip: (values) => (values.billed ? "already billed" : null),
      /* The client follows the project, read from the project as it stands (studioModel passes it as projectClient). */
      apply: (values, params) => (params ? { person: params.person, date: params.date, start: params.start, minutes: shiftMinutes(params), service: params.service, project: params.project, client: values.projectClient ?? values.client } : {}),
    }),
    id: "edit-time",
    single: true,
    /* Time moves only onto an active project, or stays on its own. */
    check: (values, params, ledger) => {
      const shift = shiftProblem(params);
      if (shift) return shift;
      const project = projectIn(ledger, params.project);
      return project && project.id !== values.project && !isActiveProject(project) ? `${project.name} is complete, so no time goes on it. Pick an active project.` : null;
    },
    skipWith: (values, params) => (["person", "date", "start", "service", "project"].every((field) => values[field] === params[field]) && endOf(values as never) === params.end ? "no change" : null),
    defaults: (values) => ({ person: values.person, date: values.date, start: values.start, end: endOf(values as never), service: values.service, project: values.project }),
  },
  "delete-time": {
    ...defineAppAction<Values, Values>({
      id: "delete-time",
      description: "Deletes time entries logged by mistake, so they leave the timesheet, the project's hours and its unbilled time. Undo brings them back. Acts on the time entries, by their ids (T-00042). Skips billed time, which is on an invoice.",
      label: "Delete time",
      done: "deleted",
      confirm: (these) => `Yes, delete ${these}`,
      verb: "Delete",
      effect: (count) => (count === 1 ? "It leaves the timesheet, and the project's hours and unbilled time follow." : "They leave the timesheet, and the projects' hours and unbilled time follow."),
      icon: "delete",
      entity: "time",
      needs: { time: "write" },
      consequence: "minor",
      risk: "destructive",
      undo: "revert",
      skip: (values) => (values.billed ? "already billed" : null),
      /* A deleted entry stays in the log, marked, so its undo is the mark taken off (studioLedgerAt leaves it out). */
      apply: () => ({ removed: true }),
    }),
    id: "delete-time",
    defaults: () => ({}),
  },
  "add-expense": {
    ...defineAppAction<Values, Values>({
      id: "add-expense",
      description:
        "Adds an expense: what was bought (a vendor from the list, which belongs to one category), the amount in CAD, the day (today unless told otherwise), optionally the project it was spent on, and whether the sample receipt is on file. Acts on no record: record_ids stays empty.",
      label: "Add expense",
      done: "added",
      confirm: () => "Yes, add this expense",
      verb: "Add",
      effect: () => "The expense is added to the studio's books.",
      icon: "receipt",
      entity: "expenses",
      needs: { expenses: "write", projects: "read" },
      consequence: "minor",
      risk: "safe",
      undo: "revert",
      params: {
        vendor: { kind: "choice", label: "Vendor", description: `What was bought, from the list: ${EXPENSE_CATEGORIES.map((category) => `${category}: ${VENDORS[category].names.join(", ")}`).join("; ")}.`, options: VENDOR_OPTIONS },
        amount: { kind: "amount", label: "Amount", description: "What it cost, in CAD.", min: "0.01", max: "50000" },
        date: { kind: "date", label: "Date", description: "The day it was bought. Today unless the person names another day.", max: (values) => String(values.today) },
        project: { kind: "record", entity: "projects", label: "Project", description: "The project it was spent on, by its id (PR-01) or its exact name, only when the person names one.", optional: true },
        receipt: { kind: "choice", label: "Receipt", description: "Whether the sample receipt is on file: sample unless the person says there is none.", options: RECEIPT_OPTIONS },
      },
      skip: () => null,
      apply: () => ({}),
    }),
    id: "add-expense",
    standalone: true,
    creates: {
      entity: "expenses",
      prefix: "EXP-",
      build: (_source, params) => ({ date: params.date, vendor: params.vendor, category: categoryOf(params.vendor), project: params.project ?? null, amount: params.amount, receipt: params.receipt !== "none" }),
    },
    defaults: (_values, today) => ({ date: today, receipt: "sample" }),
  },
  "categorise-expense": {
    ...defineAppAction<Values, Values>({
      id: "categorise-expense",
      description: "Moves expenses to a category from the list (Software, Hardware, Travel, Meals, Office, Contractors). Skips ones already in it.",
      label: "Categorise",
      done: "categorised",
      confirm: (these) => `Yes, move ${these}`,
      verb: "Move",
      effect: (count) => (count === 1 ? "It moves to the category, and the totals by category follow." : "They move to the category, and the totals by category follow."),
      icon: "category",
      entity: "expenses",
      needs: { expenses: "write" },
      consequence: "minor",
      risk: "safe",
      undo: "revert",
      params: { category: { kind: "choice", label: "Category", description: "The category it belongs in.", options: CATEGORY_OPTIONS } },
      skip: () => null,
      apply: (_values, params) => ({ category: params?.category }),
    }),
    id: "categorise-expense",
    /* Already in the category is a skip known only once the category is. */
    skipWith: (values, params) => (values.category === params.category ? `already ${String(params.category)}` : null),
    defaults: (values) => ({ category: values.category }),
  },
  "create-invoice": {
    ...defineAppAction<Values, Values>({
      id: "create-invoice",
      description:
        "Drafts a new invoice for one client: one of its projects, line items (a service, a quantity and, only if named, a rate), dated today unless told otherwise and due after the client's terms. It stays a draft until sent. Acts on the client, by its id (CL-01).",
      label: "New invoice",
      done: "invoiced",
      confirm: () => "Yes, draft this invoice",
      verb: "Draft",
      effect: () => "A draft invoice is made, ready to check and send.",
      icon: "note_add",
      entity: "clients",
      needs: { invoices: "write", clients: "read", projects: "read" },
      consequence: "minor",
      risk: "safe",
      undo: "revert",
      params: {
        project: { kind: "record", entity: "projects", label: "Project", description: "The client's project it bills, by its id (PR-01) or its exact name. Its active project unless the person names another of its own." },
        lines: LINES_PARAM,
        issuedOn: { kind: "date", label: "Dated", description: "The invoice's date. Today unless the person names another day.", max: (values) => String(values.today) },
      },
      skip: () => null,
      apply: () => ({}),
    }),
    id: "create-invoice",
    single: true,
    unready: needsProject,
    offered: hasProject,
    check: ownProject,
    creates: {
      entity: "invoices",
      prefix: "INV-",
      build: (client, params, ledger) => {
        const issued = String(params.issuedOn);
        const lines = linesFrom(params, projectIn(ledger, params.project));
        const total = studioTotal(lines);
        return { client: client.id, project: params.project, issued, due: addDays(issued, termsOf(ledger, client.id)), state: "draft", lines, total, paid: "0.00", balance: total };
      },
    },
    defaults: (values, today, ledger) => ({ project: projectFor(ledger, values.id), issuedOn: today }),
  },
  "create-estimate": {
    ...defineAppAction<Values, Values>({
      id: "create-estimate",
      description:
        "Drafts a new estimate for one client: one of its projects and line items (a service, a quantity and, only if named, a rate), dated today unless told otherwise and valid for 30 days. Acts on the client, by its id (CL-01).",
      label: "New estimate",
      done: "estimated",
      confirm: () => "Yes, draft this estimate",
      verb: "Draft",
      effect: () => "A draft estimate is made, valid for 30 days.",
      icon: "request_quote",
      entity: "clients",
      needs: { estimates: "write", clients: "read", projects: "read" },
      consequence: "minor",
      risk: "safe",
      undo: "revert",
      params: {
        project: { kind: "record", entity: "projects", label: "Project", description: "The client's project it quotes for, by its id (PR-01) or its exact name. Its active project unless the person names another of its own." },
        lines: LINES_PARAM,
        issuedOn: { kind: "date", label: "Dated", description: "The estimate's date. Today unless the person names another day.", max: (values) => String(values.today) },
      },
      skip: () => null,
      apply: () => ({}),
    }),
    id: "create-estimate",
    single: true,
    unready: needsProject,
    offered: hasProject,
    check: ownProject,
    creates: {
      entity: "estimates",
      prefix: "EST-",
      build: (client, params, ledger) => {
        const issued = String(params.issuedOn);
        const lines = linesFrom(params, projectIn(ledger, params.project));
        return { client: client.id, project: params.project, issued, validUntil: addDays(issued, 30), state: "draft", lines, total: studioTotal(lines) };
      },
    },
    defaults: (values, today, ledger) => ({ project: projectFor(ledger, values.id), issuedOn: today }),
  },
  "edit-draft": {
    ...defineAppAction<Values, Values>({
      id: "edit-draft",
      description:
        "Replaces a draft invoice's line items with the ones given (each a service, a quantity and, only if named, a rate), and its total follows. Give every line it should have, the unchanged ones too. Skips invoices already sent, paid or void.",
      label: "Edit lines",
      done: "edited",
      confirm: () => "Yes, save these lines",
      verb: "Save",
      effect: () => "Its lines are replaced and its total follows.",
      icon: "edit_note",
      entity: "invoices",
      needs: { invoices: "write", projects: "read" },
      consequence: "minor",
      risk: "safe",
      undo: "revert",
      params: {
        lines: LINES_PARAM,
        mode: { kind: "choice", label: "Mode", description: "add: the lines given join the ones it has, for \"add\" or \"also bill\". replace: they become all its lines, for a change or a removal, so give every line it should keep. Replace unless the reader is only adding.", options: EDIT_MODES },
      },
      skip: (values) => (statusOf(values) === "draft" ? null : statusOf(values) === "void" ? "void" : "already sent"),
      apply: (values, params) => {
        const given = Array.isArray(params?.lines) ? (params.lines as unknown[]) : [];
        const kept = params?.mode === "add" ? linesParam((values.lines as StudioLine[]) ?? []) : [];
        const lines = linesFrom({ lines: [...kept, ...given].slice(0, MAX_STUDIO_LINES) }, typeof values.projectName === "string" ? { name: values.projectName } : undefined);
        const total = studioTotal(lines);
        return { lines, total, balance: total };
      },
    }),
    id: "edit-draft",
    single: true,
    defaults: (values) => ({ lines: linesParam((values.lines as StudioLine[]) ?? []), mode: "replace" }),
  },
  send: {
    ...defineAppAction<Values, Values>({
      id: "send",
      description:
        "Sends draft invoices to their clients: each becomes Sent, issued on the day given (today unless told otherwise) and due after its client's terms. Picks the covering note from a list. Nothing leaves the demo: no email is sent. Skips invoices already sent, paid or void.",
      label: "Send invoice",
      done: "sent",
      confirm: (these) => `Yes, send ${these}`,
      verb: "Send",
      effect: (count) => (count === 1 ? "It moves to Sent and falls due after the client's terms. No email leaves the demo." : "They move to Sent and fall due after each client's terms. No email leaves the demo."),
      icon: "send",
      entity: "invoices",
      needs: { invoices: "write" },
      consequence: "major",
      risk: "safe",
      undo: "revert",
      params: {
        template: { kind: "choice", label: "Note", description: "The covering note it goes out with.", options: SEND_TEMPLATES },
        sentOn: { kind: "date", label: "Sent on", description: "The day it is sent, which becomes its issue date. Today unless the person names another day.", max: (values) => String(values.today) },
      },
      skip: (values) => (statusOf(values) === "draft" ? null : statusOf(values) === "void" ? "void" : "already sent"),
      apply: (values, params) => {
        const sentOn = String(params?.sentOn);
        return { state: "sent", issued: sentOn, due: addDays(sentOn, Number(values.clientTerms ?? 30)), note: params?.template };
      },
    }),
    id: "send",
    defaults: (_values, today) => ({ template: "standard", sentOn: today }),
  },
  remind: {
    ...defineAppAction<Values, Values>({
      id: "remind",
      description:
        "Sends a payment reminder on open invoices (sent, viewed, partly paid or overdue), in a tone picked from a list (friendly, firm or final notice) and filled with each invoice's own figures. For everyone past some number of days overdue, use chase-overdue instead, which finds them itself. Records the day it went. Nothing leaves the demo: no email is sent. Skips drafts, paid and void invoices.",
      label: "Send reminder",
      done: "reminded",
      confirm: (these) => `Yes, remind ${these}`,
      verb: "Remind",
      effect: (count) => (count === 1 ? "The reminder is logged on the invoice. No email leaves the demo." : "A reminder is logged on each invoice. No email leaves the demo."),
      icon: "notifications_active",
      entity: "invoices",
      needs: { invoices: "write" },
      consequence: "major",
      risk: "safe",
      undo: "revert",
      params: {
        template: { kind: "choice", label: "Tone", description: "How firm the reminder is: friendly for a first nudge, firm when well past due, final notice last.", options: REMINDER_TEMPLATES },
        remindedOn: { kind: "date", label: "Sent on", description: "The day the reminder goes. Today unless the person names another day.", max: (values) => String(values.today) },
      },
      skip: (values) => (OPEN.has(statusOf(values)) ? null : statusOf(values) === "draft" ? "not sent yet" : statusOf(values) === "paid" ? "already paid" : "void"),
      apply: (_values, params) => ({ remindedOn: params?.remindedOn, reminder: params?.template }),
    }),
    id: "remind",
    defaults: (values, today) => ({ template: statusOf(values) === "overdue" ? "firm" : "friendly", remindedOn: today }),
  },
  "record-payment": {
    ...defineAppAction<Values, Values>({
      id: "record-payment",
      description:
        "Records a payment received against one open invoice: an amount up to its balance, the day it arrived and how it was paid. Adds the payment, and the invoice becomes Partly paid, or Paid once the balance reaches zero. Skips drafts, void invoices and ones already paid.",
      label: "Record payment",
      done: "paid",
      confirm: () => "Yes, record this payment",
      verb: "Record",
      effect: () => "The payment is added and the invoice's balance falls by its amount.",
      icon: "payments",
      entity: "invoices",
      needs: { payments: "write", invoices: "read" },
      consequence: "major",
      risk: "safe",
      undo: "revert",
      params: {
        amount: { kind: "amount", label: "Amount", description: "What was paid, in CAD, up to the invoice's balance. The full balance unless the person names a part.", min: "0.01", max: (values) => String(values.balance) },
        paidOn: { kind: "date", label: "Paid on", description: "The day it arrived, from the invoice's issue date to today. Today unless the person names another day.", min: (values) => String(values.issued), max: (values) => String(values.today) },
        method: { kind: "choice", label: "Method", description: "How it was paid.", options: PAYMENT_METHODS },
      },
      skip: (values) =>
        statusOf(values) === "draft" ? "not sent yet" : statusOf(values) === "void" ? "void" : compareDecimal(String(values.balance), "0") <= 0 ? "already paid" : null,
      /* The invoice is not edited: its paid, balance and status follow from its payments. */
      apply: () => ({}),
    }),
    id: "record-payment",
    single: true,
    creates: {
      entity: "payments",
      prefix: "PAY-",
      build: (invoice, params) => ({ invoice: invoice.id, client: invoice.client, amount: params.amount, paidOn: params.paidOn, method: params.method }),
    },
    defaults: (values, today) => ({ amount: String(values.balance), paidOn: today, method: "transfer" }),
  },
  void: {
    ...defineAppAction<Values, Values>({
      id: "void",
      description:
        "Voids invoices that were issued but nothing has been paid on (drafts, sent, viewed or overdue), with a reason picked from a list: each becomes Void and owes nothing. Skips invoices with a payment on them (record a refund outside the demo first), and ones already void.",
      label: "Void invoice",
      done: "voided",
      confirm: (these) => `Yes, void ${these}`,
      verb: "Void",
      effect: (count) => (count === 1 ? "It becomes Void and nothing is owed on it." : "They become Void and nothing is owed on them."),
      icon: "block",
      entity: "invoices",
      needs: { invoices: "write" },
      consequence: "major",
      risk: "destructive",
      undo: "revert",
      params: {
        reason: { kind: "choice", label: "Reason", description: "Why it is voided.", options: VOID_REASONS },
      },
      skip: (values) =>
        statusOf(values) === "void" ? "already void" : statusOf(values) === "paid" ? "already paid" : statusOf(values) === "partly paid" || compareDecimal(String(values.paid ?? "0"), "0") > 0 ? "has a payment" : null,
      apply: (_values, params) => ({ state: "void", balance: "0.00", voidReason: params?.reason }),
    }),
    id: "void",
    defaults: () => ({ reason: "error" }),
  },
  "accept-estimate": {
    ...defineAppAction<Values, Values>({
      id: "accept-estimate",
      description:
        "Marks a sent estimate as accepted by its client, on the day given (today unless told otherwise), and drafts an invoice from its lines, issued that day and due after the client's terms, ready to send. Skips drafts, expired estimates and ones already accepted or declined.",
      label: "Accept estimate",
      done: "accepted",
      confirm: (these) => `Yes, accept ${these}`,
      verb: "Accept",
      effect: () => "It becomes Accepted, and a draft invoice is made from its lines, ready to send.",
      icon: "task_alt",
      entity: "estimates",
      needs: { estimates: "write", invoices: "write" },
      consequence: "major",
      uses: ["create-invoice"],
      risk: "safe",
      undo: "revert",
      params: {
        acceptedOn: { kind: "date", label: "Accepted on", description: "The day the client accepted it, from its issue date to today. Today unless the person names another day.", min: (values) => String(values.issued), max: (values) => String(values.today) },
      },
      skip: (values) => (estimateStatusOf(values) === "sent" ? null : estimateStatusOf(values) === "draft" ? "not sent yet" : estimateStatusOf(values) === "expired" ? "expired" : `already ${estimateStatusOf(values)}`),
      apply: (_values, params) => ({ state: "accepted", acceptedOn: params?.acceptedOn }),
    }),
    id: "accept-estimate",
    single: true,
    creates: {
      entity: "invoices",
      prefix: "INV-",
      build: (estimate, params, ledger) => {
        const issued = String(params.acceptedOn);
        return { client: estimate.client, project: estimate.project, issued, due: addDays(issued, termsOf(ledger, estimate.client)), state: "draft", lines: estimate.lines, total: estimate.total, paid: "0.00", balance: estimate.total, estimate: estimate.id };
      },
    },
    defaults: (_values, today) => ({ acceptedOn: today }),
  },
  "decline-estimate": {
    ...defineAppAction<Values, Values>({
      id: "decline-estimate",
      description: "Marks sent or expired estimates as declined by their clients. Skips drafts and ones already accepted or declined.",
      label: "Decline estimate",
      done: "declined",
      confirm: (these) => `Yes, mark ${these} declined`,
      verb: "Decline",
      effect: (count) => (count === 1 ? "It becomes Declined." : "They become Declined."),
      icon: "do_not_disturb_on",
      entity: "estimates",
      needs: { estimates: "write" },
      consequence: "major",
      risk: "safe",
      undo: "revert",
      skip: (values) => (estimateStatusOf(values) === "sent" || estimateStatusOf(values) === "expired" ? null : estimateStatusOf(values) === "draft" ? "not sent yet" : `already ${estimateStatusOf(values)}`),
      apply: () => ({ state: "declined" }),
    }),
    id: "decline-estimate",
    defaults: () => ({}),
  },
  /* ---------------------------------------------------------- workflows */
  "chase-overdue": {
    ...defineAppAction<Values, Values>({
      id: "chase-overdue",
      description:
        "A workflow: sends one reminder on every invoice past due by at least the days given (30 unless told otherwise), in one tone (firm unless told otherwise). It finds the invoices itself, so leave record_ids empty; name some only to chase just those. Nothing leaves the demo: no email is sent.",
      label: "Chase overdue",
      done: "chased",
      confirm: () => "Yes, send these reminders",
      verb: "Send reminders",
      effect: () => "A reminder is logged on every invoice it finds, as one change. No email leaves the demo.",
      icon: "campaign",
      entity: "invoices",
      needs: { invoices: "write" },
      consequence: "major",
      uses: ["remind"],
      risk: "safe",
      undo: "revert",
      params: {
        over: { kind: "choice", label: "Overdue by", description: "How long past due an invoice is before it is chased, in days: 1, 30, 60 or 90.", options: OVERDUE_OPTIONS },
        template: { kind: "choice", label: "Tone", description: "How firm the reminders are.", options: REMINDER_TEMPLATES },
        remindedOn: { kind: "date", label: "Sent on", description: "The day the reminders go. Today unless the person names another day.", max: (values) => String(values.today) },
      },
      skip: (values) => (statusOf(values) === "overdue" ? null : "not overdue"),
      apply: (_values, params) => ({ remindedOn: params?.remindedOn, reminder: params?.template }),
    }),
    id: "chase-overdue",
    find: (ledger, params) => ledger.invoices.filter((invoice) => daysOverdue(invoice, ledger.today) >= Number(params.over)).map((invoice) => invoice.id),
    skipWith: (values, params) => (daysOverdue(values as unknown as StudioInvoice, String(values.today)) >= Number(params.over) ? null : `under ${String(params.over)} days overdue`),
    defaults: (_values, today) => ({ over: "30", template: "firm", remindedOn: today }),
  },
  "bill-time": {
    ...defineAppAction<Values, Values>({
      id: "bill-time",
      description:
        "A workflow: bills a client's unbilled time as one change. Makes an invoice with one line per service from the time logged this week (or everything unbilled), marks that time billed, and sends the invoice (or leaves it a draft to check). Acts on the client, by its id (CL-01). Bills one project's time. Nothing leaves the demo.",
      label: "Bill time",
      done: "billed",
      confirm: () => "Yes, bill this time",
      verb: "Bill",
      effect: () => "An invoice is made from the time, and that time is marked billed, as one change. No email leaves the demo.",
      icon: "request_page",
      entity: "clients",
      needs: { invoices: "write", time: "write", clients: "read", projects: "read" },
      consequence: "major",
      uses: ["create-invoice", "send"],
      risk: "safe",
      undo: "revert",
      params: {
        period: { kind: "choice", label: "Time", description: "week: the time logged this week, Monday to today. all: every unbilled entry. all when they speak of the client's unbilled time or hours and name no week; otherwise this week, unless they say more.", options: BILL_PERIODS },
        next: { kind: "choice", label: "Then", description: "send: the invoice is sent. draft: it stays a draft, when the person wants to check it first or asks only to draft it.", options: BILL_NEXT },
        issuedOn: { kind: "date", label: "Dated", description: "The invoice's date. Today unless the person names another day.", max: (values) => String(values.today) },
      },
      skip: () => null,
      /* Its own edit is to the time entries its step marks; the client it acts on is never changed. */
      apply: (values) => ("billed" in values ? { billed: true } : {}),
    }),
    id: "bill-time",
    single: true,
    skipWith: (values, params, ledger) => (billedTime(ledger, values.id, params).length ? null : params.period === "all" ? "no unbilled time" : "no unbilled time this week"),
    offered: (values, ledger) => ledger.time.some((entry) => entry.client === values.id && !entry.billed),
    creates: {
      entity: "invoices",
      prefix: "INV-",
      build: (client, params, ledger) => {
        const entries = billedTime(ledger, client.id, params);
        const project = entries[0]?.project;
        const lines = linesFrom(
          { lines: [...new Set(entries.map((entry) => entry.service))].map((service) => ({ service, quantity: hoursOf(entries.filter((entry) => entry.service === service).reduce((sum, entry) => sum + entry.minutes, 0)) })) },
          projectIn(ledger, project),
        );
        const issued = String(params.issuedOn);
        const total = studioTotal(lines);
        return { client: client.id, project, issued, due: addDays(issued, termsOf(ledger, client.id)), state: "draft", lines, total, paid: "0.00", balance: total };
      },
    },
    then: ({ source, made, params, ledger }) => [
      { action: "bill-time", entity: "time", ids: billedTime(ledger, source.id, params).map((entry) => entry.id), params },
      ...(params.next === "send" && made ? [{ action: "send" as const, entity: "invoices" as const, ids: [made], params: { template: "standard", sentOn: params.issuedOn } }] : []),
    ],
    defaults: (_values, today) => ({ period: "week", next: "send", issuedOn: today }),
  },
  "invoice-deposit": {
    ...defineAppAction<Values, Values>({
      id: "invoice-deposit",
      description:
        "A workflow: marks a sent estimate accepted and invoices a deposit on it as one change, half unless told 25%, on one line, sent that day. Use it when a client says yes and a deposit is asked for; accept-estimate invoices the whole estimate instead. Skips drafts, expired estimates and ones already accepted or declined. Nothing leaves the demo.",
      label: "Accept and invoice deposit",
      done: "accepted",
      confirm: () => "Yes, accept it and invoice the deposit",
      verb: "Accept and send",
      effect: () => "It becomes Accepted, and an invoice for the deposit is made and sent, as one change. No email leaves the demo.",
      icon: "price_check",
      entity: "estimates",
      needs: { estimates: "write", invoices: "write" },
      consequence: "major",
      uses: ["accept-estimate", "create-invoice", "send"],
      risk: "safe",
      undo: "revert",
      params: {
        deposit: { kind: "choice", label: "Deposit", description: "The share of the estimate to invoice now, in percent: 25 or 50. Half unless the person says otherwise.", options: DEPOSIT_OPTIONS },
        acceptedOn: { kind: "date", label: "Accepted on", description: "The day the client accepted it, from its issue date to today. Today unless the person names another day.", min: (values) => String(values.issued), max: (values) => String(values.today) },
      },
      skip: (values) => (estimateStatusOf(values) === "sent" ? null : estimateStatusOf(values) === "draft" ? "not sent yet" : estimateStatusOf(values) === "expired" ? "expired" : `already ${estimateStatusOf(values)}`),
      apply: (_values, params) => ({ state: "accepted", acceptedOn: params?.acceptedOn }),
    }),
    id: "invoice-deposit",
    single: true,
    creates: {
      entity: "invoices",
      prefix: "INV-",
      build: (estimate, params, ledger) => {
        const issued = String(params.acceptedOn);
        const lines = [depositLine(estimate, params.deposit)];
        const total = studioTotal(lines);
        return { client: estimate.client, project: estimate.project, issued, due: addDays(issued, termsOf(ledger, estimate.client)), state: "draft", lines, total, paid: "0.00", balance: total, estimate: estimate.id };
      },
    },
    then: ({ made, params }) => (made ? [{ action: "send", entity: "invoices", ids: [made], params: { template: "thanks", sentOn: params.acceptedOn } }] : []),
    defaults: (_values, today) => ({ deposit: "50", acceptedOn: today }),
  },
};

export const STUDIO_ACTION_IDS = Object.keys(STUDIO_ACTIONS) as StudioActionId[];

export const isStudioAction = (value: unknown): value is StudioActionId => typeof value === "string" && (STUDIO_ACTION_IDS as string[]).includes(value);

/** A choice param's label for the value a log keeps ("firm" → "Firm"). */
export function optionLabel(action: StudioActionId, param: string, value: unknown): string {
  const kind = STUDIO_ACTIONS[action].params?.[param];
  return kind?.kind === "choice" ? (kind.options.find((option) => option.value === value)?.label ?? String(value)) : String(value);
}
