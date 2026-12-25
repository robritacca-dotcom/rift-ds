import { describe, expect, it } from "vitest";
import { MAX_QUESTIONS, MAX_QUESTION_OPTIONS } from "rift-ds/chat";
import type { ParamSpec } from "./engine/params";
import { UNLISTED, type CatalogueKind } from "./rift-catalogue";
import { RIFT_ACTIONS } from "@/lib/order-actions";
import { addActionOf, isRecordAction } from "./rift-record-actions";

/*
 * What Rift AI asks when a request leaves something out is what the action takes:
 * every param it cannot do without, and only answers it would accept.
 */
describe.each(Object.entries(RIFT_ACTIONS))("what %s asks", (id, { asks: questions = [], params = {}, entity }) => {
  const spec = params as ParamSpec;

  it("fits one card", () => {
    expect(questions.length).toBeGreaterThan(0);
    expect(questions.length).toBeLessThanOrEqual(MAX_QUESTIONS);
    for (const { options, from, other } of questions) {
      expect(Boolean(options) !== Boolean(from)).toBe(true);
      if (options) expect(options.length).toBeLessThanOrEqual(MAX_QUESTION_OPTIONS);
      /* Something to choose between, or a field alone for what only the person can write. */
      if (options) expect(options.length === 0 ? other : options.length + Number(other) > 1).toBe(true);
    }
  });

  it("covers every param it needs, and offers only what it takes", () => {
    const asked = questions.flatMap(({ param }) => param ?? []);
    /* Asked by the form's own label, with what it means where that is not plain, so a person reads the same words in both. */
    for (const { param, ask } of questions) if (param) expect(ask.startsWith(String(spec[param]?.label)) && ask.endsWith("?") && ask.length <= 60).toBe(true);
    /* One that can be skipped is one the action can do without, and a usual answer is on offer. */
    for (const { param, options, optional, usual } of questions) {
      if (param && optional) expect(spec[param].optional).toBe(true);
      if (usual) expect(options).toContain(usual);
    }
    for (const [name, kind] of Object.entries(spec)) if (!kind.optional) expect(asked).toContain(name);
    for (const { param, options } of questions) {
      const kind = param ? spec[param] : undefined;
      /* "Something else" is on offer only where it would be taken, or where the list is longer than the card. */
      const { other } = questions.find((question) => question.param === param)!;
      if (kind?.kind === "choice" && other) expect(Boolean(kind.other) || (options?.length ?? 0) < kind.options.length).toBe(true);
      if (kind?.kind === "choice" && options) expect(kind.options.map(({ label }) => label)).toEqual(expect.arrayContaining([...options]));
    }
    if (isRecordAction(id) && id === addActionOf(entity as CatalogueKind) && !["add-customer", "add-product", "add-plan", "add-report"].includes(id)) expect(UNLISTED[entity as CatalogueKind].map(({ label }) => label)).toEqual(expect.arrayContaining([...questions[0].options!]));
  });
});
