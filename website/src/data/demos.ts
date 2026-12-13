/**
 * The demos: live apps on the site that the page, its own chat and an agent over
 * MCP can all change. One row per demo in demos/registry.json, its pages and the
 * prompts its Connect panel offers; lib/demos owns how they work. Counts derive
 * from here, never a literal.
 */

import registry from "./demos/registry.json";

export interface DemoPage {
  id: string;
  path: string;
  title: string;
  icon: string;
  /** One line on what the page is for: the section dashboards' page lists and search read it. */
  description: string;
  /**
   * The pages inside a group. A page with children is a group, and its own path is
   * the group's index page: the group's content, then a list of every page in it
   * (components/demos/sections.tsx draws the content). The rail lists the index
   * first, then the pages.
   */
  children?: DemoPage[];
  /**
   * What kind of group: `data`, a section of the business, whose index is its
   * dashboard and whose summary feeds Home; or `guide`, pages about the demo,
   * whose index is an overview and which stays off Home.
   */
  kind?: "data" | "guide";
}

/**
 * One control a person can press in the demo, written down once so its own
 * assistant (api/merchant-chat), an agent (demo_overview in lib/demos/mcp.ts) and
 * How it works all explain it from the same row. A new control is unfinished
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
}

export interface Demo {
  /** Stable forever: it is in every store code's prefix and every link shared to a store. */
  id: string;
  label: string;
  /** The prefix of this demo's store codes, as in RIFT-KX7Q2A. */
  codePrefix: string;
  pitch: string;
  pages: DemoPage[];
  /** Every control a person can press, beyond the pages' own content. */
  controls: DemoControl[];
  /** Prompts a person can copy into an agent once it is connected. */
  starters: string[];
  listed: boolean;
}

export const DEMOS = registry.demos as Demo[];
export const DEMO_COUNT = DEMOS.filter((demo) => demo.listed).length;

export const demoById = (id: string) => DEMOS.find((demo) => demo.id === id);
/** A demo's groups: the top-level pages with pages of their own, in the registry's order. */
export const demoGroups = (demo: Demo) => demo.pages.filter((page) => page.children?.length);

/** A demo's sections of the business: the data groups, whose dashboards feed Home. */
export const demoSections = (demo: Demo) => demoGroups(demo).filter((page) => page.kind === "data");

/** What the rail and the trail call a group's index page. */
export const indexLabel = (group: DemoPage) => (group.kind === "guide" ? "Overview" : "Dashboard");

/** Every page of a demo, sections' pages included, in the registry's order. */
export const allDemoPages = (demo: Demo): DemoPage[] => demo.pages.flatMap((page) => [page, ...(page.children ?? [])]);

export const demoByPrefix = (prefix: string) => DEMOS.find((demo) => demo.codePrefix === prefix);

/** A demo's controls as lines a model or a person reads: the label, where it is, what it does. */
export const controlLines = (demo: Demo) => demo.controls.map((control) => `- ${control.label} (${control.where}): ${control.does}`);
