/**
 * The MCP tool roster as data: one entry per tool the /api/mcp route
 * registers. The route's browser landing page renders all of it; the
 * get-started page's "With an agent" tab, the home page's tool count and its
 * bento render its docs group (DOCS_MCP_TOOLS), so the tool list and its
 * example prompts have one home. Held to the actual `server.registerTool`
 * calls in both directions by scripts/validate-mcp-tools.mjs, which also
 * requires every entry to carry a prompt: a new tool cannot ship without an
 * example of what it answers.
 *
 * Register: state what the tool returns, never promote (content-design.md).
 * A prompt is one question the tool can answer on its own; the tools are
 * deterministic reads, so a prompt must never imply the server can install,
 * write, or change anything. The demo group is the exception: its tools act on
 * a demo store of fictional data, so its prompts may ask for a change.
 */
export interface McpTool {
  /** The name the route registers, exactly. */
  name: string;
  /** What the tool returns, one line. */
  blurb: string;
  /** One question a visitor can put to their connected agent. */
  prompt: string;
  /** Which group it belongs to: the docs (published data, read only) or the demos (a live demo store, under lib/demos/mcp.ts's rule). Docs when omitted. */
  group?: "docs" | "demo";
}

export const MCP_TOOLS: McpTool[] = [
  {
    name: "list_components",
    blurb: "every component in the library, with category, description, docs URL and schema URL, and the AI chat widget",
    prompt: "Which components are in the ai category?",
  },
  {
    name: "get_component",
    blurb: "one component's full prop contract and every type its props name, generated from the same source as the published .d.ts, with the keys it is tested against where it follows a keyboard pattern",
    prompt: "What props does DataTable take?",
  },
  {
    name: "list_tokens",
    blurb: "the semantic design tokens by category, resolved to any theme's light or dark values on request, with the DTCG file URLs",
    prompt: "Which semantic tokens control motion?",
  },
  {
    name: "search_site",
    blurb: "search over the documentation for building with the library, each result with its link",
    prompt: "What does this site say about design tokens?",
  },
  {
    name: "check_code",
    blurb: "checks CSS or TSX against the rules: token names, raw values, restyling, prop values and deprecated APIs",
    prompt: "Does this stylesheet follow the design system's rules?",
  },
  {
    name: "get_setup",
    blurb: "the setup guide, the same text as AGENTS.md: install, theme and the rules for building with the library",
    prompt: "How do I install the library and set up dark mode?",
  },
  {
    name: "demo_list",
    group: "demo",
    blurb: "the live demos an agent can act on, each a small app over fictional data that a person watches change",
    prompt: "What demos can you open on the Rift site?",
  },
  {
    name: "demo_start",
    group: "demo",
    blurb: "opens a store for a demo and returns the page link to watch it, or joins the person's page by its code",
    prompt: "Open Rift demo store RIFT-KX7Q2A",
  },
  {
    name: "demo_overview",
    group: "demo",
    blurb: "what a demo store holds and what the page shows now: columns, actions, ticked orders and recent changes",
    prompt: "What can you change on my demo page?",
  },
  {
    name: "demo_query",
    group: "demo",
    blurb: "figures, the records themselves, a planned chart or a whole report from a demo store, with every change made so far",
    prompt: "How much is overdue in the demo, and who owes the most?",
  },
  {
    name: "demo_show",
    group: "demo",
    blurb: "changes a table's filters, search, sort or grouping on the open page (orders, customers, products, storefronts or accounts), without changing data",
    prompt: "Show me only the delayed orders on the page",
  },
  {
    name: "demo_preview",
    group: "demo",
    blurb: "what an action would do to some records, with a readout, changing nothing until applied",
    prompt: "What would marking the ticked orders fulfilled do?",
  },
  {
    name: "demo_apply",
    group: "demo",
    blurb: "makes a previewed change once the person agrees; it shows on their page at once",
    prompt: "Yes, go ahead and mark them fulfilled",
  },
  {
    name: "demo_undo",
    group: "demo",
    blurb: "reverses a change in a demo store, the latest or one you name, whoever made it",
    prompt: "Undo that last change",
  },
];

/**
 * The docs group alone: what the site's own pages show and count. The demo
 * tools stay off the site by the owner's call (the demo is kept apart from the
 * site's pages); the /api/mcp landing page, the MCP surface itself, lists all.
 */
export const DOCS_MCP_TOOLS: McpTool[] = MCP_TOOLS.filter((tool) => (tool.group ?? "docs") === "docs");
