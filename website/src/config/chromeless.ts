/**
 * Routes that render none of the shared site chrome (the site frame's
 * header, sidebar, on-this-page rail and footer; the chat panel; the
 * command palette):
 * the playground is an immersive tool — a floating toolbar pill and glass
 * panels over a dotted stage — whose Chat view hosts its own copy of the widget
 * (two live widgets would double-bill and confuse QA); and the labs pages
 * are full-viewport rebuilds of reference products, where the shared
 * chrome would sit inside the app shell being tested; and the graph page is the dependency-graph
 * instrument, a full-width tracing surface with its own top bar, where the
 * shared chrome would crowd the columns it exists to show.
 *
 * Matching is exact, so a nested route needs its own entry. The one prefix
 * rule is the local labs: everything under LOCAL_LABS_PREFIX is gitignored
 * work in progress that only exists on the owner's machine, so it can never
 * be listed here by name (scripts/local-labs.mjs owns the contract). The demos'
 * pages come from their registry (data/demos/registry.json).
 */
import { DEMOS, allDemoPages } from "@/data/demos";
export const CHROMELESS_ROUTES = new Set([
  "/playground",
  "/graph",
  "/labs",
  "/labs/marketing",
  "/labs/glass-chat",
  "/labs/horizon",
  "/labs/rift",
  "/labs/bento",
  "/labs/home-chat",
  "/labs/tables",
  "/labs/tables/full",
  "/labs/table-command",
  "/labs/rtl",
  "/labs/agent-mark",
  "/labs/mcp-button",
  "/labs/chat-cards",
  "/labs/raceway-chat",
  "/labs/site-frame",
  "/labs/site-frame/components",
  "/labs/site-frame/components/button",
  /* Every page of every demo, from the demo registry, so a page a demo adds is chromeless with no line here. */
  ...DEMOS.flatMap((demo) => allDemoPages(demo).map((page) => page.path)),
  /* The app shell drawn full screen for the frames on the App layout and Drawer pages. */
  "/components/app-layout/stage",
]);

/** Gitignored local labs; every route under it is chromeless and never ships. */
export const LOCAL_LABS_PREFIX = "/labs/local/";

/** Every demo lives under /demo and brings its own app shell, so a record page a demo draws at a path of its own (an invoice at /demo/studio/invoices/INV-0142) is chromeless too. */
export const DEMOS_PREFIX = "/demo/";

/** A block full screen, and each page of a block that writes several: every one is the whole page, as it is in the app it lands in. */
const BLOCK_PREVIEW = /^\/blocks\/[a-z0-9-]+\/preview(\/|$)/;

/** True when a route renders none of the shared site chrome. */
export function isChromeless(pathname: string): boolean {
  return CHROMELESS_ROUTES.has(pathname) || pathname.startsWith(LOCAL_LABS_PREFIX) || pathname.startsWith(DEMOS_PREFIX) || BLOCK_PREVIEW.test(pathname);
}
