/**
 * The Shop on the framework, with no model: this file plays the model's part,
 * calling the tools the framework gives the Shop's assistant, over every one
 * of the Shop's actions (plans/master-plan.md, stage 3; family-ai.test.ts is
 * the same proof for the Family demo).
 *
 * What it holds: each action proposed through `propose_change` lands the
 * edit the Shop's own row writes, waits or is made at once as its impact
 * says, is logged, and is undone back to the seed; the permissions that
 * follow from one action doing another's work; reads over all 20,000 orders;
 * and that one visitor's changes are theirs alone.
 */
import { describe, expect, it } from "vitest";
import { appTools, createMemoryStore, type AppPreview } from "rift-ds/app/server";
import { ledgerRows } from "@/data/order-ledger";
import { RIFT_ACTIONS, RIFT_ACTION_IDS, type RiftActionId } from "@/lib/order-actions";
import { seededRecord, seededValues } from "./rift-catalogue";
import { shopApp, shopKindOf } from "./shop/features";
import { createShopBridge } from "./shop/bridge";
import { createShopServer, shopPerson } from "./shop/server";

type Values = Record<string, unknown>;
const OWNER = { id: "owner", name: "Dana" };
const OTHER = { id: "other", name: "Sam" };

const placedAndPaid = ledgerRows().find((row) => row.values.status === "Placed" && row.values.payment === "Paid")!.id;

/* One use of every action: the record it is for and what it is given. Each is checked against what the Shop's own row writes for the same record and the same values. */
const CASES: readonly { action: RiftActionId; id: string; params?: Values; after?: readonly RiftActionId[] }[] = [
  { action: "fulfil", id: placedAndPaid },
  { action: "cancel", id: placedAndPaid },
  { action: "refund", id: placedAndPaid },
  { action: "add-product", id: "own-product-1", params: { name: "Family tent", category: "Camping", price: "120.00" } },
  { action: "edit-product", id: "task-chair", params: { category: "Office supplies" } },
  { action: "adjust-price", id: "work-boots", params: { percent: 5 } },
  { action: "sell-on", id: "air-compressor", params: { storefront: "instagram" } },
  { action: "stop-selling-on", id: "task-chair", params: { storefront: "ebay" } },
  { action: "delete-product", id: "work-boots" },
  { action: "add-customer", id: "own-customer-1", params: { name: "Bluebird Bakery", contact: "Ada Lin", terms: "Net 30" } },
  { action: "edit-customer", id: "zenith-industries-ltd", params: { terms: "Net 60" } },
  { action: "delete-customer", id: "zenith-industries-ltd" },
  { action: "add-storefront", id: "etsy" },
  { action: "edit-storefront", id: "ebay", params: { status: "Paused" } },
  { action: "delete-storefront", id: "ebay" },
  { action: "route-sales", id: "ebay", params: { into: "Bank of America Savings" } },
  { action: "add-account", id: "paypal-business" },
  { action: "edit-account", id: "chase-business-checking", params: { alerts: "Every payment" } },
  { action: "delete-account", id: "wells-fargo-payroll" },
  { action: "add-report", id: "saved-report-1", params: { name: "Board pack" } },
  { action: "edit-report", id: "saved-report-1", params: { name: "North pack" }, after: ["add-report"] },
  { action: "delete-report", id: "saved-report-1", after: ["add-report"] },
  { action: "add-plan", id: "plan-9", params: { kind: "restock", about: "work-boots", date: "2026-11-20" } },
  { action: "edit-plan", id: "plan-1", params: { date: "2026-11-12" } },
  { action: "delete-plan", id: "plan-1" },
];

const start = (person = OWNER, store = createMemoryStore()) => {
  const server = createShopServer({ store, person });
  const tools = appTools(server, "assistant");
  const tool = (name: string) => tools.find((one) => one.name === name)!;
  const record = async (id: string) => (await server.pick!(person, shopKindOf(id)!, [id]))[0]?.values as Values | undefined;
  /* What the model does: propose, and then the person's press on the card where it waits. */
  const make = async (action: string, id: string, params: Values = {}): Promise<AppPreview> => {
    const proposed = await tool("propose_change").run({ action, records: [id], params }, { person });
    if (!proposed.preview) throw new Error(`${action} on ${id} proposed nothing: ${proposed.text}`);
    return proposed.preview.status === "confirmed" ? proposed.preview : server.confirm(person, proposed.preview.id);
  };
  return { server, store, tool, record, make };
};

describe("the Shop declared on the framework", () => {
  it("declares every one of the Shop's actions, on the kind of record it is for", () => {
    expect(shopApp.actions.map((action) => action.id).sort()).toEqual([...RIFT_ACTION_IDS].sort());
    expect(CASES.map((one) => one.action).sort()).toEqual([...RIFT_ACTION_IDS].sort());
    for (const action of shopApp.actions) expect(action.entity, action.id).toBe(RIFT_ACTIONS[action.id as RiftActionId].entity);
  });

  it.each(CASES)("$action: proposed, it lands what the Shop's own row writes, is logged, and is undone", async ({ action, id, params = {}, after = [] }) => {
    const { server, record, make } = start();
    /* What must already be so: a report is saved before it is renamed. */
    for (const first of after) await make(first, id, CASES.find((one) => one.action === first)!.params);
    const before = (await record(id))!;
    /* The Shop's own row, over the same record and the same values: the two must agree. */
    const wrote = RIFT_ACTIONS[action].apply(before, params) as Values;
    const made = await make(action, id, params);
    expect(made.status).toBe("confirmed");
    expect(made.ids).toEqual([id]);
    expect(await record(id)).toEqual({ ...before, ...wrote });

    const [line] = await server.log(OWNER);
    expect(line).toMatchObject({ id: made.id, action, source: "assistant", undoable: true });
    await server.undo(OWNER, made.id);
    expect(await record(id)).toEqual(before);
  });

  it("makes at once what does little harm and waits on a card for what does more, as each action's impact says", async () => {
    const { tool } = start();
    const step = async (action: string, id: string, params: Values = {}) => (await tool("propose_change").run({ action, records: [id], params }, { person: OWNER })).preview?.step.step;
    expect(await step("fulfil", placedAndPaid)).toBe("apply");
    expect(await step("edit-customer", "zenith-industries-ltd", { terms: "Net 60" })).toBe("apply");
    expect(await step("refund", placedAndPaid)).toBe("confirm");
    expect(await step("adjust-price", "work-boots", { percent: 5 })).toBe("confirm");
    expect(await step("delete-product", "work-boots")).toBe("confirm");
  });

  it("goes by another action's permission where it does that action's work", async () => {
    const { server, tool } = start();
    const step = async (action: string, id: string, params: Values = {}) => (await tool("propose_change").run({ action, records: [id], params }, { person: OWNER })).preview?.step;
    /* An edit that sets a price is a price change, which waits; one that does not is made at once. */
    expect((await step("edit-product", "task-chair", { category: "Office supplies" }))?.step).toBe("apply");
    expect((await step("edit-product", "task-chair", { price: "249.00" }))?.step).toBe("confirm");
    /* Cancelling refunds what was paid, so blocking refunds blocks it. */
    await server.setPermission(OWNER, "assistant", "refund", "blocked");
    expect(await step("cancel", placedAndPaid)).toEqual({ step: "refuse", by: "refund" });
  });

  it("words its question as the Shop does, and leads from a made change to its records and to Activity", async () => {
    const { server, tool } = start();
    const others = ledgerRows().filter((row) => row.values.status === "Placed" && row.values.payment === "Paid").slice(1, 3).map((row) => row.id);
    /* "Allow Rift AI to refund ORD-…?", from the words its yes would say. */
    const one = (await tool("propose_change").run({ action: "refund", records: [placedAndPaid] }, { person: OWNER })).preview!;
    expect(one.ask).toBe(`refund ${placedAndPaid}`);
    const several = (await tool("propose_change").run({ action: "refund", records: others }, { person: OWNER })).preview!;
    expect(several.ask).toBe("refund 2 orders");
    /* Made, several orders lead to the page that lists them, and the card to its line in Activity. */
    const made = await server.confirm(OWNER, several.id);
    expect(made.opens).toMatchObject({ path: "/demo/orders", title: "Orders" });
    expect(made.activity?.path).toBe(`/demo/activity?change=${several.id}`);
  });

  it("leaves alone a record an action does not apply to, and says why", async () => {
    const { tool, make } = start();
    await make("cancel", placedAndPaid);
    const again = await tool("propose_change").run({ action: "cancel", records: [placedAndPaid] }, { person: OWNER });
    expect(again.preview).toBeUndefined();
    expect(again.text).toContain("already cancelled");
  });

  it("answers over all of the orders, and aims a change at the ones a filter picks out", async () => {
    const { tool } = start();
    const find = async (args: Values) => JSON.parse((await tool("find_records").run({ kind: "orders", ...args }, { person: OWNER })).text) as { count: number; groups?: { status: string; count: number }[] };
    const rows = ledgerRows();
    const byStatus = await find({ group_by: "status" });
    expect(byStatus.count).toBe(rows.length);
    for (const group of byStatus.groups!) expect(group.count, group.status).toBe(rows.filter((row) => row.values.status === group.status).length);
    /* "Refund every paid order from one customer": the conditions, never a list of ids. */
    const customer = String(seededValues(placedAndPaid)!.customer);
    const theirs = rows.filter((row) => row.values.customer === customer && row.values.payment === "Paid");
    const aimed = await tool("propose_change").run({ action: "refund", where: [{ field: "customer", op: "is", value: customer }, { field: "payment", op: "is", value: "Paid" }] }, { person: OWNER });
    expect(aimed.preview?.ids.slice().sort()).toEqual(theirs.map((row) => row.id).sort());
  });

  it("keeps one visitor's changes from another's, and the seed from both", async () => {
    const store = createMemoryStore();
    const [mine, theirs] = [start(OWNER, store), start(OTHER, store)];
    await mine.make("edit-storefront", "ebay", { status: "Paused" });
    expect((await mine.record("ebay"))?.status).toBe("Paused");
    expect((await theirs.record("ebay"))?.status).toBe("Open");
    expect(seededRecord("ebay")?.status).toBe("Open");
    expect(await theirs.server.log(OTHER)).toEqual([]);
  });
});

describe("an agent joins the Shop by a code, on the framework's own bridge", () => {
  const open = () => {
    const store = createMemoryStore();
    const server = createShopServer({ store });
    return { server, ...createShopBridge({ server, store }) };
  };

  it("reads, changes and undoes as an agent of its own, for the one visitor its code names", async () => {
    const { server, pairing, tools } = open();
    const code = await pairing.codeFor("visitor-a");
    expect(code).toMatch(/^SHOP-[A-Z0-9]{6}$/);
    expect(await pairing.codeFor("visitor-a"), "the shop keeps its code").toBe(code);
    expect((await tools.start(code, "Claude", "https://rift.test")).page).toBe("https://rift.test/demo");

    const shown = await tools.overview(code, "Claude", "https://rift.test");
    expect(Object.keys(shown.tables)).toEqual(expect.arrayContaining(["orders", "products", "customers"]));
    /* A count over all the orders, through the demo tools' own shape. */
    const paid = await tools.query({ store: code, agent_name: "Claude", table: "orders", filters: [{ column: "payment", operator: "equals", value: "Paid" }] });
    expect(paid.matching).toBe(ledgerRows().filter((row) => row.values.payment === "Paid").length);

    /* Fulfil is one the owner always allows, so the agent's apply makes it; it is logged as the agent's, and undone. */
    const plan = await tools.preview({ store: code, agent_name: "Claude", action: "fulfil", record_ids: [placedAndPaid] });
    expect(plan.plan_id).toBeTruthy();
    expect(((await tools.apply({ store: code, agent_name: "Claude", plan_id: plan.plan_id })) as { applied?: boolean }).applied).toBe(true);
    const owner = shopPerson("visitor-a");
    expect((await server.pick!(owner, "orders", [placedAndPaid]))[0].values.status).toBe("Shipped");
    expect((await server.log(owner))[0]).toMatchObject({ action: "fulfil", source: "agent", client: "Claude" });
    expect((await tools.undo({ store: code, agent_name: "Claude" })).undone).toBe(true);
    expect((await server.pick!(owner, "orders", [placedAndPaid]))[0].values.status).toBe("Placed");

    /* A refund asks the owner first: it waits on their page for their answer, and nothing is made. (Applying it would wait for them, as it does for a real one.) */
    const refund = await tools.preview({ store: code, agent_name: "Claude", action: "refund", record_ids: [placedAndPaid] });
    expect((await server.look(owner, String(refund.plan_id))).step).toEqual({ step: "ask", because: "first" });
    expect((await server.pick!(owner, "orders", [placedAndPaid]))[0].values.payment).toBe("Paid");
  });

  it("keeps one visitor's Shop from another's, and refuses a code that opens nothing", async () => {
    const { server, pairing, tools } = open();
    const [mine, theirs] = [await pairing.codeFor("visitor-a"), await pairing.codeFor("visitor-b")];
    const plan = await tools.preview({ store: mine, agent_name: "Claude", action: "fulfil", record_ids: [placedAndPaid] });
    await tools.apply({ store: mine, agent_name: "Claude", plan_id: plan.plan_id });
    expect((await server.pick!(shopPerson("visitor-b"), "orders", [placedAndPaid]))[0].values.status).toBe("Placed");
    expect((await tools.query({ store: theirs, agent_name: "Claude", table: "orders", filters: [{ column: "status", operator: "is", value: "Shipped" }] })).matching).toBe(ledgerRows().filter((row) => row.values.status === "Shipped").length);
    await expect(tools.overview("SHOP-ZZZZZZ", "Claude", "")).rejects.toThrow(/does not open a Shop/);
  });
});
