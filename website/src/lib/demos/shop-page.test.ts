/**
 * The Shop's page on the framework's store, proven before the page moves:
 * for every action, what the served route says one visitor changed is what
 * the page's own engine writes for the same record and the same values. So
 * the page can lay the store's answer over the ledger it already holds, in
 * place of the edits it keeps itself, and draw the same thing. No model runs.
 */
import { describe, expect, it } from "vitest";
import { createAppHandler, createMemoryStore, type AppPreview, type RecordsChanged } from "rift-ds/app/server";
import { ledgerRows } from "@/data/order-ledger";
import { demoVisitors } from "@/lib/demos/app-visitor";
import { recordNow, seededValues, type FlatEdits } from "@/lib/demos/rift-catalogue";
import { applyChange, planAction, type OrderEdits, type RiftActionId } from "@/lib/order-actions";
import { connectApp } from "rift-ds/app/client";
import { createShopBridge, shopVisitorOf } from "./shop/bridge";
import { demoPreview, demoQuery, demoOverview, demoStart } from "./mcp";
import { engineCard, pressMarks, stepsOf, undoneCard } from "./shop/chat-cards";
import { shopChatView } from "./shop/chat-view";
import { createShopStore } from "./shop/client";
import { approvalKey } from "./engine/permissions";
import { createShopServer, shopPerson } from "./shop/server";

type Values = Record<string, unknown>;
const { visitorOf, withVisitor } = demoVisitors("rift_shop_test");
const paid = ledgerRows().filter((row) => row.values.status === "Placed" && row.values.payment === "Paid").map((row) => row.id);

/* The served Shop, whole: the route's own handler over a store of this test's, each caller named by their cookie. */
function served() {
  const server = createShopServer({ store: createMemoryStore(), whoIs: (request) => (visitorOf(request) ? shopPerson(visitorOf(request)!) : null) });
  const handler = createAppHandler(server);
  const visit = () => {
    let cookie = "";
    const call = async (method: "GET" | "POST", query = "", body?: unknown) => {
      const { request, setCookie } = withVisitor(new Request(`http://shop.test/${query}`, { method, headers: { "content-type": "application/json", ...(cookie ? { cookie } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }));
      if (setCookie) cookie = setCookie.split(";")[0];
      return (await handler(request)).json();
    };
    return {
      /* As the page makes one: shown first, then the person's own press on it. */
      change: async (action: string, ids: string[], params: Values = {}) => {
        const shown = (await call("POST", "", { op: "preview", action, ids, params })) as AppPreview;
        return shown.status === "open" ? ((await call("POST", "", { op: "confirm", preview: shown.id })) as AppPreview) : shown;
      },
      undo: (entry: string) => call("POST", "", { op: "undo", entry }),
      changed: async () => ((await call("GET", "?changed")) as { changed: Record<string, RecordsChanged> }).changed,
    };
  };
  return { visit };
}

/* The store's answer as the page holds edits: one map, by record, across every kind. */
const flat = (changed: Record<string, RecordsChanged>): FlatEdits => Object.assign({}, ...Object.values(changed).map((kind) => kind.set));
/* What the page's own engine writes for the same change, over the edits it had. */
const pageWrites = (action: RiftActionId, ids: string[], params: Values, edits: OrderEdits) =>
  applyChange(planAction(action, ids.flatMap((id) => { const values = recordNow(id, edits as FlatEdits); return values ? [{ id, values }] : []; }), params), seededValues, edits).edits;

const CASES: readonly { action: RiftActionId; ids: string[]; params?: Values }[] = [
  { action: "fulfil", ids: paid.slice(0, 3) },
  { action: "refund", ids: paid.slice(3, 5) },
  { action: "cancel", ids: paid.slice(5, 9) },
  { action: "edit-product", ids: ["task-chair"], params: { category: "Office supplies" } },
  { action: "adjust-price", ids: ["work-boots"], params: { percent: 5 } },
  { action: "sell-on", ids: ["air-compressor"], params: { storefront: "instagram" } },
  { action: "delete-product", ids: ["work-boots"] },
  { action: "add-customer", ids: ["own-customer-1"], params: { name: "Bluebird Bakery", contact: "Ada Lin", terms: "Net 30" } },
  { action: "edit-customer", ids: ["zenith-industries-ltd"], params: { terms: "Net 60" } },
  { action: "add-storefront", ids: ["etsy"] },
  { action: "edit-storefront", ids: ["ebay"], params: { status: "Paused" } },
  { action: "route-sales", ids: ["ebay"], params: { into: "Bank of America Savings" } },
  { action: "add-account", ids: ["paypal-business"] },
  { action: "edit-plan", ids: ["plan-1"], params: { date: "2026-11-12" } },
];

describe("the Shop's page on the framework's store", () => {
  it("is told, for every change, the edits its own engine writes", async () => {
    const shop = served().visit();
    let edits: OrderEdits = {};
    for (const { action, ids, params = {} } of CASES) {
      const made = await shop.change(action, ids, params);
      expect(made.status, `${action}: ${JSON.stringify(made).slice(0, 200)}`).toBe("confirmed");
      edits = pageWrites(action, ids, params, edits);
      const got = flat(await shop.changed());
      /* The record each leaves, laid over the ledger: the store keeps only the fields that moved, where the page's engine also writes the ones it set to what they were. */
      for (const id of new Set([...Object.keys(got), ...Object.keys(edits)])) expect(recordNow(id, got), `${action} ${id}`).toEqual(recordNow(id, edits as FlatEdits));
    }
  });

  it("takes a change back to the edits the page had", async () => {
    const shop = served().visit();
    const first = await shop.change("fulfil", paid.slice(0, 2));
    const before = flat(await shop.changed());
    const second = await shop.change("refund", paid.slice(0, 1));
    await shop.undo(second.id);
    expect(flat(await shop.changed())).toEqual(before);
    await shop.undo(first.id);
    expect(flat(await shop.changed())).toEqual({});
  });

  it("keeps each visitor's Shop apart, and nothing for one who only looks", async () => {
    const { visit } = served();
    const [one, other] = [visit(), visit()];
    await one.change("fulfil", paid.slice(0, 1));
    expect(Object.keys(flat(await one.changed()))).toEqual(paid.slice(0, 1));
    expect(flat(await other.changed())).toEqual({});
  });
});

describe("the store the Shop's page follows", () => {
  const follow = async () => {
    const server = createShopServer({ store: createMemoryStore() });
    const person = shopPerson("visitor");
    const refused: string[] = [];
    const store = createShopStore({ connection: connectApp({ server, person }) });
    store.onRefused((notice) => refused.push(notice));
    let state: Parameters<Parameters<typeof store.subscribe>[0]>[0] | null = null;
    store.subscribe((next) => (state = next));
    await store.start();
    /* Once everything sent has been answered and read back. */
    const settled = async () => {
      for (let turn = 0; turn < 50; turn += 1) await new Promise((resolve) => setTimeout(resolve, 2));
      return state!;
    };
    return { store, server, person, settled, refused };
  };
  const id = () => crypto.randomUUID();

  it("hands the page its edits, its log and its changes, under the ids the page gave them", async () => {
    const { store, settled } = await follow();
    expect(await settled()).toEqual({ edits: {}, log: [], events: [] });
    const [first, second] = [id(), id()];
    store.change({ id: first, action: "fulfil", ids: paid.slice(0, 2), source: "bar" });
    store.change({ id: second, action: "refund", ids: paid.slice(0, 1), source: "chat", approved: "once" });
    const made = await settled();
    expect(made.events.map((event) => (event.kind === "change" ? [event.id, event.action, event.ids, event.source] : event))).toEqual([
      [first, "fulfil", paid.slice(0, 2), "bar"],
      [second, "refund", paid.slice(0, 1), "chat"],
    ]);
    expect(made.events[1]).toMatchObject({ approved: "once" });
    /* The edits are the ones the page's own engine would hold after the same two changes. */
    const own = pageWrites("refund", paid.slice(0, 1), {}, pageWrites("fulfil", paid.slice(0, 2), {}, {}));
    for (const order of paid.slice(0, 2)) expect(recordNow(order, made.edits as FlatEdits)).toEqual(recordNow(order, own as FlatEdits));
    expect(made.log.map((entry) => [entry.id, entry.action, entry.count])).toEqual([[first, "fulfil", 2], [second, "refund", 1]]);
    /* A time on the Shop's clock is the visitor's own, about now. */
    expect(Math.abs(made.events[0].at - Date.now())).toBeLessThan(120_000);

    store.undo(second, "bar");
    const undone = await settled();
    expect(undone.events.at(-1)).toMatchObject({ kind: "undo", change: second });
    expect(recordNow(paid[0], undone.edits as FlatEdits)?.payment).toBe("Paid");
  });

  it("says why when the server will not make a change, and puts the page back", async () => {
    const { store, settled, refused } = await follow();
    store.change({ id: "not-an-id", action: "fulfil", ids: paid.slice(0, 1), source: "bar" });
    expect(await settled()).toEqual({ edits: {}, log: [], events: [] });
    expect(refused).toHaveLength(1);
  });
});

describe("an agent on a visitor's Shop", () => {
  const paired = async () => {
    const kept = createMemoryStore();
    const server = createShopServer({ store: kept });
    const { pairing, tools } = createShopBridge({ server, store: kept });
    const person = shopPerson("visitor");
    const code = await pairing.codeFor("visitor");
    const store = createShopStore({ connection: connectApp({ server, person }) });
    let state: Parameters<Parameters<typeof store.subscribe>[0]>[0] | null = null;
    store.subscribe((next) => (state = next));
    await store.start();
    const page = async () => {
      await store.start();
      return state!;
    };
    return { server, person, pairing, tools, code, page };
  };

  it("joins by the Shop's code, and its change reaches the page as the agent's", async () => {
    const { tools, code, page, pairing } = await paired();
    expect(await pairing.holderOf(code)).toBe("visitor");
    expect((await tools.start(code, "Claude", "https://site.test")).joined).toBe(true);
    /* A count, and a figure a group. */
    const open = await tools.query({ store: code, agent_name: "Claude", table: "orders", filters: [{ column: "status", operator: "is", value: "Placed" }] });
    expect(open.matching).toBe(ledgerRows().filter((row) => row.values.status === "Placed").length);
    const byStatus = await tools.query({ store: code, agent_name: "Claude", table: "orders", group_by: "status" });
    expect(byStatus.groups?.find((group) => group.group === "Placed")?.count).toBe(open.matching);

    /* A chart, every point worked out from the records. */
    const charted = await tools.query({ store: code, agent_name: "Claude", table: "orders", group_by: "status", chart: {} });
    expect((charted.chart as { data: unknown[] }).data.length).toBeGreaterThan(1);

    /* Marking fulfilled is not asked first, so it is made as the agent applies it. */
    const plan = await tools.preview({ store: code, agent_name: "Claude", action: "fulfil", record_ids: paid.slice(0, 2) });
    expect(plan.plan_id).toBeTruthy();
    await tools.apply({ store: code, agent_name: "Claude", plan_id: plan.plan_id });
    const seen = await page();
    expect(seen.events.at(-1)).toMatchObject({ kind: "change", action: "fulfil", ids: paid.slice(0, 2), source: "mcp", client: "Claude" });
    expect(recordNow(paid[0], seen.edits as FlatEdits)?.status).toBe("Shipped");

    /* Undone by the agent, the page's records go back. */
    await tools.undo({ store: code, agent_name: "Claude" });
    expect(recordNow(paid[0], (await page()).edits as FlatEdits)?.status).toBe("Placed");
  });

  it("holds several changes as one, and waits on the person for one that is asked first", async () => {
    const { tools, code, server, person, page } = await paired();
    const plan = await tools.preview({ store: code, agent_name: "Claude", steps: [{ action: "fulfil", record_ids: paid.slice(0, 1) }, { action: "fulfil", record_ids: paid.slice(1, 2) }] });
    expect(plan.plan_id).toBeTruthy();
    await tools.apply({ store: code, agent_name: "Claude", plan_id: plan.plan_id });
    expect(Object.keys((await page()).edits).sort()).toEqual(paid.slice(0, 2).sort());

    /* A refund is asked first: the agent's preview shows on the person's page as a question, and nothing is changed. */
    const refund = await tools.preview({ store: code, agent_name: "Claude", action: "refund", record_ids: paid.slice(2, 3) });
    expect((await server.look(person, String(refund.plan_id))).step.step).toBe("ask");
    expect(recordNow(paid[2], (await page()).edits as FlatEdits)?.payment).toBe("Paid");
  });
});

describe("demo_start", () => {
  it("opens a Shop on the framework for an agent, and hands back the link that joins a browser to it", async () => {
    const started = (await demoStart({ demo: "rift", agent_name: "Claude" })).structuredContent as { store: string; page: string; demo: string };
    expect(started.store).toMatch(/^SHOP-[A-Z0-9]{6}$/);
    expect(started.page).toContain(`/demo/dashboard?store=${started.store}`);
    /* The code opens somebody's Shop, which the code route makes the browser's. */
    expect(await shopVisitorOf(started.store)).toMatch(/^[a-f0-9]{24}$/);

    /* The overview says what the Shop's manifest says, as an agent has always read it. */
    const overview = (await demoOverview({ store: started.store, agent_name: "Claude" })).structuredContent as { pages: { title: string; shows?: string[] }[]; actions: { id: string }[]; controls: unknown[]; parts: unknown[]; tables: Record<string, unknown> };
    expect(overview.pages.find((page) => page.shows?.includes("orders-table"))?.title).toBe("Orders");
    expect(overview.actions.map((action) => action.id)).toContain("refund");
    expect(overview.controls.length && overview.parts.length && Object.keys(overview.tables).length).toBeGreaterThan(0);

    /* Its reads are the Shop's own: the orders by their own keys, and a figure only its engine works out. */
    const listed = (await demoQuery({ store: started.store, agent_name: "Claude", list_orders: true, limit: 3 })).structuredContent as { orders: { orderId: string }[]; matching_orders: number };
    expect(listed.orders).toHaveLength(3);
    expect(listed.matching_orders).toBe(ledgerRows().length);
    const revenue = (await demoQuery({ store: started.store, agent_name: "Claude", metric: "sum", metric_column: "netRevenue" })).structuredContent as { value: number };
    expect(Number(revenue.value)).toBeGreaterThan(0);

    /* A change is named the ways the tools say: by order_ids, and by filters. */
    const byId = (await demoPreview({ store: started.store, agent_name: "Claude", action: "fulfil", order_ids: [listed.orders[0].orderId] } as never)).structuredContent as { plan_id: string | null; error?: string };
    expect(byId.error).toBeUndefined();
    const byFilter = (await demoPreview({ store: started.store, agent_name: "Claude", action: "fulfil", filters: [{ column: "status", operator: "is", value: "Placed" }] } as never)).structuredContent as { plan_id: string | null; title?: string; error?: string };
    expect(byFilter.error).toBeUndefined();
    expect(byFilter.plan_id).toBeTruthy();
  });
});

describe("what the Shop's chat reads of a visitor", () => {
  it("is their records and Rift AI's permissions from the Shop's server, never from their page", async () => {
    const server = createShopServer({ store: createMemoryStore() });
    const person = shopPerson("visitor");
    expect(await shopChatView(server, null)).toBeNull();
    /* One who has changed nothing: no edits, and the permissions every Shop starts with. */
    const fresh = (await shopChatView(server, "visitor"))!;
    expect(fresh.edits).toEqual({});
    expect(fresh.assistant.ask).toContain(approvalKey.act("refund"));

    const shown = (await server.preview(person, { action: "fulfil", ids: paid.slice(0, 2), source: "page" })) as AppPreview;
    await server.confirm(person, shown.id);
    await server.setPermission(person, "assistant", "refund", "always");
    await server.setPermission(person, "assistant", "cancel", "blocked");
    const now = (await shopChatView(server, "visitor"))!;
    expect(Object.keys(now.edits).sort()).toEqual(paid.slice(0, 2).sort());
    expect(recordNow(paid[0], now.edits as FlatEdits)?.status).toBe("Shipped");
    expect(now.assistant.always).toContain(approvalKey.act("refund"));
    expect(now.assistant.block).toContain(approvalKey.act("cancel"));
    /* Another visitor's is theirs alone. */
    expect((await shopChatView(server, "another"))!.edits).toEqual({});
  });

  it("believes an Always allow still on its way, and never lifts a block for the page", async () => {
    const server = createShopServer({ store: createMemoryStore() });
    await server.setPermission(shopPerson("visitor"), "assistant", "cancel", "blocked");
    const pressed = { always: [approvalKey.act("refund"), approvalKey.act("cancel")], ask: [], block: [] };
    const view = (await shopChatView(server, "visitor", pressed))!;
    expect(view.assistant.always).toContain(approvalKey.act("refund"));
    expect(view.assistant.ask).not.toContain(approvalKey.act("refund"));
    expect(view.assistant.always).not.toContain(approvalKey.act("cancel"));
    expect(view.assistant.block).toContain(approvalKey.act("cancel"));
  });
});

describe("the engine's card in the Shop's chat", () => {
  const start = () => {
    const server = createShopServer({ store: createMemoryStore() });
    return { server, person: shopPerson("visitor") };
  };

  it("holds a change one of the Shop's tools planned on the Shop's server, as the engine's card", async () => {
    const { server, person } = start();
    /* A refund is asked first: the card waits, and nothing has changed. */
    const asked = (await engineCard(server, person, { kind: "order-action", data: { id: "page-made", action: "refund", ids: paid.slice(0, 2), skipped: {} } }))!;
    expect(asked.kind).toBe("app-change");
    const waiting = asked.data as AppPreview;
    expect([waiting.status, waiting.step.step, waiting.source, waiting.ids]).toEqual(["open", "confirm", "assistant", paid.slice(0, 2)]);
    expect(waiting.ask).toBe("refund 2 orders");
    expect((await shopChatView(server, "visitor"))!.edits).toEqual({});

    /* Allowed on the card, it is made on the server, and the press is told in the marks a press has here. */
    await server.confirm(person, waiting.id);
    expect(pressMarks(await server.look(person, waiting.id))).toEqual({ confirmation: { action: "refund", count: 2, ids: paid.slice(0, 2) } });
    expect(recordNow(paid[0], (await shopChatView(server, "visitor"))!.edits as FlatEdits)?.payment).toBe("Refunded");
    await server.undo(person, waiting.id);
    expect(pressMarks(await server.look(person, waiting.id))).toEqual({ undo: { action: "refund", count: 2, dismissed: false } });
  });

  it("makes one the visitor always allows as it is proposed, holds several as one, and says a block", async () => {
    const { server, person } = start();
    const made = (await engineCard(server, person, { kind: "order-action", data: { action: "fulfil", ids: paid.slice(0, 1) } }))!.data as AppPreview;
    expect(made.status).toBe("confirmed");
    const several = (await engineCard(server, person, { kind: "order-sequence", data: { steps: [{ action: "fulfil", ids: paid.slice(1, 2) }, { action: "refund", ids: paid.slice(1, 2) }] } }))!.data as AppPreview;
    expect(several.steps?.map((step) => step.action)).toEqual(["fulfil", "refund"]);
    await server.dismiss(person, several.id);
    expect(pressMarks(await server.look(person, several.id)).undo?.dismissed).toBe(true);

    await server.setPermission(person, "assistant", "cancel", "blocked");
    const blocked = (await engineCard(server, person, { kind: "order-action", data: { action: "cancel", ids: paid.slice(2, 3) } }))!.data as AppPreview;
    expect(blocked.step.step).toBe("refuse");
    expect(pressMarks(blocked).pressed).toMatch(/Permissions/);
  });

  it("undoes a change asked back in words on the server, and says what went back on the engine's receipt", async () => {
    const { server, person } = start();
    const made = (await engineCard(server, person, { kind: "order-action", data: { action: "fulfil", ids: paid.slice(0, 1) } }))!.data as AppPreview;
    const card = (await undoneCard(server, person, { kind: "undo-change", data: { change: made.id } }))!;
    expect(card.kind).toBe("app-receipt");
    expect(card.data).toMatchObject({ kind: "undone", title: `${paid[0]} marked fulfilled` });
    expect((card.data as { facts: { label: string; value: string }[] }).facts.find((fact) => fact.label === "Status")?.value).toBe("Shipped → Placed");
    expect(recordNow(paid[0], (await shopChatView(server, "visitor"))!.edits as FlatEdits)?.status).toBe("Placed");
    /* Undone already, or a change the server never held: the Shop's own card stands. */
    expect(await undoneCard(server, person, { kind: "undo-change", data: { change: made.id } })).toBeNull();
    expect(await undoneCard(server, person, { kind: "undo-change", data: { change: "a-page-group" } })).toBeNull();
  });

  it("leaves any other card, and a change the server cannot hold, as the Shop drew it", async () => {
    const { server, person } = start();
    expect(stepsOf({ kind: "table-view", data: { filters: [] } })).toBeNull();
    expect(await engineCard(server, person, { kind: "report", data: { settings: {} } })).toBeNull();
    expect(await engineCard(server, person, { kind: "order-action", data: { action: "refund", ids: ["ORD-0000000"] } })).toBeNull();
    expect(await engineCard(server, person, { kind: "order-action", data: { action: "no-such-action", ids: paid.slice(0, 1) } })).toBeNull();
  });
});
