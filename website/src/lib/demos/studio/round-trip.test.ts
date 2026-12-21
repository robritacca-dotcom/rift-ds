/**
 * Every action in Fernwork Studio's catalogue through the MCP tools' own
 * functions (lib/demos/mcp.ts), over the in-process store a server without
 * Redis uses: the preview changes nothing, the apply makes what the preview
 * said, the undo puts every record back, and a spent or overtaken plan is
 * refused. Its arguments also pass the endpoint's own input shapes
 * (../mcp-input.ts). The Rift demo's is ../round-trip.test.ts. CASES is typed by the
 * catalogue, so a new action does not compile until it has a row here.
 * All of it fictional.
 */

import { describe, expect, it } from "vitest";
import { compareDecimal } from "rift-ds/format";
import { PROJECT_NAMES, daysBetween, daysOverdue, studioLedger, utcToday } from "@/data/studio-ledger";
import type { RecordEvent } from "@/lib/demos/engine/records";
import { demoApply, demoConfirmQuestion, demoOverview, demoPreview, demoStart, demoUndo } from "../mcp";
import { paramsInput, recordIdsInput } from "../mcp-input";
import { readStore } from "../store";
import { allowEverything } from "./testing";
import { STUDIO_ACTIONS, STUDIO_ACTION_IDS, type StudioActionId } from "./actions";
import { studioLedgerAt } from "./records";
import { studioPageChange } from "./store";

type Result = { content: { text: string }[]; isError?: boolean };
const read = (result: Result) => ({ error: Boolean(result.isError), body: JSON.parse(result.content[0].text) });

const today = utcToday();
const seed = studioLedger(today);
const drafts = seed.invoices.filter((invoice) => invoice.state === "draft");
const unpaid = seed.invoices.filter((invoice) => invoice.state === "sent" && compareDecimal(invoice.paid, "0") === 0 && compareDecimal(invoice.balance, "100") > 0);
const sentEstimate = seed.estimates.find((estimate) => estimate.state === "sent" && estimate.validUntil >= today)!;
const software = seed.expenses.filter((expense) => expense.category === "Software").slice(0, 2);
const active = seed.projects.find((project) => project.status !== "complete")!;
const late = seed.invoices.filter((invoice) => daysOverdue(invoice, today) >= 30);
const unbilledTime = seed.time.filter((entry) => !entry.billed);
const withTime = unbilledTime[0].client;
const lines = [{ service: "design", quantity: "3" }];
/* A project name the client has not used: a client has one project of each. */
const freeName = PROJECT_NAMES.find((name) => !seed.projects.some((project) => project.client === active.client && project.name === name))!;

const CASES: Record<StudioActionId, { record_ids: string[]; params?: Record<string, unknown> }> = {
  "create-client": { record_ids: [], params: { client: "Kettleby Cycles", terms: "15" } },
  "create-project": { record_ids: [active.client], params: { name: freeName } },
  "move-project": { record_ids: [active.id], params: { status: "in review" } },
  "log-time": { record_ids: [active.id], params: { start: "18:00", end: "19:30" } },
  "edit-time": { record_ids: [unbilledTime[0].id], params: { start: "08:00", end: "09:15", person: "Kofi Mensah" } },
  "delete-time": { record_ids: [unbilledTime[1].id] },
  "add-expense": { record_ids: [], params: { vendor: "Monitor", amount: "429.00" } },
  "categorise-expense": { record_ids: software.map((expense) => expense.id), params: { category: "Office" } },
  "create-invoice": { record_ids: [active.client], params: { lines } },
  "create-estimate": { record_ids: [active.client], params: { lines } },
  "edit-draft": { record_ids: [drafts[0].id], params: { lines, mode: "add" } },
  send: { record_ids: drafts.slice(0, 2).map((invoice) => invoice.id) },
  remind: { record_ids: unpaid.slice(0, 2).map((invoice) => invoice.id), params: { template: "firm" } },
  "record-payment": { record_ids: [unpaid[0].id], params: { amount: "10.00", method: "card" } },
  void: { record_ids: [unpaid[0].id], params: { reason: "duplicate" } },
  "accept-estimate": { record_ids: [sentEstimate.id] },
  "decline-estimate": { record_ids: [sentEstimate.id] },
  "chase-overdue": { record_ids: [] },
  "bill-time": { record_ids: [withTime], params: { period: "all" } },
  "invoice-deposit": { record_ids: [sentEstimate.id], params: { deposit: "25" } },
};

/* The person has already allowed the agent every action, so these hold the actions themselves; permissions.test.ts holds the asking. */
const openStore = async () => {
  const store = read(await demoStart({ demo: "studio", agent_name: "Test agent" })).body.store as string;
  await allowEverything(store, "Test agent");
  return store;
};
const ledgerOf = async (store: string) => studioLedgerAt(today, (await readStore(store)).events as RecordEvent[]);

describe("Fernwork Studio, every action over MCP", () => {
  it.each(STUDIO_ACTION_IDS)("%s: the endpoint takes its arguments as they are", (action) => {
    const { record_ids, params } = CASES[action];
    expect(recordIdsInput.parse(record_ids)).toEqual(record_ids);
    if (params) expect(paramsInput.parse(params)).toEqual(params);
  });

  it("the endpoint takes every client and project by its exact name", () => {
    const names = [...seed.clients, ...seed.projects].map((record) => record.name);
    expect(recordIdsInput.parse(names)).toEqual(names);
  });

  it.each(STUDIO_ACTION_IDS)("%s: preview changes nothing, apply makes it, undo puts it back", async (action) => {
    const store = await openStore();
    const before = await ledgerOf(store);

    const preview = read(await demoPreview({ store, action, ...CASES[action] }));
    expect(preview.body.error).toBeUndefined();
    expect(preview.body.applies_to).toBe(action === "chase-overdue" ? late.length : CASES[action].record_ids.length || 1);
    expect(preview.body.destructive).toBe(STUDIO_ACTIONS[action].destructive);
    expect((await readStore(store)).events).toEqual([]);

    const asked = read(await demoConfirmQuestion({ store, plan_id: preview.body.plan_id }));
    expect(asked.body.question).toContain(STUDIO_ACTIONS[action].label);

    const applied = read(await demoApply({ store, plan_id: preview.body.plan_id, agent_name: "Test agent" }));
    expect(applied.body.applied).toBe(true);
    expect(await ledgerOf(store)).not.toEqual(before);
    /* Asked again, as after a dropped connection: the same answer, and no second change. */
    const made = await ledgerOf(store);
    expect(read(await demoApply({ store, plan_id: preview.body.plan_id })).body).toEqual(applied.body);
    expect(await ledgerOf(store)).toEqual(made);

    const undone = read(await demoUndo({ store, change_id: applied.body.change_id }));
    expect(read(await demoUndo({ store, change_id: applied.body.change_id })).body).toEqual(undone.body);
    expect(undone.body).toMatchObject({ undone: true, made_by: "Test agent" });
    expect(await ledgerOf(store)).toEqual(before);
  });

  it("a client and a project an agent adds are as good as any: billed, quoted and logged on by name, and not undone while anything stands on them", async () => {
    const store = await openStore();
    const make = async (action: StudioActionId, record_ids: string[], params: Record<string, unknown>) => {
      const preview = read(await demoPreview({ store, action, record_ids, params }));
      if (!preview.body.plan_id) return preview.body;
      return read(await demoApply({ store, plan_id: preview.body.plan_id, agent_name: "Test agent" })).body;
    };
    const client = await make("create-client", [], { client: "Kettleby Cycles", terms: "45" });
    expect(client.did).toMatchObject({ title: "Kettleby Cycles added", facts: { Terms: "Net 45" } });
    /* Nothing to bill yet, said as the reason rather than as a missing field. */
    expect((await make("create-invoice", ["Kettleby Cycles"], { lines })).error).toMatch(/has no project yet/);
    /* Never twice, and never a name off the list. */
    expect((await make("create-client", [], { client: "Kettleby Cycles" })).error).toMatch(/already on the books/);
    expect((await make("create-client", [], { client: "A name somebody typed" })).error).toMatch(/must be one of/);

    const project = await make("create-project", ["Kettleby Cycles"], { name: "Online shop" });
    expect(project.applied).toBe(true);
    expect(read(await demoUndo({ store, change_id: client.change_id })).body.error).toMatch(/Kettleby Cycles has a project on it/);

    const made = (await ledgerOf(store)).projects.at(-1)!;
    expect((await make("log-time", [made.id], { start: "18:00", end: "19:00" })).applied).toBe(true);
    expect((await make("create-invoice", ["Kettleby Cycles"], { lines, project: "Online shop" })).applied).toBe(true);
    const invoice = (await ledgerOf(store)).invoices.at(-1)!;
    expect(invoice).toMatchObject({ client: made.client, project: made.id });
    expect(invoice.lines[0].description).toBe("Design, online shop");
    /* Sent on the client's own terms, not the seed's fallback. */
    expect((await make("send", [invoice.id], {})).applied).toBe(true);
    expect(daysBetween(today, (await ledgerOf(store)).invoices.at(-1)!.due)).toBe(45);
    /* A project of another client's, and one that is not there, are both refused. */
    expect((await make("create-invoice", ["Kettleby Cycles"], { lines, project: active.id })).error).toMatch(/is not Kettleby Cycles's/);
    expect((await make("create-invoice", ["Kettleby Cycles"], { lines, project: "PR-99" })).error).toMatch(/not in the studio's records/);
    expect(read(await demoUndo({ store, change_id: project.change_id })).body.error).toMatch(/on it now/);
  });

  it("names the records by their own kind, in the confirm and the undo", async () => {
    const store = await openStore();
    const preview = read(await demoPreview({ store, action: "categorise-expense", ...CASES["categorise-expense"] }));
    expect(read(await demoConfirmQuestion({ store, plan_id: preview.body.plan_id })).body.question).toContain("2 expenses");
    await demoApply({ store, plan_id: preview.body.plan_id });
    expect(read(await demoUndo({ store })).body.change).toContain("2 expenses");
  });

  it("tells an agent what an undo put back, as it is now", async () => {
    const undoOf = async (action: StudioActionId) => {
      const store = await openStore();
      const preview = read(await demoPreview({ store, action, ...CASES[action] }));
      await demoApply({ store, plan_id: preview.body.plan_id });
      return read(await demoUndo({ store })).body.now;
    };
    expect(await undoOf("bill-time")).toMatchObject({ title: expect.stringMatching(/^INV-\d+ removed$/) });
    expect(await undoOf("invoice-deposit")).toEqual({ title: `${sentEstimate.id} restored`, facts: { Status: "Accepted → Sent" } });
    expect(await undoOf("chase-overdue")).toEqual({ title: `${late.length} invoices restored`, facts: {} });
  });

  it("tells Rift AI and an agent what changed by its own kind of record, a grouped change once", async () => {
    const store = await openStore();
    for (const action of ["accept-estimate", "log-time", "record-payment"] as const) {
      const preview = read(await demoPreview({ store, action, ...CASES[action] }));
      await demoApply({ store, plan_id: preview.body.plan_id, agent_name: "Test agent" });
    }
    await demoUndo({ store });
    const { recent_changes: changes } = read(await demoOverview({ store })).body;
    expect(changes.map((entry: { change: string; undone: boolean }) => [entry.change, entry.undone])).toEqual([
      [`${sentEstimate.id} accepted`, false],
      [expect.stringMatching(/^1:30 logged on /), false],
      [`$10.00 recorded on ${unpaid[0].id}`, false],
      [`$10.00 recorded on ${unpaid[0].id}`, true],
    ]);
  });

  it("refuses a plan over a record that changed since, though the action still fits it", async () => {
    const store = await openStore();
    const preview = read(await demoPreview({ store, action: "edit-draft", record_ids: [drafts[0].id], params: { lines, mode: "replace" } }));
    /* The person adds a line on the page first: applying the held lines would drop it. */
    await studioPageChange(store, { id: "page-change-0009", action: "edit-draft", ids: [drafts[0].id], params: { lines: [{ service: "research", quantity: "2" }], mode: "add" }, source: "bar" });
    const person = await ledgerOf(store);
    const applied = read(await demoApply({ store, plan_id: preview.body.plan_id }));
    expect(applied.body.error).toMatch(/changed since the preview/);
    expect(await ledgerOf(store)).toEqual(person);
  });

  it("refuses a bill whose time grew after the preview, though the client it names is the same", async () => {
    const store = await openStore();
    const preview = read(await demoPreview({ store, action: "bill-time", ...CASES["bill-time"] }));
    const project = seed.time.find((entry) => !entry.billed)!.project;
    await studioPageChange(store, { id: "page-change-0011", action: "log-time", ids: [project], params: { start: "18:00", end: "19:00" }, source: "bar" });
    expect(read(await demoApply({ store, plan_id: preview.body.plan_id })).body.error).toMatch(/changed since the preview/);
  });

  it("still applies a plan when only an unrelated record changed", async () => {
    const store = await openStore();
    const preview = read(await demoPreview({ store, action: "send", record_ids: [drafts[0].id] }));
    await studioPageChange(store, { id: "page-change-0010", action: "categorise-expense", ids: [software[0].id], params: { category: "Office" }, source: "bar" });
    expect(read(await demoApply({ store, plan_id: preview.body.plan_id })).body.applied).toBe(true);
  });

  it("says so when an id names no record, rather than applying to nothing in silence", async () => {
    const store = await openStore();
    const preview = read(await demoPreview({ store, action: "void", record_ids: ["INV-9999"] }));
    expect(preview.body.plan_id ?? null).toBeNull();
    expect(JSON.stringify(preview.body)).toMatch(/INV-9999|no invoice|not found|does not exist/i);
  });
});
