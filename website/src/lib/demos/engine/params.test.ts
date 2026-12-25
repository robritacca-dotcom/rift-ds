/**
 * Actions with inputs: one validator for every caller, a schema that says the
 * same, and params that travel in the log so a replay applies them. All
 * content here is fictional.
 */

import { describe, expect, it } from "vitest";
import { checkParamSpec, paramsSchema, validateParams, type ParamSpec } from "./params";
import { defineAppAction } from "./actions";
import { currentValues, replayRecords, type RecordModel } from "./records";
import { subtractDecimal } from "rift-ds/format";
import { DEMOS } from "@/data/demos";
import { RIFT_ACTIONS } from "@/lib/order-actions";
import { STUDIO_ACTIONS } from "../studio/actions";
import { REPORT_NAME } from "../report-settings";

/* Record a payment: an amount up to the invoice's balance, a date, and a method from a list. */
const PAYMENT: ParamSpec = {
  amount: { kind: "amount", label: "Amount", description: "What was paid.", min: "0.01", max: (invoice) => String(invoice.balance) },
  paidOn: { kind: "date", label: "Paid on", description: "The day it arrived.", max: "2026-12-16" },
  method: {
    kind: "choice",
    label: "Method",
    description: "How it was paid.",
    options: [
      { value: "transfer", label: "Bank transfer" },
      { value: "card", label: "Card" },
    ],
  },
};

/* Edit a draft's lines: services from a list, a quantity in minutes, and a rate. */
const LINES: ParamSpec = {
  lines: {
    kind: "lines",
    label: "Lines",
    description: "The invoice's line items.",
    maxLines: 3,
    fields: {
      service: { kind: "choice", label: "Service", description: "What was done.", options: [{ value: "design", label: "Design" }, { value: "dev", label: "Development" }] },
      minutes: { kind: "minutes", label: "Time", description: "How long.", min: 1, max: 6000 },
      rate: { kind: "amount", label: "Rate", description: "Per hour.", min: "0" },
    },
  },
};

const invoice = { status: "sent", total: "4200.00", balance: "4200.00" };

/* The demos' stores keep an action's params, and /privacy names the typed ones among them. */
describe("what a demo keeps of a person's own words", () => {
  it("takes several of a choice as a list in its order, and one alone as a list of one", () => {
    const some: ParamSpec = { places: { kind: "choice", multiple: true, label: "Places", description: "Where it sells.", options: [{ value: "all", label: "Every place", exclusive: true }, { value: "a", label: "A" }, { value: "b", label: "B" }] } };
    expect(validateParams(some, { places: ["b", "a", "b"] })).toEqual({ ok: true, params: { places: ["a", "b"] } });
    expect(validateParams(some, { places: "b" })).toEqual({ ok: true, params: { places: ["b"] } });
    for (const places of [["a", "c"], ["all", "a"], []]) expect(validateParams(some, { places }).ok).toBe(false);
    expect(paramsSchema(some)).toMatchObject({ properties: { places: { type: "array", items: { enum: ["all", "a", "b"] } } } });
  });

  it("is a report's name, who a customer is, what a product is, and the business's own choices, and nothing else", () => {
    expect(DEMOS.map(({ id }) => id).sort()).toEqual(["rift", "studio"]);
    const typed = [...Object.entries(RIFT_ACTIONS), ...Object.entries(STUDIO_ACTIONS)].flatMap(([id, { params }]) =>
      Object.entries((params ?? {}) as ParamSpec).flatMap(([name, kind]) => [[name, kind] as const, ...(kind.kind === "lines" ? Object.entries(kind.fields) : [])]).filter(([, kind]) => kind.kind === "text" || (kind.kind === "choice" && kind.other)).map(([name]) => `${id}.${name}`),
    );
    const who = ["contact", "email", "name", "phone"];
    const decided = { product: ["name", "description", "category"], customer: [...who, "segment", "region", "accountOwner", "terms"], account: ["use", "owner"], plan: ["kind"], report: ["name"] };
    expect(typed.sort()).toEqual(Object.entries(decided).flatMap(([one, names]) => names.flatMap((name) => [`add-${one}.${name}`, `edit-${one}.${name}`])).sort());
  });
});

describe("a line of text", () => {
  const name = (text: unknown) => validateParams({ name: REPORT_NAME }, { name: text });
  it.each([
    ["  Board pack  ", "Board pack"],
    ["Q4\n\tnumbers", "Q4 numbers"],
    ["Dave's \"secret\" numbers & more (v2)", "Dave's \"secret\" numbers & more (v2)"],
    ["\u202Etxt.exe\u200B report", "txt.exe report"],
    ["\u58F2\u4E0A\u5831\u544A", "\u58F2\u4E0A\u5831\u544A"],
    ["Cafe\u0301 sales", "Caf\u00E9 sales"],
    ["\u{1F469}\u200D\u{1F4BB} team", "\u{1F469}\u200D\u{1F4BB} team"],
    ["x".repeat(60), "x".repeat(60)],
  ])("keeps %j as %j", (given, kept) => expect(name(given)).toEqual({ ok: true, params: { name: kept } }));
  it.each([
    ["x".repeat(61), "at most 60"],
    ["[click me](/x)", "cannot hold <"],
    ["<b>big</b>", "cannot hold <"],
    ["see https://example.com", "a link"],
    ["www.example.com", "a link"],
    ["ask me@example.com", "an email"],
    ["???", "a letter or a number"],
    ["\u200B\u200B", "must be text"],
    [42, "must be text"],
    [{ toString: () => "x" }, "must be text"],
  ])("refuses %j", (given, says) => expect(name(given)).toMatchObject({ ok: false, problems: [expect.stringContaining(says)] }));
});

describe("validateParams", () => {
  it("keeps a valid payment, the amount as a decimal string", () => {
    expect(validateParams(PAYMENT, { amount: 1500, paidOn: "2026-12-10", method: "transfer" }, invoice)).toEqual({
      ok: true,
      params: { amount: "1500", paidOn: "2026-12-10", method: "transfer" },
    });
  });

  it("takes a choice that reads as a number sent as one, and still refuses one off the list", () => {
    const spec: ParamSpec = { over: { kind: "choice", label: "Overdue by", description: "Days late.", options: [{ value: "30", label: "30 days" }, { value: "60", label: "60 days" }] } };
    expect(validateParams(spec, { over: 60 }, {})).toMatchObject({ ok: true, params: { over: "60" } });
    expect(validateParams(spec, { over: 45 }, {})).toMatchObject({ ok: false });
  });

  it("bounds the amount by the record it changes", () => {
    const over = validateParams(PAYMENT, { amount: "5000.00", paidOn: "2026-12-10", method: "card" }, invoice);
    expect(over).toEqual({ ok: false, problems: ["Amount must be at most 4200.00."] });
  });

  it("refuses a locale's marks, a choice off the list, a future date and a missing value, all at once", () => {
    const result = validateParams(PAYMENT, { amount: "1,500", paidOn: "2027-01-01", method: "cash" }, invoice);
    expect(result.ok).toBe(false);
    expect(!result.ok && result.problems).toEqual([
      'Amount must be an amount, such as "250.00".',
      "Paid on must be on or before 2026-12-16.",
      "Method must be one of transfer, card.",
    ]);
    expect(validateParams(PAYMENT, { amount: "10" }, invoice)).toMatchObject({ ok: false, problems: ["Paid on is required.", "Method is required."] });
  });

  it("refuses a field the action does not take, so nothing unasked for reaches a store", () => {
    expect(validateParams(PAYMENT, { amount: "10", paidOn: "2026-12-10", method: "card", note: "thanks!" }, invoice)).toMatchObject({
      ok: false,
      problems: ["note is not a param this action takes."],
    });
  });

  it("checks each line of a list, and the list's length", () => {
    const good = validateParams(LINES, { lines: [{ service: "design", minutes: 90, rate: "120" }] });
    expect(good).toEqual({ ok: true, params: { lines: [{ service: "design", minutes: 90, rate: "120" }] } });
    const bad = validateParams(LINES, { lines: [{ service: "design", minutes: 1.5, rate: "120" }, {}, {}, {}] });
    expect(!bad.ok && bad.problems).toEqual([
      "Lines holds at most 3 lines.",
      "Lines, line 1: Time must be a whole number of minutes.",
      "Lines, line 2: Service is required.",
      "Lines, line 2: Time is required.",
      "Lines, line 2: Rate is required.",
      "Lines, line 3: Service is required.",
      "Lines, line 3: Time is required.",
      "Lines, line 3: Rate is required.",
    ]);
  });
});

describe("paramsSchema", () => {
  it("describes the same names, kinds and choices", () => {
    const schema = paramsSchema(PAYMENT) as { properties: Record<string, Record<string, unknown>>; required: string[]; additionalProperties: boolean };
    expect(schema.additionalProperties).toBe(false);
    expect(schema.required).toEqual(["amount", "paidOn", "method"]);
    expect(schema.properties.method.enum).toEqual(["transfer", "card"]);
    expect(schema.properties.amount.type).toBe("string");
    const lines = paramsSchema(LINES) as { properties: { lines: { type: string; maxItems: number; items: { properties: Record<string, unknown> } } } };
    expect(lines.properties.lines).toMatchObject({ type: "array", maxItems: 3 });
    expect(Object.keys(lines.properties.lines.items.properties)).toEqual(["service", "minutes", "rate"]);
  });
});

describe("the action row", () => {
  it("refuses a malformed spec when it is defined", () => {
    expect(() => checkParamSpec("pay", { "paid-on": { kind: "date", label: "Paid on", description: "When." } })).toThrow(/camelCase/);
    expect(() => checkParamSpec("pay", { method: { kind: "choice", label: "Method", description: "How.", options: [] } })).toThrow(/distinct options/);
  });

  it("carries its params, and applies them through replay", () => {
    const pay = defineAppAction<Record<string, unknown>, Record<string, unknown>>({
      id: "pay",
      label: "Record payment",
      done: "paid",
      confirm: () => "Yes, record it",
      verb: "Record payment",
      icon: "payments",
      description: "Records a payment against a sent invoice.",
      entity: "invoices",
      risk: "safe",
      undo: "revert", needs: { invoices: "write" }, impact: "medium",
      params: PAYMENT,
      skip: (values) => (values.status === "sent" ? null : "not sent"),
      apply: (values, params) => {
        const balance = subtractDecimal(String(values.balance), String(params?.amount ?? "0"));
        return { balance, status: balance === "0.00" ? "paid" : "partly paid" };
      },
    });
    expect(pay.params).toBe(PAYMENT);

    const model: RecordModel = {
      entities: ["invoices"],
      valuesOf: (_entity, id) => (id === "INV-0142" ? invoice : undefined),
      apply: (_action, values, params) => pay.apply(values, params),
    };
    const checked = validateParams(pay.params, { amount: "1500.00", paidOn: "2026-12-10", method: "transfer" }, invoice);
    expect(checked.ok).toBe(true);
    const { state } = replayRecords(
      [{ kind: "change", id: "c1", action: "pay", ids: ["INV-0142"], params: checked.ok ? checked.params : {}, source: "mcp", at: 1 }],
      model,
    );
    expect(currentValues(model, state, "invoices", "INV-0142")).toMatchObject({ balance: "2700.00", status: "partly paid" });
  });
});
