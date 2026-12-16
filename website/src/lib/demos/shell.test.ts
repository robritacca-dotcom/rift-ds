import { describe, expect, it } from "vitest";
import { SET_APPEARANCE_SCHEMA, SHELL_SETTINGS, SHELL_SETTING_KEYS, sanitiseShell, shellChangeOf, shellFacts, shellLine } from "./shell";

/*
 * The rail's Appearance rows and the bell's count, as Rift AI and an agent
 * read and set them: closed values in, closed values out.
 */
describe("the demo's shell settings", () => {
  it("offers every row the rail draws, each with its choices", () => {
    expect(SHELL_SETTING_KEYS).toEqual(["theme", "mode", "shell", "density", "content"]);
    for (const key of SHELL_SETTING_KEYS) expect(SHELL_SETTINGS[key].choices.length).toBeGreaterThan(1);
    expect(SHELL_SETTINGS.density.choices.map((choice) => choice.value)).toEqual(["compact", "default"]);
  });

  it("keeps only real choices from a report, and caps the bell's count", () => {
    expect(sanitiseShell({ theme: "mono", mode: "dark", shell: "inset", density: "compact", content: "full", unseen: 3 })).toEqual({ theme: "mono", mode: "dark", shell: "inset", density: "compact", content: "full", unseen: 3 });
    expect(sanitiseShell({ theme: "<script>", density: "tiny", unseen: 1e9 })).toEqual({ unseen: 999 });
    expect(sanitiseShell("dark")).toBeNull();
  });

  it("refuses a change off the choices, and treats keep as no change", () => {
    expect(shellChangeOf({ theme: "keep", mode: "keep", shell: "keep", density: "compact", content: "keep" })).toEqual({ change: { density: "compact" }, problems: [] });
    expect(shellChangeOf({ density: "huge" }).problems.join(" ")).toMatch(/Density has no choice huge/);
  });

  it("says what moved as from-to facts, by the rows' own names", () => {
    expect(shellFacts({ density: "default", mode: "light" }, { density: "compact", mode: "light" })).toEqual([{ label: "Density", value: "Default → Compact" }]);
    expect(shellLine({ theme: "mono", mode: "system", shell: "flush", density: "compact", content: "contained", unseen: 0 })).toBe("Theme Smoke, Mode System, Shell Classic, Density Compact, Content Default");
  });

  it("gives set_appearance a strict schema with no nullable field", () => {
    expect(SET_APPEARANCE_SCHEMA.required).toEqual(SHELL_SETTING_KEYS);
    expect(JSON.stringify(SET_APPEARANCE_SCHEMA)).not.toMatch(/"null"/);
  });
});
