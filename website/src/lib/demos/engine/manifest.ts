/**
 * The app manifest: what an app is, in one place, for every assistant that
 * works in it. The app's own assistant reads it as text (`manifestText`), an
 * agent over MCP reads it as data (the demo's `demo_overview`), and people read
 * it on the app's How it works page. A manifest is never hand-assembled: the
 * app builds it from the registries and the action catalogue its recipes write,
 * through `defineAppManifest`, which checks it as it builds, so a control naming
 * an action that does not exist, a page path used twice, or a section over its
 * budget fails the build rather than misleading a model.
 *
 * Incubated here with the package's shape (the plan's `rift-ds/app/actions`):
 * plain data, no React, no provider types and no import from the website, so it
 * moves to the package as a move, not a rewrite. Tools and their inputs stay the
 * assistant's own; the manifest only says what exists and what it does.
 *
 * The budgets borrow Shopify Sidekick's app extensions, which hold an app's
 * routing summary, its instructions and its tool descriptions to fixed sizes so
 * an assistant's context stays cheap as an app grows. Tokens are estimated at
 * four characters each.
 */

import type { ActionImpact } from "rift-ds/chat/actions";
import { allows, canRead, type AccessNeeds, type AppAccess, type AppFeature } from "./permissions";

/** One page of the app. */
export interface AppPage {
  id: string;
  title: string;
  /** Where it lives, as a path on the app's own site. */
  path: string;
  /** One line on what the page shows. */
  description: string;
  /** The page it sits inside, for a page in a group. */
  parent?: string;
  /** The ids of the parts it draws. */
  shows?: string[];
  /** The feature whose permission opens it; null for a page open to everyone, said outright. */
  feature: string | null;
}

/** A part of the app an assistant may be asked about, drawn by one or more pages and reported as on screen while it is (engine/context.tsx). */
export interface AppPart {
  id: string;
  /** How a sentence names it, as in "the orders table". */
  label: string;
  /** What it shows, in a line. */
  about: string;
  /** The feature whose data it draws; null when it draws none's. */
  feature: string | null;
}

/** One control a person can press, written for a person. */
export interface AppControl {
  id: string;
  /** Its label on screen. */
  label: string;
  /** Where it sits, as a person would look for it. */
  where: string;
  /** What pressing it does. */
  does: string;
  /** The ids of the catalogue actions it performs, so an assistant can do the same. */
  actions?: string[];
}

/** One change the app can make, as its catalogue defines it. */
export interface AppAction {
  id: string;
  label: string;
  /** When to use it and what it changes, written for a model. */
  description: string;
  /** True when it cannot be taken back without an undo. */
  destructive: boolean;
  /** The kind of record it acts on. */
  entity?: string;
  /** The permission it takes. */
  needs: AccessNeeds;
  /** The most harm one use of it can do, which sets whether its changes wait for Confirm until the person says otherwise. */
  impact: ActionImpact;
  /** Whether it can be undone, and if not, why. */
  undo?: "revert" | { irreversible: string };
  /** What to ask the person when their request leaves it out, one question for each thing it needs. */
  asks?: string;
  /** What it takes beyond its targets, as JSON Schema (lib/demos/engine/params.ts), for an action that takes anything. */
  params?: Record<string, unknown>;
}

/** A named sequence of actions, in order. */
export interface AppWorkflow {
  id: string;
  label: string;
  description: string;
  /** The ids of the actions it runs, in order. */
  steps: string[];
}

/** One column of an entity, as an assistant filters and groups by it. */
export interface AppEntityColumn {
  key: string;
  header: string;
  type: string;
  operators: readonly string[];
  choices?: string[];
  groupable?: boolean;
}

/** A kind of record the app holds. */
export interface AppEntity {
  name: string;
  /** The feature it belongs to. */
  feature: string;
  count: number;
  columns: AppEntityColumn[];
}

export interface AppManifestInput {
  /** The app's name, as people call it. */
  name: string;
  /** What the app is, in a sentence or two: always sent, so an assistant knows where it is. */
  summary: string;
  /** The major features, the units permissions are given over. */
  features: AppFeature[];
  /** The parts the pages draw. */
  parts?: AppPart[];
  pages: AppPage[];
  controls: AppControl[];
  actions: AppAction[];
  workflows?: AppWorkflow[];
  entities: AppEntity[];
  /** The app's own rules for an assistant, one per line. */
  instructions?: string[];
}

export type AppManifest = Required<AppManifestInput>;

/** How large each part may grow, in estimated tokens (summary, instructions) or characters (one line). */
export const MANIFEST_BUDGET = {
  summaryTokens: 256,
  instructionsTokens: 2048,
  lineChars: 512,
} as const;

export class AppManifestError extends Error {
  constructor(problems: string[]) {
    super(`The app manifest is not valid:\n- ${problems.join("\n- ")}`);
    this.name = "AppManifestError";
  }
}

const tokens = (text: string) => Math.ceil(text.length / 4);

function duplicates(values: string[]): string[] {
  const seen = new Set<string>();
  return [...new Set(values.filter((value) => (seen.has(value) ? true : (seen.add(value), false))))];
}

/** Checks a manifest and returns it whole, or throws an AppManifestError naming every problem. */
export function defineAppManifest(input: AppManifestInput): AppManifest {
  const manifest: AppManifest = { parts: [], workflows: [], instructions: [], ...input };
  const problems: string[] = [];
  const actionIds = new Set(manifest.actions.map((action) => action.id));
  const pageIds = new Set(manifest.pages.map((page) => page.id));
  const partIds = new Set(manifest.parts.map((part) => part.id));

  const featureIds = new Set(manifest.features.map((feature) => feature.id));
  const belongs = (what: string, feature: unknown) => {
    if (feature === undefined) problems.push(`The ${what} names no feature, so nothing says who may see it (null when everyone may).`);
    else if (feature !== null && !featureIds.has(feature as string)) problems.push(`The ${what} belongs to "${String(feature)}", which is not a feature.`);
  };
  for (const page of manifest.pages) belongs(`page "${page.id}"`, page.feature);
  for (const part of manifest.parts) belongs(`part "${part.id}"`, part.feature);
  for (const entity of manifest.entities) belongs(`entity "${entity.name}"`, entity.feature);
  for (const action of manifest.actions) for (const feature of Object.keys(action.needs ?? {})) belongs(`action "${action.id}"`, feature);

  for (const [what, values] of [
    ["feature id", manifest.features.map((feature) => feature.id)],
    ["page id", manifest.pages.map((page) => page.id)],
    ["page path", manifest.pages.map((page) => page.path)],
    ["part id", manifest.parts.map((part) => part.id)],
    ["control id", manifest.controls.map((control) => control.id)],
    ["action id", manifest.actions.map((action) => action.id)],
    ["workflow id", manifest.workflows.map((workflow) => workflow.id)],
  ] as const) {
    for (const value of duplicates([...values])) problems.push(`The ${what} "${value}" is used more than once.`);
  }
  for (const page of manifest.pages) {
    if (page.parent && !pageIds.has(page.parent)) problems.push(`The page "${page.id}" sits inside "${page.parent}", which is not a page.`);
    for (const id of page.shows ?? []) if (!partIds.has(id)) problems.push(`The page "${page.id}" shows "${id}", which is not a part.`);
  }
  for (const control of manifest.controls) {
    for (const id of control.actions ?? []) if (!actionIds.has(id)) problems.push(`The control "${control.id}" performs "${id}", which is not an action.`);
  }
  /* Every change can be reached by a person too: an action no control performs is unfinished. */
  for (const action of manifest.actions) {
    if (!manifest.controls.some((control) => control.actions?.includes(action.id))) problems.push(`The action "${action.id}" is performed by no control.`);
  }
  for (const part of manifest.parts) {
    if (!manifest.pages.some((page) => page.shows?.includes(part.id))) problems.push(`The part "${part.id}" is on no page.`);
  }
  for (const workflow of manifest.workflows) {
    if (!workflow.steps.length) problems.push(`The workflow "${workflow.id}" has no steps.`);
    for (const id of workflow.steps) if (!actionIds.has(id)) problems.push(`The workflow "${workflow.id}" runs "${id}", which is not an action.`);
  }
  if (tokens(manifest.summary) > MANIFEST_BUDGET.summaryTokens) problems.push(`The summary is over ${MANIFEST_BUDGET.summaryTokens} tokens.`);
  if (tokens(manifest.instructions.join("\n")) > MANIFEST_BUDGET.instructionsTokens) problems.push(`The instructions are over ${MANIFEST_BUDGET.instructionsTokens} tokens.`);
  const lines: [string, string][] = [
    ...manifest.pages.map((page): [string, string] => [`page "${page.id}"`, page.description]),
    ...manifest.parts.map((part): [string, string] => [`part "${part.id}"`, part.about]),
    ...manifest.controls.map((control): [string, string] => [`control "${control.id}"`, control.does]),
    ...manifest.actions.map((action): [string, string] => [`action "${action.id}"`, action.description]),
    ...manifest.workflows.map((workflow): [string, string] => [`workflow "${workflow.id}"`, workflow.description]),
  ];
  for (const [what, text] of lines) {
    if (!text.trim()) problems.push(`The ${what} has no description.`);
    else if (text.length > MANIFEST_BUDGET.lineChars) problems.push(`The ${what}'s description is over ${MANIFEST_BUDGET.lineChars} characters.`);
  }

  if (problems.length) throw new AppManifestError(problems);
  return manifest;
}

/**
 * The manifest as someone with this access sees the app: the pages, parts and
 * records of what they can read, the actions they can take (less any `blocked`), and the controls
 * and workflows still of use. What is left out was never there for them.
 */
export function manifestFor(manifest: AppManifest, access: AppAccess, blocked: (action: string) => boolean = () => false): AppManifest {
  const parts = manifest.parts.filter((part) => canRead(access, part.feature));
  const partIds = new Set(parts.map((part) => part.id));
  const pages = manifest.pages.filter((page) => canRead(access, page.feature)).map((page) => (page.shows ? { ...page, shows: page.shows.filter((id) => partIds.has(id)) } : page));
  const actions = manifest.actions.filter((action) => allows(access, action.needs) && !blocked(action.id));
  const actionIds = new Set(actions.map((action) => action.id));
  return {
    ...manifest,
    features: manifest.features.filter((feature) => canRead(access, feature.id)),
    parts,
    pages,
    actions,
    /* A control for actions alone goes with them; one that keeps some keeps only those. */
    controls: manifest.controls.filter((control) => !control.actions?.length || control.actions.some((id) => actionIds.has(id))).map((control) => (control.actions ? { ...control, actions: control.actions.filter((id) => actionIds.has(id)) } : control)),
    workflows: manifest.workflows.filter((workflow) => workflow.steps.every((id) => actionIds.has(id))),
    entities: manifest.entities.filter((entity) => canRead(access, entity.feature)),
  };
}

/** The parts of a manifest an assistant can be told. */
export type ManifestSection = "summary" | "pages" | "controls" | "actions" | "workflows" | "instructions";

const ALL_SECTIONS: ManifestSection[] = ["summary", "pages", "controls", "actions", "workflows", "instructions"];

/**
 * The manifest as an assistant reads it: plain text, one section per part, each
 * page a markdown link so an answer can point at it. Entities are left out: an
 * assistant's own tools describe their columns where it queries them.
 */
export function manifestText(manifest: AppManifest, sections: ManifestSection[] = ALL_SECTIONS): string {
  const parts: string[] = [];
  const has = (section: ManifestSection) => sections.includes(section);
  if (has("summary")) parts.push(`What ${manifest.name} is: ${manifest.summary}`);
  if (has("pages") && manifest.pages.length) {
    const label = (id: string) => manifest.parts.find((part) => part.id === id)?.label ?? id;
    parts.push(`Its pages:\n${manifest.pages.map((page) => `- [${page.title}](${page.path}): ${page.description}${page.shows?.length ? ` It shows ${page.shows.map(label).join(" and ")}.` : ""}`).join("\n")}`);
  }
  if (has("controls") && manifest.controls.length) {
    parts.push(`Its controls:\n${manifest.controls.map((control) => `- ${control.label} (${control.where}): ${control.does}`).join("\n")}`);
  }
  if (has("actions") && manifest.actions.length) {
    parts.push(`The changes it can make:\n${manifest.actions.map((action) => `- ${action.label}: ${action.description}`).join("\n")}`);
  }
  if (has("workflows") && manifest.workflows.length) {
    const label = (id: string) => manifest.actions.find((action) => action.id === id)?.label ?? id;
    parts.push(`Its workflows:\n${manifest.workflows.map((workflow) => `- ${workflow.label} (${workflow.steps.map(label).join(", then ")}): ${workflow.description}`).join("\n")}`);
  }
  if (has("instructions") && manifest.instructions.length) parts.push(manifest.instructions.join("\n"));
  return parts.join("\n\n");
}

/** The pages that draw a part, in the manifest's order: where to send a reader for it. */
export const pagesShowing = (manifest: AppManifest, partId: string): AppPage[] => manifest.pages.filter((page) => page.shows?.includes(partId));
