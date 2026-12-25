/**
 * The new-demo seams: a demo is its registry row, its catalogue
 * (lib/demos/catalogues.ts) and its working parts (lib/demos/apps.ts), and the
 * chat's context names the demo it speaks in from the registry alone. A second
 * demo is held here the day its registry row lands without the other two.
 */

import { describe, expect, it } from "vitest";
import { DEMOS } from "@/data/demos";
import { demoDefinition } from "./app";
import { demoLog } from "./log";
import { demoCatalogue } from "./catalogues";
import { DEMO_APP_IDS, demoApp } from "./apps";
import { demoManifest } from "./manifest";
import { DESIGN_MD_SAMPLES } from "@/lib/theme/design-md-sample-list";
import { shippedThemeValues } from "@/lib/theme/theme-values";
import { sanitiseTableContext } from "@/lib/merchant-chat-context";

describe("every demo has its working parts", () => {
  it.each(DEMOS.map((demo) => demo.id))("%s has a catalogue, an app row and a manifest built from them", (id) => {
    const catalogue = demoCatalogue(id);
    const app = demoApp(id);
    expect(catalogue, `${id} needs a row in lib/demos/catalogues.ts`).toBeDefined();
    expect(app, `${id} needs a row in lib/demos/apps.ts`).toBeDefined();
    const manifest = demoManifest(id);
    expect(manifest.actions.map((action) => action.id)).toEqual([...catalogue!.actionIds]);
    expect(app!.actionIds).toEqual(catalogue!.actionIds);
    for (const id of app!.actionIds) expect(app!.action(id)?.done).toBeTruthy();
    expect(app!.tables.ids.length).toBeGreaterThan(0);
  });

  it.each(DEMOS.map((demo) => demo.id))("%s is an app of the framework, with every action in it and an empty log to start", (id) => {
    expect(demoDefinition(id).actions.map((action) => action.id).sort()).toEqual([...demoCatalogue(id)!.actionIds].sort());
    expect(demoLog(id, [])).toEqual([]);
  });

  it("names no app the registry lacks", () => {
    for (const id of DEMO_APP_IDS) expect(DEMOS.some((demo) => demo.id === id)).toBe(true);
  });
});

describe("the chat's context names its demo from the registry", () => {
  const read = (view: Record<string, unknown>) => JSON.parse(sanitiseTableContext(JSON.stringify(view))!);

  it("keeps a demo the registry lists", () => {
    expect(read({ assistant: "Rift AI", demo: "rift" }).demo).toBe("rift");
  });

  it("refuses a demo that does not exist, falling back to the assistant's", () => {
    expect(read({ assistant: "Rift AI", demo: "nope" }).demo).toBe("rift");
    expect(read({ assistant: "Larkspur AI", demo: "nope" }).demo).toBeNull();
  });

  it("holds page titles to the named demo's own pages", () => {
    const demo = DEMOS[0];
    const title = demo.pages[0].title;
    expect(read({ assistant: "Rift AI", demo: demo.id, page: title }).page).toBe(title);
    expect(read({ assistant: "Larkspur AI", page: title }).page).toBeNull();
  });
});

describe("what the Rift demo's figures read now", () => {
  const reading = demoApp("rift")!.reading!;
  it("follows the page's own filters, the same for Rift AI and an agent", () => {
    expect(reading("order-kpis")).toContain("October 2026");
    expect(reading("order-kpis", [{ id: "orders.dates", value: "last-month" }])).toMatch(/^Orders by storefront for September 2026/);
    expect(reading("order-page-kpis", [{ id: "orders.storefront", value: "eBay" }])).toContain("eBay orders only");
    expect(reading("no-such-part")).toBeUndefined();
  });

  it("tells a theme's values, the examples' too, as the Theme page shows them", () => {
    const themes = reading("appearance")!;
    for (const { label } of [...shippedThemeValues(), ...DESIGN_MD_SAMPLES]) expect(themes).toContain(`- ${label}`);
    expect(themes).toContain("Action colour #000000");
  });

  /* agent-ready.md, rule 1: what a person can read on a page, Rift AI and an agent can too. A part with no reading is a part they are blind to. */
  it("reads every part a page shows, or says what does", () => {
    const elsewhere: Record<string, string> = {
      "activity-log": "the changes, which every message to Rift AI and demo_overview carry",
      background: "its one setting, a control with its value",
      mode: "its one setting, a control with its value",
      layout: "its three settings, each a control with its value",
      "report": "the report open on the page, which its control names",
    };
    const app = demoApp("rift")!;
    const blind = demoManifest("rift").parts
      .map((part) => part.id)
      .filter((id) => !elsewhere[id] && !app.tables.ids.some((table) => id === `${table}-table`) && !reading(id));
    expect(blind).toEqual([]);
    expect(reading("sales-into")).toMatch(/Shopify: .+, into .+Sales paid in by month/);
    expect(reading("sales-into")).not.toMatch(/undefined|NaN|null/);
    /* Every part's figures are worked out over the whole ledger, which a busy machine takes its time over. */
  }, 30_000);
});
