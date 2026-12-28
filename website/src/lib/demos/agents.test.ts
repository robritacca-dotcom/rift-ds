/**
 * The Rift demo under the app framework's permissions, through the tools an agent
 * calls: a change on Ask first held for the person, a sequence asking for each of
 * its actions on Ask first once, a block that holds for a sequence too, Rift AI and the page held
 * to their own, and the activity every change leaves. And each agent's
 * own standing: disconnected, removed, or started over. All of it fictional.
 */

import { RIFT_ACTION_IDS, RIFT_ACTIONS } from "@/lib/order-actions";
import { describe, expect, it } from "vitest";
import { ledgerRows } from "@/data/order-ledger";
import { agentOn, assistantSettings, carryPermissions, demoServerFor, personOf, resetPermissions, welcomeAgents } from "./agents";
import { answerAsk } from "./approvals";
import { approvalKey } from "./engine/permissions";
import { demoLog } from "./log";
import { demoApply, demoAsksInClient, demoDeclined, demoMakesAtOnce, demoOverview, demoPreview, demoQuery, startOnStore, demoUndo } from "./mcp";
import { pageChange } from "./rift";
import { keepAsks, PLAN_TTL_MS, readStore } from "./store";
import { allowEverything, setPermission } from "./testing";

type Result = { content: { text: string }[]; isError?: boolean };
const read = (result: Result) => JSON.parse(result.content[0].text);
const agent_name = "Claude";
const openStore = async () => read(await startOnStore({ demo: "rift", agent_name })).store as string;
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

  it("asks once for a whole sequence, then makes it whole, as one line in the log", async () => {
    const store = await openStore();
    await setPermission(store, agent_name, "fulfil", "ask");
    const steps = [{ action: "refund", order_ids: placed.slice(0, 2) }, { action: "fulfil", order_ids: placed.slice(2) }] as never;
    const { plan_id } = read(await demoPreview({ store, steps, agent_name }));
    expect(read(await demoApply({ store, plan_id, agent_name })).needs_approval).toBe(true);
    const asks = await asking(store);
    expect(asks).toHaveLength(1);
    expect(asks[0].actions).toEqual(["refund", "fulfil"]);
    await answerAsk(store, asks[0].id, "once");
    expect(read(await demoApply({ store, plan_id, agent_name })).applied).toBe(true);
    const lines = await linesOf(store);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({ source: "agent", client: agent_name, permission: "once", undoable: true });
    expect(lines[0].title).toMatch(/^Refunded \$[\d,]+ across 2 .*orders, then shipped 2 .*orders, worth \$[\d,]+$/);
  });

  it("always, on a sequence, is kept for each action it asked about and no other", async () => {
    const store = await openStore();
    const steps = [{ action: "refund", order_ids: placed.slice(0, 1) }, { action: "cancel", order_ids: placed.slice(1, 2) }, { action: "fulfil", order_ids: placed.slice(2) }] as never;
    const { plan_id } = read(await demoPreview({ store, steps, agent_name }));
    expect(read(await demoApply({ store, plan_id, agent_name })).needs_approval).toBe(true);
    const [ask] = await asking(store);
    /* Mark fulfilled starts on Always allow, so it is not among what is asked. */
    expect(ask.actions).toEqual(["refund", "cancel"]);
    await answerAsk(store, ask.id, "always");
    expect(read(await demoApply({ store, plan_id, agent_name })).applied).toBe(true);
    const next = read(await demoPreview({ store, action: "cancel", order_ids: placed.slice(0, 1), agent_name }));
    expect(read(await demoApply({ store, plan_id: next.plan_id, agent_name })).applied).toBe(true);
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
    await expect(change("page-change-0002", "chat", true)).rejects.toThrow(/blocked/);
    await change("page-change-0003", "bar");
    const server = demoServerFor(store);
    const undo = await server.undo(personOf(store), "page-change-0003");
    expect(undo).toMatchObject({ undoes: "page-change-0003", undoable: false, source: "page" });
    await setPermission(store, "assistant", "cancel", "ask");
    await change("page-change-0004", "chat", true);
    const lines = await linesOf(store);
    expect(lines.map((line) => [line.source, line.permission, Boolean(line.undone), Boolean(line.undoes)])).toEqual([
      ["assistant", "once", false, false],
      ["page", undefined, false, true],
      ["page", undefined, true, false],
    ]);
    expect(demoLog("rift", [])).toEqual([]);
  });

  it("tells an agent which changes are made with no asking, and a sequence waits for any that is not", async () => {
    const store = await openStore();
    const report = { store, action: "add-report", record_ids: ["New report"], params: { measure: "net-sales", group: "region", name: "North pack" }, agent_name } as never;
    await setPermission(store, agent_name, "add-report", "ask");
    const asked = read(await demoPreview(report));
    expect(asked.next).toMatch(/shows them the change to confirm/);
    expect(await demoMakesAtOnce({ store, plan_id: asked.plan_id, agent_name })).toBe(false);
    expect(read(await demoApply({ store, plan_id: asked.plan_id, agent_name })).needs_approval).toBe(true);
    await setPermission(store, agent_name, "add-report", "always");
    await setPermission(store, agent_name, "cancel", "always");
    const free = read(await demoPreview(report));
    expect(free.next).toMatch(/do not ask them/);
    expect(await demoMakesAtOnce({ store, plan_id: free.plan_id, agent_name })).toBe(true);
    const both = read(await demoPreview({ store, steps: [{ action: "refund", order_ids: placed.slice(0, 1) }, { action: "cancel", order_ids: placed.slice(1) }], agent_name } as never));
    expect(both.next).toMatch(/shows them the change to confirm/);
    expect(await demoMakesAtOnce({ store, plan_id: both.plan_id, agent_name })).toBe(false);
    expect(read(await demoApply({ store, plan_id: free.plan_id, agent_name })).applied).toBe(true);
  });

  it("carries what the person had let Rift AI do into a store as it opens, known actions only", async () => {
    const store = await openStore();
    await carryPermissions(store, { always: ["fulfil", "everything"], blocked: ["refund", 4] });
    const { permissions } = await demoServerFor(store).state(personOf(store));
    const set = permissions.assistant.map((row) => [row.id, row.permission]);
    expect(set.slice(0, 3)).toEqual([["fulfil", "always"], ["cancel", "blocked"], ["refund", "blocked"]]);
    expect(set).toHaveLength(RIFT_ACTION_IDS.length);
    for (const [id, permission] of set.slice(3)) expect(permission, id).toBe(RIFT_ACTIONS[id as (typeof RIFT_ACTION_IDS)[number]].impact === "high" ? "ask" : "always");
  });
});

describe("a request an agent's own client could answer", () => {
  const held = async (action: string) => {
    const store = await openStore();
    const { plan_id } = read(await demoPreview({ store, action, order_ids: placed.slice(0, 1), agent_name }));
    return { store, plan_id, agent_name };
  };

  it("is on the page too, and the client's yes makes it and clears it", async () => {
    const input = await held("cancel");
    expect(await demoAsksInClient(input)).toBe(true);
    expect(await asking(input.store)).toHaveLength(1);
    expect(read(await demoApply(input, true)).applied).toBe(true);
    expect((await readStore(input.store)).asks).toEqual({});
  });

  it("answered on the page is not asked again, and a no there stands", async () => {
    const input = await held("cancel");
    await demoAsksInClient(input);
    await answerAsk(input.store, (await asking(input.store))[0].id, "no");
    expect(await demoAsksInClient(input)).toBe(false);
    expect(read(await demoApply(input, true))).toMatchObject({ applied: false, declined: true });
  });

  it("turned down in the client is kept as turned down", async () => {
    const input = await held("cancel");
    await demoAsksInClient(input);
    await demoDeclined(input);
    const [ask] = Object.values((await readStore(input.store)).asks!);
    expect(ask).toMatchObject({ ended: { how: "declined" }, held: { action: "cancel", ids: placed.slice(0, 1) } });
  });

  it("is the page's alone for an action its app approves only there", async () => {
    const input = await held("refund");
    expect(RIFT_ACTIONS.refund.approveIn).toBe("app");
    expect(await demoAsksInClient(input)).toBe(false);
    expect(read(await demoApply(input, true))).toMatchObject({ applied: false, needs_approval: true });
    await answerAsk(input.store, (await asking(input.store))[0].id, "once");
    expect(read(await demoApply(input, true)).applied).toBe(true);
  });

  it("left unanswered expires, with what it would have done", async () => {
    const input = await held("refund");
    await demoApply(input);
    const record = structuredClone(await readStore(input.store));
    for (const one of [...Object.values(record.plans), ...Object.values(record.asks!)]) one.at -= PLAN_TTL_MS;
    expect(Object.values(keepAsks(record))).toMatchObject([{ ended: { how: "expired" }, held: { action: "refund", ids: placed.slice(0, 1) } }]);
  });
});

describe("each agent has permissions of its own", () => {
  const always = async (store: string, client?: string) => (await agentOn(store, client)).settings.agent.always;

  it("an always given to one is nobody else's: not Rift AI's, not a second agent's", async () => {
    const store = await openStore();
    await setPermission(store, "Claude", "cancel", "always");
    expect(await always(store, "Claude")).toEqual([approvalKey.act("cancel")]);
    expect(await always(store, "ChatGPT")).toEqual([]);
    expect((await assistantSettings(store)).assistant.always ?? []).toEqual([]);
  });

  /* demo_overview works its figures out from every order, so the tests that call it get longer on a busy runner. */
  it("a disconnected agent can do nothing, reads included, until the person reconnects it, and then starts afresh", async () => {
    const store = await openStore();
    const server = demoServerFor(store);
    const claude = await agentOn(store, "Claude");
    await setPermission(store, "Claude", "cancel", "always");
    const { plan_id } = read(await demoPreview({ store, action: "cancel", order_ids: placed, agent_name }));
    await server.disconnect(personOf(store), claude.id);
    for (const call of [demoOverview({ store, agent_name }), demoQuery({ store, agent_name }), demoApply({ store, plan_id, agent_name }), demoUndo({ store, agent_name }), startOnStore({ code: store, agent_name })]) expect(read(await call).error).toMatch(/disconnected you/);
    expect((await readStore(store)).events).toEqual([]);
    expect((await demoOverview({ store, agent_name: "ChatGPT" })).isError ?? false).toBe(false);
    await server.connect(personOf(store), "Claude", { agent: claude.id });
    expect((await demoOverview({ store, agent_name })).isError ?? false).toBe(false);
    expect(await always(store, "Claude")).toEqual([]);
  }, 30_000);

  it("a removed agent stays out until the person connects an agent again", async () => {
    const store = await openStore();
    const server = demoServerFor(store);
    await server.remove(personOf(store), (await agentOn(store, "Claude")).id);
    expect((await server.state(personOf(store))).agents.map((agent) => agent.name)).not.toContain("Claude");
    expect(read(await demoOverview({ store, agent_name })).error).toMatch(/removed you/);
    await welcomeAgents(store);
    expect((await demoOverview({ store, agent_name })).isError ?? false).toBe(false);
  }, 30_000);

  it("starting over puts every permission back to where it starts and keeps the agents", async () => {
    const store = await openStore();
    await setPermission(store, "assistant", "fulfil", "blocked");
    await setPermission(store, "Claude", "cancel", "always");
    await resetPermissions(store);
    const { permissions, agents } = await demoServerFor(store).state(personOf(store));
    expect(Object.values(permissions).flat().every((row) => !row.changed)).toBe(true);
    expect(agents.find((agent) => agent.name === "Claude")?.status).toBe("connected");
  });
});
