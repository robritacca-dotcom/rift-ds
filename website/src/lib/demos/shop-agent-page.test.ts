import { describe, expect, it } from "vitest";
import type { ChangeEvent, ChangeLogEntry } from "@/lib/order-actions";
import { remoteBatch } from "./shop/agent-page";

/* What an agent's toast announces: one batch per arriving state, net of undos within it. */
const change = (id: string, ids: string[], source: ChangeLogEntry["source"] = "mcp"): ChangeEvent => ({ kind: "change", id, action: "fulfil", ids, source, client: "Claude", at: 0 });
const entry = (id: string, count: number, undone = false, source: ChangeLogEntry["source"] = "mcp"): ChangeLogEntry => ({ id, action: "fulfil", count, source, client: "Claude", ...(undone ? { undone: true } : {}) });

describe("remoteBatch", () => {
  it("brings every new agent change at once, with the orders it touched", () => {
    const events = [change("a", ["ORD-0000001"]), change("b", ["ORD-0000002", "ORD-0000003"])];
    const batch = remoteBatch([], [entry("a", 1), entry("b", 2)], events);
    expect(batch.map((item) => [item.id, item.ids])).toEqual([["a", ["ORD-0000001"]], ["b", ["ORD-0000002", "ORD-0000003"]]]);
  });

  it("leaves out what was already announced, and the page's own changes", () => {
    const events = [change("a", ["ORD-0000001"]), change("p", ["ORD-0000002"], "bar")];
    expect(remoteBatch([entry("a", 1)], [entry("a", 1), entry("p", 1, false, "bar")], events)).toEqual([]);
  });

  it("cancels a change and its undo arriving together, and announces the undo of one already shown", () => {
    const events = [change("a", ["ORD-0000001"]), change("b", ["ORD-0000002"])];
    const log = [entry("a", 1), entry("a", 1, true), entry("b", 1), entry("b", 1, true)];
    const batch = remoteBatch([entry("a", 1)], log, events);
    expect(batch.map((item) => [item.id, Boolean(item.undone)])).toEqual([["a", true]]);
  });
});
