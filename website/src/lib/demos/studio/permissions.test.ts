/**
 * Permissions, through the tools an agent calls and the store its page writes
 * to: every feature at every level, what is blocked leaving no trace anywhere,
 * the person asked before a function of consequence, and only their own answer
 * letting it through; and the activity log, which no change can skip. All of it
 * fictional.
 */

import { describe, expect, it } from "vitest";
import { demoById } from "@/data/demos";
import { studioLedger, utcToday } from "@/data/studio-ledger";
import { UNNAMED_AGENT, agentOn, assistantSettings, demoServerFor, personOf, resetPermissions, welcomeAgents } from "../agents";
import { accessOf, defaultSettings, sanitiseSettings } from "../access";
import { answerAsk } from "../approvals";
import { ACCESS_LEVELS, allows, approvalKey, choose, narrow, standingApproval, type AccessLevel, type AppAccess } from "../engine/permissions";
import type { RecordEvent } from "../engine/records";
import { demoApply, demoOverview, demoPreview, demoQuery, demoShow, demoStart, demoUndo } from "../mcp";
import { readStore } from "../store";
import { ledgerFor } from "./access";
import { STUDIO_ACTIONS, STUDIO_ACTION_IDS, type StudioActionId } from "./actions";
import { studioLedgerAt } from "./records";
import { studioPageChange, studioPageUndo } from "./store";
import { STUDIO_TABLES, STUDIO_TABLE_IDS, activityIn } from "./tables";
import { allowEverything, limitTo, setPermission, viewAs } from "./testing";

type Result = { content: { text: string }[]; isError?: boolean };
const read = (result: Result) => ({ error: Boolean(result.isError), body: JSON.parse(result.content[0].text) });
const STUDIO = demoById("studio")!;
const today = utcToday();
const seed = studioLedger(today);
const open = seed.invoices.find((invoice) => invoice.state === "sent" && Number(invoice.paid) === 0)!;
const all = (level: AccessLevel): AppAccess => Object.fromEntries(STUDIO.features.map((feature) => [feature.id, level]));
const openStore = async () => read(await demoStart({ demo: "studio" })).body.store as string;
const tableOf = (feature: string) => (feature === "time" ? "timesheet" : feature);

describe("each agent has permissions of its own", () => {
  const standing = async (store: string, client?: string) => (await agentOn(store, client)).settings.agent;

  it("an always given to one is nobody else's: not Rift AI's, not a second agent's", async () => {
    const store = await openStore();
    const { plan_id } = read(await demoPreview({ store, action: "void", record_ids: [open.id], params: { reason: "duplicate" }, agent_name: "Claude" })).body;
    await demoApply({ store, plan_id, agent_name: "Claude" });
    const ask = Object.values((await readStore(store)).asks ?? {})[0];
    await answerAsk(store, ask.id, "always");
    expect((await standing(store, "Claude")).always).toEqual([approvalKey.act("void")]);
    expect((await standing(store, "ChatGPT")).always).toEqual([]);
    expect((await assistantSettings(store)).assistant.always).toEqual([]);
    expect((await demoServerFor(store).state(personOf(store))).agents.map((agent) => agent.name)).toContain("Claude");
  });

  it("a disconnected agent can do nothing, reads included, until the person reconnects it, and then starts afresh", async () => {
    const store = await openStore();
    const server = demoServerFor(store);
    const claude = await agentOn(store, "Claude");
    await setPermission(store, "Claude", "void", "always");
    const { plan_id } = read(await demoPreview({ store, action: "void", record_ids: [open.id], agent_name: "Claude" })).body;
    await server.disconnect(personOf(store), claude.id);
    for (const call of [demoOverview({ store, agent_name: "Claude" }), demoQuery({ store, agent_name: "Claude" }), demoApply({ store, plan_id, agent_name: "Claude" }), demoUndo({ store, agent_name: "Claude" }), demoStart({ code: store, agent_name: "Claude" })])
      expect(read(await call).body.error).toMatch(/disconnected you/);
    expect((await readStore(store)).events).toEqual([]);
    expect(read(await demoOverview({ store, agent_name: "ChatGPT" })).error).toBe(false);
    await server.connect(personOf(store), "Claude", { agent: claude.id });
    expect(read(await demoOverview({ store, agent_name: "Claude" })).error).toBe(false);
    expect((await standing(store, "Claude")).always).toEqual([]);
  });

  it("a removed agent stays out until the person connects an agent again", async () => {
    const store = await openStore();
    const server = demoServerFor(store);
    await server.remove(personOf(store), (await agentOn(store, "Claude")).id);
    expect((await server.state(personOf(store))).agents.map((agent) => agent.name)).not.toContain("Claude");
    expect(read(await demoOverview({ store, agent_name: "Claude" })).body.error).toMatch(/removed you/);
    await welcomeAgents(store);
    expect(read(await demoOverview({ store, agent_name: "Claude" })).error).toBe(false);
  });

  it("starting over puts every permission back to where it starts and keeps the agents", async () => {
    const store = await openStore();
    await setPermission(store, "assistant", "send", "always");
    await setPermission(store, "Claude", "void", "blocked");
    await resetPermissions(store);
    const { permissions, agents } = await demoServerFor(store).state(personOf(store));
    expect(Object.values(permissions).flat().every((row) => !row.changed)).toBe(true);
    expect(agents.find((agent) => agent.name === "Claude")?.status).toBe("connected");
  });
});

describe("what an agent may do, feature by feature", () => {
  const cases = STUDIO.features.flatMap((feature) => ACCESS_LEVELS.map((level) => [feature.id, level] as const));
  it.each(cases)("%s at %s: its table, its page, its actions and every column worked out from it", async (feature, level) => {
    const store = await openStore();
    await allowEverything(store);
    const access = { ...all("write"), [feature]: level };
    await limitTo(store, access);
    const overview = read(await demoOverview({ store })).body;
    const readable = level !== "blocked";
    expect(tableOf(feature) in overview.tables).toBe(readable);
    expect(overview.pages.some((page: { id: string }) => page.id === tableOf(feature))).toBe(readable);
    expect(read(await demoQuery({ store, table: tableOf(feature), list_orders: true })).error).toBe(!readable);
    expect(read(await demoShow({ store, table: tableOf(feature), search: "a" })).error).toBe(!readable);
    expect(overview.actions.map((action: { id: string }) => action.id)).toEqual(STUDIO_ACTION_IDS.filter((id) => allows(access, STUDIO_ACTIONS[id].needs)));
    for (const id of STUDIO_ACTION_IDS.filter((action) => !allows(access, STUDIO_ACTIONS[action].needs))) {
      const refused = read(await demoPreview({ store, action: id, record_ids: ["INV-0001"] })).body.error;
      expect(refused).toMatch(readable ? /Read only access/ : /No access/);
    }
    for (const id of STUDIO_TABLE_IDS) {
      const spec = STUDIO_TABLES[id] as { columnFeatures?: Record<string, string> };
      if (!(id in overview.tables)) continue;
      const shown = overview.tables[id].columns.map((column: { key: string }) => column.key);
      for (const [column, owner] of Object.entries(spec.columnFeatures ?? {})) if (owner === feature) expect(shown.includes(column)).toBe(readable);
    }
  });

  it("leaves no trace of a blocked feature in anything an agent can read", async () => {
    const store = await openStore();
    await allowEverything(store);
    await studioPageChange(store, { id: "page-change-0020", action: "create-invoice", ids: ["CL-01"], params: { lines: [{ service: "design", quantity: "2" }] }, source: "bar" });
    await limitTo(store, { ...all("write"), clients: "blocked" });
    const said = [await demoOverview({ store }), ...(await Promise.all(STUDIO_TABLE_IDS.map((table) => demoQuery({ store, table, list_orders: true, limit: 25 })))), ...(await Promise.all(STUDIO_TABLE_IDS.map((table) => demoQuery({ store, table, search: "Harbour", list_orders: true }))))].map((result) => JSON.stringify(result)).join(" ");
    for (const client of seed.clients) for (const name of [client.name, client.contact, client.email]) expect(said).not.toContain(name);
  });

  it("never has more than the person it acts for", async () => {
    const store = await openStore();
    await viewAs(store, "designer");
    await limitTo(store, all("write"));
    expect(read(await demoOverview({ store })).body.your_access).toEqual(STUDIO.roles.find((role) => role.id === "designer")!.access);
    expect(narrow({ a: "read" }, { a: "write" })).toEqual({ a: "read" });
  });

  it("cannot ask Rift AI for what it may not see itself", async () => {
    const store = await openStore();
    await limitTo(store, { ...all("write"), payments: "blocked" });
    expect(read(await demoShow({ store, controls: [{ control: "chat.message", value: "What were we paid?" }] })).body.error).toMatch(/can see more/);
  });
});

describe("the person is asked before a function of consequence", () => {
  const voiding = async (store: string) => read(await demoPreview({ store, action: "void", record_ids: [open.id] })).body.plan_id as string;
  const askOf = async (store: string) => Object.values((await readStore(store)).asks ?? {}).find((ask) => !ask.answer)!;

  it("holds the change until they answer, and an agent calling again is not an answer", async () => {
    const store = await openStore();
    const plan_id = await voiding(store);
    for (let call = 0; call < 3; call += 1) expect(read(await demoApply({ store, plan_id })).body).toMatchObject({ applied: false, needs_approval: true });
    expect((await readStore(store)).events).toEqual([]);
    expect(Object.keys((await readStore(store)).asks!)).toHaveLength(1);
  });

  it("allow once makes that change alone", async () => {
    const store = await openStore();
    const plan_id = await voiding(store);
    await demoApply({ store, plan_id });
    await answerAsk(store, (await askOf(store)).id, "once");
    expect(read(await demoApply({ store, plan_id })).body.applied).toBe(true);
    await demoUndo({ store });
    expect(read(await demoApply({ store, plan_id: await voiding(store) })).body.needs_approval).toBe(true);
    expect((await agentOn(store, undefined)).settings.agent.always).toEqual([]);
  });

  it("always allow is kept for that function, and each change is still previewed", async () => {
    const store = await openStore();
    const plan_id = await voiding(store);
    await demoApply({ store, plan_id });
    await answerAsk(store, (await askOf(store)).id, "always");
    expect(read(await demoApply({ store, plan_id })).body.applied).toBe(true);
    expect((await agentOn(store, undefined)).settings.agent.always).toEqual([approvalKey.act("void")]);
    await demoUndo({ store });
    expect(read(await demoApply({ store, plan_id: await voiding(store) })).body.applied).toBe(true);
    /* Another function is another question. */
    const remind = read(await demoPreview({ store, action: "chase-overdue" })).body.plan_id;
    expect(read(await demoApply({ store, plan_id: remind })).body.needs_approval).toBe(true);
  });

  it("no changes nothing and spends the plan", async () => {
    const store = await openStore();
    const plan_id = await voiding(store);
    await demoApply({ store, plan_id });
    await answerAsk(store, (await askOf(store)).id, "no");
    expect(read(await demoApply({ store, plan_id })).body).toMatchObject({ applied: false, declined: true });
    expect(read(await demoApply({ store, plan_id })).error).toBe(true);
    expect((await readStore(store)).events).toEqual([]);
  });

  it("a confirm the server saw in the agent's own app is an answer", async () => {
    const store = await openStore();
    expect(read(await demoApply({ store, plan_id: await voiding(store) }, true)).body.applied).toBe(true);
  });

  it.each(STUDIO_ACTION_IDS)("%s asks first only when it can do real harm, until the person says always", (id) => {
    const settings = defaultSettings(STUDIO);
    expect(standingApproval(settings.assistant, STUDIO_ACTIONS[id])).toBe(STUDIO_ACTIONS[id].impact === "high" ? null : "always");
    expect(standingApproval(choose(settings.assistant, approvalKey.act(id), "ask"), STUDIO_ACTIONS[id])).toBeNull();
    expect(standingApproval(choose(settings.assistant, approvalKey.act(id), "always"), STUDIO_ACTIONS[id])).toBe("always");
  });

  it("a small edit is made without asking, until the person sets it to Ask first", async () => {
    const store = await openStore();
    const buy = async () => (await demoPreview({ store, action: "add-expense", params: { vendor: "Monitor", amount: "10.00" }, agent_name: "Claude" }));
    expect(read(await demoApply({ store, plan_id: read(await buy()).body.plan_id, agent_name: "Claude" })).body.applied).toBe(true);
    await setPermission(store, "Claude", "add-expense", "ask");
    expect(read(await demoApply({ store, plan_id: read(await buy()).body.plan_id, agent_name: "Claude" })).body.needs_approval).toBe(true);
  });

  it("a feature marked sensitive is asked about once for one read, or always", async () => {
    const payments = STUDIO.features.find((feature) => feature.id === "payments")!;
    payments.sensitive = true;
    try {
    const store = await openStore();
    const look = async () => read(await demoQuery({ store, table: "payments", list_orders: true, limit: 1 })).body;
    expect(await look()).toMatchObject({ needs_approval: true });
    await answerAsk(store, (await askOf(store)).id, "once");
    expect((await look()).rows).toHaveLength(1);
    expect((await look()).needs_approval).toBe(true);
    await answerAsk(store, (await askOf(store)).id, "always");
    expect((await look()).rows).toHaveLength(1);
    expect((await look()).rows).toHaveLength(1);
    expect(read(await demoQuery({ store, table: "invoices", list_orders: true, limit: 1 })).body.rows).toHaveLength(1);
    } finally {
      delete payments.sensitive;
    }
  });

  it("a permission taken back, or access lowered, stops a plan already previewed", async () => {
    const store = await openStore();
    await allowEverything(store);
    const plan_id = await voiding(store);
    await limitTo(store, { ...all("write"), invoices: "read" });
    expect(read(await demoApply({ store, plan_id })).body.error).toMatch(/Read only access to invoices/);
  });
});

describe("the person, and Rift AI for them", () => {
  it("a page's change is held to the person's own access, and Rift AI's to its own", async () => {
    const store = await openStore();
    const change = (source: string, id: string) => studioPageChange(store, { id, action: "remind", ids: [open.id], params: {}, source });
    await viewAs(store, "designer");
    await expect(change("bar", "page-change-0030")).rejects.toThrow(/No access to invoices/);
    await viewAs(store, "owner");
    await limitTo(store, { ...all("write"), invoices: "read" }, "assistant");
    await expect(change("chat", "page-change-0031")).rejects.toThrow(/Read only access/);
    await change("bar", "page-change-0032");
    await viewAs(store, "designer");
    await expect(studioPageUndo(store, { id: "page-change-0032", source: "bar" })).rejects.toThrow(/No access/);
  });

  it("a change from a card says how its function was let through", async () => {
    const store = await openStore();
    const change = (id: string) => studioPageChange(store, { id, action: "remind", ids: [open.id], params: {}, source: "chat" });
    await change("page-change-0033");
    await studioPageUndo(store, { id: "page-change-0033", source: "bar" });
    await setPermission(store, "assistant", "remind", "always");
    await change("page-change-0034");
    const { events } = await readStore(store);
    expect(events.find((event) => event.id === "page-change-0033")).toMatchObject({ approved: "once", user: "owner" });
    expect(events.find((event) => event.id === "page-change-0034")).toMatchObject({ approved: "always", user: "owner" });
  });

  it("settings sent by a page are rebuilt from closed lists", () => {
    const sent = { role: "admin", assistant: { always: ["act:void", "act:everything", "read:payments", "read:clients", "act:send"], block: ["act:remind", "act:nothing", "read:payments"], limit: { invoices: "owner", clients: "read" } }, agent: "all" };
    const made = sanitiseSettings(STUDIO, STUDIO_ACTION_IDS, sent);
    expect(made.role).toBe("owner");
    expect(made.assistant.always).toEqual(["act:void", "act:send"]);
    expect(made.assistant.block).toEqual(["act:remind"]);
    expect(made.assistant.limit).toEqual({ ...all("blocked"), clients: "read" });
    expect(made.agent).toEqual(defaultSettings(STUDIO).agent);
    expect(accessOf("studio", made, "assistant").clients).toBe("read");
  });
});

describe("an action the person blocked", () => {
  /* For both, as the person would on each of their pages. */
  const block = async (store: string, id: string) => {
    for (const who of ["assistant", UNNAMED_AGENT]) await setPermission(store, who, id, "blocked");
  };
  const refusal = async (store: string, action: string) => read(await demoPreview({ store, action, record_ids: ["INV-0001"] })).body.error;

  it.each(STUDIO_ACTION_IDS)("%s: an agent is not offered it and is refused, and so is all that does its work", async (id) => {
    const store = await openStore();
    await block(store, id);
    const shut = STUDIO_ACTION_IDS.filter((other) => other === id || STUDIO_ACTIONS[other].uses?.includes(id));
    const overview = read(await demoOverview({ store })).body;
    expect(overview.actions.map((action: { id: string }) => action.id)).toEqual(STUDIO_ACTION_IDS.filter((other) => !shut.includes(other)));
    expect(overview.blocked_actions).toContain(STUDIO_ACTIONS[id].label);
    for (const other of shut) expect(await refusal(store, other)).toMatch(/blocked on the Permissions page/);
  });

  it("stops Rift AI too, never the person, and a plan already previewed", async () => {
    const store = await openStore();
    const { plan_id } = read(await demoPreview({ store, action: "remind", record_ids: [open.id] })).body;
    await block(store, "remind");
    expect(read(await demoApply({ store, plan_id }, true)).body.error).toMatch(/blocked/);
    const change = (source: string, id: string) => studioPageChange(store, { id, action: "remind", ids: [open.id], params: {}, source });
    await expect(change("chat", "page-change-0040")).rejects.toThrow(/blocked/);
    await change("bar", "page-change-0041");
  });

  it("nothing the page sends lets a change of Rift AI's past a block, until the Permissions page lifts it", async () => {
    const store = await openStore();
    await block(store, "remind");
    const change = (id: string, once?: boolean) => studioPageChange(store, { id, action: "remind", ids: [open.id], params: {}, source: "chat", once });
    for (const once of [true, undefined]) await expect(change("page-change-0060", once)).rejects.toThrow(/blocked/);
    expect((await readStore(store)).events).toHaveLength(0);
    await viewAs(store, "designer");
    await expect(change("page-change-0062", true)).rejects.toThrow(/No access/);
  });

  it("an agent with less than Rift AI cannot have it do what the agent may not", async () => {
    const store = await openStore();
    await setPermission(store, UNNAMED_AGENT, "void", "blocked");
    expect(read(await demoShow({ store, controls: { "chat.message": "Void it for me" } } as never)).error).toBe(true);
  });

  it("every action says which others' work it does", () => {
    /* A step taken over another action's row, or a kind of record another action makes. */
    const makers: Partial<Record<string, StudioActionId>> = { clients: "create-client", projects: "create-project", invoices: "create-invoice", estimates: "create-estimate", payments: "record-payment", time: "log-time", expenses: "add-expense" };
    for (const id of STUDIO_ACTION_IDS) {
      const maker = makers[STUDIO_ACTIONS[id].creates?.entity ?? ""];
      if (maker && maker !== id) expect(STUDIO_ACTIONS[id].uses, id).toContain(maker);
    }
  });
});

describe("the activity log", () => {
  const CASES: Record<string, { record_ids?: string[]; params?: Record<string, unknown> }> = {
    remind: { record_ids: [open.id] },
    "record-payment": { record_ids: [open.id], params: { amount: "5.00" } },
    "bill-time": { record_ids: [seed.time.find((entry) => !entry.billed)!.client], params: { period: "all" } },
  };

  it("has one line for each change and one for each undo, with who, through what and how it was allowed", async () => {
    const store = await openStore();
    await allowEverything(store, "Claude");
    for (const [action, input] of Object.entries(CASES)) {
      const { plan_id } = read(await demoPreview({ store, action, ...input, agent_name: "Claude" })).body;
      await demoApply({ store, plan_id, agent_name: "Claude" });
    }
    await demoUndo({ store, agent_name: "Claude" });
    await studioPageChange(store, { id: "page-change-0040", action: "add-expense", ids: [], params: { vendor: "Monitor", amount: "9.00" }, source: "bar" });
    const ledger = studioLedgerAt(today, (await readStore(store)).events as RecordEvent[]);
    const rows = activityIn(ledger).filter((row) => row.name);
    expect(rows.map((row) => [row.through, row.person, row.allowed, row.state])).toEqual([
      ["Claude", "Ana Ferreira", "Always allowed", "stands"],
      ["Claude", "Ana Ferreira", "Always allowed", "stands"],
      ["Claude", "Ana Ferreira", "Always allowed", "undone"],
      ["Claude", "Ana Ferreira", null, "undo"],
      ["The page", "Ana Ferreira", null, "stands"],
    ]);
    expect(rows.every((row) => row.change && !Number.isNaN(Date.parse(row.at)))).toBe(true);
    expect(rows[1].detail).toContain("Balance");
    /* An agent reads the same lines. */
    const asked = read(await demoQuery({ store, table: "activity", list_orders: true, sort_by: "at", order: "desc", limit: 5 })).body.rows;
    expect(asked.map((row: { change: string }) => row.change)).toEqual([...rows].sort((a, b) => b.at.localeCompare(a.at)).map((row) => row.change));
  });

  it("starts empty, and is empty again once the changes are gone", () => {
    expect(activityIn(studioLedgerAt(today, []))).toEqual([]);
  });

  it("shows no line about a feature that cannot be read", async () => {
    const store = await openStore();
    await studioPageChange(store, { id: "page-change-0050", action: "remind", ids: [open.id], params: {}, source: "bar" });
    await studioPageChange(store, { id: "page-change-0051", action: "log-time", ids: [seed.time[0].project], params: { person: "Ana Ferreira", start: "18:00", end: "19:00", service: "design" }, source: "bar" });
    const ledger = studioLedgerAt(today, (await readStore(store)).events as RecordEvent[]);
    expect(activityIn(ledger).map((row) => row.area).sort()).toEqual(["Invoices", "Time"]);
    const designer = STUDIO.roles.find((role) => role.id === "designer")!.access;
    expect(activityIn(ledgerFor(ledger, designer)).map((row) => row.area)).toEqual(["Time"]);
  });
});
