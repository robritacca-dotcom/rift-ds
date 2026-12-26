import { AGENT_PROMPT } from "@/lib/install-snippets";
import {
  componentsSidebarLinks,
  docsSidebarLinks,
  foundationsSidebarLinks,
  type NavLink,
} from "@/config/navigation";
import { SITE_URL } from "@/lib/structuredData";
import { catalogueBlocks } from "@/data/blocks";
import {
  AUTHOR_NAME,
  AUTHOR_URL,
  NPM_URL,
  PACKAGE_NAME,
  REPOSITORY_URL,
  STORYBOOK_URL,
} from "@/config/brand.generated";
import {
  AGENT_SKILLS,
  AGENT_SKILL_MANIFEST_URL,
  AGENT_STARTER_FILE,
  AGENT_STARTER_URL,
  skillFileUrl,
} from "@/data/agent-skills";

/**
 * /llms.txt — a markdown index of the site for AI agents, per llmstxt.org.
 * Link lists are derived from the shared navigation config so they can never
 * drift from what the site actually serves.
 */

export const dynamic = "force-static";

function section(title: string, intro: string, links: NavLink[]): string {
  const items = links
    .filter((link) => !link.disabled && !link.index)
    .map(
      (link) =>
        `- [${link.label}](${SITE_URL}${link.href})${link.description ? `: ${link.description}` : ""}`
    )
    .join("\n");
  return `## ${title}\n\n${intro}\n\n${items}`;
}

export function GET() {
  const body = [
    "# Design system",
    "",
    "> An open-source, AI-native design system built by Claude Code from published specs (CLAUDE.md, design.md, content-design.md) and shipped to npm as an open React component library, with the docs site it builds.",
    "",
    `Designed and built by ${AUTHOR_NAME} (${AUTHOR_URL}), who writes the specs Claude Code builds from. The package is MIT licensed; the website and the Rift DS brand are not.`,
    "",
    `[${AGENT_STARTER_FILE}](${AGENT_STARTER_URL}) is the starter for a coding agent building with the package: the install, the setup, the rules and where to look things up, in one short file. To start, give your agent this line in the folder the app belongs in: ${AGENT_PROMPT}`,
    "",
    section(
      "Design system docs",
      `How the system works and the artifacts you can reuse. Index at ${SITE_URL}/docs.`,
      docsSidebarLinks
    ),
    "",
    section(
      "Foundations",
      `Design tokens and language. Index at ${SITE_URL}/foundations.`,
      foundationsSidebarLinks
    ),
    "",
    section(
      "Components",
      `React component documentation with live examples. Index at ${SITE_URL}/components. ` +
        `Each page prints its props, their allowed values and defaults, and the keys it is tested against. ` +
        `Append .md to any component URL for the same contract as markdown, ` +
        `generated from the same JSDoc as the published .d.ts, with the keys it is tested against and its size.`,
      componentsSidebarLinks
    ),
    "",
    "## Interactive surfaces",
    "",
    "Live tools for exploring and re-theming the design system.",
    "",
    `- [Agents](${SITE_URL}/docs/agents): how to put an assistant in an app and let outside agents use it: a whole app from its features (chat, MCP, permissions, activity log), the chat alone from one command, the panel over your own endpoint (with the streaming protocol it reads) or the headless engine under your own UI; the chat’s page under /components holds how it looks and every prop, and .md on that URL is the contract as markdown`,
    `- [Blocks](${SITE_URL}/blocks): whole starting pages for a new app (${catalogueBlocks.map((block) => block.label.toLowerCase()).join(", ")}), laid out for desktop and phone and added with \`npx rift-ds init block <name>\`; the files are yours from then on`,
    `- [Demo](${SITE_URL}/demo): a working app built from the system over fictional data, which a person, its own assistant and an agent connected over MCP can all change; the MCP server's demo tools drive it`,
    `- [Playground](${SITE_URL}/playground): re-theme the design system live (components, type, chat and a full dashboard) and export it as one AGENTS.md for a coding agent (the setup, the theme in words and its CSS), or as CSS, a THEME.md and a setup prompt`,
    `- [Theme presets](${SITE_URL}/docs/get-started): complete looks ship in the package as generated stylesheets, applied by one data-brand attribute on the root element`,
    `- [System graph](${SITE_URL}/graph): every token, component and page as one dependency graph, traceable in both directions`,
    `- [Home](${SITE_URL}/): the whole system working on one page, with live component demos`,
    "",
    "## Optional",
    "",
    "Raw markdown sources and machine-readable indexes.",
    "",
    `- [MCP server](${SITE_URL}/api/mcp): a Model Context Protocol endpoint (Streamable HTTP, no auth). Tools cover the component list, per-component prop APIs, the design token registry, the setup guide (the same text as AGENTS.md), full-text site search, and a check of CSS or TSX against the system's rules. Point any MCP client at this URL`,
    `- [Agent skills](${AGENT_SKILL_MANIFEST_URL}): skills for consumers of the package, generated from the registries, listed with their files in this manifest. \`npx rift-ds init\` fetches every one into a project's .claude/skills/, where a coding agent loads them each session, and prints the MCP connect line. For another agent, \`npx skills add ${REPOSITORY_URL.replace("https://github.com/", "")}\` installs the same skills where that agent looks`,
    ...AGENT_SKILLS.map(
      (skill) =>
        `- [${skill.name}](${skillFileUrl(skill, "SKILL.md")}): ${skill.summary} Files: ${skill.files.join(", ")}`
    ),
    `- [Storybook](${STORYBOOK_URL}): every component's stories, rendered, with a props table. It is an application, so read a component's props from its .md or its schema instead`,
    `- [npm package](${NPM_URL}): \`npm install rift-ds\` ships complete .d.ts type declarations for every component`,
    `- [shadcn registry](${SITE_URL}/r/registry.json): a shadcn-compatible registry serving every component as installable source. \`npx shadcn@latest add ${SITE_URL}/r/<slug>.json\` copies the component, its dependencies, and the shared base (tokens, presets, icon font, behaviors) into your project`,
    `- [Component schemas](${SITE_URL}/schema/components.json): one JSON file per component with every prop, its allowed values and default, generated from the TypeScript, plus the keys the component is tested against and its gzipped size. Each sits at ${SITE_URL}/schema/components/<slug>.json and validates against the meta-schema at ${SITE_URL}/schema/component.schema.json`,
    `- [Design tokens (DTCG)](${SITE_URL}/docs/schemas#design-tokens): the tokens in the Design Tokens Community Group format, one file per theme and mode at ${SITE_URL}/schema/tokens/<theme>.<mode>.tokens.json (${SITE_URL}/schema/tokens/index.json lists every URL, as does the MCP list_tokens tool), with the primitive-to-semantic aliases intact; the same values resolved per theme ship in the package as \`${PACKAGE_NAME}/tokens/values\``,
    `- [CLAUDE.md](${SITE_URL}/CLAUDE.md): how this repository is *maintained* (architecture, registries, workflows). Written for contributors to the system itself, not for people using the package: for that, read design.md below and the README`,
    `- [GitHub source](${REPOSITORY_URL}): the full source, if you want to read the implementation`,
    `- [design.md](${SITE_URL}/design.md): the full design specification (tokens, colours, typography, component rules)`,
    `- [content-design.md](${SITE_URL}/content-design.md): the writing rules (voice, register by surface, words and patterns the project never ships)`,
    `- [Sitemap](${SITE_URL}/sitemap.xml)`,
    "",
  ].join("\n");

  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
