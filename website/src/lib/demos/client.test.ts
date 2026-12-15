import { describe, expect, it } from "vitest";
import type { ChangeEvent, ChangeLogEntry } from "@/lib/order-actions";
import type { ShowRequest } from "./store";
import { AGENT_ACTIVE_MS, agentOf, remoteBatch } from "./client";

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

describe("agentOf", () => {
  const entry = (source: "bar" | "chat" | "mcp", client?: string) => ({ action: "fulfil" as const, count: 1, source, ...(client ? { client } : {}) });

  it("names the agent from its latest change, and says nothing before it acts", () => {
    expect(agentOf({ log: [], show: null })).toMatchObject({ client: null, present: false, waiting: false, working: false, failed: false });
    /* An agent that joined without a name, its call long settled, is still there: the page shows its mark with a glyph. */
    expect(agentOf({ log: [], show: null, agent: { client: null, ago: AGENT_ACTIVE_MS * 6, failed: false } })).toMatchObject({ client: null, present: true, working: false });
    expect(agentOf({ log: [entry("mcp", "Cursor"), entry("bar"), entry("mcp", "Claude"), entry("chat")], show: null }).client).toBe("Claude");
  });

  it("falls back to the name on a view it asked for, and counts a waiting preview", () => {
    const show = { id: "s1", view: {} as ShowRequest["view"], client: "ChatGPT", at: 0 };
    expect(agentOf({ log: [entry("bar")], show, waiting: 1 })).toMatchObject({ client: "ChatGPT", waiting: true });
  });

  it("names the agent whose preview is waiting before any earlier change", () => {
    expect(agentOf({ log: [entry("mcp", "Claude")], show: null, waiting: 1, waitingClient: "Cursor" })).toMatchObject({ client: "Cursor", waiting: true });
  });

  it("shows the agent working while its calls come in, and stops once it goes quiet", () => {
    const working = agentOf({ log: [], show: null, agent: { client: "Claude", ago: 2_000, failed: false } });
    expect(working).toMatchObject({ client: "Claude", working: true, failed: false, settlesIn: AGENT_ACTIVE_MS - 2_000 });
    expect(agentOf({ log: [], show: null, agent: { client: "Claude", ago: AGENT_ACTIVE_MS, failed: false } })).toMatchObject({ client: "Claude", working: false, settlesIn: 0 });
  });

  it("shows a failed call as a failure, not as work", () => {
    expect(agentOf({ log: [], show: null, agent: { client: null, ago: 0, failed: true } })).toMatchObject({ working: false, failed: true });
  });
});
