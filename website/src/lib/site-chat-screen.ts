/**
 * The site chat's screen, for the chat handler's `screen` option
 * (rift-ds/chat/server): how the engine's open_page finds a page of this
 * site and reads where the visitor is. The site hands the engine no list of
 * pages, since the model knows them from the site map in the corpus; it
 * names one by its path, and that path is held here to what the site
 * publishes (the generated page screens), so a page that does not exist is
 * never opened.
 *
 * The site's controls need nothing here: the header's theme, colour mode
 * and background register where they are drawn (the root layout's
 * AppControlsProvider), and the page sits in a provider of its own, so a
 * component page's live demos, which draw the same controls, never answer
 * for the site's.
 */
import { sanitisePath } from "rift-ds/chat/server";

import { getNavLabel } from "@/config/navigation";
import { getPageSummary } from "@/data/page-summaries";
import { pageScreenLines } from "@/lib/site-chat-context";

/* A page with no summary and no place in the nav is named by its last part: "agent-status" reads "Agent status". */
const fromPath = (path: string) => {
  const last = path.split("/").filter(Boolean).pop() ?? "Home";
  const words = last.replace(/-/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
};

/** A page of the site from what the model asked for: its path and the title a visitor reads, or null when the site has no such page. */
export function findSitePage(asked: string): { path: string; title: string } | null {
  const path = sanitisePath(asked.trim().replace(/[?#].*$/, "").replace(/\/$/, "") || "/");
  /* A lab is a hidden bench, outside the nav, the sitemap and the corpus: the chat never takes a visitor to one. */
  if (!path || path === "/labs" || path.startsWith("/labs/") || !pageScreenLines(path)) return null;
  return { path, title: getNavLabel(path) ?? getPageSummary(path)?.title ?? fromPath(path) };
}

/** The path the visitor is on, from the request's context as `sanitiseSiteContext` wrote it. */
export function sitePathOf(context: string | null): string | null {
  if (!context) return null;
  try {
    const path = (JSON.parse(context) as { path?: unknown }).path;
    return typeof path === "string" ? path : null;
  } catch {
    return null;
  }
}
