import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { CHANGEABLE_TABLES, RESET_TABLE_SCHEMA, SET_TABLE_SCHEMA, TABLE_CAPABILITIES, resetViewOf, tableViewProblems, tablesForAgents } from "./table-capabilities";
import { modelTable } from "@/lib/model-tables";
import { DEMO_TABLE_IDS, DRAWN_TABLE_IDS, tablePart } from "./tables";
import { demoManifest } from "./manifest";
import { pagesShowing } from "./engine/manifest";

/*
 * One set of table capabilities for both assistants: every table the demo
 * draws can be changed by Rift AI and by an agent over MCP, through the same
 * check, and a page cannot draw a table outside that list.
 */
describe("the demo's table capabilities", () => {
  const manifest = demoManifest("rift");

  it("covers every table of lib/demos/tables.ts, for Rift AI and for an agent alike", () => {
    expect(TABLE_CAPABILITIES.map((cap) => cap.id)).toEqual(DEMO_TABLE_IDS);
    expect(DEMO_TABLE_IDS[0]).toBe("orders");
    expect([...CHANGEABLE_TABLES]).toEqual(DEMO_TABLE_IDS);
    expect(Object.keys(tablesForAgents())).toEqual([...CHANGEABLE_TABLES]);
  });

  it.each(DEMO_TABLE_IDS)("the %s table is a registry part a page draws", (id) => {
    expect(manifest.parts.map((part) => part.id)).toContain(tablePart(id));
    expect(pagesShowing(manifest, tablePart(id)).length).toBeGreaterThan(0);
  });

  it("knows every table part a page draws", () => {
    const tableParts = manifest.parts.map((part) => part.id).filter((id) => id.endsWith("-table"));
    expect(tableParts.sort()).toEqual(CHANGEABLE_TABLES.map(tablePart).sort());
  });

  it.each(DEMO_TABLE_IDS)("the %s table's reset passes its own check", (id) => {
    expect(tableViewProblems(id, resetViewOf(id))).toEqual([]);
  });

  it("holds a change to the table's own columns", () => {
    const view = { search: null, filters: null, sorts: [{ key: "orderId", direction: "asc" as const }], visibleColumns: null, pinnedColumns: null, grouping: null, density: null };
    for (const id of DRAWN_TABLE_IDS) expect(tableViewProblems(id, view).join(" ")).toMatch(/no column orderId/);
    expect(tableViewProblems("orders", view)).toEqual([]);
  });

  /* Rift AI's side of demo_show: one set_table and one reset_table naming any table, so a new table adds no tool and the schema stays strict. */
  it("gives Rift AI one set_table and one reset_table that name any table", () => {
    const set = SET_TABLE_SCHEMA as { required: string[]; properties: { table: { enum: string[] }; sorts: { anyOf: { items?: { properties: { key: { enum: string[] } } } }[] } } };
    expect(set.required[0]).toBe("table");
    expect(set.properties.table.enum).toEqual([...DEMO_TABLE_IDS]);
    expect((RESET_TABLE_SCHEMA as { properties: { table: { enum: string[] } } }).properties.table.enum).toEqual([...DEMO_TABLE_IDS]);
    /* No column list in the schema: it would grow the strict grammar past the API's limit. execute holds each column to its table. */
    expect(JSON.stringify(set)).not.toContain(JSON.stringify(modelTable("orders").tools.KEYS));
    expect(tableViewProblems("customers", { search: null, filters: null, sorts: [{ key: "orderId", direction: "asc" }], visibleColumns: null, pinnedColumns: null, grouping: null, density: null }).join(" ")).toMatch(/no column orderId/);
  });

  /* A demo page draws a DataTable only through DemoTableView (or the orders board), so a new table cannot skip the list. */
  it("draws every table in the demo through DemoTableView", () => {
    const dir = join(dirname(fileURLToPath(import.meta.url)), "../../components/demos");
    const drawers = readdirSync(dir)
      .filter((file) => file.endsWith(".tsx"))
      .filter((file) => /<DataTable\b/.test(readFileSync(join(dir, file), "utf8")));
    expect(drawers).toEqual(["RollupPages.tsx"]);
    expect(readFileSync(join(dir, "RollupPages.tsx"), "utf8").match(/<DataTable\b/g)).toHaveLength(1);
  });
});
