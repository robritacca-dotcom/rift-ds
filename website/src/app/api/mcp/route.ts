/**
 * POST /api/mcp — the site's Model Context Protocol endpoint.
 *
 * A stateless Streamable HTTP server (mcp-handler on the MCP SDK v2) that
 * any MCP client can connect to with just this URL. The tools are
 * deterministic reads over generated registry data: the component prop API,
 * the component and token registries, the token values resolved per theme,
 * and the site corpus. No model is
 * called, so there is no model spend to guard and no persona to defend; the
 * chat's guardrails deliberately do not apply here. Bandwidth and function
 * invocations are unmetered by choice — the tools are cheap in-memory reads,
 * and a limiter would cost more than the abuse it prevents. Revisit if a
 * tool ever stops being one.
 *
 * The security boundary is the corpus rule, inherited whole: everything
 * served is generated from already-published sources (component JSDoc that
 * ships in the npm tarball, the registries, the public site corpus), so the
 * worst case of any request is a stranger reading what was already public.
 * Never add a tool that reads anything else.
 *
 * A browser GET (Accept: text/html) gets a small landing page instead of a
 * JSON-RPC refusal — the URL is published in llms.txt and the README, so
 * people will type it in. MCP clients negotiate with their own Accept
 * headers and never see it.
 */
import { createMcpHandler } from "mcp-handler";
import { z } from "zod";

import pkg from "rift-ds/package.json";
import { COMPONENT_COUNT } from "rift-ds/components/registry";
import {
  TOKEN_COUNT,
  TOKEN_COUNTS,
} from "rift-ds/tokens/registry";

import {
  AUTHOR_NAME,
  AUTHOR_URL,
  BRAND_NAME,
  MCP_SERVER_NAME,
  NPM_URL,
  SITE_URL,
} from "@/config/brand.generated";
import { AGENT_SKILLS, skillFileUrl } from "@/data/agent-skills";
import { MCP_CLIENTS } from "@/lib/mcp-clients";
import { MCP_TOOLS } from "@/lib/mcp-tools";
import { listComponents, lookupComponent, lookupTokens, searchSite } from "@/lib/site-tools";

/** The bare host, for prose that names the site rather than links it. */
const SITE_HOST = new URL(SITE_URL).host;

export const runtime = "nodejs";
export const maxDuration = 30;

/**
 * Every tool answers in one text block; JSON for data, markdown for prose.
 * JSON goes compact: the reader is an agent's parser, and indentation was a
 * third of every response's bytes (and of the context an agent spends).
 */
const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] });
const json = (value: unknown) => text(JSON.stringify(value));

// The tool implementations live in @/lib/site-tools, shared with the site
// chat's Anthropic tools (/api/chat) so the two surfaces cannot drift. The
// registrations stay here — scripts/validate-mcp-tools.mjs reads them from
// this file to hold the roster and every stated tool count.

/* ============================================
   The handler
   ============================================ */

const handler = createMcpHandler(
  (server) => {
    server.registerTool(
      "list_components",
      {
        title: "List components",
        description:
          `List the ${COMPONENT_COUNT} public components in rift-ds, ` +
          `with category, description, docs URL and the URL of its published JSON schema, and the ` +
          `widgets (the AI chat) in their own list. Filter with the optional category argument, ` +
          `an id or label in any case. Use get_component for a component's full prop API.`,
        inputSchema: z.object({
          category: z
            .string().max(100)
            .optional()
            .describe("A category id or label, e.g. ai or Data display; widget lists the widgets"),
          fields: z
            .enum(["full", "compact"])
            .optional()
            .describe("full (the default) or compact: name, slug, category and description, with the URL patterns given once"),
        }),
      },
      async ({ category, fields }) => json(listComponents(category, fields))
    );

    server.registerTool(
      "get_component",
      {
        title: "Get a component's prop API",
        description:
          "The full contract for one component: import paths, whether it needs " +
          "'use client', every exported component in its module, and every own " +
          "prop with its type, allowed values, default, requiredness and JSDoc description, " +
          "plus every type those props name (defined in types, or named with its package in " +
          "externalTypes) and its docs, markdown and JSON schema URLs. The data is generated from the " +
          "same source as the published .d.ts, so it matches what npm ships. A miss suggests the " +
          "nearest names.",
        inputSchema: z.object({
          name: z
            .string().max(100)
            .min(1)
            .describe("Component name, label or docs slug, e.g. Button or agent-plan"),
          export: z
            .string().max(100)
            .optional()
            .describe("One exported component of the module, e.g. ChatLauncher, to fetch alone with only the types it needs"),
        }),
      },
      async ({ name, export: exportName }) => json(lookupComponent(name, exportName))
    );

    server.registerTool(
      "list_tokens",
      {
        title: "List design tokens",
        description:
          `List the ${TOKEN_COUNT} semantic design tokens by category ` +
          `(${Object.keys(TOKEN_COUNTS).join(", ")}). Components consume these as ` +
          `CSS custom properties; consumers re-theme by overriding them. With a theme, ` +
          `every name comes back resolved to that theme's value in light or dark mode. ` +
          `The response also names the DTCG files per theme and the values module. ` +
          `Guidance lives on ${SITE_URL}/foundations.`,
        inputSchema: z.object({
          category: z
            .string().max(100)
            .optional()
            .describe("A token category to filter by, e.g. colour (or color) or motion"),
          theme: z
            .string().max(100)
            .optional()
            .describe("A theme id or display name, in any case (mono or Smoke), to resolve the tokens in; the response without one lists every id with its name"),
          mode: z
            .enum(["light", "dark"])
            .optional()
            .describe("light (the default) or dark; needs a theme"),
        }),
      },
      async ({ category, theme, mode }) => json(lookupTokens(category, theme, mode))
    );

    server.registerTool(
      "search_site",
      {
        title: "Search the site",
        description:
          `Full-text search over the documentation published on ${SITE_HOST} for people ` +
          "building with the package: the docs, the foundations, the design spec, the agent " +
          "starter, the component list and the release log. Returns the most relevant sections " +
          "as markdown, each with the URL it is published at. Ask about the latest release " +
          "to get the newest entry.",
        inputSchema: z.object({
          query: z.string().min(2).max(200).describe("Words to look for"),
        }),
      },
      async ({ query }) => {
        const results = searchSite(query);
        if (results.length === 0) {
          return text(
            `Nothing matched ${JSON.stringify(query)}. The corpus covers the design ` +
              `system, its docs and specs, and the site itself; ` +
              `try different words, or browse ${SITE_URL}/llms.txt for the index.`
          );
        }
        return text(results.join("\n\n---\n\n"));
      }
    );

    server.registerTool(
      "get_setup",
      {
        title: "Get install and theming setup",
        description:
          "How to install rift-ds and wire up tokens, themes and " +
          "fonts in a consumer app.",
        inputSchema: z.object({}),
      },
      async () =>
        text(
          [
            `# Using ${pkg.name} ${pkg.version}`,
            "",
            "In a Next.js app router project, start with three commands:",
            "",
            "```bash",
            `npm install ${pkg.name}`,
            `npx ${pkg.name} init app`,
            `npx ${pkg.name} init block dashboard`,
            "```",
            "",
            `'init app' writes components/rift/ (the link wrapper, the colour-mode script, the base theme's font) and prints the root layout to use: ` +
              `make app/layout.tsx that, and drop any globals.css import create-next-app left. ` +
              `'init block <name>' copies in a whole starting page built from the library, laid out for desktop and phone; with no name it lists them. ` +
              `Start new screens from a block. Neither command overwrites a file. Guide: ${SITE_URL}/docs/blocks.`,
            "",
            "In any other React app, install the package, import the token stylesheet once, then use components from the barrel or deep subpaths:",
            "",
            "```tsx",
            `import '${pkg.name}/tokens/tokens.css';`,
            `import { Button } from '${pkg.name}';`,
            "```",
            "",
            `Dark mode is data-theme="dark" on the root element; every semantic token has a light and a dark value. ` +
              `Re-theme by overriding the CSS custom properties (call list_tokens for the full set).`,
            "",
            `Page colours: the token stylesheet defines custom properties and styles no element, so set ` +
              `background: var(--color-bg-page-primary), color: var(--color-text-primary) and ` +
              `font-family: var(--font-family-primary) on body. Without it a dark theme renders dark components on a white page. ` +
              `'${pkg.name}/tokens/base.css', imported after the tokens, does that and the reset the components are tuned against.`,
            "",
            `Colour mode: colorModeScript() from '${pkg.name}/components/ThemeToggle/colorMode' applies the stored choice before first paint, ` +
              `and ThemeToggle changes it.`,
            "",
            `Fonts: the primary face is not bundled; set --font-family-primary to your own (the base theme is set in Nunito Sans; the preset stylesheets bring their own faces). ` +
              `The Material Symbols icon font ships inside the package.`,
            "",
            `Charts: components from '${pkg.name}/charts' need the optional recharts peer dependency.`,
            "",
            `AI chat: the whole conversation ships as one widget under '${pkg.name}/chat' (the panel, the launcher and the engine), ` +
              `with the server handlers under '${pkg.name}/chat/server', the guardrails under '${pkg.name}/chat/upstash', and the action definitions a page and its route share under '${pkg.name}/chat/actions'; ` +
              `every subpath but '${pkg.name}/chat/actions' has optional peers. ` +
              `In a Next.js app router project, 'npx ${pkg.name} init chat' scaffolds the routes, the mount and an env example, never overwriting a file. ` +
              `Props: get_component with the name ChatWidget. Guide: ${SITE_URL}/docs/chat.`,
            "",
            `Providers: none required. There is no theme provider and no configuration API. ToastProvider is ` +
              `needed only for the toast queue via useToast. LinkProvider ('${pkg.name}/behaviors/LinkProvider') is ` +
              `optional: in a routed app it hands every client-rendered component the router's link, so links navigate ` +
              `without a reload. In Next.js, mount it from a 'use client' file, since the root layout is a Server Component; ` +
              `a component rendered on the server takes linkComponent on the instance instead. LocaleProvider ` +
              `('${pkg.name}/behaviors/LocaleProvider') is optional too: it sets the locale every client-rendered component writes ` +
              `numbers, dates and calendars in (en-US without it, never the browser's), and a server-rendered one takes locale on the instance. ` +
              `Key bindings: useShortcut from '${pkg.name}/behaviors/shortcuts' ('mod+k' is Cmd+K on a Mac, Ctrl+K elsewhere), the listener the components use; Kbd's keys prop draws the same string. ` +
              `Right to left: set dir="rtl" on <html> and every component mirrors (logical sides, arrow keys, drags, popup sides, directional icons); use start/end, not left/right, on Drawer side and popup positions.`,
            "",
            `Full guide: ${SITE_URL}/docs/get-started. Live docs: ${SITE_URL}/components. ` +
              `Design spec: ${SITE_URL}/design.md.`,
            "",
            `Schemas: every component's prop contract is published as JSON at ${SITE_URL}/schema/components/<slug>.json ` +
              `(index: ${SITE_URL}/schema/components.json; the meta-schema they validate against: ${SITE_URL}/schema/component.schema.json). ` +
              `The design tokens are published resolved per theme in '${pkg.name}/tokens/values' and in the DTCG format, one file per theme and mode at ${SITE_URL}/schema/tokens/<theme>.<mode>.tokens.json (list_tokens returns every URL). ` +
              `All of it is generated from the TypeScript and the token CSS; the reference is ${SITE_URL}/docs/schemas.`,
            "",
            `Agent skills: run \`npx ${pkg.name} init\` to fetch them into the project's ` +
              `.claude/skills/ (add --skill <name> for one), or save the files by hand. ` +
              `A coding agent loads them every session.`,
            ...AGENT_SKILLS.map(
              (skill) =>
                `- ${skill.name}: ${skill.summary} ${skill.files
                  .map((file) => skillFileUrl(skill, file))
                  .join(" ")}`
            ),
          ].join("\n")
        )
    );
  },
  {
    serverInfo: { name: MCP_SERVER_NAME, version: pkg.version },
    // Stateless for real: no subscriptions/listen SSE streams held open.
    maxSubscriptions: 0,
    instructions:
      `Documentation server for ${SITE_HOST} and the ${pkg.name} React component ` +
      `library. Everything it serves is public. Start with list_components or ` +
      `search_site; get_component returns exact prop contracts for code generation.`,
  }
);

/* ============================================
   The human landing page

   A browser GET lands here with Accept: text/html
   and no MCP client to speak the protocol, so it
   gets a page that says what this URL is instead
   of a JSON-RPC refusal. MCP clients negotiate
   with their own Accept headers and never see it.
   ============================================ */

// The tool list and connect snippets the landing page renders live in
// @/lib/mcp-tools and @/lib/mcp-clients, shared with the get-started page.
// scripts/validate-mcp-tools.mjs holds the roster to the registrations above.
const claudeConnect = MCP_CLIENTS.find((client) => client.id === "claude-code")!;

function landingPage(): string {
  const toolRows = MCP_TOOLS.map(
    (tool) =>
      `<li><code>${tool.name}</code><span>${tool.blurb}</span></li>`
  ).join("\n      ");
  const promptRows = MCP_TOOLS.map(
    (tool) =>
      `<li><span class="ask">“${tool.prompt}”</span><span class="dim">${tool.name}</span></li>`
  ).join("\n      ");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>MCP endpoint · ${BRAND_NAME}</title>
<meta name="description" content="The Model Context Protocol endpoint for the ${pkg.name} component library. Point any MCP client at this URL.">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Nunito+Sans:opsz,wght@6..12,400;6..12,600;6..12,700;6..12,800&display=swap" rel="stylesheet">
<style>
  :root {
    --bg: #FDFDFD; --tile: #FFFFFF; --border: #E4E4E4;
    --text-1: #1D1D1D; --text-2: #5C5C5C; --text-3: #8A8A8A;
    --teal: #0E6E8F; --code-bg: #F4F4F4;
  }
  @media (prefers-color-scheme: dark) {
    :root {
      --bg: #050505; --tile: #0E0E0E; --border: #232323;
      --text-1: #F1F1F1; --text-2: #BCBCBC; --text-3: #A2A2A2;
      --teal: #3CA5C6; --code-bg: #161616;
    }
  }
  * { margin: 0; box-sizing: border-box; }
  body {
    background: var(--bg); color: var(--text-1);
    font-family: 'Nunito Sans', sans-serif;
    line-height: 1.55; padding: 48px 24px;
    display: flex; justify-content: center;
  }
  main { max-width: 640px; width: 100%; }
  .kicker {
    font-size: 13px; font-weight: 700; letter-spacing: 0.08em;
    text-transform: uppercase; color: var(--text-3); margin-bottom: 10px;
  }
  h1 { font-size: 28px; font-weight: 800; margin-bottom: 12px; }
  p { color: var(--text-2); margin-bottom: 16px; }
  p b { color: var(--text-1); font-weight: 700; }
  .snippet {
    background: var(--code-bg); border: 1px solid var(--border);
    border-radius: 12px; padding: 14px 18px; margin: 20px 0 28px;
    font-family: ui-monospace, 'SF Mono', Menlo, monospace;
    font-size: 13.5px; color: var(--text-1);
    overflow-x: auto; white-space: nowrap;
  }
  .snippet .dim { color: var(--text-3); }
  h2 {
    font-size: 15px; font-weight: 800; margin: 26px 0 12px;
  }
  ul { list-style: none; padding: 0; }
  li {
    display: flex; gap: 14px; align-items: baseline;
    padding: 10px 0; border-bottom: 1px solid var(--border);
    font-size: 14.5px;
  }
  li:last-child { border-bottom: none; }
  li code {
    font-family: ui-monospace, 'SF Mono', Menlo, monospace;
    font-size: 13px; font-weight: 600; color: var(--teal);
    flex: none; min-width: 148px;
  }
  li span { color: var(--text-2); }
  li .ask { color: var(--text-1); flex: 1; }
  li .dim {
    font-family: ui-monospace, 'SF Mono', Menlo, monospace;
    font-size: 12px; color: var(--text-3); flex: none;
  }
  .links { margin-top: 30px; font-size: 14.5px; color: var(--text-3); }
  .links a { color: var(--teal); font-weight: 700; text-decoration: none; }
  .links a:hover { text-decoration: underline; }
</style>
</head>
<body>
<main>
  <div class="kicker">${SITE_HOST}</div>
  <h1>This URL is an MCP endpoint</h1>
  <p>You have reached the Model Context Protocol server for <b>${pkg.name}</b>, the component library behind this site. It is built for agents rather than browsers: an MCP client connects with nothing but this URL and reads the library's real documentation. No key, no account, and no model behind it; every tool is a deterministic read over published data.</p>
  <div class="snippet"><span class="dim">$</span> ${claudeConnect.snippet}</div>
  <h2>What a connected agent can do</h2>
  <ul>
      ${toolRows}
  </ul>
  <h2>Try asking</h2>
  <p>Once connected, each of these is answered by one tool.</p>
  <ul>
      ${promptRows}
  </ul>
  <p class="links">Reading as a person? The docs live at <a href="${SITE_URL}/components">${SITE_HOST}/components</a>, the install guide at <a href="${SITE_URL}/docs/get-started">get-started</a>, and the agent index at <a href="${SITE_URL}/llms.txt">llms.txt</a>. The package is <a href="${NPM_URL}">${pkg.name}</a> on npm. Designed and built by <a href="${AUTHOR_URL}">${AUTHOR_NAME}</a>.</p>
</main>
</body>
</html>
`;
}

const handleGet = (request: Request) => {
  const accept = request.headers.get("accept") ?? "";
  if (accept.includes("text/html") && !accept.includes("text/event-stream")) {
    return new Response(landingPage(), {
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  }
  return handler(request);
};

export { handleGet as GET, handler as POST };
