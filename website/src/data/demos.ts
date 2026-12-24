/**
 * The demos: live apps on the site that the page, its own chat and an agent over
 * MCP can all change. One row per demo in demos/registry.json, its pages and the
 * prompts its Connect panel offers; lib/demos owns how they work. Counts derive
 * from here, never a literal.
 */

import registry from "./demos/registry.json";
import type { AppAccess, AppFeature } from "@/lib/demos/engine/permissions";

export interface DemoPage {
  id: string;
  path: string;
  title: string;
  icon: string;
  /** One line on what the page is for: a group's page list and search read it. */
  description: string;
  /**
   * The pages inside a group. A page with children is a group, and its own path is
   * the group's index page: the group's overview, then a list of every page in it.
   * The rail lists the index first, then the pages.
   */
  children?: DemoPage[];
  /** What the rail and the trail call a group's index page; "Overview" (`INDEX_LABEL`) unless named. */
  indexTitle?: string;
  /**
   * The heading this page sits under in the rail, for a top-level page listed
   * under one (Studio's Agent: the activity log and the permissions; About:
   * How it works). Pages naming the same one are listed together, under the
   * pages that name none (components/demos/rail.ts).
   */
  railGroup?: string;
  /** Where a top-level page sits when not in the rail's list: `foot` is the rail's foot. */
  railPlace?: "foot";
  /** One thing to do on this screen, for a visitor who has just opened it. A page with one gets a slide on the demo's landing page (app/demo/(landing)). */
  tryThis?: string;
  /** The Demo page's picture of it shows a made-up year (lib/demos/sample-visit.ts), since a new visit would leave it empty. */
  sample?: boolean;
  /** One of its rows opened, as a slide of its own after the page's on the Demo page: `view` is the picture's place in the page's address, `opens` the one its button goes to. */
  opened?: { title: string; description: string; tryThis: string; view: string; opens: string };
  /** The feature whose permission opens it (`features` on the demo); null for a page open to everyone. */
  feature: string | null;
  /** The parts (`parts` on the demo) this page draws, so an assistant knows where each one is. */
  shows?: string[];
  /**
   * The chat's welcome questions on this page, a pool the package's seeded
   * draw (`pickStarters`) shows a few of: a new mix on each load and each new
   * chat, never reshuffled under the reader, and a different set on each page.
   * Every page has one, larger than the draw so the mix changes
   * (lib/demos/manifest.test.ts), and every label fits a chip
   * (scripts/validate-chat-starters.mjs). Not `starters` on the demo: those are
   * prompts a person copies into their own agent.
   */
  chatStarters: string[];
}

/** A part of the demo an assistant may be asked about, which a page draws and reports as on screen (lib/demos/engine/context.tsx). */
export interface DemoPart {
  id: string;
  /** How a sentence names it, as in "the orders table". */
  label: string;
  /** What it shows, in a line. */
  about: string;
  /** The feature whose data it draws; null when it draws none's. */
  feature: string | null;
}

/** Someone who uses the demo's app: who they are, and their level of each feature. Fictional. */
export interface DemoRole {
  id: string;
  /** The person's name. */
  person: string;
  /** The name on the rail's account row, where the person is otherwise called "You". */
  account?: string;
  label: string;
  about: string;
  access: AppAccess;
}

/**
 * One control a person can press in the demo, written down once so its own
 * assistant, an agent and How it works all explain it from the same row, through
 * the demo's app manifest (lib/demos/manifest.ts). A new control is unfinished
 * until it has a row.
 */
export interface DemoControl {
  id: string;
  /** Its label on screen, as a person would name it. */
  label: string;
  /** Where it sits, as a person would look for it. */
  where: string;
  /** What pressing it does, written for a person, plainly. */
  does: string;
  /** The catalogue actions it performs (lib/order-actions.ts), so the assistant and an agent can do the same. */
  actions?: string[];
  /** How the demo's How it works page lists it: the group it sits in, its icon, and one short sentence. `does` stays the whole account, which the assistant and an agent read. */
  guide?: { group: string; icon: string; brief: string };
}

/** A named sequence of actions, in order: proposed as one card, confirmed once, undone together. */
export interface DemoWorkflow {
  id: string;
  label: string;
  /** When to use it and what it does, written for a model and a person. */
  description: string;
  /** The ids of the actions it runs, in order (lib/order-actions.ts). */
  steps: string[];
}

export interface Demo {
  /** Stable forever: it is in every store code's prefix and every link shared to a store. */
  id: string;
  label: string;
  /** The prefix of this demo's store codes, as in RIFT-KX7Q2A. */
  codePrefix: string;
  pitch: string;
  /** The app's major features, the units a permission is given over (lib/demos/engine/permissions.ts). */
  features: AppFeature[];
  /** Who can use it, the first being who a visit starts as. */
  roles: DemoRole[];
  /** The parts its pages draw, each named once; a page's `shows` lists the ones it has. */
  parts: DemoPart[];
  pages: DemoPage[];
  /** Every control a person can press, beyond the pages' own content. */
  controls: DemoControl[];
  /** The demo's own rules for an assistant working in it, one per line (its manifest's instructions). */
  instructions: string[];
  /** Named sequences of the catalogue's actions, in order, that an assistant and an agent can propose as one change (its manifest's workflows). */
  workflows?: DemoWorkflow[];
  /** Prompts a person can copy into an agent once it is connected. */
  starters: string[];
  listed: boolean;
}

export const DEMOS = registry.demos as Demo[];
export const DEMO_COUNT = DEMOS.filter((demo) => demo.listed).length;

export const demoById = (id: string) => DEMOS.find((demo) => demo.id === id);
/** What the rail and the trail call a group's index page, unless the group names its own. */
export const INDEX_LABEL = "Overview";
export const indexTitle = (page: DemoPage) => page.indexTitle ?? INDEX_LABEL;

/** Every page of a demo, groups' pages included, in the registry's order. */
export const allDemoPages = (demo: Demo): DemoPage[] => demo.pages.flatMap((page) => [page, ...(page.children ?? [])]);

export const demoByPrefix = (prefix: string) => DEMOS.find((demo) => demo.codePrefix === prefix);
