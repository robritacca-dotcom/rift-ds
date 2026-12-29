/**
 * Rift AI's chat on the engine, with no model: what is the Shop's own in it
 * (lib/demos/shop/chat.ts), and the route as it sends a request to the model,
 * with the network replaced. What it holds: every message has a visitor; one
 * the server has just met starts from what their page held (its edits and
 * what it lets Rift AI do), and one it knows never does; the model is handed
 * the engine's tools and the Shop's six, and no word of a tool that is gone;
 * the page and what is on it are said once; and a press on a change's card is
 * told by the engine alone.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { appTools, createMemoryStore, type AppPreview } from "rift-ds/app/server";
import { ledgerRows } from "@/data/order-ledger";
import { currentLedgerEdits } from "@/lib/order-ledger-tools";
import { approvalKey } from "./engine/permissions";
import { currentDemoViewer } from "./viewer";
import { adoptPage } from "./shop/adopt";
import { SHOP_SYSTEM, openShopChat, shopChatTools, shopContext, shopContextBlock, shopPath, shopPressNote } from "./shop/chat";
import { shopChatView } from "./shop/chat-view";
import { createShop, shopPerson } from "./shop/server";
import { visitorOf } from "./shop/visitor";

const paid = ledgerRows().filter((row) => row.values.status === "Placed" && row.values.payment === "Paid").map((row) => row.id);
/* The tools the Shop's chat had of its own before it took the engine's. */
const GONE = /\b(set_table|reset_table|query_data|column_values|list_records|find_orders|propose_order_action|propose_order_sequence|propose_record_change)\b/;
const OWN = ["build_report", "check_not_kept", "get_component", "read_calendar", "read_payments", "search_docs"];

const page = (more: Record<string, unknown> = {}) => ({ demo: "rift", page: "Orders", onScreen: ["orders-table"], focus: null, ...more });
const message = (context: Record<string, unknown>, { cookie, more = {} }: { cookie?: string; more?: Record<string, unknown> } = {}) =>
  new Request("http://shop.test/api/merchant-chat", { method: "POST", headers: { "content-type": "application/json", ...(cookie ? { cookie } : {}) }, body: JSON.stringify({ messages: [{ role: "user", content: "Hi" }], path: JSON.stringify(context), ...more }) });
const cookieOf = (setCookie: string | null) => setCookie!.split(";")[0];

describe("a message to Rift AI", () => {
  it("has a visitor from the first one, who is the same on the next", async () => {
    const shop = createShop({ store: createMemoryStore() });
    const first = await openShopChat(message(page()), shop);
    expect(first.setCookie).toMatch(/^rift_shop=[a-f0-9]{24};/);
    expect(visitorOf(first.request)).toBe(cookieOf(first.setCookie).split("=")[1]);
    /* The body goes on to the handler, whole. */
    expect(((await first.request.json()) as { messages: unknown[] }).messages).toHaveLength(1);
    const next = await openShopChat(message(page(), { cookie: cookieOf(first.setCookie) }), shop);
    expect(next.setCookie).toBeNull();
    expect(visitorOf(next.request)).toBe(visitorOf(first.request));
  });

  it("starts a visitor the server has just met from what their page held: its edits and what it lets Rift AI do", async () => {
    const shop = createShop({ store: createMemoryStore() });
    const edits = { [paid[0]]: { status: "Cancelled" }, "task-chair": { price: 24900 }, "ORD-0000000": { status: "Cancelled" } };
    const settings = { assistant: { always: [approvalKey.act("refund")], ask: [approvalKey.act("add-report")], block: [approvalKey.act("cancel"), approvalKey.act("no-such-action")] } };
    const opened = await openShopChat(message(page({ edits, settings })), shop);
    const visitor = visitorOf(opened.request)!;
    const person = shopPerson(visitor);
    /* The server holds them now, as records: the order and the product, and nothing for an order that does not exist. */
    const changed = await shop.server.changed!(person);
    expect(changed.orders.set).toEqual({ [paid[0]]: { status: "Cancelled" } });
    expect(changed.products.set["task-chair"]).toEqual({ price: 24900 });
    expect((await shop.server.read(person, "orders")).find((row) => row.id === paid[0])!.values.status).toBe("Cancelled");
    const kept = (await shopChatView(shop.server, visitor))!;
    expect(kept.assistant.always).toContain(approvalKey.act("refund"));
    expect(kept.assistant.ask).toContain(approvalKey.act("add-report"));
    expect(kept.assistant.block).toEqual([approvalKey.act("cancel")]);
    /* And the request runs on them: the Shop's own reads see the server's records, and its words the server's settings. */
    opened.run(() => {
      expect(currentLedgerEdits()).toEqual(kept.edits);
      expect(currentDemoViewer()!.assistant).toEqual(kept.assistant);
      expect(currentDemoViewer()!.person).toEqual(person);
    });
  });

  it("never takes a page's word over the server's for a visitor it knows", async () => {
    const shop = createShop({ store: createMemoryStore() });
    const first = await openShopChat(message(page()), shop);
    const cookie = cookieOf(first.setCookie);
    const again = await openShopChat(message(page({ edits: { [paid[1]]: { status: "Cancelled" } }, settings: { assistant: { always: [approvalKey.act("cancel")] } } }), { cookie }), shop);
    const visitor = visitorOf(again.request)!;
    expect((await shop.server.changed!(shopPerson(visitor))).orders.set).toEqual({});
    expect((await shopChatView(shop.server, visitor))!.assistant.always).not.toContain(approvalKey.act("cancel"));
    again.run(() => expect(currentLedgerEdits()).toEqual({}));
  });

  it("takes up nothing that is no record or no action of the Shop's", async () => {
    const shop = createShop({ store: createMemoryStore() });
    const person = shopPerson("visitor");
    expect(await adoptPage(shop.server, shop.data, person, { edits: { "not-a-record": { status: "Cancelled" } }, assistant: { always: ["act:nothing", "read:orders"] } })).toEqual({ records: 0, settings: 0 });
    expect((await shopChatView(shop.server, "visitor"))!.edits).toEqual({});
  });
});

describe("what the Shop adds to what Rift AI is told", () => {
  it("hands the model six tools of its own, none the engine brings", () => {
    const names = shopChatTools().map((tool) => tool.definition.name).sort();
    expect(names).toEqual(OWN);
    const engine = appTools(createShop().server, "assistant").map((tool) => tool.name);
    expect(engine).toEqual(expect.arrayContaining(["find_records", "show_record", "propose_change", "propose_changes", "recent_changes", "undo_change", "open_page", "use_control", "use_controls", "draw_chart"]));
    expect(names.filter((name) => engine.includes(name))).toEqual([]);
  });

  it("names no tool that is gone, in its standing words or in a tool's own", () => {
    expect(SHOP_SYSTEM).not.toMatch(GONE);
    for (const tool of shopChatTools()) expect(JSON.stringify(tool.definition), tool.definition.name).not.toMatch(GONE);
    /* The engine's tools it does send the model to. */
    for (const name of ["use_controls", "open_page", "build_report", "read_calendar", "read_payments", "check_not_kept", "ask_user"]) expect(SHOP_SYSTEM).toContain(name);
  });

  it("gives the engine the path of the page the context names, the first page when it names none", () => {
    expect(shopPath(shopContext(JSON.stringify(page({ page: "Customers" })))!)).toBe("/demo/customers");
    expect(shopPath(shopContext(JSON.stringify(page({ page: "No such page" })))!)).toBe(shopPath(shopContext(JSON.stringify({ demo: "rift" }))!));
    expect(shopContext("not json")).toBeNull();
  });

  it("says what is on the reader's screen and what they point at, and leaves the page and its controls to the engine", async () => {
    const shop = createShop({ store: createMemoryStore() });
    const controls = [{ id: "orders.search", label: "Orders: search", accepts: "text", value: "chair", settable: true }];
    const context = shopContext(JSON.stringify(page({ focus: { kind: "orders", count: 1, all: false, ids: [paid[0]] }, controls })))!;
    const opened = await openShopChat(message(JSON.parse(context) as Record<string, unknown>), shop);
    const block = opened.run(() => shopContextBlock(context));
    expect(block).toMatch(/^On their screen: .*[Oo]rders/);
    expect(block).toContain("Not on their screen:");
    expect(block).toContain(`The reader ticked order ${paid[0]}`);
    expect(block).toContain("What each change would do to those orders now");
    /* Said by the engine, once: where they are, the controls on screen, the latest changes. */
    expect(block).not.toMatch(/The reader is on|controls on the reader's screen|orders\.search|Changes made on this page/);
    expect(block).not.toMatch(GONE);
  });

  it("tells a press on one of its own cards, and nothing of a press on a change's card", async () => {
    const shop = createShop({ store: createMemoryStore() });
    const first = await openShopChat(message(page()), shop);
    const cookie = cookieOf(first.setCookie);
    const person = shopPerson(visitorOf(first.request)!);
    const own = shopContext(JSON.stringify(page({ pressed: "The page took them from Dashboard to Orders, which is in front of them now." })))!;
    (await openShopChat(message(JSON.parse(own) as Record<string, unknown>, { cookie }), shop)).run(() => {
      expect(shopContextBlock(own)).toContain("it is their press on a button of a card in this chat");
      expect(shopPressNote(own)).toContain("pressed a button on a card");
      expect(currentDemoViewer()!.pressed).toBe(true);
    });
    /* A change allowed on the engine's card: the engine says what the press did, and the Shop only what could be done next. */
    const shown = (await shop.server.preview(person, { action: "fulfil", ids: paid.slice(0, 1), source: "assistant" })) as AppPreview;
    await shop.server.confirm(person, shown.id);
    const plain = shopContext(JSON.stringify(page()))!;
    (await openShopChat(message(JSON.parse(plain) as Record<string, unknown>, { cookie, more: { change: shown.id } }), shop)).run(() => {
      const block = shopContextBlock(plain);
      expect(currentDemoViewer()!.change?.status).toBe("confirmed");
      expect(block).not.toMatch(/their press|not a request/);
      expect(shopPressNote(plain)).toBeNull();
      const next = block.split("\n\n").find((line) => line.startsWith("What each change would do to those orders now"))!;
      expect(next).toContain("Refund");
      /* What the press just did is not offered again. */
      expect(next).not.toMatch(/Mark fulfilled: would change/);
    });
  });
});

/* The route itself, up to the request it sends the model: the network is replaced, so nothing leaves this process. */
describe("the route", () => {
  type Sent = { system: { text: string }[]; tools: { name: string }[]; messages: unknown[] };
  let sent: Sent | null = null;
  let POST: (request: Request) => Promise<Response>;
  beforeAll(async () => {
    vi.stubEnv("CHAT_ENABLED", "true");
    vi.stubEnv("ANTHROPIC_API_KEY", "not-a-key");
    vi.stubGlobal("fetch", async (url: unknown, init?: { body?: string }) => {
      if (String(url).startsWith("https://api.anthropic.com/")) sent = JSON.parse(init!.body!) as Sent;
      return new Response(JSON.stringify({ type: "error", error: { type: "invalid_request_error", message: "Not sent" } }), { status: 400, headers: { "content-type": "application/json" } });
    });
    vi.spyOn(console, "error").mockImplementation(() => {});
    ({ POST } = await import("@/app/api/merchant-chat/route"));
  }, 120_000);
  afterAll(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });
  const ask = async (context: Record<string, unknown>, options: Parameters<typeof message>[1] = {}) => {
    sent = null;
    const response = await POST(message(context, options));
    await response.text();
    return { response, system: sent!.system.map((block) => block.text).join("\n\n"), tools: sent!.tools.map((tool) => tool.name) };
  };

  it("gives a first message its visitor, the engine's tools with the Shop's six, and one account of the page", async () => {
    const { response, system, tools } = await ask(page({ page: "Customers", onScreen: ["customers-table"] }));
    expect(response.headers.get("set-cookie")).toMatch(/^rift_shop=[a-f0-9]{24};/);
    expect(tools.sort()).toEqual([...OWN, "ask_user", "draw_chart", "find_records", "open_page", "propose_change", "propose_changes", "recent_changes", "show_record", "undo_change", "use_control", "use_controls"].sort());
    expect(system).not.toMatch(GONE);
    /* The engine's own words: who it is, every action, and where the person is, from the path the Shop gave it. */
    expect(system).toContain("You are Rift AI in");
    expect(system).toContain("`add-customer`");
    expect(system.match(/The person is on the Customers page/g)).toHaveLength(1);
    expect(system).toContain("This message was typed, not pressed on a card.");
    /* The Shop's: its rules, and what is on screen. */
    expect(system).toContain("These rules hold in every reply");
    expect(system).toContain("On their screen:");
  });

  it("runs a known visitor's next message on the server's records, and tells a card's press once", async () => {
    const first = await ask(page({ edits: { [paid[2]]: { status: "Cancelled" } } }));
    const cookie = cookieOf(first.response.headers.get("set-cookie"));
    const { shopServer } = await import("./shop/server");
    const person = shopPerson(cookie.split("=")[1]);
    /* What the page held is the server's now. */
    expect((await shopServer.changed!(person)).orders.set).toEqual({ [paid[2]]: { status: "Cancelled" } });
    const shown = (await shopServer.preview(person, { action: "refund", ids: paid.slice(3, 4), source: "assistant" })) as AppPreview;
    await shopServer.answer(person, shown.id, "once");
    await shopServer.confirm(person, shown.id);
    const { response, system } = await ask(page(), { cookie, more: { change: shown.id } });
    expect(response.headers.get("set-cookie")).toBeNull();
    expect(system.match(/press on the card, and that press made the change/g)).toHaveLength(1);
    expect(system).not.toMatch(/typed, not pressed|press on a button of a card in this chat/);
    expect(system).toContain("What each change would do to those orders now");
  });
});
