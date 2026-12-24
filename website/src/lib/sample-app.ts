/**
 * The app the site's AI actions examples run: a small studio declared with
 * rift-ds/app and run whole in the reader's browser, server and all, over memory.
 * So what the docs, the AI chat page, the block previews and the playground show
 * is the framework itself, with only the model scripted. Its records are fictional.
 */

import { defineApp, defineEntity, defineFeature } from "rift-ds/app";
import { connectApp, scriptOf, type AppConnection } from "rift-ds/app/client";
import { createAppServer, createMemoryData, createMemoryStore } from "rift-ds/app/server";

type Invoice = { client: string; status: "draft" | "sent" | "void"; owed: string };
const invoices = defineEntity<Invoice>("invoices", {
  one: "invoice",
  many: "invoices",
  fields: { client: "Client", status: { label: "Status", options: { draft: "Draft", sent: "Sent", void: "Void" } }, owed: { label: "Owed", format: "money", currency: "USD" } },
  nextId: (ids) => `INV-${Math.max(...ids.map((id) => Number(id.slice(4)))) + 1}`,
  sample: [
    { id: "INV-1041", values: { client: "Harbour Café", status: "draft", owed: "920.00" } },
    { id: "INV-1042", values: { client: "Northwind", status: "sent", owed: "4180.00" } },
  ],
});

type Hours = { project: string; minutes: number; rate: string };
const hours = defineEntity<Hours>("hours", {
  one: "project",
  many: "projects",
  name: (entry) => entry.project,
  fields: { project: "Project", minutes: { label: "Unbilled", format: "minutes" }, rate: { label: "Rate", format: "money", currency: "USD" } },
  sample: [{ id: "design", values: { project: "Design", minutes: 390, rate: "160.00" } }],
});

type Expense = { vendor: string; amount: string };
const expenses = defineEntity<Expense>("expenses", { one: "expense", many: "expenses", name: (expense) => expense.vendor, fields: { vendor: "Vendor", amount: { label: "Amount", format: "money", currency: "USD" } } });

const owedFor = ({ minutes, rate }: Hours) => ((minutes / 60) * Number(rate)).toFixed(2);

export const sampleApp = defineApp({
  name: "Acme",
  features: [
    defineFeature({
      id: "invoices",
      label: "Invoices",
      icon: "receipt_long",
      records: [invoices],
      prompts: [{ say: "Void invoice 1042", action: "void-invoice", records: ["INV-1042"] }],
      actions: [
        invoices.action({ id: "send-invoice", label: "Send invoice", impact: "high", description: "Sends a draft invoice to its client.", done: "sent", icon: "send", effect: "The client is emailed the invoice.", skip: (invoice) => (invoice.status === "draft" ? null : "not a draft"), apply: () => ({ status: "sent" }) }),
        invoices.action({ id: "void-invoice", label: "Void invoice", impact: "high", description: "Cancels an invoice so nothing is owed on it.", done: "voided", icon: "block", destructive: true, effect: "Nothing is owed on it any more.", skip: (invoice) => (invoice.status === "void" ? "already void" : null), apply: () => ({ status: "void", owed: "0.00" }) }),
      ],
    }),
    defineFeature({
      id: "timesheet",
      label: "Timesheet",
      icon: "timer",
      records: [hours],
      prompts: [
        { say: "Log 2 hours of design", action: "log-time", records: ["design"], params: { minutes: 120 } },
        { say: "Bill the design hours", action: "bill-time", records: ["design"] },
      ],
      actions: [
        hours.action({ id: "log-time", label: "Log time", impact: "low", description: "Adds worked time to a project.", done: "logged", icon: "timer", effect: "The hours stay unbilled until you bill them.", params: { minutes: { kind: "minutes", label: "Time", description: "How long, in minutes.", min: 1 } }, defaults: () => ({ minutes: 60 }), apply: (entry, params) => ({ minutes: entry.minutes + params.minutes }) }),
        hours.action({
          id: "bill-time",
          label: "Bill time",
          impact: "high",
          description: "Makes an invoice from a project's unbilled time and sends it.",
          done: "billed",
          icon: "request_page",
          effect: "Makes an invoice from the hours and sends it.",
          uses: ["send-invoice"],
          single: true,
          skip: (entry) => (entry.minutes ? null : "nothing to bill"),
          reads: ["invoices"],
          apply: () => ({ minutes: 0 }),
          also: ({ records }) => records.map(({ values }) => ({ entity: "invoices", create: { client: "Northwind", status: "sent", owed: owedFor(values) } })),
        }),
      ],
    }),
    defineFeature({
      id: "expenses",
      label: "Expenses",
      icon: "shopping_cart",
      records: [expenses],
      actions: [
        expenses.action({
          id: "add-expense",
          label: "Add expense",
          impact: "low",
          description: "Adds something the studio bought.",
          done: "added",
          icon: "shopping_cart",
          params: { vendor: { kind: "text", label: "Vendor", description: "Who it was bought from.", maxLength: 60 }, amount: { kind: "amount", label: "Amount", description: "What it cost, in USD.", min: "0.01" } },
          create: ({ vendor, amount }) => ({ vendor, amount }),
        }),
      ],
    }),
  ],
});

export const SAMPLE_PERSON = { id: "alex", name: "Alex Morgan" };
export const SAMPLE_LINES = scriptOf(sampleApp);

/** The same, with one agent connected and one since disconnected, for a page that shows what each may do. */
export async function connectSampleAgents(connection: AppConnection): Promise<void> {
  await connection.connectAgent("Claude");
  const { id } = await connection.connectAgent("ChatGPT");
  await connection.disconnectAgent(id);
}

/** A fresh one, with nothing allowed, done or remembered. `restock` puts its records back as they began, so the same change can be asked for again. */
export function startSampleApp(): { connection: AppConnection; restock: () => void } {
  const data = createMemoryData(sampleApp);
  const server = createAppServer({ app: sampleApp, data, store: createMemoryStore(), person: () => SAMPLE_PERSON });
  return { connection: connectApp({ server, person: SAMPLE_PERSON }), restock: data.reset };
}
