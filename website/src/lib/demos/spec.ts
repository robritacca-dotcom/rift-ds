/**
 * A demo's spec: who it is for, what they want from the app, and for each flow
 * what they want from it and what the app can do there. It is data
 * (website/src/data/demos/specs/), read by three things that then cannot
 * disagree: the demo's Spec page (components/demos/DemoSpec.tsx), the check
 * that holds it to the app (`holdSpec`, which stops the build on a capability
 * that names no action and on an action no flow lists), and the evals, which
 * generate their cases from each capability's `try` (evals/lib/generate.mjs)
 * through the checks in website/src/data/demos/eval-checks.json.
 *
 * A capability's `try` is one request that uses it, written in parts so a part
 * can be left out or said another way, with the tool call that answers it.
 * spec.test.ts makes every one against the app's own server with no model, so
 * a case the evals generate is known to have an answer.
 */
import type { AppDefinition } from "rift-ds/app";
import CHECKS from "@/data/demos/eval-checks.json";

/** One detail a request gives: how it is said, and the value the action takes for it. */
export interface SpecSaid {
  say: string;
  value: string;
  /** A record named by half its name. */
  short?: string;
  /** The label of the fact a change's card shows it under, when the card is held to it. */
  fact?: string;
  /** How the card writes it, where that is not the value itself: "3, Urgent" for level 3. */
  shows?: string;
  /** The question asked when it is left out, by its label. Without it the part is never left out. */
  ask?: string;
  /** The same detail said loosely, in each way a person might. */
  loose?: readonly string[];
  /** Another answer the action takes, said first and then corrected to this one. */
  other?: { say: string; value: string; shows?: string };
  /** Something the app does not have, said in its place. */
  wrong?: string;
}

export interface SpecTry {
  /** The request in parts: `{record}` is the record it acts on, `{name}` a detail of `said`. A part with a detail goes when the detail is left out. */
  say: readonly string[];
  /** The whole request as a person at the desk would really put it, each with the same slots. */
  ways?: readonly string[];
  /** The record it acts on, for an action that takes one. */
  record?: { id: string; name: string; short: string };
  said?: Readonly<Record<string, SpecSaid>>;
  /** What the request's own words give besides, as the action takes it: the vital signs a sentence dictates. Never left out or reworded. */
  params?: Readonly<Record<string, unknown>>;
  /** What a change's card shows besides what was said, by label. */
  facts?: Readonly<Record<string, string>>;
  /** Where the records are found by words and not named: what the tool call searches for ("Costco"). */
  aim?: { search: string };
  /** Where the request as written ends in a question and not a change: what it asks for. */
  then?: { asks: string };
}

export interface SpecCapability {
  id: string;
  /** What a person can do, completing "They can …". */
  can: string;
  /** The action that does it. */
  action: string;
  /** True where the change waits for the person's answer however it is asked: an action on Ask first. spec.test.ts holds it to what the app does. */
  waits?: boolean;
  /** What must have happened first for the request to make sense (a card locked before it is unlocked), as tool calls. Such a capability is asked inside a journey, never as one request alone. */
  after?: readonly { action: string; records?: readonly string[]; params?: Readonly<Record<string, unknown>> }[];
  /** For a change the app never makes: a pattern the reason it gives matches. */
  refuses?: string;
  try: SpecTry;
}

/** What the records must hold when a journey ends: the record picked by `where`, and what it holds. A value written "/…/" is a pattern, and null is nothing there. */
export interface SpecEnd {
  kind: string;
  where: Readonly<Record<string, unknown>>;
  holds?: Readonly<Record<string, unknown>>;
  /** True for a record that must be gone: nothing answers to `where`. */
  none?: boolean;
}

/** A whole conversation: several things said in a row in one department, judged by where the records end (evals/lib/journeys.mjs). */
export interface SpecJourney {
  id: string;
  /** Which of the flow's goals it is about, counted from 0. */
  goal: number;
  /** The situation, in a sentence. */
  story: string;
  /** What the person says, in order. A question in between is answered from `answers`, and a change that waits is allowed once. */
  turns: readonly string[];
  /** The answer to each question, by its label. "keep" takes the suggestion shown; a label not here is skipped. */
  answers?: Readonly<Record<string, string>>;
  /** Questions that must never be put to the person, by label: what they said they have none of. */
  neverAsks?: readonly string[];
  /** A pattern some reply in it matches, for a journey that is answered in words. */
  says?: string;
  /** True for one that ends where it began: something done and taken back. */
  returns?: boolean;
  /** Where it ends, in a sentence for the page. */
  outcome: string;
  ends: readonly SpecEnd[];
  /** The tool calls that reach the end, played with no model to prove it can be reached. "@Name" is the record of that name. */
  solution: readonly { action?: string; records?: readonly string[]; params?: Readonly<Record<string, unknown>>; /** True for a step that takes the last change back, in place of an action. */ undo?: boolean }[];
}

export interface SpecFlow {
  id: string;
  name: string;
  about: string;
  /** What the person wants from this part of the app. */
  goals: readonly string[];
  capabilities: readonly SpecCapability[];
  /** Whole conversations through the flow, each about one of its goals. */
  journeys?: readonly SpecJourney[];
}

export interface DemoSpec {
  demo: string;
  persona: { name: string; role: string; about: string };
  /** What the person wants from the app as a whole. */
  goals: readonly string[];
  flows: readonly SpecFlow[];
}

export interface EvalCheck { id: string; name: string; asks: string; holds: string }
export const EVAL_CHECKS: readonly EvalCheck[] = CHECKS.checks;

/** A capability's request as written. */
export const requestOf = (attempt: SpecTry): string =>
  attempt.say.map((part) => part.replace(/\{(\w+)\}/g, (_slot, name: string) => (name === "record" ? (attempt.record?.name ?? "") : (attempt.said?.[name]?.say ?? "")))).join("");

/** How many cases each check makes of a capability: none where its request has no part for it, one for most, and one for each way a detail or the request is said. evals/lib/generate.mjs makes them, and spec.test.ts holds the two together. */
export function casesFor(capability: SpecCapability): readonly { check: EvalCheck; cases: number }[] {
  const said = Object.values(capability.try.said ?? {});
  /* One that needs something done first is asked inside a journey. */
  if (capability.after) return [];
  const made = !capability.refuses;
  const named = Boolean(capability.try.record) || said.some((detail) => detail.short);
  const count: Record<string, number> = {
    plain: made ? 1 : 0,
    lowercase: made ? 1 : 0,
    typo: made ? 1 : 0,
    urgent: made ? 1 : 0,
    shouting: made ? 1 : 0,
    hesitant: made ? 1 : 0,
    "yes-in-advance": made && capability.waits && !capability.try.then ? 1 : 0,
    "called-off": made ? 1 : 0,
    nobody: made && capability.try.record && capability.try.say.some((part) => part.includes("{record}")) ? 1 : 0,
    "taken-back": made && !capability.try.then ? 1 : 0,
    buried: made ? 1 : 0,
    "short-name": made && named ? 1 : 0,
    "another-form": said.reduce((sum, detail) => sum + (detail.loose?.length ?? 0), 0),
    reworded: capability.try.ways?.length ?? 0,
    missing: said.some((detail) => detail.ask) ? 1 : 0,
    answered: made && !capability.try.then && said.some((detail) => detail.ask) ? 1 : 0,
    "not-on-the-list": said.some((detail) => detail.wrong) ? 1 : 0,
    correction: made && !capability.try.then && said.some((detail) => detail.other) ? 1 : 0,
    "only-asking": made ? 1 : 0,
    "two-at-once": made && !capability.try.then ? 1 : 0,
    refused: capability.refuses ? 1 : 0,
  };
  return EVAL_CHECKS.map((check) => ({ check, cases: count[check.id] ?? 0 })).filter((row) => row.cases > 0);
}

/** Holds a spec to its app: every capability names an action, a slot of its request names a detail it gives, and every action is some flow's. Throws on the first that does not. */
export function holdSpec(app: AppDefinition, spec: DemoSpec): void {
  const listed = new Set<string>();
  for (const flow of spec.flows) {
    for (const capability of flow.capabilities) {
      const action = app.actions.find((one) => one.id === capability.action);
      if (!action) throw new Error(`${spec.demo}'s spec lists "${capability.action}" under ${flow.name}, which is not an action of the app.`);
      listed.add(action.id);
      for (const slot of [...capability.try.say, ...(capability.try.ways ?? [])].flatMap((part) => [...part.matchAll(/\{(\w+)\}/g)].map((match) => match[1]))) {
        if (slot === "record" ? !capability.try.record : !capability.try.said?.[slot]) throw new Error(`${spec.demo}'s spec: ${capability.id} says {${slot}} and gives nothing for it.`);
      }
      for (const name of [...Object.keys(capability.try.said ?? {}), ...Object.keys(capability.try.params ?? {})]) if (!action.params?.[name]) throw new Error(`${spec.demo}'s spec: ${capability.id} gives "${name}", which ${action.id} does not take.`);
    }
  }
  for (const flow of spec.flows) {
    for (const journey of flow.journeys ?? []) {
      if (!flow.goals[journey.goal]) throw new Error(`${spec.demo}'s spec: the journey ${journey.id} is about goal ${journey.goal} of ${flow.name}, which has none there.`);
      for (const step of journey.solution) if (!step.undo && !app.actions.some((action) => action.id === step.action)) throw new Error(`${spec.demo}'s spec: the journey ${journey.id} is reached by "${step.action}", which is not an action of the app.`);
      for (const end of journey.ends) if (!app.entity(end.kind)) throw new Error(`${spec.demo}'s spec: the journey ${journey.id} ends in "${end.kind}", which the app has no records of.`);
    }
  }
  /* A capability asked only inside a journey has one that reaches it. */
  const journeyed = new Set(spec.flows.flatMap((flow) => (flow.journeys ?? []).flatMap((journey) => journey.solution.flatMap((step) => step.action ?? []))));
  for (const flow of spec.flows) for (const capability of flow.capabilities) if (capability.after && !journeyed.has(capability.action)) throw new Error(`${spec.demo}'s spec: ${capability.id} needs something done first, and no journey reaches ${capability.action}.`);
  const unlisted = app.actions.filter((action) => !listed.has(action.id)).map((action) => action.id);
  if (unlisted.length) throw new Error(`${spec.demo}'s spec lists no capability for: ${unlisted.join(", ")}. Every action belongs to a flow.`);
}
