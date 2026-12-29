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
import { describe, expect, it, vi } from "vitest";
import { appTools, createMemoryStore, type AppPreview } from "rift-ds/app/server";
import { ledgerRows } from "@/data/order-ledger";
import { RIFT_ACTIONS, RIFT_ACTION_IDS, type RiftActionId } from "@/lib/order-actions";
import { UNLISTED, seededRecord, seededValues } from "./rift-catalogue";
import { shopApp, shopKindOf } from "./shop/features";
import { createShopBridge } from "./shop/bridge";
import { createShopServer, shopPerson } from "./shop/server";

/* Each of these lays twenty thousand orders under a Shop and reads them through the framework: well inside a second on a laptop, and past the default five on a shared CI runner with every other test file running beside it. */
vi.setConfig({ testTimeout: 30_000 });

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

/*
 * The Shop's own rules, held for an agent through the demo tools as they are for Rift AI: what a record of the person's own
 * may be called and hold, what is found by the name a person gives, what a block stops, and what a sequence carries from one
 * step to the next. Each was first proved on the Shop's own engine, which is gone; these are the same asks on the framework.
 */
describe("the Shop's rules, for an agent through the demo tools", () => {
  const AGENT = "Test agent";
  type Answer = Record<string, unknown> & { refused?: boolean; error?: string; plan_id?: string; change_id?: string };
  /* An agent the owner always allows everything, unless a test says otherwise: what asks first is the framework's own test. */
  const open = async (allow = true) => {
    const store = createMemoryStore();
    const server = createShopServer({ store });
    const { pairing, tools } = createShopBridge({ server, store });
    const code = await pairing.codeFor("visitor");
    const owner = shopPerson("visitor");
    const { agent } = await pairing.join(code, AGENT);
    const permit = (action: string, permission: "always" | "ask" | "blocked") => server.setPermission(owner, agent.id, action, permission);
    if (allow) for (const id of RIFT_ACTION_IDS) await permit(id, "always");
    /* A refusal is an answer here, in the words the agent is given. */
    const preview = async (asked: Values): Promise<Answer> => {
      try {
        return (await tools.preview({ store: code, agent_name: AGENT, ...asked })) as Answer;
      } catch (error) {
        return { refused: true, error: (error as Error).message };
      }
    };
    const change = async (action: string, given: Values): Promise<Answer> => {
      const planned = await preview({ action, ...given });
      if (planned.refused || !planned.plan_id) return { ...planned, refused: true };
      return (await tools.apply({ store: code, agent_name: AGENT, plan_id: planned.plan_id })) as Answer;
    };
    const undo = (change_id?: string) => tools.undo({ store: code, agent_name: AGENT, change_id });
    const now = async (kind: string, id: string) => (await server.pick!(owner, kind, [id]))[0]?.values as Values;
    const named = async (kind: string) => ((await tools.query({ store: code, agent_name: AGENT, table: kind, list_orders: true })) as unknown as { rows: Values[] }).rows.map((row) => row.name);
    return { server, tools, code, owner, permit, preview, change, undo, now, named };
  };

  it("says a name is taken, starts a place taken again clean, and takes a plan about nobody", async () => {
    const h = await open();
    /* One of that name is there: said so, never as a list that is full. */
    expect((await h.change("add-customer", { params: { name: "Wayne Industries Ltd" } })).error).toMatch(/already there/);
    const first = await h.change("add-customer", { params: { name: "Bluebird Bakery", contact: "Ada Lin", terms: "Net 60" } });
    expect(first.refused).toBeUndefined();
    await h.change("delete-customer", { record_ids: ["own-customer-1"] });
    /* Another name takes the place: nothing of the last one stays, and the plan says who is added. */
    const planned = await h.preview({ action: "add-customer", params: { name: "Finch Florists" } });
    expect(planned.title).toMatch(/Finch Florists/);
    await h.tools.apply({ store: h.code, agent_name: AGENT, plan_id: planned.plan_id });
    expect(await h.now("customers", "own-customer-1")).toMatchObject({ name: "Finch Florists", contact: null, terms: null });
    /* A plan of the person's own kind is about nobody. */
    expect((await h.change("add-plan", { params: { kind: "Trade show", date: "2026-11-12" } })).refused).toBeUndefined();
  });

  it("keeps a person's own answer as it was first written, and refuses the name the app gives an unnamed report", async () => {
    const h = await open();
    await h.change("edit-customer", { record_ids: ["wayne-industries-ltd"], params: { segment: "Film studio" } });
    await h.change("edit-customer", { record_ids: ["umbrella-retail-ltd"], params: { segment: "film STUDIO" } });
    expect((await h.now("customers", "umbrella-retail-ltd")).segment).toBe("Film studio");
    expect((await h.change("add-report", { params: { name: "New report" } })).error).toMatch(/cannot be/);
  });

  it("takes a later step that names a record an earlier step adds", async () => {
    const h = await open();
    const planned = await h.preview({ steps: [{ action: "add-customer", params: { name: "Bluebird Bakery" } }, { action: "add-plan", params: { kind: "follow-up", about: "Bluebird Bakery", date: "2026-11-10" } }] });
    expect(planned.refused, planned.error).toBeUndefined();
    await h.tools.apply({ store: h.code, agent_name: AGENT, plan_id: planned.plan_id });
    const plans = ((await h.tools.query({ store: h.code, agent_name: AGENT, table: "plans", list_orders: true })) as unknown as { rows: Values[] }).rows;
    expect(plans.map((row) => row.name).join(" | ")).toMatch(/Bluebird Bakery/);
  });

  it("tells an agent as a change is worked out that it does blocked work", async () => {
    const h = await open();
    await h.permit("adjust-price", "blocked");
    const planned = await h.preview({ action: "edit-product", record_ids: ["task-chair"], params: { price: "199.00" } });
    expect(String(planned.next)).toMatch(/blocked/);
    expect(String(planned.next)).not.toMatch(/always allows/);
  });

  it("stops a blocked action, a change that does its work, and a sequence that holds it", async () => {
    const { permit, preview, server, owner, tools, code, now } = await open();
    await permit("adjust-price", "blocked");
    expect((await preview({ action: "adjust-price", record_ids: ["Task chair"], params: { percent: "10" } })).error).toMatch(/Change prices is blocked/);
    expect((await preview({ steps: [{ action: "edit-product", record_ids: ["Task chair"], params: { category: "Grocery" } }, { action: "adjust-price", record_ids: ["Task chair"], params: { percent: "10" } }] })).error).toMatch(/Change prices is blocked/);
    /* An edit that sets a price is a price change: it is refused as one, and nothing moves. One that sets none is not. */
    const before = (await now("products", "task-chair")).price;
    const priced = await preview({ action: "edit-product", record_ids: ["Task chair"], params: { price: "219.00" } });
    expect((await server.look(owner, String(priced.plan_id))).step).toEqual({ step: "refuse", by: "adjust-price" });
    await expect(tools.apply({ store: code, agent_name: AGENT, plan_id: String(priced.plan_id) })).rejects.toThrow(/Change prices is blocked/);
    expect((await now("products", "task-chair")).price).toBe(before);
    expect((await preview({ action: "edit-product", record_ids: ["Task chair"], params: { category: "Office supplies" } })).plan_id).toBeTruthy();
    /* Cancelling refunds what was paid, so a block on refunds stops it. */
    await permit("refund", "blocked");
    expect((await preview({ action: "cancel", order_ids: [placedAndPaid] })).error).toMatch(/includes Refund, which is blocked/);
  });

  it("asks first where another action's work does, though its own is always allowed", async () => {
    const { preview, server, owner } = await open(false);
    const routed = await preview({ action: "edit-storefront", record_ids: ["eBay"], params: { into: "Bank of America Savings" } });
    expect((await server.look(owner, String(routed.plan_id))).step).toEqual({ step: "ask", because: "first" });
  });

  it("keeps what a new customer was given and leaves the rest blank, and finds it by its name from then on", async () => {
    const { change, now, tools, code } = await open();
    await change("add-customer", { params: { name: "Bluebird Bakery", contact: "Ada Lin", segment: "Enterprise" } });
    expect(await now("customers", "own-customer-1")).toMatchObject({ listed: true, name: "Bluebird Bakery", contact: "Ada Lin", email: null, phone: null, segment: "Enterprise", region: null, accountOwner: null, terms: null, creditLimit: null });
    /* In any case, and under the new name once it is renamed. */
    await change("edit-customer", { record_ids: ["bluebird bakery"], params: { email: "hello@bluebird.example", phone: "(212) 555-0123" } });
    await change("edit-customer", { record_ids: ["Bluebird Bakery"], params: { name: "Bluebird & Sons" } });
    expect(await now("customers", "own-customer-1")).toMatchObject({ name: "Bluebird & Sons", email: "hello@bluebird.example", phone: "(212) 555-0123" });
    const found = JSON.stringify(await tools.query({ store: code, agent_name: AGENT, table: "customers", list_orders: true, search: "Bluebird" }));
    expect(found).toContain("Bluebird & Sons");
    expect(found).not.toMatch(/"null"|North America/);
    /* A name in any script. */
    await change("add-customer", { params: { name: "青い鳥" } });
    await change("edit-customer", { record_ids: ["青い鳥"], params: { terms: "Net 60" } });
    expect(await now("customers", "own-customer-2")).toMatchObject({ name: "青い鳥", terms: "Net 60" });
  });

  it.each([
    [{}, /name/],
    [{ name: "Task chair" }, /products/],
    [{ name: "New customer" }, /name/],
    [{ name: "own-customer-3" }, /app uses/],
    [{ name: "ORD-1019956" }, /app uses/],
    [{ name: "<b>Bluebird</b>" }, /cannot hold/],
    [{ name: "www.bluebird.example" }, /link/],
    [{ name: "Bluebird", email: "not an address" }, /email address/],
    [{ name: "Bluebird", phone: "call me" }, /phone number/],
  ])("refuses a new customer given %j", async (params, why) => {
    const { change, now } = await open();
    const answer = await change("add-customer", { params });
    expect(answer.refused).toBe(true);
    expect(answer.error).toMatch(why);
    expect((await now("customers", "own-customer-1")).listed).toBe(false);
  });

  it("gives a customer a name no other has, and leaves one with orders the name they carry", async () => {
    const { change, now } = await open();
    await change("add-customer", { params: { name: "Bluebird Bakery" } });
    await change("add-customer", { params: { name: "Finch Florists" } });
    expect((await change("edit-customer", { record_ids: ["Finch Florists"], params: { name: "Bluebird Bakery" } })).error).toMatch(/another customer/);
    expect((await change("edit-customer", { record_ids: ["Wayne Industries Ltd"], params: { name: "Wayne Co" } })).error).toMatch(/orders carry it/);
    /* Who to reach there is theirs to change, one customer at a time. */
    await change("edit-customer", { record_ids: ["Wayne Industries Ltd"], params: { contact: "Ada Lin" } });
    expect((await now("customers", "wayne-industries-ltd")).contact).toBe("Ada Lin");
    expect((await change("edit-customer", { record_ids: ["Wayne Industries Ltd", "Wonka Supply Co"], params: { contact: "Ada Lin" } })).error).toMatch(/one customer at a time/);
  });

  it("brings a deleted customer back as it was, by its name", async () => {
    const { change, now } = await open();
    await change("add-customer", { params: { name: "Bluebird Bakery", contact: "Ada Lin", terms: "Net 60" } });
    await change("delete-customer", { record_ids: ["Bluebird Bakery"] });
    expect((await now("customers", "own-customer-1")).listed).toBe(false);
    await change("add-customer", { params: { name: "Bluebird Bakery" } });
    expect(await now("customers", "own-customer-1")).toMatchObject({ listed: true, contact: "Ada Lin", terms: "Net 60" });
    /* One that came with the business, and has orders, too. */
    await change("delete-customer", { record_ids: ["Wayne Industries Ltd"] });
    await change("add-customer", { params: { name: "Wayne Industries Ltd" } });
    expect((await now("customers", "wayne-industries-ltd")).listed).toBe(true);
    expect((await now("customers", "own-customer-2")).listed).toBe(false);
  });

  it("takes a product of any kind, on the storefronts the business has and no other, and reprices it only once it has a price", async () => {
    const { change, now } = await open();
    await change("add-product", { params: { name: "Nuclear powered rocket ship", category: "Spacecraft", price: "250000000" } });
    expect(await now("products", "own-product-1")).toMatchObject({ listed: true, name: "Nuclear powered rocket ship", category: "Spacecraft", price: 250_000_000, cost: null, description: null, storefronts: [] });
    await change("add-product", { params: { name: "Garden gnome", storefronts: ["shopify", "ebay"] } });
    expect((await now("products", "own-product-2")).storefronts).toEqual(["shopify", "ebay"]);
    expect((await change("add-product", { params: { name: "Pink flamingo", storefronts: [UNLISTED.storefronts[0].value] } })).error).toMatch(/not one of the storefronts the business has/);
    expect((await change("add-product", { params: { name: "Pink flamingo", storefronts: ["Dave's Corner Shop"] } })).error).toMatch(/must be|one of/);
    expect((await change("adjust-price", { record_ids: ["Garden gnome"], params: { percent: "10" } })).refused).toBe(true);
    await change("edit-product", { record_ids: ["garden gnome"], params: { price: "20", name: "Garden gnome XL" } });
    await change("adjust-price", { record_ids: ["Garden gnome XL"], params: { percent: "10" } });
    expect(await now("products", "own-product-2")).toMatchObject({ name: "Garden gnome XL", price: 22 });
    /* A product that came with the business takes a description, and keeps the name its orders carry. */
    await change("edit-product", { record_ids: ["Task chair"], params: { description: "Our best seller." } });
    expect((await now("products", "task-chair")).description).toBe("Our best seller.");
    expect((await change("edit-product", { record_ids: ["Task chair"], params: { name: "Desk chair" } })).error).toMatch(/orders carry it/);
  });

  it.each([
    [{}, /name/],
    [{ name: "Wayne Industries Ltd" }, /customers/],
    [{ name: "???" }, /name/i],
    [{ name: "Garden gnome", price: "-5" }, /price/i],
    [{ name: "Garden gnome", category: "https://spam.example" }, /link/],
    [{ name: "Garden gnome", description: "<script>" }, /cannot hold/],
  ])("refuses a new product given %j", async (params, why) => {
    const { change, now } = await open();
    const answer = await change("add-product", { params });
    expect(answer.refused).toBe(true);
    expect(answer.error).toMatch(why);
    expect((await now("products", "own-product-1")).listed).toBe(false);
  });

  it("keeps an answer of the person's own where a list is only a start, and holds what must be one of a list to it", async () => {
    const { change, now } = await open();
    await change("edit-customer", { record_ids: ["Wayne Industries Ltd"], params: { segment: "Film studio", accountOwner: "Dana Fox", terms: "Net 75" } });
    expect(await now("customers", "wayne-industries-ltd")).toMatchObject({ segment: "Film studio", accountOwner: "Dana Fox", terms: "Net 75" });
    /* One of the list's own, typed in another case, is that one. */
    await change("edit-customer", { record_ids: ["Wonka Supply Co"], params: { region: "europe" } });
    expect((await now("customers", "wonka-supply-co")).region).toBe("Europe");
    expect((await change("edit-customer", { record_ids: ["Wayne Industries Ltd"], params: { terms: "whenever" } })).error).toMatch(/Net/);
    expect((await change("edit-customer", { record_ids: ["Wayne Industries Ltd"], params: { segment: "???" } })).error).toMatch(/Segment/);
    expect((await change("edit-storefront", { record_ids: ["eBay"], params: { status: "Closed" } })).error).toMatch(/must be one of/);
  });

  it.each([["add-storefront", "Dave's Corner Shop"], ["add-account", "Bank of Dave"]])("%s %s, a service the app does not connect to, is refused by its name", async (action, name) => {
    const { preview } = await open();
    const answer = await preview({ action, record_ids: [name] });
    expect(answer.refused).toBe(true);
    expect(answer.error).toContain(name);
  });

  it("refuses an account not connected and a storefront not added, unless a step before adds it", async () => {
    const { preview } = await open();
    const route = { action: "route-sales", record_ids: ["eBay"], params: { into: "PayPal Business" } };
    const sell = { action: "sell-on", record_ids: ["Task chair"], params: { storefront: "etsy" } };
    expect((await preview(route)).error).toContain("not connected");
    expect((await preview(sell)).error).toContain("Add it first");
    expect((await preview({ steps: [{ action: "add-account", record_ids: ["PayPal Business"] }, route, { action: "add-storefront", record_ids: ["Etsy"] }, sell] })).plan_id).toBeTruthy();
  });

  it("takes a sequence over any records in any mix, a later step seeing an earlier one, and undoes it together", async () => {
    const { preview, tools, code, undo, now } = await open();
    const before = Number((await now("products", "task-chair")).price);
    const planned = await preview({
      steps: [
        { action: "add-storefront", record_ids: ["Etsy"] },
        { action: "edit-storefront", record_ids: ["Etsy"], params: { status: "Paused" } },
        { action: "adjust-price", record_ids: ["Task chair"], params: { percent: "10" } },
        { action: "adjust-price", record_ids: ["Task chair"], params: { percent: "10" } },
      ],
    });
    expect(planned.error).toBeUndefined();
    const done = (await tools.apply({ store: code, agent_name: AGENT, plan_id: String(planned.plan_id) })) as Answer;
    expect(done.applied).toBe(true);
    expect(await now("storefronts", "etsy")).toMatchObject({ listed: true, status: "Paused" });
    expect(Number((await now("products", "task-chair")).price)).toBeCloseTo(before * 1.21, 1);
    await undo(done.change_id);
    expect((await now("storefronts", "etsy")).listed).toBe(false);
    expect(Number((await now("products", "task-chair")).price)).toBe(before);
  });

  it("undoes one field after a later change to another, and nothing once a later change owns it all", async () => {
    const { change, undo, now } = await open();
    const { price, category } = await now("products", "task-chair");
    const first = await change("edit-product", { record_ids: ["Task chair"], params: { price: "100.00" } });
    await change("edit-product", { record_ids: ["Task chair"], params: { category: category === "Grocery" ? "Apparel" : "Grocery" } });
    expect((await undo(first.change_id)).undone).toBe(true);
    expect((await now("products", "task-chair")).price).toBe(price);
    expect((await now("products", "task-chair")).category).not.toBe(category);
    const second = await change("edit-product", { record_ids: ["Task chair"], params: { price: "100.00" } });
    await change("edit-product", { record_ids: ["Task chair"], params: { price: "90.00" } });
    await expect(undo(second.change_id)).rejects.toThrow(/nothing of it left to undo/);
    expect((await now("products", "task-chair")).price).toBe(90);
  });

  it("saves a report under the name a person gives it, which only they change, and which no other report has", async () => {
    const { change, preview, undo, named } = await open();
    await change("add-report", { params: { group: "region", name: "  Board\npack " } });
    expect(await named("reports")).toEqual(["Board pack"]);
    /* Its settings move under it and the name stays, found in any case. */
    await change("edit-report", { record_ids: ["board PACK"], params: { group: "carrier" } });
    expect(await named("reports")).toEqual(["Board pack"]);
    /* Taken, whoever asks and in whatever case. */
    for (const taken of ["board pack", "Profit and Loss", "saved-report-3"]) {
      const refused = await preview({ action: "add-report", params: { group: "region", name: taken } });
      expect(refused.error, taken).toContain("Name cannot be");
    }
    /* Renamed, and undo puts the old name back. */
    const renamed = await change("edit-report", { record_ids: ["Board pack"], params: { name: "Investor update" } });
    expect(await named("reports")).toEqual(["Investor update"]);
    await undo(renamed.change_id);
    expect(await named("reports")).toEqual(["Board pack"]);
    /* Deleted, it is gone, and undo brings it back. */
    const gone = await change("delete-report", { record_ids: ["Board pack"] });
    expect(await named("reports")).toEqual([]);
    await undo(gone.change_id);
    expect(await named("reports")).toEqual(["Board pack"]);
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

  it("holds a destructive change to several records for the person, though the action is always allowed", async () => {
    const { tool, server } = start();
    await server.setPermission(OWNER, "assistant", "delete-product", "always");
    const one = await tool("propose_change").run({ action: "delete-product", records: ["task-chair"] }, { person: OWNER, said: ["delete the task chair"] });
    expect(one.preview?.status).toBe("confirmed");
    const two = await tool("propose_change").run({ action: "delete-product", records: ["work-boots", "air-compressor"] }, { person: OWNER, said: ["delete work boots and the air compressor"] });
    expect(two.preview?.status).toBe("open");
  });

  it("reaches every record only when the person said all, and takes a record their words plainly name", async () => {
    const { tool } = start();
    const propose = (args: Values, said: string) => tool("propose_change").run(args, { person: OWNER, said: [said] });
    /* The assistant's word that it is for all of them is held to the person's own. */
    const vague = await propose({ action: "delete-customer", all: true }, "remove umbrella from customers");
    expect(vague.preview).toBeUndefined();
    expect(vague.questions?.questions[0].id).toBe("record");
    const every = await propose({ action: "adjust-price", all: true, params: { percent: 5 } }, "put all prices up 5%");
    expect(every.preview?.ids.length).toBeGreaterThan(1);
    /* A service named by its brand in the message, and in nothing the tool was given, is the one connected. */
    const named = await propose({ action: "add-account" }, "connect paypal");
    expect(named.preview?.title ?? named.text).toMatch(/PayPal/);
    /* A common word inside a longer name picks nothing. */
    const loose = await propose({ action: "delete-account" }, "remove one of the bank accounts");
    expect(loose.preview).toBeUndefined();
  });

  it("asks by how sure the request is: the rest for a bare one, nothing for one that came with most of it", async () => {
    const { tool } = start();
    const run = (input: Values, said: string) => tool("propose_change").run(input, { person: OWNER, said: [said] });
    /* A usual answer given says little of what else is known: the rest of the form is still asked, with what was heard said back as a person reads it. */
    const bare = await run({ action: "add-customer", params: { name: "rosies diner", terms: "Net 30" } }, "add rosies diner as a customer, net 30");
    expect(bare.preview).toBeUndefined();
    expect(bare.questions?.questions.map((question) => question.id)).toEqual(["contact", "email", "phone"]);
    /* Most of it given: made as it stands, and the usual answer left out is said as not set, never one more question. */
    const sure = await run({ action: "add-customer", params: { name: "Bob Smith", email: "bobsmith@mail.example", phone: "222 222 1111" } }, "create a new customer bob smith email is bobsmith@mail.example 222 222 1111");
    expect(sure.questions).toBeUndefined();
    expect(sure.preview).toBeDefined();
    expect(json(sure.text).not_set).toContain("Payment terms");
    /* An amount is said back as money. */
    const mug = await run({ action: "add-product", params: { name: "Camp mug", cost: "4.00" }, asking: ["price"] }, "add a product camp mug, costs us 4 bucks, price somewhere cheap");
    expect(mug.questions?.intro).toContain("Cost $4.00");
    /* Named with no value on a new record that is mostly blank: asked with the rest, in one set. */
    expect(mug.questions?.questions.map((question) => question.id)).toEqual(["category", "description", "price", "storefronts"]);
  });

  it("makes a batch of new records as given, and still asks one its usual answer", async () => {
    const { tool } = start();
    const run = (changes: Values[], said: string) => tool("propose_changes").run({ changes }, { person: OWNER, said: [said] });
    const three = await run([{ action: "add-product", params: { name: "mug", price: "12.00" } }, { action: "add-product", params: { name: "t-shirt", price: "25.00" } }, { action: "add-product", params: { name: "sticker pack", price: "5.00" } }], "Add 3 products: mug $12, t-shirt $25, sticker pack $5");
    expect(three.questions).toBeUndefined();
    expect(three.preview?.steps).toHaveLength(3);
    const two = await run([{ action: "add-customer", params: { name: "Bluebird Bakery", contact: "Ada Lin" } }, { action: "add-plan", params: { kind: "follow-up", about: "Bluebird Bakery", date: "2026-11-10" } }], "Add Bluebird Bakery as a customer, contact Ada Lin, and plan a follow-up with them on November 10");
    expect(two.preview).toBeUndefined();
    expect(two.questions?.questions.map((question) => question.id)).toEqual(["terms"]);
  });

  it("takes the record a message names whole, past a comma and past a search of part of its name", async () => {
    const { tool } = start();
    const run = (name: string, input: Values, said: string) => tool(name).run(input, { person: OWNER, said: [said] });
    /* A comma after the name is not part of it. */
    const etsy = await run("propose_change", { action: "add-storefront", asking: ["into"] }, "add etsy, not sure which account it should pay into, what are my options");
    expect(etsy.questions?.questions.map((question) => question.id)).toEqual(["into"]);
    const both = await run("propose_changes", { changes: [{ action: "add-storefront", params: { into: "Bank of America Savings" } }, { action: "sell-on", records: ["work-boots"], params: { storefront: "etsy" } }] }, "Connect Etsy, sell Work boots on it and pay it into Bank of America Savings");
    expect(both.questions).toBeUndefined();
    expect(both.preview?.steps).toHaveLength(2);
    /* The search finds its neighbour too; the person wrote one name out whole. */
    const one = await run("propose_change", { action: "delete-customer", search: "Umbrella Retail" }, "take umbrella retail ltd off our customers");
    expect(one.preview?.title).toBe("Delete customer: Umbrella Retail Ltd");
    /* Asked for by part of the name alone, the search stands. */
    const many = await run("propose_change", { action: "delete-customer", search: "Umbrella Retail" }, "delete the umbrella retail customers");
    expect(many.preview?.title).toBe("Delete customer: 2 customers");
  });

  it("draws the orders' money by the page's own rule, cancelled orders left out", async () => {
    const { tool } = start();
    const drawn = await tool("draw_chart").run({ records: "orders", measures: [{ metric: "sum", column: "netRevenue" }], group_by: "segment" }, { person: OWNER });
    const charted = (drawn.chart?.data ?? []).reduce((sum, row) => sum + Number(row.s0 ?? 0), 0);
    const kept = ledgerRows().filter((row) => row.values.status !== "Cancelled").reduce((sum, row) => sum + Number(row.values.netRevenue), 0);
    const every = ledgerRows().reduce((sum, row) => sum + Number(row.values.netRevenue), 0);
    expect(every).toBeGreaterThan(kept);
    expect(Math.round(charted)).toBe(Math.round(kept));
  });

  it("adds a product, a customer, a report and a plan from what was said, with no record named", async () => {
    const { tool, server } = start();
    const propose = async (action: string, params: Values, said?: string) => {
      /* Said to be all there is: what is asked of a new record with most of its form blank has its own test. */
      const shown = await tool("propose_change").run({ action, params, complete: true }, { person: OWNER, ...(said ? { said: [said] } : {}) });
      if (!shown.preview) throw new Error(`${action} proposed nothing: ${shown.text}`);
      return shown.preview.status === "confirmed" ? shown.preview : server.confirm(OWNER, shown.preview.id);
    };
    expect((await propose("add-product", { name: "Trail mug", category: "Camping", price: "18.00" })).status).toBe("confirmed");
    /* Its usual answer given and nothing else, so the rest would be asked: the person's own words say that is all. */
    expect((await propose("add-customer", { name: "Bluebird Bakery", terms: "Net 30" }, "add Bluebird Bakery on net 30, nothing else")).status).toBe("confirmed");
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
