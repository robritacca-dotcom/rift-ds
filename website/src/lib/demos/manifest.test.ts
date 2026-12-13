import { describe, expect, it } from "vitest";
import { DEMOS } from "@/data/demos";
import { ORDER_ACTION_IDS } from "@/lib/order-actions";
import { AppManifestError, MANIFEST_BUDGET, defineAppManifest, manifestText, pagesShowing, type AppManifestInput } from "./engine/manifest";
import { demoManifest } from "./manifest";
import { defineAppAction, undoable } from "./engine/actions";
import { ORDER_ACTIONS } from "@/lib/order-actions";

const base: AppManifestInput = {
  name: "Shop",
  summary: "A shop's back office.",
  pages: [{ id: "orders", title: "Orders", path: "/orders", description: "Every order." }],
  controls: [{ id: "bar", label: "The bar", where: "the table", does: "Ships orders.", actions: ["ship"] }],
  actions: [{ id: "ship", label: "Ship", description: "Ships orders.", destructive: false }],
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
    expect(() => defineAppManifest({ ...base, pages: [...base.pages, { id: "x", title: "X", path: "/x", description: "X.", parent: "nowhere" }] })).toThrow(/inside "nowhere"/);
  });

  it("refuses a page showing a part that does not exist, and a part no page shows", () => {
    const parts = [{ id: "table", label: "the table", about: "Every order." }];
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

describe("every demo's manifest", () => {
  it.each(DEMOS.map((demo) => demo.id))("%s builds from its registry row and the catalogue", (id) => {
    const manifest = demoManifest(id);
    const demo = DEMOS.find((row) => row.id === id)!;
    expect(manifest.actions.map((action) => action.id)).toEqual(ORDER_ACTION_IDS);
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
});

describe("defineAppAction", () => {
  const row = { id: "ship", label: "Ship", done: "shipped", confirm: (these: string) => `Yes, ship ${these}`, icon: "local_shipping", entity: "orders", skip: () => null, apply: () => ({}) };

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

  it("holds every catalogue action to the row", () => {
    for (const action of Object.values(ORDER_ACTIONS)) {
      expect(action.description.trim()).not.toBe("");
      expect(action.entity).toBe("orders");
      expect(action.destructive).toBe(action.risk === "destructive");
    }
  });
});
