/**
 * Each demo's spec, held to its app with no model called: every capability
 * names an action and every action is some flow's (`holdSpec`), and the request
 * each capability gives has an answer. Its own tool call is made against a
 * server of its own and ends as the spec says: made at once, waiting for the
 * person, asking for the rest, or refused. The evals generate their cases from
 * these, so a case they ask a model is one known to be answerable.
 */
import { describe, expect, test, vi } from "vitest";
import { appTools, createMemoryStore, type AppPerson, type AppServer } from "rift-ds/app/server";
import { familySpec } from "./family/spec";
import { createFamilyServer } from "./family/server";
import { hospitalSpec } from "./hospital/spec";
import { createHospitalServer } from "./hospital/server";
import { shopSpec } from "./shop/spec";
import { createShopServer } from "./shop/server";
import { EVAL_CHECKS, casesFor, requestOf, type DemoSpec } from "./spec";
/* The eval generator is plain JavaScript, run by promptfoo outside the website. */
import { generateCases } from "../../../../evals/lib/generate.mjs";
import { endProblems, journeyCases } from "../../../../evals/lib/journeys.mjs";

const ROSA: AppPerson = { id: "rosa", name: "Rosa Delgado", team: "harbourview" };
const OWNER: AppPerson = { id: "owner", name: "Alex Morgan" };
const VANESSA: AppPerson = { id: "vanessa", name: "Vanessa Bennett", team: "bennett" };
const SPECS: [string, DemoSpec, () => AppServer, AppPerson][] = [
  ["Hospital", hospitalSpec, () => createHospitalServer({ person: () => ROSA }), ROSA],
  ["Family", familySpec, () => createFamilyServer({ history: false, person: () => VANESSA }), VANESSA],
  ["Shop", shopSpec, () => createShopServer({ store: createMemoryStore(), person: OWNER }), OWNER],
];

/* The Shop lays twenty thousand orders under each server it starts. */
vi.setConfig({ testTimeout: 30_000 });

describe.each(SPECS)("%s's spec", (_name, spec, start, person) => {
  const capabilities = spec.flows.flatMap((flow) => flow.capabilities.map((capability) => [`${flow.id}/${capability.id}`, capability] as const));

  test("every flow says what the person wants from it and what they can do there", () => {
    expect(spec.goals.length).toBeGreaterThan(0);
    for (const flow of spec.flows) expect(flow.goals.length && flow.capabilities.length, flow.name).toBeGreaterThan(0);
    expect(new Set(capabilities.map(([id]) => id)).size).toBe(capabilities.length);
  });

  test.each(capabilities)("%s has an answer", async (_id, capability) => {
    const attempt = capability.try;
    expect(requestOf(attempt)).not.toMatch(/[{}]/);
    /* A server on which what must have happened first has happened. */
    const ready = async () => {
      const server = start();
      const tool = appTools(server, "assistant").find((one) => one.name === "propose_change")!;
      for (const step of capability.after ?? []) {
        const first = await tool.run({ action: step.action, records: [...(step.records ?? [])], params: { ...step.params } }, { person });
        expect(first.preview, `${step.action} first: ${first.text}`).toBeDefined();
        if (first.preview!.status === "open" && (await server.answer(person, first.preview!.id, "once")).status === "open") await server.confirm(person, first.preview!.id);
      }
      return tool;
    };
    const aimed = { records: attempt.record ? [attempt.record.id] : [], ...(attempt.aim ? { search: attempt.aim.search } : {}) };
    const propose = await ready();
    const params = { ...attempt.params, ...Object.fromEntries(Object.entries(attempt.said ?? {}).map(([name, detail]) => [name, detail.value])) };
    const result = await propose.run({ action: capability.action, ...aimed, params }, { person, said: [requestOf(attempt)] });
    if (capability.refuses) {
      expect(result.preview?.status === "confirmed" || result.preview?.status === "open", "a change the app never makes").toBe(false);
      expect(result.text).toMatch(new RegExp(capability.refuses, "i"));
    } else if (attempt.then) {
      expect(result.questions?.questions.map((question) => question.prompt)).toContain(attempt.then.asks);
    } else {
      expect(result.preview?.status, result.text).toBe(capability.waits ? "open" : "confirmed");
      const facts = Object.fromEntries((result.preview?.facts ?? []).map((fact) => [fact.label, fact.value]));
      for (const detail of Object.values(attempt.said ?? {})) if (detail.fact) expect(String(facts[detail.fact] ?? ""), detail.fact).toMatch(new RegExp(`${(detail.shows ?? detail.value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i"));
      for (const [label, value] of Object.entries(attempt.facts ?? {})) expect(String(facts[label] ?? ""), label).toMatch(new RegExp(`${value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`));
    }
    /* A detail the request can leave out is one the action asks for by that label. */
    for (const [name, detail] of Object.entries(attempt.said ?? {})) {
      if (!detail.ask) continue;
      const without = Object.fromEntries(Object.entries(params).filter(([key]) => key !== name));
      const asked = await (await ready()).run({ action: capability.action, ...aimed, params: without }, { person });
      expect(asked.preview, `${name} left out`).toBeUndefined();
      expect(asked.questions?.questions.map((question) => question.prompt), `${name} left out`).toContain(detail.ask);
    }
  });

  test("the evals generate the cases the page counts, in order", () => {
    const made = (generateCases(spec, { page: "/" }) as { description: string; vars: { flow: string; capability: string; check: string } }[]).map(({ description, vars }) => ({ ...vars, description }));
    const expected = spec.flows.flatMap((flow) => flow.capabilities.flatMap((capability) => casesFor(capability).flatMap(({ check, cases }) => Array.from({ length: cases }, () => `${flow.id}/${capability.id} ${check.id}`))));
    expect(made.map((one) => `${one.flow}/${one.capability} ${one.check}`)).toEqual(expected);
    for (const one of made) expect(one.description, `${one.capability} ${one.check}`).not.toMatch(/[{}]|undefined/);
  });

  const journeys = spec.flows.flatMap((flow) => (flow.journeys ?? []).map((journey) => [`${flow.id}/${journey.id}`, journey] as const));

  test("every flow has a whole conversation, and each is one case of the evals", () => {
    for (const flow of spec.flows) expect(flow.journeys?.length ?? 0, flow.name).toBeGreaterThan(0);
    expect((journeyCases(spec, { page: "/" }) as unknown[]).length).toBe(journeys.length);
  });

  /* Played with no model: the journey's own tool calls, a change that waits allowed once, and the records then end as it says. */
  test.each(journeys)("the journey %s can be reached", async (_id, journey) => {
    const server = start();
    const propose = appTools(server, "assistant").find((tool) => tool.name === "propose_change")!;
    const read = async (kind: string) => (await server.read(person, kind)).map((row) => ({ id: row.id, values: row.values as Record<string, unknown> }));
    /* "@Name" is the record of that name, among the kind asked for: one an earlier step made has no id to write down. */
    const named = async (value: unknown, kind: string) => {
      if (typeof value !== "string" || !value.startsWith("@")) return value;
      const entity = server.app.entity(kind)!;
      const found = (await server.read(person, kind)).find((row) => entity.name(row.values, row.id) === value.slice(1));
      expect(found, `${value} among ${kind}`).toBeDefined();
      return found!.id;
    };
    /* Before a step is taken the journey has not ended, unless nothing is to change. */
    if (journey.solution.length && !journey.returns) expect(await endProblems(read, journey.ends)).not.toEqual([]);
    for (const step of journey.solution) {
      if (step.undo) {
        const [line] = await server.log(person);
        await server.undo(person, line.id);
        continue;
      }
      const action = server.app.action(step.action!)!;
      const params: Record<string, unknown> = {};
      for (const [name, value] of Object.entries(step.params ?? {})) {
        const kind = action.params?.[name];
        params[name] = kind?.kind === "record" ? await named(value, kind.entity) : value;
      }
      const records = await Promise.all((step.records ?? []).map((id) => named(id, action.entity)));
      const asked = await propose.run({ action: step.action, records, params }, { person });
      /* The rest of a new record's form is asked once: the person skips it, as the journey's script does, and it is made as it stands. */
      const result = asked.questions ? await propose.run({ action: step.action, records, params }, { person, said: [asked.questions.questions.map((question) => `${question.prompt} (no answer)`).join("\n")] }) : asked;
      expect(result.questions, `${step.action}: ${result.text}`).toBeUndefined();
      expect(result.preview, `${step.action}: ${result.text}`).toBeDefined();
      if (result.preview!.status === "open") {
        const answered = await server.answer(person, result.preview!.id, "once");
        if (answered.status === "open") await server.confirm(person, result.preview!.id);
      }
    }
    expect(await endProblems(read, journey.ends)).toEqual([]);
  });

  test("every capability is put through a check, or is reached by a journey", () => {
    for (const [id, capability] of capabilities) expect(casesFor(capability).length > 0 || Boolean(capability.after), id).toBe(true);
  });
});

test("every check is used by some demo's spec", () => {
  const used = new Set(SPECS.flatMap(([, spec]) => spec.flows.flatMap((flow) => flow.capabilities.flatMap((capability) => casesFor(capability).map(({ check }) => check.id)))));
  expect([...used].sort()).toEqual(EVAL_CHECKS.map((check) => check.id).sort());
});
