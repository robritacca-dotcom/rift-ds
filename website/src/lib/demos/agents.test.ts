/**
 * The Rift demo under the app framework's permissions, through the tools an agent
 * calls: the person asked before each function, a sequence asking for each of its
 * functions once, a block that holds for a sequence too, Rift AI and the page held
 * to their own, and the activity every change leaves. Fernwork Studio's, with the
 * agents themselves, are in studio/permissions.test.ts. All of it fictional.
 */

import { RIFT_ACTION_IDS } from "@/lib/order-actions";
import { describe, expect, it } from "vitest";
import { ledgerRows } from "@/data/order-ledger";
import { agentOn, carryPermissions, demoServerFor, personOf } from "./agents";
import { answerAsk } from "./approvals";
import { demoLog } from "./log";
import { demoApply, demoPreview, demoStart, demoUndo } from "./mcp";
import { pageChange } from "./rift";
import { readStore } from "./store";
import { allowEverything, setPermission } from "./studio/testing";

type Result = { content: { text: string }[]; isError?: boolean };
const read = (result: Result) => JSON.parse(result.content[0].text);
const agent_name = "Claude";
const openStore = async () => read(await demoStart({ demo: "rift", agent_name })).store as string;
const placed = ledgerRows().filter((row) => row.values.status === "Placed" && row.values.payment === "Paid").slice(0, 4).map((row) => row.id);
const asking = async (store: string) => Object.values((await readStore(store)).asks ?? {}).filter((ask) => !ask.answer);
/* The visit's own lines, above the seeded year (rift-history.ts). */
const linesOf = async (store: string) => (await demoServerFor(store).log(personOf(store))).filter((line) => !line.id.startsWith("history-"));

describe("the Rift demo asks before an agent uses a function", () => {
  it("holds a change until the person answers, and keeps an always for that agent alone", async () => {
    const store = await openStore();
    const { plan_id } = read(await demoPreview({ store, action: "cancel", order_ids: placed, agent_name }));
    expect(read(await demoApply({ store, plan_id, agent_name }))).toMatchObject({ applied: false, needs_approval: true });
    expect((await readStore(store)).events).toEqual([]);
    await answerAsk(store, (await asking(store))[0].id, "always");
    expect(read(await demoApply({ store, plan_id, agent_name })).applied).toBe(true);
    const { permissions } = await demoServerFor(store).state(personOf(store));
    const { id } = await agentOn(store, agent_name);
    expect(permissions[id].find((row) => row.id === "cancel")?.permission).toBe("always");
    expect(permissions.assistant.find((row) => row.id === "cancel")?.permission).toBe("ask");
  });

  it("asks for each function of a sequence once, then makes it whole, as one line in the log", async () => {
    const store = await openStore();
    const steps = [{ action: "refund", order_ids: placed.slice(0, 2) }, { action: "fulfil", order_ids: placed.slice(2) }] as never;
    const { plan_id } = read(await demoPreview({ store, steps, agent_name }));
    for (const action of ["refund", "fulfil"]) {
      expect(read(await demoApply({ store, plan_id, agent_name })).needs_approval).toBe(true);
      const [ask] = await asking(store);
      expect(ask.action).toBe(action);
      await answerAsk(store, ask.id, "once");
    }
    expect(read(await demoApply({ store, plan_id, agent_name })).applied).toBe(true);
    const lines = await linesOf(store);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({ source: "agent", client: agent_name, permission: "once", undoable: true });
    expect(lines[0].title).toMatch(/^Refunded \$[\d,]+ across 2 .*orders, then shipped 2 .*orders, worth \$[\d,]+$/);
  });

  it("a block holds for a sequence, a plan already previewed and an undo", async () => {
    const store = await openStore();
    await allowEverything(store, agent_name);
    const made = read(await demoPreview({ store, action: "cancel", order_ids: placed.slice(0, 1), agent_name }));
    await demoApply({ store, plan_id: made.plan_id, agent_name });
    const { plan_id } = read(await demoPreview({ store, action: "cancel", order_ids: placed.slice(1, 2), agent_name }));
    await setPermission(store, agent_name, "cancel", "blocked");
    for (const call of [demoApply({ store, plan_id, agent_name }, true), demoUndo({ store, agent_name }), demoPreview({ store, steps: [{ action: "fulfil", order_ids: placed }, { action: "cancel", order_ids: placed }], agent_name } as never)])
      expect(read(await call).error).toMatch(/blocked/);
    expect((await readStore(store)).events).toHaveLength(1);
  });

  it("holds Rift AI to its own permissions and never the person, and an undo on the page is a line of its own", async () => {
    const store = await openStore();
    const change = (id: string, source: string, once?: boolean) => pageChange(store, { id, action: "cancel", ids: placed.slice(0, 1), source, once });
    await expect(change("page-change-0001", "chat")).rejects.toThrow(/needs the person's permission/);
    await setPermission(store, "assistant", "cancel", "blocked");
    await expect(change("page-change-0002", "chat")).rejects.toThrow(/blocked/);
    await change("page-change-0003", "bar");
    const server = demoServerFor(store);
    const undo = await server.undo(personOf(store), "page-change-0003");
    expect(undo).toMatchObject({ undoes: "page-change-0003", undoable: false, source: "page" });
    await change("page-change-0004", "chat", true);
    const lines = await linesOf(store);
    expect(lines.map((line) => [line.source, line.permission, Boolean(line.undone), Boolean(line.undoes)])).toEqual([
      ["assistant", "once", false, false],
      ["page", undefined, false, true],
      ["page", undefined, true, false],
    ]);
    expect(demoLog("rift", [])).toEqual([]);
  });

  it("carries what the person had let Rift AI do into a store as it opens, known actions only", async () => {
    const store = await openStore();
    await carryPermissions(store, { always: ["fulfil", "everything"], blocked: ["refund", 4] });
    const { permissions } = await demoServerFor(store).state(personOf(store));
    const set = permissions.assistant.map((row) => [row.id, row.permission]);
    expect(set.slice(0, 3)).toEqual([["fulfil", "always"], ["cancel", "ask"], ["refund", "blocked"]]);
    expect(set).toHaveLength(RIFT_ACTION_IDS.length);
    expect(set.slice(3).every(([, permission]) => permission === "ask")).toBe(true);
  });
});
