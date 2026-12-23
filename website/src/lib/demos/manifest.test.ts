import { describe, expect, it } from "vitest";
import { DEMOS, allDemoPages, demoById } from "@/data/demos";
import { STARTER_COUNT } from "rift-ds/chat";
import { AppManifestError, MANIFEST_BUDGET, defineAppManifest, manifestFor, manifestText, pagesShowing, type AppManifestInput } from "./engine/manifest";
import { demoManifest } from "./manifest";
import { demoCatalogue } from "./catalogues";
import { MODEL_TABLE_IDS } from "@/lib/model-tables";
import { defineAppAction, undoable } from "./engine/actions";
import { ORDER_ACTIONS } from "@/lib/order-actions";
import { SECTION_DATES } from "./rollups";

const base: AppManifestInput = {
  name: "Shop",
  summary: "A shop's back office.",
  features: [{ id: "orders", label: "Orders", about: "Every order." }],
  pages: [{ id: "orders", title: "Orders", path: "/orders", description: "Every order.", feature: "orders" }],
  controls: [{ id: "bar", label: "The bar", where: "the table", does: "Ships orders.", actions: ["ship"] }],
  actions: [{ id: "ship", label: "Ship", description: "Ships orders.", destructive: false, needs: { orders: "write" }, consequence: "major" }],
  entities: [],
};

describe("defineAppManifest", () => {
  it("accepts a sound manifest and fills the optional parts", () => {
    const manifest = defineAppManifest(base);
    expect(manifest.workflows).toEqual([]);
    expect(manifest.instructions).toEqual([]);
  });

  it("refuses an action no control performs", () => {
    expect(() => defineAppManifest({ ...base, controls: [{ ...base.controls[0], actions: [] }] })).toThrow(/"ship" is performed by no control/);
  });

  it("refuses a control or a workflow naming an action that does not exist", () => {
    expect(() => defineAppManifest({ ...base, controls: [{ ...base.controls[0], actions: ["refund"] }] })).toThrow(/performs "refund"/);
    expect(() => defineAppManifest({ ...base, workflows: [{ id: "w", label: "W", description: "Two steps.", steps: ["ship", "refund"] }] })).toThrow(/runs "refund"/);
  });

  it("refuses a duplicate id or path, and a page inside a page that does not exist", () => {
    expect(() => defineAppManifest({ ...base, pages: [...base.pages, { ...base.pages[0], id: "again" }] })).toThrow(/page path "\/orders"/);
    expect(() => defineAppManifest({ ...base, pages: [...base.pages, { id: "x", title: "X", path: "/x", description: "X.", feature: null, parent: "nowhere" }] })).toThrow(/inside "nowhere"/);
  });

  it("refuses a page showing a part that does not exist, and a part no page shows", () => {
    const parts = [{ id: "table", label: "the table", about: "Every order.", feature: "orders" }];
    expect(() => defineAppManifest({ ...base, parts, pages: [{ ...base.pages[0], shows: ["chart"] }] })).toThrow(/shows "chart"/);
    expect(() => defineAppManifest({ ...base, parts })).toThrow(/part "table" is on no page/);
    expect(pagesShowing(defineAppManifest({ ...base, parts, pages: [{ ...base.pages[0], shows: ["table"] }] }), "table").map((page) => page.id)).toEqual(["orders"]);
  });

  it("holds every part to its budget and refuses an empty description", () => {
    expect(() => defineAppManifest({ ...base, summary: "x".repeat(MANIFEST_BUDGET.summaryTokens * 4 + 4) })).toThrow(AppManifestError);
    expect(() => defineAppManifest({ ...base, controls: [{ ...base.controls[0], does: "x".repeat(MANIFEST_BUDGET.lineChars + 1) }] })).toThrow(/over 512 characters/);
    expect(() => defineAppManifest({ ...base, actions: [{ ...base.actions[0], description: " " }] })).toThrow(/no description/);
  });
});

describe("a manifest's permissions", () => {
  it("refuses a page, a part or an action that names no feature, or one that is not there", () => {
    expect(() => defineAppManifest({ ...base, pages: [{ ...base.pages[0], feature: undefined as never }] })).toThrow(/page "orders" names no feature/);
    expect(() => defineAppManifest({ ...base, parts: [{ id: "t", label: "t", about: "T." } as never], pages: [{ ...base.pages[0], shows: ["t"] }] })).toThrow(/part "t" names no feature/);
    expect(() => defineAppManifest({ ...base, actions: [{ ...base.actions[0], needs: { refunds: "write" } }] })).toThrow(/"refunds", which is not a feature/);
  });

  it("is the app as each person sees it: nothing blocked, and no action they cannot take", () => {
    const manifest = defineAppManifest(base);
    expect(manifestFor(manifest, { orders: "write" })).toEqual(manifest);
    expect(manifestFor(manifest, { orders: "read" })).toMatchObject({ pages: [{ id: "orders" }], actions: [], controls: [] });
    expect(manifestFor(manifest, {})).toMatchObject({ features: [], pages: [], actions: [], controls: [] });
  });

  it.each(DEMOS.flatMap((demo) => demo.roles.map((role) => [`${demo.id}/${role.id}`, demo, role] as const)))("%s sets every feature's level", (_name, demo, role) => {
    expect(Object.keys(role.access).sort()).toEqual(demo.features.map((feature) => feature.id).sort());
  });
});

describe("every demo's manifest", () => {
  it.each(DEMOS.map((demo) => demo.id))("%s builds from its registry row and its own catalogue", (id) => {
    const manifest = demoManifest(id);
    const demo = DEMOS.find((row) => row.id === id)!;
    expect(manifest.actions.map((action) => action.id)).toEqual([...demoCatalogue(id)!.actionIds]);
    expect(manifest.controls).toEqual(demo.controls);
    expect(manifest.pages.length).toBe(demo.pages.reduce((count, page) => count + 1 + (page.children?.length ?? 0), 0));
  });

  it("tells its assistant every page and control by name", () => {
    const manifest = demoManifest("rift");
    const text = manifestText(manifest);
    for (const page of manifest.pages) expect(text).toContain(`[${page.title}](${page.path})`);
    for (const control of manifest.controls) expect(text).toContain(control.label);
    for (const rule of manifest.instructions) expect(text).toContain(rule);
    for (const part of manifest.parts) expect(pagesShowing(manifest, part.id).length).toBeGreaterThan(0);
  });

  /* How it works lists every control from its registry row, so one with no line of its own would be missing from the page. */
  it("gives every control of the Rift demo its line on How it works", () => {
    for (const control of demoById("rift")!.controls) {
      expect(control.guide, control.id).toBeDefined();
      expect(control.guide!.brief.length, control.id).toBeLessThanOrEqual(90);
    }
  });

  /* The Dashboard draws the pages with a section of their own, so one left out would be missing with no error. */
  it("gives every business page of the Rift demo its section of the Dashboard", () => {
    const business = demoById("rift")!.pages.filter((page) => page.id !== "home" && page.railGroup !== "Agent" && page.railGroup !== "About").map(({ id }) => id);
    expect(Object.keys(SECTION_DATES).filter((id) => id !== "sales").sort()).toEqual(business.sort());
  });

  /* A page opens the chat with its own questions, drawn a few at a time from a pool larger than the draw, so the mix changes; one pool never stands for another page's. */
  it.each(DEMOS.flatMap((demo) => allDemoPages(demo).map((page) => [`${demo.id}/${page.id}`, page] as const)))("%s has its own pool of chat starters", (_, page) => {
    expect(page.chatStarters?.length ?? 0).toBeGreaterThan(STARTER_COUNT);
    expect(new Set(page.chatStarters).size).toBe(page.chatStarters.length);
  });

  /* A table page opens with its key figures, then the table: each drawn its own way (components/demos/RiftVisuals.tsx and components/demos/studio/StudioVisuals.tsx). The studio's Timesheet is the one that leads with its rows: its days laid out are the figure, and the totals close the page (owner, 2026-12-19). */
  const LEADS_WITH_ROWS = new Set(["timesheet"]);
  it.each(DEMOS.flatMap((demo) => allDemoPages(demo).filter((page) => page.shows?.some((part) => part.endsWith("-table"))).map((page) => [`${demo.id}/${page.id}`, page] as const)))("%s shows its band of key figures, before its table unless its rows lead", (_, page) => {
    const shows = page.shows ?? [];
    const band = shows.findIndex((part) => part.endsWith("-kpis"));
    expect(band, "a table page shows a *-kpis band").toBeGreaterThanOrEqual(0);
    const table = shows.findIndex((part) => part.endsWith("-table"));
    if (LEADS_WITH_ROWS.has(page.id)) expect(band).toBeGreaterThan(table);
    else expect(band).toBeLessThan(table);
  });

  /* Every table carries the standard bar with Describe, which only works over a table the table command's route can drive (lib/model-tables.ts): "orders-table" is "orders". */
  it.each(DEMOS.flatMap((demo) => demo.parts.filter((part) => part.id.endsWith("-table")).map((part) => [`${demo.id}/${part.id}`, part.id] as const)))("%s is a table Describe can drive", (_, id) => {
    expect(MODEL_TABLE_IDS as readonly string[]).toContain(id.slice(0, -"-table".length));
  });
});

describe("defineAppAction", () => {
  const row = { id: "ship", label: "Ship", done: "shipped", confirm: (these: string) => `Yes, ship ${these}`, icon: "local_shipping", entity: "orders", needs: { orders: "write" as const }, consequence: "major" as const, skip: () => null, apply: () => ({}) };

  it("derives the card's tone from the risk and keeps the required fields", () => {
    const action = defineAppAction({ ...row, description: "Ships orders.", risk: "destructive", undo: "revert" });
    expect(action.destructive).toBe(true);
    expect(action).toMatchObject({ entity: "orders", risk: "destructive", undo: "revert" });
    expect(undoable(action)).toBe(true);
  });

  it("refuses an empty description, and an irreversible action with no reason", () => {
    expect(() => defineAppAction({ ...row, description: " ", risk: "safe", undo: "revert" })).toThrow(/no description/);
    expect(() => defineAppAction({ ...row, description: "Ships orders.", risk: "safe", undo: { irreversible: "" } })).toThrow(/gives no reason/);
  });

  it("refuses an action that needs write on nothing", () => {
    expect(() => defineAppAction({ ...row, needs: { orders: "read" }, description: "Ships orders.", risk: "safe", undo: "revert" })).toThrow(/needs write/);
  });

  it("holds every catalogue action to the row", () => {
    for (const action of Object.values(ORDER_ACTIONS)) {
      expect(action.description.trim()).not.toBe("");
      expect(action.entity).toBe("orders");
      expect(action.destructive).toBe(action.risk === "destructive");
    }
  });
});
