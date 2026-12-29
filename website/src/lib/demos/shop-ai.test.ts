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
  /* A record as the store holds it: what its kind works out as it is read (a product's sales) is laid on for readers and never kept, so it is left out of what a change is checked against. */
  const record = async (id: string) => {
    const kind = shopKindOf(id)!;
    const values = (await server.pick!(person, kind, [id]))[0]?.values as Values | undefined;
    const worked = shopApp.entity(kind)?.derive?.fields ?? [];
    return values && Object.fromEntries(Object.entries(values).filter(([field]) => !worked.includes(field)));
  };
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

/* What the owner asks for in their own words, on the framework's tools: the cases an audit of the Shop found dead ends in, and the page's own rules held for Rift AI and an agent alike. */
describe("the Shop asked as its owner asks", () => {
  const json = (text: string) => JSON.parse(text) as Record<string, unknown>;

  it("counts only the records that are there: no place kept for one nobody has made", async () => {
    const { tool } = start();
    const count = async (kind: string) => json((await tool("find_records").run({ kind, limit: 0 }, { person: OWNER })).text).count;
    const listed = (kind: "products" | "customers" | "storefronts" | "accounts" | "reports" | "plans", ids: readonly string[]) => ids.filter((id) => seededRecord(id)?.listed || seededRecord(id)?.direct).length;
    const { catalogueIds } = await import("./rift-catalogue");
    for (const kind of ["products", "customers", "storefronts", "accounts", "reports", "plans"] as const) expect(await count(kind), kind).toBe(listed(kind, catalogueIds(kind)));
  });

  it("adds a product, a customer, a report and a plan from what was said, with no record named", async () => {
    const { tool, server } = start();
    const propose = async (action: string, params: Values) => {
      /* Said to be all there is: what is asked of a new record with most of its form blank has its own test. */
      const shown = await tool("propose_change").run({ action, params, complete: true }, { person: OWNER });
      if (!shown.preview) throw new Error(`${action} proposed nothing: ${shown.text}`);
      return shown.preview.status === "confirmed" ? shown.preview : server.confirm(OWNER, shown.preview.id);
    };
    expect((await propose("add-product", { name: "Trail mug", category: "Camping", price: "18.00" })).status).toBe("confirmed");
    expect((await propose("add-customer", { name: "Bluebird Bakery", terms: "Net 30" })).status).toBe("confirmed");
    expect((await propose("add-report", { name: "Board pack" })).status).toBe("confirmed");
    expect((await propose("add-plan", { kind: "restock", about: "work-boots", date: "2026-11-20" })).status).toBe("confirmed");
    const named = async (kind: string, search: string) => (json((await tool("find_records").run({ kind, search }, { person: OWNER })).text).records as Values[]).map((row) => row.name);
    expect(await named("products", "Trail mug")).toEqual(["Trail mug"]);
    expect(await named("customers", "Bluebird")).toEqual(["Bluebird Bakery"]);
    expect(await named("reports", "Board pack")).toEqual(["Board pack"]);
    /* With no name given, it is asked for on a card, never refused. */
    const bare = await tool("propose_change").run({ action: "add-product", params: {} }, { person: OWNER });
    expect(bare.error).toBeUndefined();
    expect(bare.questions?.questions.map((question) => question.id)).toContain("name");
  });

  it("holds the page's own rules: a name taken, a seeded name kept, a place the business does not have", async () => {
    const { tool, make } = start();
    await tool("propose_change").run({ action: "add-product", params: { name: "Trail mug" } }, { person: OWNER });
    const again = await tool("propose_change").run({ action: "add-product", params: { name: "Trail mug" } }, { person: OWNER });
    expect(again.preview).toBeUndefined();
    const renamed = await tool("propose_change").run({ action: "edit-product", records: ["work-boots"], params: { name: "Trail boots" } }, { person: OWNER });
    expect(renamed.text).toMatch(/cannot be changed/);
    const routed = await tool("propose_change").run({ action: "route-sales", records: ["ebay"], params: { into: "PayPal Business" } }, { person: OWNER });
    expect(routed.text).toMatch(/not connected/);
    await make("add-report", "saved-report-1", { name: "Board pack" });
    const second = await tool("propose_change").run({ action: "add-report", params: { name: "Board pack" } }, { person: OWNER });
    expect(second.text).toMatch(/another saved report is called that/);
  });

  it("finds a record by the name its owner types, and opens its page", async () => {
    const { tool } = start();
    const loose = await tool("propose_change").run({ action: "edit-customer", records: ["zenith industries"], params: { terms: "Net 60" } }, { person: OWNER });
    expect(loose.preview?.title ?? loose.questions?.questions[0].id).toBeTruthy();
    const opened = await tool("open_page").run({ kind: "products", record: "work boots" }, { person: OWNER });
    expect(opened.open?.path).toMatch(/\/products\/work-boots$/);
    /* A service not connected yet is connected by name, and is nobody's to edit until it is. */
    const edit = await tool("propose_change").run({ action: "edit-storefront", records: ["Etsy"], params: { status: "Paused" } }, { person: OWNER });
    expect(edit.preview).toBeUndefined();
    const connect = await tool("propose_change").run({ action: "add-storefront", records: ["Etsy"] }, { person: OWNER });
    expect(connect.error).toBeUndefined();
  });
});

describe("the Shop's figures, read as its pages show them", () => {
  const json = (text: string) => JSON.parse(text) as Record<string, unknown>;

  it("gives a product, a customer, a storefront and an account the figures their tables show, and keeps none of them", async () => {
    const { tool, make, store } = start();
    const { productRows, customerRows, accountRows } = await import("./rollups");
    const page = { products: new Map(productRows(ledgerRows()).map((row) => [String(row.id), row.values])), customers: new Map(customerRows(ledgerRows()).map((row) => [String(row.id), row.values])), accounts: new Map(accountRows(ledgerRows()).map((row) => [String(row.id), row.values])) };
    const first = async (kind: string, args: Values) => (json((await tool("find_records").run({ kind, limit: 1, ...args }, { person: OWNER })).text).records as Values[])[0];
    /* The best seller, by the page's own figure: sorted by a field nobody keeps. */
    const top = await first("products", { sort: "netRevenue", order: "desc" });
    expect(top.netRevenue).toBe(page.products.get(String(top.name))!.netRevenue);
    expect(top.units).toBe(page.products.get(String(top.name))!.units);
    const zenith = await first("customers", { search: "Zenith Industries Ltd" });
    expect(zenith.netRevenue).toBe(page.customers.get("Zenith Industries Ltd")!.netRevenue);
    const checking = await first("accounts", { search: "Chase Business Checking" });
    expect(checking.balance).toBe(page.accounts.get("Chase Business Checking")!.balance);
    /* A change to the record writes what it moves and nothing worked out. */
    await make("edit-customer", "zenith-industries-ltd", { terms: "Net 60" });
    const kept = JSON.stringify(await store.get(["data:owner"]));
    expect(kept).not.toMatch(/netRevenue|lastOrder|overdue/);
  });

  it("answers over twenty thousand orders quickly enough to ask twice in a reply", async () => {
    const { tool } = start();
    const began = Date.now();
    for (let turn = 0; turn < 3; turn += 1) await tool("find_records").run({ kind: "products", sort: "units", order: "desc", limit: 3 }, { person: OWNER });
    expect(Date.now() - began).toBeLessThan(3000);
  });
});
