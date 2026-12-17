/**
 * The engine's records over a fictional fixture with linked entities (invoices,
 * payments against them, time entries billed onto them): changes, creates,
 * undos that respect links, and sequences that span entities and carry a
 * created id forward. All content here is fictional.
 */

import { describe, expect, it } from "vitest";
import { canRevert, currentValues, nextId, planRecordSequence, replayRecords, type RecordEvent, type RecordModel } from "./records";

const SEED: Record<string, Record<string, Record<string, unknown>>> = {
  invoices: {
    "INV-0001": { client: "C-01", status: "sent", total: 1200, due: "2026-10-01" },
    "INV-0002": { client: "C-02", status: "sent", total: 800, due: "2026-12-30" },
    "INV-0003": { client: "C-01", status: "draft", total: 400, due: "2027-01-15" },
  },
  payments: {},
  time: {
    "T-0001": { client: "C-01", minutes: 120, billed: false },
    "T-0002": { client: "C-01", minutes: 90, billed: false },
    "T-0003": { client: "C-02", minutes: 60, billed: false },
  },
};

const model: RecordModel = {
  entities: ["invoices", "payments", "time"],
  valuesOf: (entity, id) => SEED[entity]?.[id],
  apply: (action) => {
    if (action === "send") return { status: "sent" };
    if (action === "remind") return { reminded: true };
    if (action === "bill") return { billed: true };
    throw new Error(`No action ${action}`);
  },
  links: { payments: { invoice: "invoices" }, time: { invoice: "invoices" } },
};

let n = 0;
const at = 1;
const change = (action: string, ids: string[], entity?: string): RecordEvent => ({ kind: "change", id: `e${++n}`, action, ids, source: "bar", at, ...(entity ? { entity } : {}) });
const create = (entity: string, record: string, values: Record<string, unknown>): RecordEvent => ({ kind: "create", id: `e${++n}`, action: "create", entity, record, values, source: "mcp", at });
const undo = (of: RecordEvent): RecordEvent => ({ kind: "undo", id: `e${++n}`, change: of.id, source: "chat", at });

describe("replayRecords", () => {
  it("edits the first entity when a change names none, and another when it does", () => {
    const sent = change("send", ["INV-0003"]);
    const billed = change("bill", ["T-0001"], "time");
    const { state, log } = replayRecords([sent, billed], model);
    expect(currentValues(model, state, "invoices", "INV-0003")?.status).toBe("sent");
    expect(currentValues(model, state, "time", "T-0001")?.billed).toBe(true);
    expect(log.map((entry) => [entry.entity, entry.count])).toEqual([["invoices", 1], ["time", 1]]);
  });

  it("adds a created record with its values, and a change can then edit it", () => {
    const made = create("invoices", "INV-0004", { client: "C-02", status: "draft", total: 60 });
    const sent = change("send", ["INV-0004"]);
    const { state } = replayRecords([made, sent], model);
    expect(currentValues(model, state, "invoices", "INV-0004")).toEqual({ client: "C-02", status: "sent", total: 60 });
  });

  it("never creates over a seeded or already created id", () => {
    const { state } = replayRecords([create("invoices", "INV-0001", { status: "draft" })], model);
    expect(currentValues(model, state, "invoices", "INV-0001")?.status).toBe("sent");
  });

  it("undoes a change, leaving records a later change has changed again", () => {
    const first = change("send", ["INV-0003"]);
    const later = change("remind", ["INV-0003"]);
    const { state, log } = replayRecords([first, later, undo(first)], model);
    expect(currentValues(model, state, "invoices", "INV-0003")).toMatchObject({ status: "sent", reminded: true });
    expect(log.at(-1)).toMatchObject({ undone: true, count: 1 });
  });

  it("undoes a create, removing the record", () => {
    const made = create("invoices", "INV-0004", { client: "C-02", status: "draft", total: 60 });
    const { state } = replayRecords([made, undo(made)], model);
    expect(currentValues(model, state, "invoices", "INV-0004")).toBeUndefined();
  });

  it("refuses to undo a create while a standing record links to it, and allows it once that is undone", () => {
    const invoice = create("invoices", "INV-0004", { client: "C-02", status: "sent", total: 60 });
    const payment = create("payments", "PAY-0001", { invoice: "INV-0004", amount: 60 });
    const held = replayRecords([invoice, payment, undo(invoice)], model);
    expect(currentValues(model, held.state, "invoices", "INV-0004")).toBeDefined();
    expect(canRevert(model, held.state, held.applied.get(invoice.id)!)).toBe(false);

    const freed = replayRecords([invoice, payment, undo(payment), undo(invoice)], model);
    expect(currentValues(model, freed.state, "payments", "PAY-0001")).toBeUndefined();
    expect(currentValues(model, freed.state, "invoices", "INV-0004")).toBeUndefined();
  });
});

describe("nextId", () => {
  it("counts on from the highest id with the prefix", () => {
    expect(nextId(["INV-0001", "INV-0141", "EST-0900"], "INV-")).toBe("INV-0142");
    expect(nextId([], "PAY-")).toBe("PAY-0001");
  });
});

describe("planRecordSequence", () => {
  const seedIds = (entity: string) => Object.keys(SEED[entity] ?? {});
  let id = 0;
  const meta = { source: "chat" as const, at, group: "g1", newId: () => `p${++id}` };

  it("bills a client's unbilled time: creates an invoice from a query, bills the entries, then sends what it created", () => {
    const unbilled = (records: { id: string; values: Record<string, unknown> }[]) =>
      records.filter((r) => r.values.client === "C-01" && !r.values.billed).map((r) => r.id);
    const { steps, events } = planRecordSequence(
      [
        {
          kind: "create",
          action: "invoice-time",
          entity: "invoices",
          prefix: "INV-",
          build: () => ({ client: "C-01", status: "draft", total: 0 }),
        },
        { kind: "change", action: "bill", entity: "time", targets: { query: unbilled } },
        { kind: "change", action: "send", entity: "invoices", targets: { fromStep: 0 }, skip: (v) => (v.status === "draft" ? null : "already sent") },
      ],
      model,
      [],
      seedIds,
      meta,
    );
    expect(steps[0]).toMatchObject({ kind: "create", record: "INV-0004" });
    expect(steps[1]).toMatchObject({ kind: "change", ids: ["T-0001", "T-0002"] });
    expect(steps[2]).toMatchObject({ kind: "change", ids: ["INV-0004"] });
    expect(events.every((event) => event.kind !== "undo" && event.group === "g1")).toBe(true);

    const { state } = replayRecords(events, model);
    expect(currentValues(model, state, "invoices", "INV-0004")?.status).toBe("sent");
    expect(currentValues(model, state, "time", "T-0003")?.billed).toBe(false);
  });

  it("chases everything overdue: a query over the records as they stand, with the rest skipped and counted", () => {
    const overdue = (records: { id: string; values: Record<string, unknown> }[]) =>
      records.filter((r) => r.values.status === "sent" && String(r.values.due) < "2026-12-01").map((r) => r.id);
    const { steps } = planRecordSequence(
      [{ kind: "change", action: "remind", entity: "invoices", targets: { query: overdue }, skip: (v) => (v.reminded ? "already reminded" : null) }],
      model,
      [change("remind", ["INV-0002"])],
      seedIds,
      meta,
    );
    expect(steps[0]).toMatchObject({ ids: ["INV-0001"], skipped: {} });
  });
});
