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

export interface Demo {
  /** Stable forever: it is in every store code's prefix and every link shared to a store. */
  id: string;
  label: string;
  /** The prefix of this demo's store codes, as in RIFT-KX7Q2A. */
  codePrefix: string;
  pitch: string;
  pages: DemoPage[];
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
