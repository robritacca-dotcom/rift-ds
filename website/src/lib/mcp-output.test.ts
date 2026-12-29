import { describe, expect, it } from "vitest";
import { MCP_OUTPUT, structured } from "./mcp-output";
import { listComponents, lookupComponent, lookupTokens, themeNames } from "./site-tools";
import { checkCode } from "./check-code";
import { demoApply, demoList, demoOverview, demoPreview, demoQuery, demoShow, demoStart, demoUndo } from "./demos/mcp";
import { shopVisitorOf } from "./demos/shop/bridge";
import { shopPerson, shopServer } from "./demos/shop/server";
import { ledgerRows } from "@/data/order-ledger";
import { ORDER_ACTIONS } from "./order-actions";

/*
 * An MCP host rejects a tool's answer that does not match its declared output
 * schema, so every answer the tools can give is held to its schema here: every
 * component, every token category and theme, both list forms, a miss, and each
 * demo tool's success and refusal.
 */

const fits = (tool: keyof typeof MCP_OUTPUT, value: unknown) => {
  const result = MCP_OUTPUT[tool].safeParse(structured(value));
  expect(result.success, `${tool}: ${result.success ? "" : result.error.message}`).toBe(true);
};

type Result = { content: { text: string }[]; structuredContent: Record<string, unknown>; isError?: boolean };
const sent = (tool: keyof typeof MCP_OUTPUT, result: Result) => {
  expect(result.structuredContent).toEqual(JSON.parse(result.content[0].text));
  if (!result.isError) fits(tool, result.structuredContent);
  return result.structuredContent;
};

describe("the docs tools' answers fit their output schemas", () => {
  it("list_components, in both forms and by category", () => {
    fits("list_components", listComponents());
    fits("list_components", listComponents(undefined, "compact"));
    fits("list_components", listComponents("widget"));
  });

  it("get_component, for every component and a miss", () => {
    const { components, widgets } = listComponents() as { components: { name: string }[]; widgets: { name: string }[] };
    for (const { name } of [...components, ...widgets]) fits("get_component", lookupComponent(name));
    fits("get_component", lookupComponent("Buton"));
  });

  it("list_tokens, plain and in every theme and mode", () => {
    fits("list_tokens", lookupTokens());
    for (const { id } of themeNames()) for (const mode of ["light", "dark"]) fits("list_tokens", lookupTokens(undefined, id, mode));
  });

  it("check_code", () => {
    fits("check_code", checkCode("export const a = <div style={{ color: '#fff' }} />;", "tsx"));
  });
});

describe("the demo tools' answers fit their output schemas, and say the same in text and structure", () => {
  /* A whole visit in one test, eleven calls over two years of orders: a busy CI runner needs more than the default five seconds. */
  it("from start to undo, and a refusal", async () => {
    sent("demo_list", (await demoList()) as Result);
    const { store } = sent("demo_start", (await demoStart({ demo: "rift" })) as Result) as { store: string };
    sent("demo_overview", (await demoOverview({ store })) as Result);
    sent("demo_query", (await demoQuery({ store, list_orders: true, limit: 2 } as never)) as Result);
    sent("demo_query", (await demoQuery({ store, group_by: "status" } as never)) as Result);
    /* Their page reports its screen, as it does while an agent is connected, so there is a page to show a control on. */
    await shopServer.reportScreen(shopPerson((await shopVisitorOf(store))!), { path: "/demo/orders", controls: [{ id: "orders.search", label: "Orders table: search", accepts: "a text", value: "", settable: true }] });
    const shown = (await demoShow({ store, controls: [{ control: "orders.search", value: "desk" }] } as never)) as Result;
    expect(shown.isError ?? false).toBe(false);
    sent("demo_show", shown);
    const id = ledgerRows().find((row) => ORDER_ACTIONS.fulfil.skip(row.values) === null && ORDER_ACTIONS.refund.skip(row.values) === null)!.id;
    sent("demo_preview", (await demoPreview({ store, steps: [{ action: "fulfil", order_ids: [id] }, { action: "refund", order_ids: [id] }] } as never)) as Result);
    const { plan_id } = sent("demo_preview", (await demoPreview({ store, action: "fulfil", order_ids: [id] })) as Result) as { plan_id: string };
    sent("demo_apply", (await demoApply({ store, plan_id })) as Result);
    sent("demo_undo", (await demoUndo({ store })) as Result);
    const refused = (await demoUndo({ store })) as Result;
    expect(refused.isError).toBe(true);
    expect(refused.structuredContent).toEqual({ error: expect.any(String) });
  }, 20_000);
});
