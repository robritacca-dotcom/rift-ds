import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { RIFT_AI_GOALS, RIFT_AI_RULES, RIFT_AI_RULES_TEXT } from "./rift-ai-rules";

const spec = readFileSync(new URL("../../../../spec.md", import.meta.url), "utf8");

/* spec.md writes each rule as "**K1.** <the rule>", then what it means and what holds it. */
describe("Rift AI's rules", () => {
  it("are the ones spec.md sets out, word for word", () => {
    const written = Object.fromEntries([...spec.matchAll(/^\*\*([A-Z]\d+)\.\*\* (.+)$/gm)].map(([, id, rule]) => [id, rule]));
    expect(written).toEqual(RIFT_AI_RULES);
  });

  it("each belong to a goal, which spec.md heads a section with", () => {
    for (const [goal, { goal: title }] of Object.entries(RIFT_AI_GOALS)) {
      expect(spec).toContain(`### ${title}`);
      expect(Object.keys(RIFT_AI_RULES).some((id) => id.startsWith(goal))).toBe(true);
    }
    for (const rule of Object.values(RIFT_AI_RULES)) expect(RIFT_AI_RULES_TEXT).toContain(rule);
  });
});
