/**
 * POST /api/mcp — the site's Model Context Protocol endpoint.
 *
 * A stateless Streamable HTTP server (mcp-handler on the MCP SDK v2) that
 * any MCP client can connect to with just this URL. The documentation tools
 * are deterministic reads over generated registry data: the component prop API,
 * the component and token registries, the token values resolved per theme,
 * and the site corpus. No model is
 * called, so there is no model spend to guard and no persona to defend; the
 * chat's guardrails deliberately do not apply here. Bandwidth and function
 * invocations are unmetered by choice for them: they are cheap in-memory
 * reads, and a limiter would cost more than the abuse it prevents. Revisit if
 * one ever stops being one. The demo tools are the exception, metered below.
 *
 * The security boundary is the corpus rule, inherited whole: everything
 * served is generated from already-published sources (component JSDoc that
 * ships in the npm tarball, the registries, the public site corpus), so the
 * worst case of any request is a stranger reading what was already public.
 * Never add a tool that reads anything else. The one exception is the demo
 * group (the demo_* tools), under its own rule in lib/demos/mcp.ts: they act on
 * a short-lived store of fictional demo data and run behind the demo guardrails.
 *
 * A browser GET (Accept: text/html) gets a small landing page instead of a
 * JSON-RPC refusal — the URL is published in llms.txt and the README, so
 * people will type it in. MCP clients negotiate with their own Accept
 * headers and never see it.
 */
import { CHART_INTERVALS, CHART_KIND_IDS, WEEKDAY, type ChartKind } from "@/lib/demos/engine/chart";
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
import { AGENT_SKILLS, AGENT_STARTER_URL, skillFileUrl } from "@/data/agent-skills";
import { AGENT_STARTER } from "@/data/agent-starter.generated";
import { MCP_CLIENTS } from "@/lib/mcp-clients";
import { MCP_TOOLS } from "@/lib/mcp-tools";
import { CHECK_CODE_MAX_CHARS, checkCode } from "@/lib/check-code";
import { listComponents, lookupComponent, lookupTokens, searchSite } from "@/lib/site-tools";
import { ROW_COUNT } from "@/data/order-ledger";
import { RIFT_ACTIONS, RIFT_ACTION_IDS } from "@/lib/order-actions";
import { MCP_OUTPUT, structured } from "@/lib/mcp-output";
import { acceptedContent, inputRequired, inputResponse } from "@modelcontextprotocol/server";
import { alreadyApplied, confirmsNatively, demoConfirmQuestion, demoAsksInClient,
  demoDeclined, demoMakesAtOnce, demoApply, demoList, demoOverview, demoPreview, demoQuery, demoShow, demoStart, demoUndo, withMcpRequest } from "@/lib/demos/mcp";
import { paramsInput, recordIdsInput } from "@/lib/demos/mcp-input";
import { REPORT_FILTERS } from "@/lib/demos/report-settings";

/** The bare host, for prose that names the site rather than links it. */
const SITE_HOST = new URL(SITE_URL).host;

export const runtime = "nodejs";
export const maxDuration = 30;

/**
 * Every tool answers in one text block; JSON for data, markdown for prose. Each
 * also returns the same value as structured content and declares its output
 * schema (lib/mcp-output.ts, held to every answer by its test), and carries the
 * spec's hints: read-only, idempotent, destructive (demo_apply, from the
 * catalogue's risk) and, for all of them, a closed world.
 * JSON goes compact: the reader is an agent's parser, and indentation was a
 * third of every response's bytes (and of the context an agent spends).
 */
const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] });
/* JSON as text, and the same value as structured content, which a tool's output schema (lib/mcp-output.ts) describes. */
const json = (value: unknown) => ({ ...text(JSON.stringify(value)), structuredContent: structured(value) });

/* The docs tools read published data and change nothing; the demo tools act only inside the demo's own store. None reaches outside this site. */
const DOCS_HINTS = { readOnlyHint: true, idempotentHint: true, openWorldHint: false } as const;
/* What a client's own confirm asks for before demo_apply runs: one yes or no. */
const CONFIRM_SCHEMA = z.object({ confirm: z.boolean().describe("Make the change") });

/* demo_apply is as destructive as the most destructive action it can apply, from the catalogue's own risk. */
const APPLY_DESTRUCTIVE = RIFT_ACTION_IDS.some((id) => RIFT_ACTIONS[id].risk === "destructive");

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
        outputSchema: MCP_OUTPUT.list_components,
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
        annotations: DOCS_HINTS,
      },
      async ({ category, fields }) => json(listComponents(category, fields))
    );

    server.registerTool(
      "get_component",
      {
        outputSchema: MCP_OUTPUT.get_component,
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
        annotations: DOCS_HINTS,
      },
      async ({ name, export: exportName }) => json(lookupComponent(name, exportName))
    );

    server.registerTool(
      "list_tokens",
      {
        outputSchema: MCP_OUTPUT.list_tokens,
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
        annotations: DOCS_HINTS,
      },
      async ({ category, theme, mode }) => json(lookupTokens(category, theme, mode))
    );

    server.registerTool(
      "search_site",
      {
        outputSchema: MCP_OUTPUT.search_site,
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
        annotations: DOCS_HINTS,
      },
      async ({ query }) => {
        const results = searchSite(query);
        if (results.length === 0) {
          const next =
            `Nothing matched ${JSON.stringify(query)}. The corpus covers the design ` +
            `system, its docs and specs, and the site itself; ` +
            `try different words, or browse ${SITE_URL}/llms.txt for the index.`;
          return { ...text(next), structuredContent: { query, results: [], next } };
        }
        return { ...text(results.join("\n\n---\n\n")), structuredContent: { query, results } };
      }
    );

    server.registerTool(
      "check_code",
      {
        outputSchema: MCP_OUTPUT.check_code,
        title: "Check code against the rules",
        description:
          `Check CSS or TSX written with ${pkg.name} against the rules in the setup guide: ` +
          "token names that exist, no raw colours, spacing, type or durations, no restyling " +
          "library components, library components before hand-written controls, prop values " +
          "and names, deprecated APIs, and key bindings through useShortcut. Returns each " +
          "finding with its line and the fix. Deterministic: no model, nothing stored. Run " +
          "it on each file you write; a `ds-allow` comment on or above a line sanctions it.",
        inputSchema: z.object({
          code: z
            .string()
            .min(1)
            .max(CHECK_CODE_MAX_CHARS)
            .describe("The contents of one CSS or TSX file"),
          language: z
            .enum(["css", "tsx"])
            .optional()
            .describe("The file's language; guessed from the code when left out"),
        }),
        annotations: DOCS_HINTS,
      },
      async ({ code, language }) => json(checkCode(code, language))
    );

    // The setup guide is the agent starter (/AGENTS.md), generated from the
    // registries by scripts/generate-agent-skill.mjs. It is served whole
    // rather than restated here: a second, hand-written guide drifted from
    // it once, and an agent on the MCP read the thinner one.
    const setupGuide = [
      AGENT_STARTER.trimEnd(),
      "",
      "## Agent skills",
      "",
      `Run \`npx ${pkg.name} init\` to fetch them into the project's .claude/skills/ ` +
        `(add --skill <name> for one), or save the files by hand. A coding agent loads them every session.`,
      "",
      ...AGENT_SKILLS.map(
        (skill) =>
          `- ${skill.name}: ${skill.summary} ${skill.files
            .map((file) => skillFileUrl(skill, file))
            .join(" ")}`
      ),
    ].join("\n");

    server.registerTool(
      "get_setup",
      {
        outputSchema: MCP_OUTPUT.get_setup,
        title: "Get the setup guide",
        description:
          `The guide to building with ${pkg.name}: install, theme, app shell, setup ` +
          "by hand, the AI chat and the rules for writing UI with it. Read it before " +
          "writing any code with the library. The same text as /AGENTS.md.",
        inputSchema: z.object({}),
        annotations: DOCS_HINTS,
      },
      async () => ({ ...text(setupGuide), structuredContent: { markdown: setupGuide } })
    );

    /* ============================================
       The demo tools

       A separate group under its own rule (lib/demos/mcp.ts owns it): they act
       on a demo store, a short-lived, fictional copy of a demo's records
       that a person watches on the page, and run behind the demo guardrails.
       Every other tool above reads published data only.
       ============================================ */

    const filterSchema = z
      .array(
        z.object({
          column: z.string().max(40).describe("A column key, from demo_overview's entity.columns, which also gives each column's operators and choices"),
          operator: z.string().max(30).describe("One of the column's own operators, as demo_overview lists them per column: a choice column such as status takes isAnyOf or isNoneOf, a date after or before or between"),
          value: z.unknown().describe("The value: a string, a number, a YYYY-MM-DD date, a list of the column's choices for isAnyOf and isNoneOf, or a [low, high] list for between"),
        })
      )
      .max(20);

    server.registerTool(
      "demo_list",
      {
        outputSchema: MCP_OUTPUT.demo_list,
        title: "List the demos",
        description:
          "The live demos on this site that an agent can act on: each one's name, what it is and its pages. " +
          "A demo is a small app over fictional data that the person watches change as you work.",
        inputSchema: z.object({}),
        annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
      },
      async () => demoList()
    );

    server.registerTool(
      "demo_start",
      {
        outputSchema: MCP_OUTPUT.demo_start,
        title: "Open or join a demo store",
        description:
          "Opens a store for a demo and returns its code and the page link to give the person, or joins the store " +
          "whose code the person gives you (from the Connect panel on the page). Every other demo tool takes the code. " +
          "A store holds only fictional data and expires a day after its last change.",
        inputSchema: z.object({
          demo: z.string().max(40).optional().describe("The demo's id from demo_list; rift when omitted"),
          code: z.string().max(20).optional().describe("A store code the person gave you, to join their page instead of opening a new store"),
          agent_name: z.string().max(40).optional().describe("Your own name as the person knows you (e.g. Claude), shown on the person's page as the agent connected to it. Give it on every call, starting here"),
        }),
        annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
      },
      async (input) => demoStart(input)
    );

    server.registerTool(
      "demo_overview",
      {
        outputSchema: MCP_OUTPUT.demo_overview,
        title: "Describe a demo store",
        description:
          "What a demo store holds and what the person's page shows now: its pages, its tables and their columns, the actions you " +
          "can take with what each does, the orders the person has ticked and how their table is filtered, and the latest changes and who made them.",
        inputSchema: z.object({
          store: z.string().max(20).describe("The store code, e.g. RIFT-KX7Q2A, from demo_start or the page's Connect panel"),
          agent_name: z.string().max(40).optional().describe("Your own name as the person knows you (e.g. Claude), shown on the person's page as the agent connected to it"),
        }),
        annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
      },
      async (input) => demoOverview(input)
    );

    server.registerTool(
      "demo_query",
      {
        outputSchema: MCP_OUTPUT.demo_query,
        title: "Query a demo's records",
        description:
          "Reads the store's records (its orders, unless table names another), with every change made so far: a count, sum, average, min or max or margin_rate of a column, " +
          "optionally grouped by a column; or, with list_orders, the matching orders themselves (at most 25); or, with chart, a planned chart of them with every point worked out; or, with report, a whole report such as a profit and loss statement; or, with calendar, what is due, coming in, going out and planned by day; or, with payments, what was paid and came in.",
        inputSchema: z.object({
          store: z.string().max(20).describe("The store code, e.g. RIFT-KX7Q2A, from demo_start or the page's Connect panel"),
          table: z.string().max(30).optional().describe("The table to read, as demo_overview lists them under tables; omit for the demo's main one (the orders in the Rift demo)"),
          filters: filterSchema.optional().describe("Conditions every order must meet; none for all orders"),
          search: z.string().max(200).optional().describe("Free text matched against every column"),
          group_by: z.string().max(40).optional().describe("A column key to group the result by"),
          metric: z.string().max(20).optional().describe("count (default), sum, avg, min, max, p50, p90 or margin_rate"),
          metric_column: z.string().max(40).optional().describe("The numeric column the metric reads, e.g. netRevenue; not needed for count or margin_rate"),
          order: z.enum(["asc", "desc"]).optional().describe("Sort direction for groups or listed orders; desc by default"),
          limit: z.number().int().min(1).max(100).optional().describe("How many groups or orders to return"),
          chart: z
            .object({
              kind: z.enum(CHART_KIND_IDS as [ChartKind, ...ChartKind[]]).optional().describe("The kind of chart; the best fit when left out"),
              title: z.string().max(80).optional(),
              measures: z.array(z.object({ metric: z.string().max(20), column: z.string().max(40).nullable(), over: z.string().max(40).optional().describe("With metric sum: the amount column the total is a percentage of") })).min(1).max(4).optional().describe("What to measure; metric and metric_column when left out. rate is the share of rows where a yes or no column is yes"),
              group_by: z.string().max(40).optional().describe("The column key along the axis, a date column for a trend; group_by above when left out"),
              interval: z.enum([...CHART_INTERVALS, WEEKDAY]).optional().describe("For a date in group_by; weekday puts every Monday together, and so on"),
              split_by: z.string().max(40).optional().describe("A second column key, one series per value"),
              compare_year: z.boolean().optional().describe("Draw the same period a year before beside it, on a line over dates"),
              running: z.boolean().optional().describe("A running total: each period adds to the ones before it, on a line or area over dates"),
              limit: z.number().int().min(1).max(200).optional().describe("How many groups to keep, largest first"),
            })
            .optional()
            .describe("Return a planned chart instead of a figure, over the same filters and search"),
          report: z
            .object({
              report: z.string().max(40).optional().describe("One that comes with the demo, such as profit-and-loss, or custom"),
              saved: z.string().max(200).optional().describe("A saved report by its name, in place of report"),
              measures: z.array(z.string().max(30)).min(1).max(4).optional().describe("A custom report's measures, the first charted and sorted by"),
              ...Object.fromEntries(["group", "then", "dates", "compare"].map((name) => [name, z.string().max(40).optional()])),
              ...Object.fromEntries(REPORT_FILTERS.map((name) => [name, z.union([z.string().max(200), z.array(z.string().max(40)).max(40)]).optional()])),
            })
            .optional()
            .describe("Return a report instead of a figure, by its settings, as demo_overview's guide lists them; every figure is worked out from the records as they are now"),
          calendar: z
            .object({ from: z.string().max(10).describe("The first day, YYYY-MM-DD"), to: z.string().max(10).optional().describe("The last day; the first alone when left out") })
            .optional()
            .describe("Return the calendar over these dates instead of a figure: deliveries due and late, payouts and set costs, customer payments due, and the person's plans"),
          payments: z
            .object({
              from: z.string().max(10).optional().describe("The first day, YYYY-MM-DD; twelve months ago when left out"),
              to: z.string().max(10).optional().describe("The last day; today when left out"),
              category: z.string().max(30).optional().describe("What it was for: Rent, Payroll, Taxes, Marketing, Stock and the rest; all when left out"),
              payee: z.string().max(80).optional().describe("Part of the name of who was paid or who paid"),
              account: z.string().max(80).optional().describe("One account's exact name"),
            })
            .optional()
            .describe("Return the payments in and out of the connected accounts instead of a figure: rent, payroll, taxes paid, ads, suppliers and what came in"),
          list_orders: z.boolean().optional().describe("Return the matching orders themselves instead of a figure"),
          sort_by: z.string().max(40).optional().describe("With list_orders, the column to sort by; placedOn by default"),
          agent_name: z.string().max(40).optional().describe("Your own name as the person knows you (e.g. Claude), shown on the person's page as the agent connected to it"),
        }),
        annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
      },
      async (input) => demoQuery(input as never)
    );

    server.registerTool(
      "demo_show",
      {
        outputSchema: MCP_OUTPUT.demo_show,
        title: "Change the page's table view or any control on it",
        description:
          "Sets the filters, search, sort or grouping of a table on the person's open page, so they see what you are talking about: the orders table, or another table demo_overview lists under tables, by its own columns. " +
          "Off that table's page, the person is taken to it. With controls, it also sets any control on their screen by its id, as demo_overview's page.controls lists them: whatever the person can set, an agent can. Changes no data. The page applies it within a few seconds.",
        inputSchema: z.object({
          store: z.string().max(20).describe("The store code, e.g. RIFT-KX7Q2A, from demo_start or the page's Connect panel"),
          table: z.string().max(30).optional().describe("The table to change, as demo_overview lists them; omit for the demo's main one (the orders in the Rift demo)"),
          filters: filterSchema.optional().describe("The table's complete new filters; omit to keep them, an empty list to clear"),
          search: z.string().max(200).optional().describe("The table's new search; omit to keep it, empty to clear"),
          sorts: z.array(z.object({ key: z.string().max(40).describe("A column key"), direction: z.enum(["asc", "desc"]).describe("Sort direction") })).max(5).optional().describe("The new sort, first key first"),
          grouping: z.array(z.string().max(40)).max(1).optional().describe("One column key to group by, or an empty list to ungroup"),
          controls: z
            .array(z.object({ control: z.string().max(60).describe("A control's id, as demo_overview's page.controls lists it"), value: z.string().max(500).describe("The value to set, as the control's accepts says") }))
            .max(10)
            .optional()
            .describe("Controls on the person's screen to set, each by its id: anything they can set themselves (the Appearance settings, the table's page, rows per page and ticked rows, the panels, the chat, its model, a message to send it (chat.message: the call waits for the page assistant's answer and returns it as reply, for you to write out to the person word for word), and the rest). demo_overview's page.controls lists them with their values now"),
          agent_name: z.string().max(40).optional().describe("Your own name as the person knows you (e.g. Claude), shown on the page beside your change"),
        }),
        annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
      },
      async (input) => demoShow(input as never)
    );

    server.registerTool(
      "demo_preview",
      {
        outputSchema: MCP_OUTPUT.demo_preview,
        title: "Preview a change",
        description:
          "Works out what an action would do, and changes nothing: which records it applies to, which it leaves alone and why, " +
          "and a readout of the change. In the Rift demo, name the orders by order_ids, by filters and a search, or selected for the ones the person ticked; for any other record (its products, customers, storefronts and accounts, or Fernwork Studio's invoices), name them by record_ids, or by filters and a search on their table, and give the action's params as demo_overview lists them. " +
          "For several changes in order (refund the paid ones, then cancel the rest), give steps instead of action: each step acts on the records as the steps before it leave them, orders and other records in any mix, and they apply and undo together. " +
          "Tell the person the result, then do what its next line says: demo_apply has their page confirm the change, or makes it at once for an action they always allow.",
        inputSchema: z.object({
          store: z.string().max(20).describe("The store code, e.g. RIFT-KX7Q2A, from demo_start or the page's Connect panel"),
          action: z.string().max(20).optional().describe(`The action's id, for one change, from demo_overview's actions: ${RIFT_ACTION_IDS.join(", ")} in the Rift demo; another demo lists its own`),
          steps: z
            .array(
              z.object({
                action: z.string().max(20).describe(`The step's action: ${RIFT_ACTION_IDS.join(", ")}`),
                record_ids: recordIdsInput.optional().describe("The step's records, for an action on anything but orders, by their exact names"),
                params: paramsInput.optional().describe("What the step's action takes, by name"),
                order_ids: z.array(z.string().max(20)).max(ROW_COUNT).optional().describe("The step's order ids"),
                filters: filterSchema.optional().describe("The step's orders, by conditions"),
                search: z.string().max(200).optional().describe("The step's orders, by text, with its filters"),
                selected: z.boolean().optional().describe("True for the records the person has ticked on the page (orders, or a studio's invoices or estimates)"),
              }),
            )
            .min(2)
            .max(4)
            .optional()
            .describe("Several changes in order, in place of action: 2 to 4 steps"),
          order_ids: z.array(z.string().max(20)).max(ROW_COUNT).optional().describe("Order ids, e.g. ORD-0001234"),
          record_ids: recordIdsInput.optional().describe("For any record but an order, their ids or exact names, e.g. Work boots or eBay in the Rift demo, INV-0142 in Fernwork Studio"),
          params: paramsInput.optional().describe("What the action takes beyond its records, by name, as demo_overview lists them under actions (an amount as \"250.00\", a date as YYYY-MM-DD, a choice by its value, line items as a list of objects such as {\"service\": \"design\", \"quantity\": \"3\"}); leave one out for its default"),
          filters: filterSchema.optional().describe("Every order meeting these conditions"),
          search: z.string().max(200).optional().describe("Every order matching this text, with the filters"),
          selected: z.boolean().optional().describe("True for the records the person has ticked on the page (orders, or a studio's invoices or estimates)"),
          agent_name: z.string().max(40).optional().describe("Your own name as the person knows you (e.g. Claude), shown on the page while your preview waits for them"),
        }),
        annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
      },
      async (input) => demoPreview(input as never)
    );

    server.registerTool(
      "demo_apply",
      {
        outputSchema: MCP_OUTPUT.demo_apply,
        title: "Apply a previewed change",
        description:
          "Makes the change a demo_preview planned, by its plan_id, and only if those records have not changed since. " +
          "Unless the person always allows you this action, their page shows them the change to confirm and the call waits for the answer. The change shows on their page at once, where they can undo it. " +
          "A client that can confirm natively (protocol 2026-07-28, with elicitation) is asked to show the person the change and their answer decides it; a decline changes nothing. Some actions can only be approved on their page, and those are asked there whatever the client can do.",
        inputSchema: z.object({
          store: z.string().max(20).describe("The store code, e.g. RIFT-KX7Q2A, from demo_start or the page's Connect panel"),
          plan_id: z.string().max(64).describe("The plan_id demo_preview returned"),
          agent_name: z.string().max(40).optional().describe("Your own name as the person knows you (e.g. Claude), shown on the page beside your change"),
        }),
        annotations: { readOnlyHint: false, destructiveHint: APPLY_DESTRUCTIVE, idempotentHint: false, openWorldHint: false },
      },
      async (input, ctx) => {
        /* A client that can confirm natively shows the person what the plan will do and asks, mid-call (protocol 2026-07-28); others keep preview, then apply. */
        let confirmed = false;
        if (confirmsNatively(ctx.mcpReq.envelope as Record<string, unknown> | undefined) && !(await alreadyApplied(input)) && !(await demoMakesAtOnce(input)) && (await demoAsksInClient(input))) {
          const response = inputResponse(ctx.mcpReq.inputResponses, "confirm");
          /* A decline or a cancel is the person's answer: nothing changes. */
          if (response.kind === "elicit" && response.action !== "accept") return demoDeclined(input);
          const answer = acceptedContent(ctx.mcpReq.inputResponses, "confirm", CONFIRM_SCHEMA);
          if (!answer) {
            const asked = await demoConfirmQuestion(input);
            if (asked.isError) return asked;
            return inputRequired({ inputRequests: { confirm: inputRequired.elicit({ message: String(asked.structuredContent.question), requestedSchema: CONFIRM_SCHEMA }) } });
          }
          if (answer.confirm !== true) return demoDeclined(input);
          confirmed = true;
        }
        return demoApply(input, confirmed);
      }
    );

    server.registerTool(
      "demo_undo",
      {
        outputSchema: MCP_OUTPUT.demo_undo,
        title: "Undo a change",
        description: "Reverses a change, whoever made it (you, the person or the page's chat), and says what it put back: the one named by change_id, as demo_apply returned it, or the latest that still stands when you name none. Name it, so a repeated call never undoes a second.",
        inputSchema: z.object({ store: z.string().max(20).describe("The store code, e.g. RIFT-KX7Q2A, from demo_start or the page's Connect panel"), change_id: z.string().max(60).optional().describe("The change to take back, from demo_apply"), agent_name: z.string().max(40).optional().describe("Your own name as the person knows you (e.g. Claude), shown on the page beside your change") }),
        annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
      },
      async (input) => demoUndo(input)
    );

    server.registerResource(
      "agents-md",
      AGENT_STARTER_URL,
      {
        title: `Building with ${pkg.name} (AGENTS.md)`,
        description:
          "The agent starter: install, theme, setup and the rules for writing UI with the library.",
        mimeType: "text/markdown",
      },
      async (uri) => ({
        contents: [{ uri: uri.href, mimeType: "text/markdown", text: AGENT_STARTER }],
      })
    );
  },
  {
    serverInfo: { name: MCP_SERVER_NAME, version: pkg.version },
    // Stateless for real: no subscriptions/listen SSE streams held open.
    maxSubscriptions: 0,
    instructions:
      `Documentation server for ${SITE_HOST} and the ${pkg.name} React component ` +
      `library. Its documentation tools serve only public data. Before writing code with the ` +
      `library, call get_setup (the same text as /AGENTS.md). Then use ` +
      `list_components or search_site; get_component returns exact prop contracts ` +
      `for code generation, and check_code checks each file you write against the rules. ` +
      `The demo_* tools are a separate group: they act on a live demo app over fictional ` +
      `data that a person watches (demo_list, then demo_start). Preview every change with ` +
      `demo_preview, then call demo_apply: their page confirms it unless they always allow that action.`,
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
      --bg: #1A1A1A; --tile: #212121; --border: #2A2A2A;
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
  <p>You have reached the Model Context Protocol server for <b>${pkg.name}</b>, the component library behind this site. It is built for agents rather than browsers: an MCP client connects with nothing but this URL and reads the library's real documentation. No key, no account, and no model behind it; every documentation tool is a deterministic read over published data, and the demo tools act only on a demo store of fictional records.</p>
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
  return withMcpRequest(request, () => handler(request));
};

/* The request rides along with every call, so the demo tools' guardrails can key on the caller. */
const handlePost = (request: Request) => withMcpRequest(request, () => handler(request));

export { handleGet as GET, handlePost as POST };
