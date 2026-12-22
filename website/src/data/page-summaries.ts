import { namedStarter, type Starter } from "rift-ds/chat";
import { componentPages } from "./component-pages";
import registry from "./page-summaries.json";

/**
 * Accessors for the page-summaries registry — the per-page content for the
 * site chat: the FAB's TLDR panel (ChatLauncher's `summary` prop), a
 * super-concise pre-written summary plus one or two prompt chips that launch
 * the chat mid-answer, and the pool of conversation starters the chat's
 * welcome screen draws from on that page (`getPageStarters`).
 *
 * `page-summaries.json` holds the hand-written entries (the static
 * routes). Component pages derive theirs from the component registry's
 * descriptions instead of restating facts (the chat widget's page from its
 * own registry, through `componentPages`). A chromeless route has no FAB
 * and so no entry. `scripts/validate-page-summaries.mjs` holds all of this
 * to the route list in both directions, so a new page cannot ship without
 * a summary or a written exclusion.
 */

export interface PageSummaryChip {
  id: string;
  label: string;
  /** The message actually sent to the chat — may be fuller than the label. */
  prompt: string;
}

export interface PageSummary {
  title: string;
  caption?: string;
  text: string;
  chips: PageSummaryChip[];
  /** The welcome screen's starter pool for this page. Written for every
      static route; component pages draw theirs from starters.ts instead. */
  starters?: Starter[];
}

const chip = (id: string, label: string, prompt: string): PageSummaryChip => ({
  id,
  label,
  prompt,
});

const staticSummaries = registry.routes as Record<string, PageSummary>;

const normalise = (pathname: string) =>
  pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;

/* The derived chip label for a component page: the component's name when it
   fits the suggestion chip budget, "it" when it does not (the page names the
   component already). The validator re-derives this template, so a change
   here needs the matching change there. */
export const componentChipLabel = (label: string) => namedStarter(`How do I use ${label}?`, "How do I use it?");

function componentSummary(slug: string): PageSummary | null {
  const meta = componentPages.find((c) => c.slug === slug);
  if (!meta) return null;
  return {
    title: meta.label,
    text: meta.description,
    chips: [
      chip(
        "usage",
        componentChipLabel(meta.label),
        `How do I use the ${meta.label} component from the design system? Show me the props and a quick example.`
      ),
    ],
  };
}

/** A route's written entry: its own, or its dynamic route's
    (`/foundations/themes/coral` reads `/foundations/themes/[id]`,
    `/blocks/dashboard` reads `/blocks/[name]`). */
function writtenSummary(path: string): PageSummary | undefined {
  const parent = path.replace(/\/[^/]+$/, "");
  return staticSummaries[path] ?? staticSummaries[`${parent}/[id]`] ?? staticSummaries[`${parent}/[name]`];
}

/** The FAB panel's content for a route, or null for the plain button. */
export function getPageSummary(pathname: string): PageSummary | null {
  const path = normalise(pathname);

  const fixed = writtenSummary(path);
  if (fixed) return fixed;

  const component = path.match(/^\/components\/([^/]+)$/);
  if (component) return componentSummary(component[1]);

  return null;
}

/** The written starter pool for a static route, or null where none is written. */
export function getPageStarters(pathname: string): Starter[] | null {
  return writtenSummary(normalise(pathname))?.starters ?? null;
}
