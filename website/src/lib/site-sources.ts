/**
 * The site chat's web search, scoped to Rift's own sources: the package's
 * `createWebSearch` (rift-ds/chat/server) pointed at every place the site
 * links out to and nothing else, so the model can find out what the site's
 * own pages do not say, the way a person would search and click.
 *
 * The sources are derived, never listed by hand: the project's homes in
 * PROJECT_LINKS (website/src/config/social.ts: the repository, npm,
 * Storybook, the Figma kit, Discord), and the author's (AUTHOR_URL, the
 * portfolio the footer credits, and AUTHOR_WRITING_URL). A link added there
 * is searchable with nothing changed here. The repository is read from the
 * snapshot of its tracked files the build writes (scripts/snapshot-source.mjs),
 * so the code the chat reads is the code the site was built from; the npm
 * package from the registry; every other source as a website (its sitemap,
 * its feed, or its page). A source that cannot be read (one that refuses
 * automated fetches, such as the Figma Community) simply returns nothing.
 *
 * Every source is public, read as it publishes itself to anyone, and its
 * words reach the model as a tool result, quoted as data, which keeps the
 * corpus boundary in CLAUDE.md. A community channel (Discord) yields only
 * its public invite page.
 */
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { createWebSearch, githubSource, npmSource, siteSource, type WebSource } from "rift-ds/chat/server";
import { AUTHOR_URL, AUTHOR_WRITING_URL, NPM_URL, PACKAGE_NAME, REPOSITORY_URL } from "@/config/brand.generated";
import { PROJECT_LINKS } from "@/config/social";

/* The snapshot, beside the app in development and bundled with the route in production. */
async function repositoryFiles(): Promise<Record<string, string>> {
  for (const path of [join(process.cwd(), ".source", "repo.json"), join(process.cwd(), "website", ".source", "repo.json")]) {
    try {
      return (JSON.parse(await readFile(path, "utf8")) as { files: Record<string, string> }).files;
    } catch {
      /* the next place */
    }
  }
  return {};
}

const idOf = (label: string) => label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const SOURCES: WebSource[] = [
  githubSource(REPOSITORY_URL, {
    id: "repo",
    label: "the library's GitHub repository: every component, token, script, doc and the website's own source, as the site was built",
    ref: process.env.VERCEL_GIT_COMMIT_SHA || "main",
    files: repositoryFiles,
  }),
  npmSource(PACKAGE_NAME, { id: "npm", label: `the ${PACKAGE_NAME} package on npm: its versions, dates and README` }),
  ...PROJECT_LINKS.filter((link) => link.href !== REPOSITORY_URL && link.href !== NPM_URL).map((link) =>
    siteSource(link.href, { id: idOf(link.label), label: `the project's ${link.label}` }),
  ),
  siteSource(AUTHOR_URL, { id: "portfolio", label: "the author's portfolio site" }),
  siteSource(AUTHOR_WRITING_URL, { id: "writing", label: "the author's writing, on Substack" }),
];

export const SITE_SOURCE_IDS = SOURCES.map((source) => source.id);

/** The site chat's web_search and web_fetch, over Rift's sources alone. */
export const siteWebSearch = createWebSearch({ sources: SOURCES });

/** Reads a URL on one of the sources, as web_fetch does, for open_link's links off the site. */
export async function readSourceUrl(url: string): Promise<string | null> {
  const fetchTool = siteWebSearch.tools.find((tool) => tool.definition.name === "web_fetch");
  if (!fetchTool) return null;
  const result = await fetchTool.execute({ url }, { context: null, request: {} });
  return typeof result === "string" ? result : result.text;
}
