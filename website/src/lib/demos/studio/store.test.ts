/**
 * Fernwork Studio over a demo store, as an agent and the page use it: a page
 * change planned again on the server, an agent's preview held and applied only
 * as previewed, the same refusal every surface gives, and an undo of the
 * latest change whoever made it. Runs on the in-process store (no Redis).
 * All of it fictional.
 */

import { describe, expect, it } from "vitest";
import { compareDecimal } from "rift-ds/format";
import { studioLedger, utcToday } from "@/data/studio-ledger";
import type { RecordEvent } from "@/lib/demos/engine/records";
import { createStore, readStore } from "../store";
import { studioLedgerAt } from "./records";
import { allowEverything } from "./testing";
import { applyStudio, previewStudio, studioPageChange, studioPageUndo, studioStoreLog, undoStudio } from "./store";

const today = utcToday();
const seed = studioLedger(today);
const open = seed.invoices.find((invoice) => invoice.state === "sent" && compareDecimal(invoice.balance, "100") > 0)!;
const draft = seed.invoices.find((invoice) => invoice.state === "draft")!;
const ledgerOf = async (code: string) => studioLedgerAt(today, (await readStore(code)).events as RecordEvent[]);
const invoiceIn = async (code: string, id: string) => (await ledgerOf(code)).invoices.find((invoice) => invoice.id === id)!;

describe("an agent over a studio store", () => {
  it("previews, applies only as previewed, and undoes", async () => {
    const { code } = await createStore("studio", "FERN");
    await allowEverything(code);
    await expect(previewStudio(code, "record-payment", { record_ids: [open.id], params: { amount: "999999.00" } }, "Claude")).rejects.toThrow(`Amount must be at most ${open.balance}.`);
    const preview = (await previewStudio(code, "record-payment", { record_ids: [open.id], params: { amount: "10.00", method: "card" } }, "Claude")) as { plan_id: string };
    expect((await readStore(code)).events).toHaveLength(0);
    const applied = (await applyStudio(code, preview.plan_id, "Claude")) as { applied: boolean };
    expect(applied.applied).toBe(true);
    expect((await invoiceIn(code, open.id)).paid).not.toBe(open.paid);
    await expect(applyStudio(code, preview.plan_id, "Claude")).rejects.toThrow("expired or was already applied");
    const undone = (await undoStudio(code, "Claude")) as { undone: boolean; made_by: string };
    expect(undone).toMatchObject({ undone: true, made_by: "Claude" });
    expect(await invoiceIn(code, open.id)).toEqual(open);
  });

  it("refuses an apply when the invoices moved since the preview", async () => {
    const { code } = await createStore("studio", "FERN");
    await allowEverything(code);
    const preview = (await previewStudio(code, "send", { record_ids: [draft.id] }, "Claude")) as { plan_id: string };
    await studioPageChange(code, { id: "page-change-0001", action: "send", ids: [draft.id], params: {}, source: "bar" });
    await expect(applyStudio(code, preview.plan_id, "Claude")).rejects.toThrow("changed since the preview");
  });
});

describe("the page over a studio store", () => {
  it("is planned again on the server, and its undo is logged", async () => {
    const { code } = await createStore("studio", "FERN");
    await studioPageChange(code, { id: "page-change-0002", action: "remind", ids: [open.id, draft.id], params: { template: "final" }, source: "bar" });
    const [event] = (await readStore(code)).events as RecordEvent[];
    expect(event).toMatchObject({ kind: "change", ids: [open.id], params: { template: "final" } });
    await studioPageUndo(code, { id: "page-change-0002", source: "bar" });
    expect(studioStoreLog(await readStore(code)).map((entry) => Boolean(entry.undone))).toEqual([false, true]);
  });
});
