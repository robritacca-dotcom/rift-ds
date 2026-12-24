/** A DESIGN.md as the Rift demo wears it: composed whole for both modes, and nothing kept from a file that says nothing. */

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DESIGN_MD_SAMPLES } from "./design-md-sample-list";
import { MAX_CONTROL_READING } from "@/lib/demos/controls";
import { exportImportedTheme, importDesignMd } from "./import-design-md";

const sample = (id: string) => new File([readFileSync(new URL(`../../../public/samples/${id}/DESIGN.md`, import.meta.url), "utf8")], `DESIGN-${id}.md`);

describe("importDesignMd", () => {
  it("makes one stylesheet of both modes, under a brand of its own", async () => {
    const result = await importDesignMd(sample("spotify"));
    if ("error" in result) throw new Error(result.error);
    const { id, css, name, swatch } = result.theme;
    expect(name).toBeTruthy();
    expect(id).toMatch(/^imported-[a-z0-9]+$/);
    expect(css).toContain(`html[data-brand="${id}"]:not([data-theme="dark"])`);
    expect(css).toContain(`html[data-brand="${id}"][data-theme="dark"]`);
    expect(css).toContain("--color-action-primary-bg:");
    expect(css).not.toMatch(/undefined|NaN|<\//);
    expect(swatch).toMatch(/^#[0-9A-F]{6}$/i);
    expect(css).toContain("--font-family-heading:");
    const exported = await exportImportedTheme(JSON.parse(JSON.stringify(result.theme)));
    expect(exported).toContain("DM Sans");
    expect(exported).toContain("DESIGN-spotify.md");
  });

  it("reads every example, in the colour its swatch shows", async () => {
    for (const { id, swatch, values } of DESIGN_MD_SAMPLES) {
      const result = await importDesignMd(sample(id));
      if ("error" in result) throw new Error(`${id}: ${result.error}`);
      expect(result.theme.swatch, id).toBe(swatch);
      /* What Rift AI and an agent are told of it is what the card shows. */
      expect(result.theme.values, id).toBe(values);
      /* A look of the visitor's own goes to them as a control's value, which is cut to a length (lib/demos/controls.ts). */
      expect(result.theme.values!.length, id).toBeLessThanOrEqual(MAX_CONTROL_READING);
    }
  });

  it("says why a file cannot be worn", async () => {
    expect(await importDesignMd(new File(["a"], "a.pdf"))).toHaveProperty("error");
    expect(await importDesignMd(new File(["Buy milk."], "list.md"))).toHaveProperty("error");
  });
});
