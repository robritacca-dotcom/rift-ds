/**
 * Fernwork Studio's actions through the records engine: one dry run for every
 * caller, a payment that moves its invoice's balance and status, an undo that
 * puts things back, and a log from a browser rebuilt rather than trusted. All
 * of it fictional, over the seeded ledger.
 */

import { describe, expect, it } from "vitest";
import { compareDecimal, subtractDecimal } from "rift-ds/format";
import { addDays, daysOverdue, invoiceStatus, mondayOf, studioLedger, studioTotal } from "@/data/studio-ledger";
import type { RecordEvent } from "@/lib/demos/engine/records";
import { proposeStudio, sanitiseStudioEvents, standingChanges, studioLedgerAt, studioLog, undoStudioChange } from "./records";

const TODAY = "2026-12-16";
const seed = studioLedger(TODAY);
let n = 0;
const meta = () => ({ source: "bar" as const, at: 1, newId: () => `change-${String(++n).padStart(4, "0")}` });
const find = (ledger: ReturnType<typeof studioLedger>, id: string) => ledger.invoices.find((invoice) => invoice.id === id)!;

const draft = seed.invoices.find((invoice) => invoice.state === "draft")!;
const open = seed.invoices.find((invoice) => invoice.state === "sent" && compareDecimal(invoice.balance, "100") > 0)!;
const paid = seed.invoices.find((invoice) => invoice.state === "paid")!;

const applied = (proposal: ReturnType<typeof proposeStudio>) => {
  if (!proposal.ok) throw new Error(proposal.problems.join(" "));
  return proposal;
};

describe("send", () => {
  it("sends a draft, due after its client's terms, and the undo puts it back", () => {
    const proposal = applied(proposeStudio(TODAY, [], "send", [draft.id], {}, meta()));
    expect(proposal.ids).toEqual([draft.id]);
    const after = studioLedgerAt(TODAY, proposal.events);
    const sent = find(after, draft.id);
    expect(sent.state).toBe("sent");
    expect(sent.issued).toBe(TODAY);
    expect(sent.due > TODAY).toBe(true);
    const undo: RecordEvent = { kind: "undo", id: "undo-0001", change: proposal.events[0].id, source: "chat", at: 2 };
    expect(find(studioLedgerAt(TODAY, [...proposal.events, undo]), draft.id)).toEqual(draft);
  });

  it("leaves alone what is already sent, and says why", () => {
    const proposal = applied(proposeStudio(TODAY, [], "send", [draft.id, paid.id], {}, meta()));
    expect(proposal.ids).toEqual([draft.id]);
    expect(proposal.skipped).toEqual({ "already sent": 1 });
    expect(proposal.readout.facts.find(([label]) => label === "Left alone")).toBeTruthy();
  });

  it("refuses a send dated after today", () => {
    const proposal = proposeStudio(TODAY, [], "send", [draft.id], { sentOn: addDays(TODAY, 3) }, meta());
    expect(proposal).toEqual({ ok: false, problems: [`Sent on must be on or before ${TODAY}.`] });
  });
});

describe("record a payment", () => {
  it("adds a payment, and the invoice's balance and status follow", () => {
    const half = subtractDecimal(open.balance, "50.00");
    const proposal = applied(proposeStudio(TODAY, [], "record-payment", [open.id], { amount: half, method: "card" }, meta()));
    expect(proposal.events).toHaveLength(1);
    expect(proposal.events[0]).toMatchObject({ kind: "create", entity: "payments", from: open.id, params: { amount: half, paidOn: TODAY, method: "card" } });
    const after = studioLedgerAt(TODAY, proposal.events);
    const invoice = find(after, open.id);
    expect(invoice.balance).toBe("50.00");
    expect(invoice.state).toBe("partly paid");
    expect(after.payments).toHaveLength(seed.payments.length + 1);
    expect(proposal.readout.facts[0][0]).toBe("Balance");
  });

  it("marks the invoice paid once the balance is met, and the undo removes the payment", () => {
    const proposal = applied(proposeStudio(TODAY, [], "record-payment", [open.id], {}, meta()));
    expect(find(proposal.after, open.id).state).toBe("paid");
    const undo: RecordEvent = { kind: "undo", id: "undo-0002", change: proposal.events[0].id, source: "mcp", at: 2 };
    const back = studioLedgerAt(TODAY, [...proposal.events, undo]);
    expect(find(back, open.id)).toEqual(open);
    expect(back.payments).toHaveLength(seed.payments.length);
  });

  it("refuses more than the balance, and more than one invoice, in words every caller passes on", () => {
    expect(proposeStudio(TODAY, [], "record-payment", [open.id], { amount: "999999.00" }, meta())).toEqual({ ok: false, problems: [`Amount must be at most ${open.balance}.`] });
    expect(proposeStudio(TODAY, [], "record-payment", [open.id, draft.id], {}, meta())).toEqual({ ok: false, problems: ["Record payment acts on one invoice at a time."] });
  });

  it("leaves a paid invoice alone", () => {
    const proposal = applied(proposeStudio(TODAY, [], "record-payment", [paid.id], {}, meta()));
    expect(proposal.ids).toEqual([]);
    expect(proposal.skipped).toEqual({ "already paid": 1 });
  });
});

describe("remind", () => {
  it("reminds the open invoices, firmly when overdue, and skips the rest", () => {
    const overdue = seed.invoices.find((invoice) => invoiceStatus(invoice, TODAY) === "overdue")!;
    const proposal = applied(proposeStudio(TODAY, [], "remind", [overdue.id, draft.id], {}, meta()));
    expect(proposal.ids).toEqual([overdue.id]);
    expect(proposal.params.template).toBe("firm");
    expect(find(proposal.after, overdue.id).remindedOn).toBe(TODAY);
  });
});

describe("a log from a browser", () => {
  it("is rebuilt: a payment's values made again from its source and params, and a forged one dropped", () => {
    const proposal = applied(proposeStudio(TODAY, [], "record-payment", [open.id], { amount: "10.00" }, meta()));
    const sent = [
      { ...proposal.events[0], values: { invoice: open.id, amount: "1000000.00" } },
      { kind: "change", id: "forged-0001", action: "delete-everything", ids: [open.id], source: "bar", at: 1 },
      { kind: "change", id: "forged-0002", action: "send", ids: [paid.id], source: "mcp", at: 1 },
    ];
    const kept = sanitiseStudioEvents(sent, TODAY);
    expect(kept).toHaveLength(1);
    expect(kept[0]).toMatchObject({ kind: "create", values: { amount: "10.00" }, source: "bar" });
    expect(studioLog(TODAY, kept)).toHaveLength(1);
  });

  it("keeps an undo only of a change that stands", () => {
    const proposal = applied(proposeStudio(TODAY, [], "send", [draft.id], {}, meta()));
    const kept = sanitiseStudioEvents([...proposal.events, { kind: "undo", id: "undo-0003", change: proposal.events[0].id, source: "chat" }, { kind: "undo", id: "undo-0004", change: "never-made-it", source: "chat" }], TODAY);
    expect(kept.map((event) => event.kind)).toEqual(["change", "undo"]);
  });
});

describe("void", () => {
  it("voids an unpaid invoice and owes nothing; skips one with a payment", () => {
    const partly = seed.invoices.find((invoice) => invoice.state === "partly paid")!;
    const proposal = applied(proposeStudio(TODAY, [], "void", [open.id, partly.id], { reason: "duplicate" }, meta()));
    expect(proposal.ids).toEqual([open.id]);
    expect(proposal.skipped).toEqual({ "has a payment": 1 });
    expect(find(proposal.after, open.id)).toMatchObject({ state: "void", balance: "0.00", voidReason: "duplicate" });
  });
});

describe("estimates", () => {
  const sent = seed.estimates.find((estimate) => estimate.state === "sent" && estimate.validUntil >= TODAY)!;
  const accepted = seed.estimates.find((estimate) => estimate.state === "accepted")!;
  const estimateIn = (ledger: ReturnType<typeof studioLedger>, id: string) => ledger.estimates.find((estimate) => estimate.id === id)!;

  it("accepting marks it accepted and drafts an invoice from its lines, as one change", () => {
    const proposal = applied(proposeStudio(TODAY, [], "accept-estimate", [sent.id], {}, meta()));
    expect(proposal.events.map((event) => event.kind)).toEqual(["change", "create"]);
    expect(new Set(proposal.events.map((event) => (event.kind === "undo" ? null : event.group)))).toEqual(new Set([proposal.events[0].id]));
    expect(estimateIn(proposal.after, sent.id).state).toBe("accepted");
    const drafted = proposal.after.invoices.at(-1)!;
    expect(drafted).toMatchObject({ id: `INV-${String(seed.invoices.length + 1).padStart(4, "0")}`, state: "draft", total: sent.total, balance: sent.total, estimate: sent.id, issued: TODAY });
    expect(proposal.readout.facts.find(([label]) => label === "Invoice")?.[1]).toContain(drafted.id);
  });

  it("undoes whole, and not while a payment stands on the drafted invoice", () => {
    const accept = applied(proposeStudio(TODAY, [], "accept-estimate", [sent.id], {}, meta()));
    const back = undoStudioChange(TODAY, accept.events, accept.events[0].id, meta());
    if (!back.ok) throw new Error(back.problem);
    const restored = studioLedgerAt(TODAY, [...accept.events, ...back.events]);
    expect(estimateIn(restored, sent.id)).toEqual(sent);
    expect(restored.invoices).toHaveLength(seed.invoices.length);

    const drafted = accept.after.invoices.at(-1)!.id;
    const send = applied(proposeStudio(TODAY, accept.events, "send", [drafted], {}, meta()));
    const pay = applied(proposeStudio(TODAY, [...accept.events, ...send.events], "record-payment", [drafted], { amount: "10.00" }, meta()));
    const log = [...accept.events, ...send.events, ...pay.events];
    expect(undoStudioChange(TODAY, log, accept.events[0].id, meta())).toEqual({ ok: false, problem: `${drafted} has a payment on it now, so this change cannot be undone until that payment is.` });
    expect(standingChanges(TODAY, log).map((event) => event.id)).toEqual([accept.events[0].id, send.events[0].id, pay.events[0].id]);
  });

  it("declines sent ones and leaves accepted ones alone", () => {
    const proposal = applied(proposeStudio(TODAY, [], "decline-estimate", [sent.id, accepted.id], {}, meta()));
    expect(proposal.ids).toEqual([sent.id]);
    expect(proposal.skipped).toEqual({ "already accepted": 1 });
    expect(estimateIn(proposal.after, sent.id).state).toBe("declined");
  });

  it("an accepted estimate's log from a browser is rebuilt once, under the ids it sent", () => {
    const accept = applied(proposeStudio(TODAY, [], "accept-estimate", [sent.id], {}, meta()));
    const kept = sanitiseStudioEvents(accept.events, TODAY);
    expect(kept.map((event) => event.id)).toEqual(accept.events.map((event) => event.id));
    expect(studioLedgerAt(TODAY, kept).invoices).toHaveLength(seed.invoices.length + 1);
  });
});

describe("draft a new invoice or estimate", () => {
  const client = seed.clients[0];
  const own = seed.projects.find((project) => project.client === client.id)!;
  const other = seed.projects.find((project) => project.client !== client.id)!;
  const lines = [{ service: "design", quantity: "12" }, { service: "workshop", quantity: "1" }];

  it("drafts an invoice for a client from its lines, due after its terms, and the undo removes it", () => {
    const proposal = applied(proposeStudio(TODAY, [], "create-invoice", [client.id], { project: own.id, lines }, meta()));
    expect(proposal.events).toHaveLength(1);
    expect(proposal.events[0]).toMatchObject({ kind: "create", entity: "invoices", from: client.id });
    const after = studioLedgerAt(TODAY, proposal.events);
    const made = after.invoices.at(-1)!;
    expect(made).toMatchObject({ client: client.id, project: own.id, state: "draft", issued: TODAY, due: addDays(TODAY, client.terms), paid: "0.00" });
    expect(made.lines.map((line) => [line.service, line.quantity, line.rate])).toEqual([["design", "12", "120"], ["workshop", "1", "850"]]);
    /* 12 × 120 + 850 = 2,290, with 13% tax. */
    expect(made.total).toBe("2587.70");
    expect(made.balance).toBe(made.total);
    expect(proposal.readout.title).toBe(`New invoice for ${client.name}`);
    const undo = undoStudioChange(TODAY, proposal.events, proposal.events[0].id, meta());
    if (!undo.ok) throw new Error(undo.problem);
    expect(undo.ids).toEqual([made.id]);
    expect(studioLedgerAt(TODAY, [...proposal.events, ...undo.events]).invoices).toHaveLength(seed.invoices.length);
  });

  it("drafts an estimate valid for 30 days", () => {
    const proposal = applied(proposeStudio(TODAY, [], "create-estimate", [client.id], { lines }, meta()));
    const made = studioLedgerAt(TODAY, proposal.events).estimates.at(-1)!;
    expect(made).toMatchObject({ client: client.id, state: "draft", validUntil: addDays(TODAY, 30), total: "2587.70" });
    expect(made.project).toBe(proposal.params.project);
    expect(seed.projects.find((project) => project.id === made.project)!.client).toBe(client.id);
  });

  it("refuses another client's project, no lines, and an unknown service", () => {
    expect(proposeStudio(TODAY, [], "create-invoice", [client.id], { project: other.id, lines }, meta())).toEqual({ ok: false, problems: [`That project is not ${client.name}'s. Pick one of its own.`] });
    expect(proposeStudio(TODAY, [], "create-invoice", [client.id], {}, meta())).toEqual({ ok: false, problems: ["Lines is required."] });
    const bad = proposeStudio(TODAY, [], "create-invoice", [client.id], { lines: [{ service: "massage", quantity: "1" }] }, meta());
    expect(bad.ok).toBe(false);
  });

  it("acts on one client at a time", () => {
    expect(proposeStudio(TODAY, [], "create-invoice", [client.id, seed.clients[1].id], { lines }, meta())).toEqual({ ok: false, problems: ["New invoice acts on one client at a time."] });
  });

  it("is rebuilt from a browser's log, never taken as sent", () => {
    const proposal = applied(proposeStudio(TODAY, [], "create-invoice", [client.id], { project: own.id, lines }, meta()));
    const forged = proposal.events.map((event) => (event.kind === "create" ? { ...event, values: { ...event.values, total: "1.00" } } : event));
    const kept = sanitiseStudioEvents(forged, TODAY);
    expect(studioLedgerAt(TODAY, kept).invoices.at(-1)!.total).toBe("2587.70");
  });
});

describe("edit a draft's lines", () => {
  it("replaces a draft's lines and its total follows, and the undo puts them back", () => {
    const proposal = applied(proposeStudio(TODAY, [], "edit-draft", [draft.id], { lines: [{ service: "research", quantity: "2", rate: "100" }] }, meta()));
    const edited = find(studioLedgerAt(TODAY, proposal.events), draft.id);
    expect(edited.lines).toHaveLength(1);
    expect(edited.lines[0]).toMatchObject({ service: "research", quantity: "2", rate: "100" });
    expect(edited.total).toBe("226.00");
    expect(edited.balance).toBe("226.00");
    const undo: RecordEvent = { kind: "undo", id: "undo-0002", change: proposal.events[0].id, source: "chat", at: 2 };
    expect(find(studioLedgerAt(TODAY, [...proposal.events, undo]), draft.id)).toEqual(draft);
  });

  it("keeps the lines it has when none are given, and leaves a sent invoice alone", () => {
    const same = applied(proposeStudio(TODAY, [], "edit-draft", [draft.id], {}, meta()));
    expect(find(studioLedgerAt(TODAY, same.events), draft.id).total).toBe(draft.total);
    const sent = applied(proposeStudio(TODAY, [], "edit-draft", [open.id], { lines: [{ service: "design", quantity: "1" }] }, meta()));
    expect(sent.ids).toEqual([]);
    expect(sent.skipped).toEqual({ "already sent": 1 });
  });
});

describe("undoing a drafted document", () => {
  it("is refused while a later change stands on it, then allowed once that is undone", () => {
    const client = seed.clients[0];
    const made = applied(proposeStudio(TODAY, [], "create-invoice", [client.id], { lines: [{ service: "design", quantity: "3" }] }, meta()));
    const id = studioLedgerAt(TODAY, made.events).invoices.at(-1)!.id;
    const sent = applied(proposeStudio(TODAY, made.events, "send", [id], {}, meta()));
    const log = [...made.events, ...sent.events];
    expect(undoStudioChange(TODAY, log, made.events[0].id, meta())).toEqual({ ok: false, problem: `${id} has been sent since it was made, so undo that change first.` });
    const unsend = undoStudioChange(TODAY, log, sent.events[0].id, meta());
    if (!unsend.ok) throw new Error(unsend.problem);
    expect(undoStudioChange(TODAY, [...log, ...unsend.events], made.events[0].id, meta()).ok).toBe(true);
  });
});

describe("a draft's lines added to, and a client named", () => {
  it("adds the lines given to a draft's own with mode add", () => {
    const proposal = applied(proposeStudio(TODAY, [], "edit-draft", [draft.id], { mode: "add", lines: [{ service: "research", quantity: "2" }] }, meta()));
    const edited = find(studioLedgerAt(TODAY, proposal.events), draft.id);
    expect(edited.lines).toHaveLength(draft.lines.length + 1);
    expect(edited.lines.at(-1)).toMatchObject({ service: "research", quantity: "2", rate: "110" });
  });

  it("takes a client by its exact name", () => {
    const client = seed.clients[2];
    const proposal = applied(proposeStudio(TODAY, [], "create-invoice", [client.name.toUpperCase()], { lines: [{ service: "design", quantity: "1" }] }, meta()));
    expect(proposal.ids).toEqual([client.id]);
  });
});

describe("time and expenses", () => {
  const active = seed.projects.find((project) => project.status !== "complete")!;
  const complete = seed.projects.find((project) => project.status === "complete")!;

  it("logs time on an active project, unbilled, and the undo takes it back", () => {
    const proposal = applied(proposeStudio(TODAY, [], "log-time", [active.id], { person: "Kofi Mensah", service: "development", start: "13:00", end: "15:30" }, meta()));
    const after = studioLedgerAt(TODAY, proposal.events);
    const entry = after.time.at(-1)!;
    expect(entry).toMatchObject({ person: "Kofi Mensah", project: active.id, client: active.client, service: "development", date: TODAY, start: "13:00", minutes: 150, billed: false });
    expect(entry.id).toMatch(/^T-\d{5}$/);
    expect(after.time).toHaveLength(seed.time.length + 1);
    const undo = undoStudioChange(TODAY, proposal.events, proposal.events[0].id, meta());
    if (!undo.ok) throw new Error(undo.problem);
    expect(studioLedgerAt(TODAY, [...proposal.events, ...undo.events]).time).toHaveLength(seed.time.length);
  });

  it("reads a length with no time named as a shift after the person's last one that day", () => {
    const log = (params: Record<string, unknown>, events: Parameters<typeof proposeStudio>[1] = []) => {
      const proposal = applied(proposeStudio(TODAY, events, "log-time", [active.id], params, meta()));
      return { proposal, entry: studioLedgerAt(TODAY, [...events, ...proposal.events]).time.at(-1)! };
    };
    const first = log({ person: "Kofi Mensah", service: "development", minutes: 150 });
    expect(first.entry).toMatchObject({ person: "Kofi Mensah", minutes: 150, date: TODAY });
    expect(first.proposal.params).not.toHaveProperty("minutes");
    const second = log({ person: "Kofi Mensah", minutes: 90 }, first.proposal.events);
    expect(second.entry).toMatchObject({ start: first.proposal.params.end, minutes: 90 });
    expect(log({ start: "10:00", minutes: 45 }).proposal.params).toMatchObject({ start: "10:00", end: "10:45" });
    expect(log({ end: "12:00", minutes: 60 }).proposal.params).toMatchObject({ start: "11:00", end: "12:00" });
    expect(log({ minutes: 720 }).entry.minutes).toBe(720);
    for (const minutes of [5, 721, "soon"]) expect(proposeStudio(TODAY, [], "log-time", [active.id], { minutes }, meta()).ok, String(minutes)).toBe(false);
  });

  it("refuses a shift that ends before it starts", () => {
    expect(proposeStudio(TODAY, [], "log-time", [active.id], { start: "15:00", end: "14:00" }, meta())).toEqual({ ok: false, problems: ["End must be at least 15 minutes after the start."] });
  });

  it("edits a time entry's shift, person and project, the client following, and says only what moved", () => {
    const entry = seed.time.find((row) => !row.billed)!;
    const other = seed.projects.find((project) => project.status !== "complete" && project.client !== entry.client)!;
    const proposal = applied(proposeStudio(TODAY, [], "edit-time", [entry.id], { start: "08:00", end: "09:30", project: other.id }, meta()));
    const edited = studioLedgerAt(TODAY, proposal.events).time.find((row) => row.id === entry.id)!;
    expect(edited).toMatchObject({ start: "08:00", minutes: 90, project: other.id, client: other.client, person: entry.person, date: entry.date });
    const labels = proposal.readout.facts.map(([label]) => label);
    expect(labels).toContain("Project");
    expect(labels).toContain("Client");
    expect(labels).not.toContain("Person");
    const undo = undoStudioChange(TODAY, proposal.events, proposal.events[0].id, meta());
    if (!undo.ok) throw new Error(undo.problem);
    expect(studioLedgerAt(TODAY, [...proposal.events, ...undo.events]).time.find((row) => row.id === entry.id)).toEqual(entry);
  });

  it("leaves billed time alone, and an edit that changes nothing", () => {
    const billed = seed.time.find((row) => row.billed)!;
    expect(applied(proposeStudio(TODAY, [], "edit-time", [billed.id], { start: "08:00", end: "09:00" }, meta())).skipped).toEqual({ "already billed": 1 });
    const open = seed.time.find((row) => !row.billed)!;
    expect(applied(proposeStudio(TODAY, [], "edit-time", [open.id], {}, meta())).skipped).toEqual({ "no change": 1 });
  });

  it("deletes time entries, and the undo brings them back", () => {
    const open = seed.time.filter((row) => !row.billed).slice(0, 2).map((row) => row.id);
    const proposal = applied(proposeStudio(TODAY, [], "delete-time", open, {}, meta()));
    expect(studioLedgerAt(TODAY, proposal.events).time.some((row) => open.includes(row.id))).toBe(false);
    expect(proposal.readout.title).toBe("2 time entries to delete");
    const undo = undoStudioChange(TODAY, proposal.events, proposal.events[0].id, meta());
    if (!undo.ok) throw new Error(undo.problem);
    expect(studioLedgerAt(TODAY, [...proposal.events, ...undo.events]).time.filter((row) => open.includes(row.id))).toHaveLength(2);
  });

  it("moves a project to a stage, the next one when none is named, skips one already there, and the undo puts it back", () => {
    const stage = (ledger: ReturnType<typeof studioLedgerAt>) => ledger.projects.find((project) => project.id === active.id)!.status;
    const proposal = applied(proposeStudio(TODAY, [], "move-project", [active.id], { status: "in review" }, meta()));
    expect(stage(studioLedgerAt(TODAY, proposal.events))).toBe("in review");
    expect(proposal.readout.title).toBe(`${active.name} to move to In review`);
    const undo = undoStudioChange(TODAY, proposal.events, proposal.events[0].id, meta());
    if (!undo.ok) throw new Error(undo.problem);
    expect(stage(studioLedgerAt(TODAY, [...proposal.events, ...undo.events]))).toBe(active.status);
    expect(applied(proposeStudio(TODAY, [], "move-project", [complete.id], { status: "complete" }, meta())).ids).toEqual([]);
    const planned = seed.projects.find((project) => project.status === "planned")!;
    expect(applied(proposeStudio(TODAY, [], "move-project", [planned.id], {}, meta())).params).toEqual({ status: "planning" });
    expect(proposeStudio(TODAY, [], "move-project", [active.id], { status: "parked" }, meta()).ok).toBe(false);
  });

  it("leaves a complete project alone, and refuses minutes out of bounds or a salaried service", () => {
    expect(applied(proposeStudio(TODAY, [], "log-time", [complete.id], { minutes: 60 }, meta())).skipped).toEqual({ complete: 1 });
    expect(proposeStudio(TODAY, [], "log-time", [active.id], { minutes: 5 }, meta()).ok).toBe(false);
    expect(proposeStudio(TODAY, [], "log-time", [active.id], { minutes: 60, service: "workshop" }, meta()).ok).toBe(false);
  });

  it("adds an expense from nothing, its category from its vendor, and the undo removes it", () => {
    const proposal = applied(proposeStudio(TODAY, [], "add-expense", [], { vendor: "Monitor", amount: "429.00" }, meta()));
    const after = studioLedgerAt(TODAY, proposal.events);
    const expense = after.expenses.at(-1)!;
    expect(expense).toMatchObject({ vendor: "Monitor", category: "Hardware", amount: "429.00", date: TODAY, project: null, receipt: true });
    expect(proposal.ids).toEqual([expense.id]);
    expect(proposal.events[0]).not.toHaveProperty("from");
    const undo = undoStudioChange(TODAY, proposal.events, proposal.events[0].id, meta());
    if (!undo.ok) throw new Error(undo.problem);
    expect(undo.ids).toEqual([expense.id]);
    expect(studioLedgerAt(TODAY, [...proposal.events, ...undo.events]).expenses).toHaveLength(seed.expenses.length);
    /* A browser's log is planned again, never taken as sent. */
    const forged = proposal.events.map((event) => (event.kind === "create" ? { ...event, values: { ...event.values, amount: "1.00" } } : event));
    expect(studioLedgerAt(TODAY, sanitiseStudioEvents(forged, TODAY)).expenses.at(-1)!.amount).toBe("429.00");
  });

  it("refuses a vendor not on the list", () => {
    expect(proposeStudio(TODAY, [], "add-expense", [], { vendor: "Yacht", amount: "10.00" }, meta()).ok).toBe(false);
  });

  it("moves expenses to a category, leaving alone the ones already in it", () => {
    const software = seed.expenses.find((expense) => expense.category === "Software")!;
    const travel = seed.expenses.find((expense) => expense.category === "Travel")!;
    const proposal = applied(proposeStudio(TODAY, [], "categorise-expense", [software.id, travel.id], { category: "Travel" }, meta()));
    expect(proposal.ids).toEqual([software.id]);
    expect(proposal.skipped).toEqual({ "already Travel": 1 });
    expect(studioLedgerAt(TODAY, proposal.events).expenses.find((expense) => expense.id === software.id)!.category).toBe("Travel");
  });
});

describe("workflows", () => {
  const undone = (events: RecordEvent[]) => {
    const undo = undoStudioChange(TODAY, events, events[0].id, meta());
    if (!undo.ok) throw new Error(undo.problem);
    return studioLedgerAt(TODAY, [...events, ...undo.events]);
  };
  const owing = seed.time.find((entry) => !entry.billed)!.client;
  const openTime = (ledger: ReturnType<typeof studioLedger>, client = owing) => ledger.time.filter((entry) => entry.client === client && !entry.billed);

  it("chases every invoice past due by the days asked, and only those", () => {
    for (const over of ["1", "30", "90"]) {
      const proposal = applied(proposeStudio(TODAY, [], "chase-overdue", [], { over }, meta()));
      expect(proposal.ids).toEqual(seed.invoices.filter((invoice) => daysOverdue(invoice, TODAY) >= Number(over)).map((invoice) => invoice.id));
      const after = studioLedgerAt(TODAY, proposal.events);
      expect(proposal.ids.every((id) => find(after, id).reminder === "firm" && find(after, id).remindedOn === TODAY)).toBe(true);
      expect(undone(proposal.events)).toEqual(seed);
    }
  });

  it("chases only the ones named, leaving alone any not late enough", () => {
    const worst = seed.invoices.find((invoice) => daysOverdue(invoice, TODAY) >= 30)!;
    const proposal = applied(proposeStudio(TODAY, [], "chase-overdue", [worst.id, open.id], {}, meta()));
    expect(proposal.ids).toEqual([worst.id]);
    expect(Object.values(proposal.skipped)).toEqual([1]);
  });

  it("finds nothing once there is nothing left to find", () => {
    const log: RecordEvent[] = [];
    for (const invoice of seed.invoices.filter((row) => daysOverdue(row, TODAY) >= 90)) log.push(...applied(proposeStudio(TODAY, [...log], "record-payment", [invoice.id], {}, meta())).events);
    expect(log.length).toBeGreaterThan(0);
    expect(applied(proposeStudio(TODAY, log, "chase-overdue", [], { over: "90" }, meta())).ids).toEqual([]);
  });

  it("bills a client's time: one line a service, the time marked, the invoice sent, and one undo for all of it", () => {
    const entries = openTime(seed).filter((entry) => entry.project === openTime(seed)[0].project);
    const proposal = applied(proposeStudio(TODAY, [], "bill-time", [owing], { period: "all" }, meta()));
    expect(new Set(proposal.events.map((event) => (event.kind === "undo" ? null : event.group))).size).toBe(1);
    const after = studioLedgerAt(TODAY, proposal.events);
    const invoice = after.invoices.at(-1)!;
    expect(invoice).toMatchObject({ client: owing, state: "sent", issued: TODAY, total: studioTotal(invoice.lines) });
    expect(new Set(invoice.lines.map((line) => line.service)).size).toBe(invoice.lines.length);
    expect(invoice.lines.reduce((sum, line) => sum + Number(line.quantity), 0)).toBeCloseTo(entries.reduce((sum, entry) => sum + entry.minutes, 0) / 60, 1);
    expect(entries.every((entry) => after.time.find((row) => row.id === entry.id)!.billed)).toBe(true);
    expect(undone(proposal.events)).toEqual(seed);
    /* The same time is never billed twice. */
    expect(applied(proposeStudio(TODAY, proposal.events, "bill-time", [owing], { period: "all" }, meta())).ids).toEqual([]);
  });

  it("bills this week only unless told otherwise, and can leave a draft", () => {
    const proposal = applied(proposeStudio(TODAY, [], "bill-time", [owing], { next: "draft" }, meta()));
    const after = studioLedgerAt(TODAY, proposal.events);
    if (proposal.ids.length) expect(after.invoices.at(-1)!.state).toBe("draft");
    const marked = openTime(seed).filter((entry) => after.time.find((row) => row.id === entry.id)!.billed);
    expect(marked.every((entry) => entry.date >= mondayOf(TODAY))).toBe(true);
  });

  it("accepts an estimate and sends a deposit for half, and goes back whole, but not past a payment", () => {
    const estimate = seed.estimates.find((row) => row.state === "sent" && row.validUntil >= TODAY)!;
    const proposal = applied(proposeStudio(TODAY, [], "invoice-deposit", [estimate.id], {}, meta()));
    const after = studioLedgerAt(TODAY, proposal.events);
    const invoice = after.invoices.at(-1)!;
    expect(after.estimates.find((row) => row.id === estimate.id)!.state).toBe("accepted");
    expect(invoice).toMatchObject({ state: "sent", estimate: estimate.id });
    expect(Math.abs(Number(invoice.total) - Number(estimate.total) / 2)).toBeLessThanOrEqual(0.02);
    expect(undone(proposal.events)).toEqual(seed);
    const payment = applied(proposeStudio(TODAY, proposal.events, "record-payment", [invoice.id], { amount: "10.00" }, meta()));
    expect(undoStudioChange(TODAY, [...proposal.events, ...payment.events], proposal.events[0].id, meta()).ok).toBe(false);
  });

  it("is rebuilt whole from a browser's log, never taken as sent", () => {
    for (const [action, ids] of [["bill-time", [owing]], ["chase-overdue", []]] as const) {
      const { events } = applied(proposeStudio(TODAY, [], action, ids, action === "bill-time" ? { period: "all" } : {}, meta()));
      const forged = events.map((event) => (event.kind === "create" ? { ...event, values: { ...event.values, total: "1.00" } } : event));
      expect(studioLedgerAt(TODAY, sanitiseStudioEvents(forged, TODAY))).toEqual(studioLedgerAt(TODAY, [...events]));
    }
  });
});
