/**
 * The site chat's open_link tool: what a link on the visitor's screen leads
 * to, opened behind the scenes the way a person would click it to see what
 * a thing is. Any link, never a list of known ones:
 *
 * - A page of this site reads as get_page does (`pageScreenLines`).
 * - Any other path on this site is one of its published files (a schema, a
 *   token file, a component's markdown, the agent starter): it is fetched
 *   from the live site, the same bytes any visitor's click gets, and its
 *   start is returned. Only text the site already publishes, so the
 *   corpus's public-only boundary holds.
 * - A link off the site to one of Rift's own sources (lib/site-sources.ts:
 *   the repository, the package, the author's sites) is read as the site
 *   chat's web_fetch reads it; any other is named by where it goes, its
 *   host alone, and never fetched.
 */
import { sanitisePath } from "rift-ds/chat/server";
import { FIGMA_FILE_URL, FIGMA_URL, NPM_URL, REPOSITORY_URL, SITE_URL, STORYBOOK_URL } from "@/config/brand.generated";
import { pageScreenLines } from "@/lib/site-chat-context";
import { readSourceUrl } from "@/lib/site-sources";

/** How much of a published file the model reads: enough to say what it is, never the whole of a large one. */
const MAX_FILE_CHARS = 6_000;
/** How long a fetch of the live site may take before the model answers without it. */
const FETCH_TIMEOUT_MS = 4_000;
/** The kinds of file a link may open as text. */
const TEXT_TYPES = /^(application\/(json|schema\+json|ld\+json)|text\/(markdown|plain|css|csv|x-markdown))/;

/* The outside homes the brand names, longest URL first, so the Figma file wins over the community page. */
const OUTSIDE_HOMES = [
  { url: STORYBOOK_URL, what: "the library's Storybook, where every component's stories run on their own" },
  { url: FIGMA_FILE_URL, what: "the Rift DS Figma kit (/docs/figma)" },
  { url: FIGMA_URL, what: "the Rift DS Figma kit on the Figma Community (/docs/figma)" },
  { url: REPOSITORY_URL, what: "the library's source repository on GitHub" },
  { url: NPM_URL, what: "the rift-ds package on npm" },
].sort((a, b) => b.url.length - a.url.length);

/* The site's path a link names: relative, or absolute on SITE_URL; null for anywhere else. */
function sitePathOf(href: string): string | null {
  if (href.startsWith("/") && !href.startsWith("//")) return href.split(/[?#]/)[0] || "/";
  return href === SITE_URL || href.startsWith(`${SITE_URL}/`) ? href.slice(SITE_URL.length).split(/[?#]/)[0] || "/" : null;
}

/* A published file's text from the live site, or null when it is not one. */
async function publishedFile(path: string): Promise<{ type: string; text: string } | null> {
  if (!/^\/[A-Za-z0-9._/-]+$/.test(path) || path.includes("..")) return null;
  try {
    const response = await fetch(`${SITE_URL}${path}`, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS), redirect: "error" });
    const type = response.headers.get("content-type") ?? "";
    if (!response.ok || !TEXT_TYPES.test(type)) return null;
    return { type: type.split(";")[0], text: await response.text() };
  } catch {
    return null;
  }
}

/** What a link leads to, for the model. Never throws: a link it cannot open says so. */
export async function openLink(rawHref: string): Promise<string> {
  const href = rawHref.trim();
  if (!href) return "No link given.";
  const path = sitePathOf(href);
  if (path === null) {
    /* Off the site: one of Rift's own sources (the repository, the package, the author's sites) is read, as web_fetch reads it. */
    const read = await readSourceUrl(href);
    if (read && !read.includes("is outside the sources")) return read;
    const home = OUTSIDE_HOMES.find((candidate) => href.startsWith(candidate.url));
    if (home) return `${href} leads off this site to ${home.what}.`;
    let host = "";
    try {
      host = new URL(href).host;
    } catch {
      /* not a URL */
    }
    return host ? `${href} leads off this site, to ${host}. It was not opened.` : `${JSON.stringify(href)} is not a link this chat can open.`;
  }
  const page = sanitisePath(path.replace(/\/$/, "") || "/");
  const lines = page ? pageScreenLines(page) : null;
  if (page && lines) return [`${href} is the site's page ${page}:`, ...lines].join("\n");
  const file = await publishedFile(path);
  if (!file) return `${href} is not a page or a published file of this site.`;
  const cut = file.text.length > MAX_FILE_CHARS;
  return [
    `${href} opens a file this site publishes (${file.type}, ${file.text.length} characters${cut ? `; the first ${MAX_FILE_CHARS} follow` : ""}):`,
    "<file>",
    cut ? file.text.slice(0, MAX_FILE_CHARS) : file.text,
    "</file>",
  ].join("\n");
}
