/**
 * Fernwork Studio's actions (plans/studio-demo.md, Phase 3): each one an app
 * action row (lib/demos/engine/actions.ts), written once and read by every
 * surface, the invoice page's buttons and their form, Rift AI's proposal card,
 * and an agent's demo_preview and demo_apply alike. A row says which invoices it
 * applies to and why it leaves the rest, what it takes (closed params,
 * lib/demos/engine/params.ts), and what it writes; lib/demos/studio/records.ts
 * plans, replays and words it.
 *
 * Two kinds of change: one that edits the invoices it acts on (send, remind),
 * and one that creates a record from the invoice it is about (`creates`: record
 * a payment adds a payment, and the invoice's paid, balance and status follow
 * from its payments). Nothing leaves the demo: "send" changes an invoice's state
 * and says so, no message goes anywhere.
 *
 * Client-safe: the page's form and the server's tools import the same rows.
 */

import { defineAppAction, type AppActionRow } from "@/lib/demos/engine/actions";
import type { ParamValues } from "@/lib/demos/engine/params";
import { compareDecimal } from "rift-ds/format";
import { STUDIO_CLIENTS, STUDIO_PROJECTS, STUDIO_SERVICES, addDays, studioLine, studioTotal, type StudioEstimateStatus, type StudioInvoiceStatus, type StudioLine } from "@/data/studio-ledger";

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

export type StudioActionId = "create-invoice" | "create-estimate" | "edit-draft" | "send" | "remind" | "record-payment" | "void" | "accept-estimate" | "decline-estimate";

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

/** A document's lines from an action's params, for a project. */
export function linesFrom(params: ParamValues, projectId: unknown): StudioLine[] {
  const project = STUDIO_PROJECTS.find((row) => row.id === projectId) ?? { name: "the project" };
  const lines = Array.isArray(params.lines) ? (params.lines as Record<string, unknown>[]) : [];
  return lines.map((line, index) => studioLine(index, String(line.service), project, String(line.quantity), line.rate === undefined ? undefined : String(line.rate)));
}

/** A document's lines as an action's params take them back, for a form that edits them. */
export const linesParam = (lines: readonly StudioLine[]) => lines.map((line) => ({ service: line.service, quantity: line.quantity, rate: line.rate }));

const PROJECT_OPTIONS = STUDIO_PROJECTS.map((project) => ({ value: project.id, label: project.name }));
/* A client's project to bill by default: its active one, else its latest. */
const projectFor = (client: unknown) => {
  const own = STUDIO_PROJECTS.filter((project) => project.client === client);
  return (own.find((project) => project.status === "active") ?? own.at(-1))?.id;
};
const ownProject = (values: Values, params: ParamValues) =>
  STUDIO_PROJECTS.find((project) => project.id === params.project)?.client === values.id ? null : `That project is not ${String(values.name)}'s. Pick one of its own.`;

/** A record an action makes from the one it acts on: the entity, its ids' prefix, and its values from the source and the params. */
export interface StudioCreates {
  entity: "payments" | "invoices" | "estimates";
  prefix: string;
  build: (source: Values, params: ParamValues) => Values;
}

export type StudioAction = AppActionRow<Values, Values> & {
  id: StudioActionId;
  /** What it makes from each record it acts on, for an action that creates rather than edits. */
  creates?: StudioCreates;
  /** Acts on one record at a time, as an amount bounded by one invoice's balance must. */
  single?: boolean;
  /** A check across the record and the params that no one param can make (a project of this client's): the problem, or null. */
  check?: (values: Values, params: ParamValues) => string | null;
  /** The params a caller left out, filled from the record and today before they are checked, so the log keeps them whole and a replay never reads today again. */
  defaults: (values: Values, today: string) => ParamValues;
};

const statusOf = (values: Values) => values.status as StudioInvoiceStatus;
const estimateStatusOf = (values: Values) => values.status as StudioEstimateStatus;
const OPEN = new Set<StudioInvoiceStatus>(["sent", "viewed", "partly paid", "overdue"]);
const termsOf = (client: unknown) => STUDIO_CLIENTS.find((row) => row.id === client)?.terms ?? 30;

export const STUDIO_ACTIONS: Record<StudioActionId, StudioAction> = {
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
      risk: "safe",
      undo: "revert",
      params: {
        project: { kind: "choice", label: "Project", description: "The client's project it bills. Its active project unless the person names another of its own.", options: PROJECT_OPTIONS },
        lines: LINES_PARAM,
        issuedOn: { kind: "date", label: "Dated", description: "The invoice's date. Today unless the person names another day.", max: (values) => String(values.today) },
      },
      skip: () => null,
      apply: () => ({}),
    }),
    id: "create-invoice",
    single: true,
    check: ownProject,
    creates: {
      entity: "invoices",
      prefix: "INV-",
      build: (client, params) => {
        const issued = String(params.issuedOn);
        const lines = linesFrom(params, params.project);
        const total = studioTotal(lines);
        return { client: client.id, project: params.project, issued, due: addDays(issued, termsOf(client.id)), state: "draft", lines, total, paid: "0.00", balance: total };
      },
    },
    defaults: (values, today) => ({ project: projectFor(values.id), issuedOn: today }),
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
      risk: "safe",
      undo: "revert",
      params: {
        project: { kind: "choice", label: "Project", description: "The client's project it quotes for. Its active project unless the person names another of its own.", options: PROJECT_OPTIONS },
        lines: LINES_PARAM,
        issuedOn: { kind: "date", label: "Dated", description: "The estimate's date. Today unless the person names another day.", max: (values) => String(values.today) },
      },
      skip: () => null,
      apply: () => ({}),
    }),
    id: "create-estimate",
    single: true,
    check: ownProject,
    creates: {
      entity: "estimates",
      prefix: "EST-",
      build: (client, params) => {
        const issued = String(params.issuedOn);
        const lines = linesFrom(params, params.project);
        return { client: client.id, project: params.project, issued, validUntil: addDays(issued, 30), state: "draft", lines, total: studioTotal(lines) };
      },
    },
    defaults: (values, today) => ({ project: projectFor(values.id), issuedOn: today }),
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
        const lines = linesFrom({ lines: [...kept, ...given].slice(0, MAX_STUDIO_LINES) }, values.project);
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
      risk: "safe",
      undo: "revert",
      params: {
        template: { kind: "choice", label: "Note", description: "The covering note it goes out with.", options: SEND_TEMPLATES },
        sentOn: { kind: "date", label: "Sent on", description: "The day it is sent, which becomes its issue date. Today unless the person names another day.", max: (values) => String(values.today) },
      },
      skip: (values) => (statusOf(values) === "draft" ? null : statusOf(values) === "void" ? "void" : "already sent"),
      apply: (values, params) => {
        const sentOn = String(params?.sentOn);
        return { state: "sent", issued: sentOn, due: addDays(sentOn, termsOf(values.client)), note: params?.template };
      },
    }),
    id: "send",
    defaults: (_values, today) => ({ template: "standard", sentOn: today }),
  },
  remind: {
    ...defineAppAction<Values, Values>({
      id: "remind",
      description:
        "Sends a payment reminder on open invoices (sent, viewed, partly paid or overdue), in a tone picked from a list (friendly, firm or final notice) and filled with each invoice's own figures. Records the day it went. Nothing leaves the demo: no email is sent. Skips drafts, paid and void invoices.",
      label: "Send reminder",
      done: "reminded",
      confirm: (these) => `Yes, remind ${these}`,
      verb: "Remind",
      effect: (count) => (count === 1 ? "The reminder is logged on the invoice. No email leaves the demo." : "A reminder is logged on each invoice. No email leaves the demo."),
      icon: "notifications_active",
      entity: "invoices",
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
      build: (estimate, params) => {
        const issued = String(params.acceptedOn);
        return { client: estimate.client, project: estimate.project, issued, due: addDays(issued, termsOf(estimate.client)), state: "draft", lines: estimate.lines, total: estimate.total, paid: "0.00", balance: estimate.total, estimate: estimate.id };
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
      risk: "safe",
      undo: "revert",
      skip: (values) => (estimateStatusOf(values) === "sent" || estimateStatusOf(values) === "expired" ? null : estimateStatusOf(values) === "draft" ? "not sent yet" : `already ${estimateStatusOf(values)}`),
      apply: () => ({ state: "declined" }),
    }),
    id: "decline-estimate",
    defaults: () => ({}),
  },
};

export const STUDIO_ACTION_IDS = Object.keys(STUDIO_ACTIONS) as StudioActionId[];

export const isStudioAction = (value: unknown): value is StudioActionId => typeof value === "string" && (STUDIO_ACTION_IDS as string[]).includes(value);

/** A choice param's label for the value a log keeps ("firm" → "Firm"). */
export function optionLabel(action: StudioActionId, param: string, value: unknown): string {
  const kind = STUDIO_ACTIONS[action].params?.[param];
  return kind?.kind === "choice" ? (kind.options.find((option) => option.value === value)?.label ?? String(value)) : String(value);
}
