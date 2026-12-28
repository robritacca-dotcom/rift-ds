import { describe, expect, it } from "vitest";
import { demoApply, demoPreview, demoQuery, startOnStore, demoUndo } from "./mcp";
import { readReport } from "./report-settings";
import { ledgerRows } from "@/data/order-ledger";
import { pageChange, pageUndo, storeEdits } from "./rift";
import { ordersByStorefront, storefrontSummary } from "./rollups";
import { DIRECT_SALES_ID, CATALOGUE_KINDS, UNLISTED, catalogueIds, catalogueRecord, cleanEdit, layEdits, listedRecords, salesSources } from "./rift-catalogue";
import { moneyBehind } from "./rift-money";
import { RECORD_ACTIONS, RECORD_ACTION_IDS, addActionOf, type RecordActionId } from "./rift-record-actions";
import { readStore } from "./store";
import { allowEverything, setPermission } from "./testing";

/*
 * Every action on a product, customer, storefront or account through the MCP
 * tools' own functions: preview changes nothing, apply makes it once, undo puts
 * it back. An action added to the catalogue fails here until it has a row.
 */

type Result = { content: { text: string }[]; isError?: boolean };
const read = (result: Result) => ({ error: Boolean(result.isError), body: JSON.parse(result.content[0].text) });

/* A product that is not yet on one of the storefronts the business has. */
const PLACES = listedRecords("storefronts").map(({ id }) => id);
const NOT_YET = listedRecords("products").find(({ values }) => PLACES.some((id) => !(values.storefronts as string[]).includes(id)))!;

const GIVEN: Partial<Record<RecordActionId, { records: string[]; params?: Record<string, unknown> }>> = {
  "add-product": { records: ["Nuclear powered rocket ship"], params: { description: "Takes six people to Mars and back.", category: "Spacecraft", price: "250000000", storefronts: ["Shopify"] } },
  "edit-product": { records: ["Task chair"], params: { price: "219.00", category: "Office supplies" } },
  "adjust-price": { records: ["Task chair", "Standing desk"], params: { percent: "10" } },
  "sell-on": { records: [String(NOT_YET.values.name)], params: { storefront: PLACES.find((id) => !(NOT_YET.values.storefronts as string[]).includes(id))! } },
  "stop-selling-on": { records: ["Task chair"], params: { storefront: "website" } },
  "delete-product": { records: ["Task chair"] },
  "add-customer": { records: ["Bluebird Bakery"], params: { contact: "Ada Lin", email: "ada@bluebird.example", terms: "Net 45" } },
  "edit-customer": { records: ["Wayne Industries Ltd"], params: { terms: "Net 60" } },
  "delete-customer": { records: ["Wayne Industries Ltd"] },
  "edit-storefront": { records: ["eBay"], params: { status: "Paused" } },
  "delete-storefront": { records: ["eBay"] },
  "route-sales": { records: ["Direct sales", "eBay"], params: { into: "Bank of America Savings" } },
  "edit-account": { records: ["Brex Card"], params: { spendLimit: "60000.00" } },
  "delete-account": { records: ["Brex Card"] },
  "add-plan": { records: ["New plan"], params: { kind: "follow-up", about: "Wayne Industries Ltd", date: "2026-11-10" } },
  "edit-plan": { records: ["Follow-up with Wonka Supply Co, Nov 4"], params: { date: "2026-11-06" } },
  "delete-plan": { records: ["Follow-up with Wonka Supply Co"] },
};

const open = async () => {
  const store = read(await startOnStore({ demo: "rift", agent_name: "Test agent" })).body.store as string;
  await allowEverything(store, "Test agent");
  return store;
};

it("no two records share an id, so a log names one by its id alone", () => {
  const ids = CATALOGUE_KINDS.flatMap((kind) => catalogueIds(kind));
  expect(ids.filter((id, at) => ids.indexOf(id) !== at)).toEqual([]);
});

describe("a change to a record, over MCP", () => {
  /* A saved report is changed and deleted where one was saved first, in its own block below. */
  for (const action of RECORD_ACTION_IDS.filter((id) => id !== "edit-report" && id !== "delete-report")) {
    it(`${action}: previews, applies once and undoes`, async () => {
      const kind = RECORD_ACTIONS[action].entity;
      const given = GIVEN[action] ?? (action === addActionOf(kind) ? { records: [UNLISTED[kind][0].label] } : undefined);
      expect(given, "give the new action a row in GIVEN").toBeDefined();
      const store = await open();
      const preview = read(await demoPreview({ store, action, record_ids: given!.records, params: given!.params } as never));
      expect(preview.body, JSON.stringify(preview.body)).toMatchObject({ applies_to: given!.records.length });
      expect(storeEdits(await readStore(store)).edits).toEqual({});
      const applied = read(await demoApply({ store, plan_id: preview.body.plan_id, agent_name: "Test agent" }));
      expect(applied.error).toBe(false);
      const after = storeEdits(await readStore(store)).edits;
      expect(Object.keys(after)).toHaveLength(given!.records.length);
      expect(read(await demoApply({ store, plan_id: preview.body.plan_id })).body).toEqual(applied.body);
      expect(read(await demoUndo({ store, change_id: applied.body.change_id })).error).toBe(false);
      expect(storeEdits(await readStore(store)).edits).toEqual({});
    });
  }
});

describe("a change that is also another action's", () => {
  const PRICE = { records: ["Task chair"], params: { price: "219.00" } };

  it("is stopped by a block on that action, for an agent and for Rift AI", async () => {
    const store = await open();
    await setPermission(store, "Test agent", "adjust-price", "blocked");
    const preview = (params: Record<string, string>) => demoPreview({ store, action: "edit-product", record_ids: PRICE.records, params, agent_name: "Test agent" } as never);
    expect(read(await preview(PRICE.params)).body.error).toMatch(/Change prices is blocked/);
    expect(read(await preview({ category: "Office supplies" })).error).toBe(false);
    await setPermission(store, "assistant", "adjust-price", "blocked");
    const change = (id: string, params: Record<string, string>) => pageChange(store, { id, action: "edit-product", ids: ["task-chair"], params, source: "chat", once: true });
    await expect(change("page-change-0001", PRICE.params)).rejects.toThrow(/Change prices is blocked/);
    await expect(change("page-change-0002", { category: "Office supplies" })).resolves.toBeDefined();
  });

  it("asks first where that action does, though its own is always allowed", async () => {
    const store = read(await startOnStore({ demo: "rift", agent_name: "Test agent" })).body.store as string;
    const { body } = read(await demoPreview({ store, action: "edit-storefront", record_ids: ["eBay"], params: { into: "Bank of America Savings" }, agent_name: "Test agent" } as never));
    expect(read(await demoApply({ store, plan_id: body.plan_id, agent_name: "Test agent" })).body).toMatchObject({ applied: false, needs_approval: true });
    const asks = Object.values((await readStore(store)).asks ?? {});
    expect(asks).toMatchObject([{ action: "edit-storefront", actions: ["route-sales"] }]);
  });
});

describe("a customer added ahead of buying", () => {
  const orders = async (store: string) => JSON.stringify(read(await demoPreview({ store, action: "add-customer", record_ids: ["Bluebird Bakery"] } as never)).body);

  it("says it has no orders yet", async () => {
    expect(await orders(await open())).toContain("None yet");
  });
});

describe("a customer of the person's own", () => {
  const change = async (store: string, action: string, given: Record<string, unknown>) => {
    const preview = read(await demoPreview({ store, action, ...given } as never));
    if (preview.error || !preview.body.plan_id) return { ...preview.body, refused: true };
    const applied = read(await demoApply({ store, plan_id: preview.body.plan_id, agent_name: "Test agent" }));
    expect(applied.error, JSON.stringify(applied.body)).toBe(false);
    return applied.body;
  };
  const edits = async (store: string) => storeEdits(await readStore(store)).edits as Record<string, Record<string, unknown>>;
  const customer = async (store: string, id = "own-customer-1") => catalogueRecord(id, await edits(store))!;
  const add = (store: string, params: Record<string, string>) => change(store, "add-customer", { params });

  it("keeps what was given and leaves the rest blank", async () => {
    const store = await open();
    await add(store, { name: "Bluebird Bakery", contact: "Ada Lin", segment: "Enterprise" });
    expect(await customer(store)).toMatchObject({ listed: true, name: "Bluebird Bakery", contact: "Ada Lin", email: null, phone: null, segment: "Enterprise", region: null, accountOwner: null, terms: null, creditLimit: null });
    const listed = read(await demoQuery({ store, table: "customers", list_orders: true, search: "Bluebird" } as never));
    expect(JSON.stringify(listed.body)).not.toMatch(/"null"|North America|Okafor/);
  });

  it("is found, changed and renamed by the name it was given", async () => {
    const store = await open();
    await add(store, { name: "Bluebird Bakery" });
    await change(store, "edit-customer", { record_ids: ["bluebird bakery"], params: { email: "hello@bluebird.example", phone: "(212) 555-0123" } });
    await change(store, "edit-customer", { record_ids: ["Bluebird Bakery"], params: { name: "Bluebird & Sons" } });
    expect(await customer(store)).toMatchObject({ name: "Bluebird & Sons", email: "hello@bluebird.example", phone: "(212) 555-0123" });
    const found = read(await demoQuery({ store, table: "customers", list_orders: true, search: "Bluebird" } as never));
    expect(JSON.stringify(found.body)).toContain("Bluebird & Sons");
  });

  it("takes a name in any script", async () => {
    const store = await open();
    await add(store, { name: "青い鳥" });
    await change(store, "edit-customer", { record_ids: ["青い鳥"], params: { terms: "Net 60" } });
    expect(await customer(store)).toMatchObject({ name: "青い鳥", terms: "Net 60" });
  });

  it.each([
    [{}, /name/],
    [{ name: "Wayne Industries Ltd" }, /already/],
    [{ name: "Task chair" }, /products/],
    [{ name: "New customer" }, /name/],
    [{ name: "own-customer-3" }, /app uses/],
    [{ name: "ORD-1019956" }, /app uses/],
    [{ name: "<b>Bluebird</b>" }, /cannot hold/],
    [{ name: "www.bluebird.example" }, /link/],
    [{ name: "Bluebird", email: "not an address" }, /email address/],
    [{ name: "Bluebird", phone: "call me" }, /phone number/],
  ])("refuses %j", async (params, why) => {
    const store = await open();
    const answer = await add(store, params as Record<string, string>);
    expect(answer.refused).toBe(true);
    expect(JSON.stringify(answer)).toMatch(why);
    expect(await edits(store)).toEqual({});
  });

  it("goes by a name no other one has", async () => {
    const store = await open();
    await add(store, { name: "Bluebird Bakery" });
    expect(JSON.stringify(await add(store, { name: "BLUEBIRD BAKERY" }))).toMatch(/already/);
    await add(store, { name: "Finch Florists" });
    expect(JSON.stringify(await change(store, "edit-customer", { record_ids: ["Finch Florists"], params: { name: "Bluebird Bakery" } }))).toMatch(/another customer/);
  });

  it("leaves a customer with orders the name they carry, but takes who to reach there", async () => {
    const store = await open();
    expect(JSON.stringify(await change(store, "edit-customer", { record_ids: ["Wayne Industries Ltd"], params: { name: "Wayne Co" } }))).toMatch(/orders carry it/);
    await change(store, "edit-customer", { record_ids: ["Wayne Industries Ltd"], params: { contact: "Ada Lin" } });
    expect((await customer(store, "wayne-industries-ltd")).contact).toBe("Ada Lin");
    expect(JSON.stringify(await change(store, "edit-customer", { record_ids: ["Wayne Industries Ltd", "Wonka Supply Co"], params: { contact: "Ada Lin" } }))).toMatch(/one customer at a time/);
  });

  it("comes back as it was, and a place taken again keeps nothing of who had it", async () => {
    const store = await open();
    await add(store, { name: "Bluebird Bakery", contact: "Ada Lin", terms: "Net 60" });
    await change(store, "delete-customer", { record_ids: ["Bluebird Bakery"] });
    await add(store, { name: "Bluebird Bakery" });
    expect(await customer(store)).toMatchObject({ listed: true, contact: "Ada Lin", terms: "Net 60" });
    await change(store, "delete-customer", { record_ids: ["Bluebird Bakery"] });
    await add(store, { name: "Finch Florists" });
    expect(await customer(store)).toMatchObject({ name: "Finch Florists", contact: null, terms: null });
  });

  it("brings back one with orders that was deleted, by its name", async () => {
    const store = await open();
    await change(store, "delete-customer", { record_ids: ["Wayne Industries Ltd"] });
    await add(store, { name: "Wayne Industries Ltd" });
    expect(await customer(store, "wayne-industries-ltd")).toMatchObject({ listed: true });
    expect(Object.keys(await edits(store))).toEqual(["wayne-industries-ltd"]);
  });

  it("is added and planned on in one go, and the plan goes by its name", async () => {
    const store = await open();
    const preview = read(await demoPreview({ store, steps: [{ action: "add-customer", params: { name: "Bluebird Bakery" } }, { action: "add-plan", record_ids: ["New plan"], params: { kind: "follow-up", about: "Bluebird Bakery", date: "2026-11-10" } }] } as never));
    expect(preview.error, JSON.stringify(preview.body)).toBe(false);
    expect(JSON.stringify(preview.body)).toContain("Follow-up with Bluebird Bakery");
    expect(JSON.stringify(preview.body)).not.toMatch(/New customer|own-customer/);
    await demoApply({ store, plan_id: preview.body.plan_id, agent_name: "Test agent" });
    const now = await edits(store);
    expect(listedRecords("plans", now).map(({ values }) => values.name).join()).toContain("Follow-up with Bluebird Bakery");
    /* Renamed, the plan goes by the new name, and nothing of the reading is kept. */
    await change(store, "edit-customer", { record_ids: ["Bluebird Bakery"], params: { name: "Finch Florists" } });
    expect(listedRecords("plans", await edits(store)).map(({ values }) => values.name).join()).toContain("Follow-up with Finch Florists");
    expect(JSON.stringify(await edits(store))).not.toContain("called");
  });

  it("is only as good as its shape when a browser sends it", () => {
    expect(cleanEdit("customers", { listed: true, name: "Bluebird Bakery", email: "nope", phone: "555 0123 000", contact: "<i>" }, "own-customer-1")).toEqual({ listed: true, name: "Bluebird Bakery", phone: "555 0123 000" });
    expect(cleanEdit("customers", { name: "Wayne Co", contact: "Ada Lin" }, "wayne-industries-ltd")).toEqual({ contact: "Ada Lin" });
  });
});

describe("a product of the person's own", () => {
  const change = async (store: string, action: string, given: Record<string, unknown>) => {
    const preview = read(await demoPreview({ store, action, ...given } as never));
    if (preview.error || !preview.body.plan_id) return { ...preview.body, refused: true };
    return read(await demoApply({ store, plan_id: preview.body.plan_id, agent_name: "Test agent" })).body;
  };
  const edits = async (store: string) => storeEdits(await readStore(store)).edits as Record<string, Record<string, unknown>>;
  const product = async (store: string, id = "own-product-1") => catalogueRecord(id, await edits(store))!;

  it("can be anything they sell, in a category of their own, and what was left out stays blank", async () => {
    const store = await open();
    await change(store, "add-product", { params: { name: "Nuclear powered rocket ship", category: "Spacecraft", price: "250000000" } });
    expect(await product(store)).toMatchObject({ listed: true, name: "Nuclear powered rocket ship", category: "Spacecraft", price: 250_000_000, cost: null, description: null, storefronts: [] });
    const listed = JSON.stringify(read(await demoQuery({ store, table: "products", list_orders: true, search: "rocket" } as never)).body);
    expect(listed).toContain("Spacecraft");
    expect(listed).not.toContain('"null"');
  });

  it("goes on the storefronts the business has, by their names, and on no other", async () => {
    const store = await open();
    await change(store, "add-product", { params: { name: "Garden gnome", storefronts: ["Shopify", "eBay"] } });
    expect((await product(store)).storefronts).toEqual(["shopify", "ebay"]);
    const away = UNLISTED.storefronts[0];
    expect(JSON.stringify(await change(store, "add-product", { params: { name: "Pink flamingo", storefronts: [away.value] } }))).toMatch(/not one of the storefronts the business has/);
    expect(JSON.stringify(await change(store, "add-product", { params: { name: "Pink flamingo", storefronts: ["Dave's Corner Shop"] } }))).toMatch(/must be|one of/);
  });

  it("is repriced only once it has a price", async () => {
    const store = await open();
    await change(store, "add-product", { params: { name: "Garden gnome" } });
    expect((await change(store, "adjust-price", { record_ids: ["Garden gnome"], params: { percent: "10" } })).refused).toBe(true);
    await change(store, "edit-product", { record_ids: ["garden gnome"], params: { price: "20", name: "Garden gnome XL" } });
    await change(store, "adjust-price", { record_ids: ["Garden gnome XL"], params: { percent: "10" } });
    expect(await product(store)).toMatchObject({ name: "Garden gnome XL", price: 22 });
  });

  it.each([
    [{}, /name/],
    [{ name: "Task chair" }, /already/],
    [{ name: "Wayne Industries Ltd" }, /customers/],
    [{ name: "???" }, /name/i],
    [{ name: "Garden gnome", price: "-5" }, /price/i],
    [{ name: "Garden gnome", category: "https://spam.example" }, /link/],
    [{ name: "Garden gnome", description: "<script>" }, /cannot hold/],
  ])("refuses %j", async (params, why) => {
    const store = await open();
    const answer = await change(store, "add-product", { params });
    expect(answer.refused).toBe(true);
    expect(JSON.stringify(answer)).toMatch(why);
    expect(await edits(store)).toEqual({});
  });

  it("takes a description for a product that came with the business too, but not a name", async () => {
    const store = await open();
    await change(store, "edit-product", { record_ids: ["Task chair"], params: { description: "Our best seller." } });
    expect((await product(store, "task-chair")).description).toBe("Our best seller.");
    expect(JSON.stringify(await change(store, "edit-product", { record_ids: ["Task chair"], params: { name: "Desk chair" } }))).toMatch(/orders carry it/);
  });
});

describe("an answer of the person's own where the business decides", () => {
  const change = async (store: string, action: string, given: Record<string, unknown>) => {
    const preview = read(await demoPreview({ store, action, ...given } as never));
    if (preview.error || !preview.body.plan_id) return { ...preview.body, refused: true };
    return read(await demoApply({ store, plan_id: preview.body.plan_id, agent_name: "Test agent" })).body;
  };
  const now = async (store: string, id: string) => catalogueRecord(id, storeEdits(await readStore(store)).edits as never)!;

  it("is kept, and typed again in another case is the same one", async () => {
    const store = await open();
    await change(store, "edit-customer", { record_ids: ["Wayne Industries Ltd"], params: { segment: "Film studio", accountOwner: "Dana Fox", terms: "Net 75" } });
    await change(store, "edit-customer", { record_ids: ["Wonka Supply Co"], params: { segment: "film STUDIO", region: "europe" } });
    expect(await now(store, "wayne-industries-ltd")).toMatchObject({ segment: "Film studio", accountOwner: "Dana Fox", terms: "Net 75" });
    expect(await now(store, "wonka-supply-co")).toMatchObject({ segment: "Film studio", region: "Europe" });
  });

  it("is a plan of any kind, about somebody or nobody", async () => {
    const store = await open();
    await change(store, "add-plan", { record_ids: ["New plan"], params: { kind: "Trade show", date: "2026-11-12" } });
    const plans = listedRecords("plans", storeEdits(await readStore(store)).edits as never).map(({ values }) => String(values.name));
    expect(plans).toContain("Trade show, Nov 12");
    expect((await change(store, "add-plan", { record_ids: ["New plan"], params: { kind: "restock", date: "2026-11-12" } })).refused).toBe(true);
  });

  it.each([
    ["edit-customer", "Wayne Industries Ltd", { terms: "whenever" }, /Net/],
    ["edit-customer", "Wayne Industries Ltd", { segment: "???" }, /Segment/],
    ["edit-storefront", "eBay", { status: "Closed" }, /must be one of/],
  ])("%s %s refuses %j", async (action, record, params, why) => {
    const store = await open();
    expect(JSON.stringify(await change(store, action, { record_ids: [record], params }))).toMatch(why);
  });
});

describe("a service the app does not connect to", () => {
  it.each([["add-storefront", "Dave's Corner Shop", "storefronts"], ["add-account", "Bank of Dave", "accounts"]] as const)("%s %s is refused in plain words, naming the ones there are", async (action, name, kind) => {
    const store = await open();
    const { error, body } = read(await demoPreview({ store, action, record_ids: [name] } as never));
    expect(error).toBe(true);
    expect(body.error).toContain(name);
    expect(body.error).toContain(UNLISTED[kind][0].label);
  });
});

describe("a report, over MCP", () => {
  const change = async (store: string, action: string, record_ids: string[], params?: Record<string, string>) => {
    const preview = read(await demoPreview({ store, action, record_ids, params } as never));
    expect(preview.error, JSON.stringify(preview.body)).toBe(false);
    if (!preview.body.plan_id) return preview.body;
    return read(await demoApply({ store, plan_id: preview.body.plan_id, agent_name: "Test agent" })).body;
  };
  const names = async (store: string) => listedRecords("reports", storeEdits(await readStore(store)).edits).map(({ values }) => values.name);

  it("is read with every figure, saved, changed, deleted and undone", async () => {
    const store = await open();
    const asked = read(await demoQuery({ store, report: { measures: ["net-sales", "margin"], group: "region", dates: "3-months" } })).body;
    expect(asked.report).toContain("Net sales by region");
    expect(readReport((asked.open_with as { value: string }).value)).toMatchObject({ settings: { group: "region", measure2: "margin", measure3: "none" } });
    await change(store, "add-report", ["New report"], { measure: "net-sales", group: "region" });
    expect(await names(store)).toEqual(["Net sales by region"]);
    expect(read(await demoQuery({ store, report: { saved: "net sales by region", dates: "this-year" } })).body.report).toContain("January 2026 to October 2026");
    /* A second of the same name is told apart by its dates. */
    await change(store, "add-report", ["New report"], { measure: "net-sales", group: "region" });
    expect(await names(store)).toEqual(["Net sales by region", "Net sales by region, last 3 months"]);
    await change(store, "edit-report", ["saved-report-1"], { group: "carrier" });
    expect((await names(store))[0]).toBe("Net sales by carrier");
    const gone = await change(store, "delete-report", ["saved-report-2"]);
    expect(await names(store)).toEqual(["Net sales by carrier"]);
    await demoUndo({ store, change_id: gone.change_id as string });
    expect(await names(store)).toHaveLength(2);
  });

  it("goes by the name a person gives it, until they change it", async () => {
    const store = await open();
    const ask = async (action: string, record_ids: string[], params: Record<string, string>) => read(await demoPreview({ store, action, record_ids, params } as never));
    await change(store, "add-report", ["New report"], { group: "region", name: "  Board\npack " });
    expect(await names(store)).toEqual(["Board pack"]);
    /* Its settings move under it and the name stays. */
    await change(store, "edit-report", ["board PACK"], { group: "carrier" });
    expect(await names(store)).toEqual(["Board pack"]);
    expect(read(await demoQuery({ store, report: { saved: "Board pack" } })).body.report).toContain("Net sales by carrier");
    /* A name in another script has no letters an address can hold, and is still told apart. */
    await change(store, "add-report", ["New report"], { group: "region", name: "\u58F2\u4E0A" });
    await change(store, "add-report", ["New report"], { group: "category", name: "\u5229\u76CA" });
    expect(read(await demoQuery({ store, report: { saved: "\u5229\u76CA" } })).body.report).toContain("Net sales by category");
    /* Taken, whoever asks and in whatever case; its own name is not. */
    for (const taken of ["board pack", "Profit and Loss", "New report", "saved-report-3"]) {
      const refused = await ask("add-report", ["New report"], { group: "region", name: taken });
      expect(refused.error, taken).toBe(true);
      expect(JSON.stringify(refused.body)).toContain("Name cannot be");
    }
    expect((await ask("edit-report", ["Board pack"], { name: "Board Pack" })).error).toBe(false);
    /* Undo puts the old name back. */
    const renamed = await change(store, "edit-report", ["Board pack"], { name: "Investor update" });
    expect((await names(store))[0]).toBe("Investor update");
    expect(JSON.stringify(renamed)).toContain("Board pack renamed");
    await demoUndo({ store, change_id: renamed.change_id as string });
    expect((await names(store))[0]).toBe("Board pack");
    /* Given the name its settings write, it follows them again. */
    await change(store, "edit-report", ["Board pack"], { name: "Net sales by carrier" });
    await change(store, "edit-report", ["Net sales by carrier"], { group: "segment" });
    expect((await names(store))[0]).toBe("Net sales by segment");
  });

  it("holds the page's own save to the same name check, and what a browser sends back to it", async () => {
    const store = await open();
    const save = (id: string, name: string) => pageChange(store, { id, action: "add-report", ids: ["saved-report-1"], params: { group: "region", name }, source: "bar" });
    await expect(save("change-one", "[x](https://example.com)")).rejects.toThrow("cannot hold");
    await expect(save("change-two", "Returns")).rejects.toThrow("comes with the demo");
    await save("change-three", "Board pack");
    expect(await names(store)).toEqual(["Board pack"]);
    expect(cleanEdit("reports", { listed: true, group: "region", name: "forged", named: "<img>" })).toMatchObject({ name: "Net sales by region", named: null });
    expect(cleanEdit("reports", { listed: true, group: "region", name: "forged", named: "Board pack" })).toMatchObject({ name: "Board pack", named: "Board pack" });
  });

  it("answers what is wrong in words", async () => {
    const store = await open();
    for (const [given, says] of [
      [{ report: "balance-sheet" }, "report cannot be"],
      [{ report: "profit-and-loss", group: "region" }, "lines of its own"],
      [{ report: "receivables-aging", dates: "this-year" }, "as of today"],
      [{ measures: ["vibes"], group: "region" }, "measure cannot be"],
      [{ saved: "My secret report" }, "None is saved yet"],
    ] as const) {
      const answer = read(await demoQuery({ store, report: given as never }));
      expect(answer.error).toBe(true);
      expect(JSON.stringify(answer.body)).toContain(says);
    }
  });
});

describe("a sequence of changes, over MCP", () => {
  it("takes any records in any mix, a later step seeing an earlier one, and undoes together", async () => {
    const store = await open();
    const steps = [
      { action: "add-storefront", record_ids: ["Etsy"] },
      { action: "edit-storefront", record_ids: ["Etsy"], params: { status: "Paused" } },
      { action: "adjust-price", record_ids: ["Task chair"], params: { percent: "10" } },
      { action: "adjust-price", record_ids: ["Task chair"], params: { percent: "10" } },
    ];
    const at = async (id: string) => catalogueRecord(id, storeEdits(await readStore(store)).edits)!;
    const before = Number((await at("task-chair")).price);
    const preview = read(await demoPreview({ store, steps } as never));
    expect(preview.error, JSON.stringify(preview.body)).toBe(false);
    const done = read(await demoApply({ store, plan_id: preview.body.plan_id as string, agent_name: "Test agent" }));
    expect(done.error, JSON.stringify(done.body)).toBe(false);
    expect(await at("etsy")).toMatchObject({ listed: true, status: "Paused" });
    expect(Number((await at("task-chair")).price)).toBeCloseTo(before * 1.21, 1);
    await demoUndo({ store, change_id: done.body.change_id as string });
    expect((await at("etsy")).listed).toBe(false);
    expect(Number((await at("task-chair")).price)).toBe(before);
  });
});

describe("changes that meet each other", () => {
  const at = async (store: string, id: string) => catalogueRecord(id, storeEdits(await readStore(store)).edits)!;
  const preview = async (store: string, asked: Record<string, unknown>) => read(await demoPreview({ store, ...asked } as never));
  const apply = async (store: string, asked: Record<string, unknown>) => read(await demoApply({ store, plan_id: (await preview(store, asked)).body.plan_id as string, agent_name: "Test agent" })).body;

  it("puts back a field after a later change to another", async () => {
    const store = await open();
    const { price, category } = await at(store, "task-chair");
    const first = await apply(store, { action: "edit-product", record_ids: ["Task chair"], params: { price: "100.00" } });
    await apply(store, { action: "edit-product", record_ids: ["Task chair"], params: { category: category === "Grocery" ? "Apparel" : "Grocery" } });
    expect(read(await demoUndo({ store, change_id: first.change_id as string })).error).toBe(false);
    expect((await at(store, "task-chair")).price).toBe(price);
    expect((await at(store, "task-chair")).category).not.toBe(category);
  });

  it("says so when a later change owns it all, and undoes nothing", async () => {
    const store = await open();
    const first = await apply(store, { action: "edit-product", record_ids: ["Task chair"], params: { price: "100.00" } });
    await apply(store, { action: "edit-product", record_ids: ["Task chair"], params: { price: "90.00" } });
    expect(read(await demoUndo({ store, change_id: first.change_id as string })).error).toBe(true);
    expect((await readStore(store)).events).toHaveLength(2);
  });

  it("refuses an account not connected and a storefront not added, unless a step before adds it", async () => {
    const store = await open();
    const [account] = UNLISTED.accounts.map(({ label }) => label).filter((label) => label === "PayPal Business");
    const route = { action: "route-sales", record_ids: ["eBay"], params: { into: account } };
    const sell = { action: "sell-on", record_ids: ["Task chair"], params: { storefront: "etsy" } };
    expect(JSON.stringify((await preview(store, route)).body)).toContain("not connected");
    expect(JSON.stringify((await preview(store, sell)).body)).toContain("Add it first");
    const both = await preview(store, { steps: [{ action: "add-account", record_ids: [account] }, route, { action: "add-storefront", record_ids: ["Etsy"] }, sell] });
    expect(both.body.plan_id, JSON.stringify(both.body)).toBeTruthy();
  });

  it("saves two different reports in one sequence, and never two of a name", async () => {
    const store = await open();
    const add = (group: string) => ({ action: "add-report", record_ids: ["New report"], params: { report: "custom", group } });
    const named = async () => listedRecords("reports", storeEdits(await readStore(store)).edits).map(({ values }) => String(values.name));
    await apply(store, { steps: [add("category"), add("region")] });
    expect(await named()).toHaveLength(2);
    await apply(store, { action: "edit-report", record_ids: [(await named())[1]], params: { group: "category" } });
    expect(new Set(await named()).size).toBe(2);
  });

  it("takes a sequence made on the page back whole", async () => {
    const store = await open();
    const { price } = await at(store, "task-chair");
    const step = (id: string, action: string, params: Record<string, string>) => pageChange(store, { id, action, ids: ["task-chair"], params, source: "bar", group: "sequence-one" });
    await step("change-one", "edit-product", { price: "100.00" });
    await step("change-two", "adjust-price", { percent: "10" });
    await pageUndo(store, { id: "sequence-one", source: "bar" });
    expect((await at(store, "task-chair")).price).toBe(price);
  });

  it("keeps what a deleted storefront sold in every total", () => {
    const rows = ledgerRows();
    const without = layEdits(rows, { ebay: { listed: false } });
    expect(storefrontSummary(without).figures.map(({ value }) => value)).toEqual(storefrontSummary(rows).figures.map(({ value }) => value));
    expect(ordersByStorefront(without).total).toEqual(ordersByStorefront(rows).total);
  });
});

describe("where sales go", () => {
  it("lists direct sales first, and never as a storefront to add or edit", () => {
    expect(salesSources()[0].id).toBe(DIRECT_SALES_ID);
    expect(UNLISTED.storefronts.map(({ value }) => value)).not.toContain(DIRECT_SALES_ID);
    const { values } = salesSources()[0];
    for (const action of ["add-storefront", "edit-storefront", "delete-storefront"] as const) expect(RECORD_ACTIONS[action].skip(values)).not.toBeNull();
  });

  it("moves no money already paid", () => {
    const rows = ledgerRows();
    const into = "Bank of America Savings";
    const after = moneyBehind(layEdits(rows, { [DIRECT_SALES_ID]: { into }, website: { into } }));
    expect(after.balance(into)).toBe(moneyBehind(rows).balance(into));
  });
});
