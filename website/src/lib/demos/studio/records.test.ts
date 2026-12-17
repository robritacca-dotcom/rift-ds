/**
 * Fernwork Studio's actions through the records engine: one dry run for every
 * caller, a payment that moves its invoice's balance and status, an undo that
 * puts things back, and a log from a browser rebuilt rather than trusted. All
 * of it fictional, over the seeded ledger.
 */

import { describe, expect, it } from "vitest";
import { compareDecimal, subtractDecimal } from "rift-ds/format";
import { addDays, invoiceStatus, studioLedger } from "@/data/studio-ledger";
import type { RecordEvent } from "@/lib/demos/engine/records";
import { proposeStudio, sanitiseStudioEvents, studioLedgerAt, studioLog } from "./records";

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
