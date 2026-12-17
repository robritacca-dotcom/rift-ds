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
import { STUDIO_CLIENTS, addDays, type StudioEstimateStatus, type StudioInvoiceStatus } from "@/data/studio-ledger";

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

export type StudioActionId = "send" | "remind" | "record-payment" | "void" | "accept-estimate" | "decline-estimate";

/** A record an action makes from the one it acts on: the entity, its ids' prefix, and its values from the source and the params. */
export interface StudioCreates {
  entity: "payments" | "invoices";
  prefix: string;
  build: (source: Values, params: ParamValues) => Values;
}

export type StudioAction = AppActionRow<Values, Values> & {
  id: StudioActionId;
  /** What it makes from each record it acts on, for an action that creates rather than edits. */
  creates?: StudioCreates;
  /** Acts on one record at a time, as an amount bounded by one invoice's balance must. */
  single?: boolean;
  /** The params a caller left out, filled from the record and today before they are checked, so the log keeps them whole and a replay never reads today again. */
  defaults: (values: Values, today: string) => ParamValues;
};

const statusOf = (values: Values) => values.status as StudioInvoiceStatus;
const estimateStatusOf = (values: Values) => values.status as StudioEstimateStatus;
const OPEN = new Set<StudioInvoiceStatus>(["sent", "viewed", "partly paid", "overdue"]);
const termsOf = (client: unknown) => STUDIO_CLIENTS.find((row) => row.id === client)?.terms ?? 30;

export const STUDIO_ACTIONS: Record<StudioActionId, StudioAction> = {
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
