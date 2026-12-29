/**
 * The demo tools' implementations, for the `demo_*` registrations in
 * app/api/mcp/route.ts. That route's docs tools read published data only; these
 * act on a demo, under the demo group's own rule: they read only the seeded,
 * fictional demo data, write only to one visitor's copy of it, which expires,
 * call no model, and run behind the demo guardrails (lib/demos/guardrails.ts)
 * rather than unmetered.
 *
 * Every demo is an app on the framework (rift-ds/app), and each answers these
 * tools through the one bridge (app-bridge.ts): the Shop, the Family demo and
 * the Hospital demo, each joined by the code its page shows. Nothing is kept
 * here. What the Shop adds is its reads (apps.ts): a figure, a list, a chart,
 * a report, the calendar and the payments, over what the visitor has changed
 * as the Shop's server keeps it.
 *
 * The request is held for the length of a call (`withMcpRequest`), so the
 * guardrails can key on the caller, and a link to the page is built on the host
 * the agent connected to.
 */

import type { PaymentsAsk } from "./rift-payments";
import type { ChartAsk } from "./engine/chart";
import { AsyncLocalStorage } from "node:async_hooks";
import { DEMOS, DEMO_COUNT, allDemoPages, demoById } from "@/data/demos";
import type { QueryInput } from "@/lib/order-ledger-tools";
import type { TableChange } from "@/lib/demos/engine/table-change";
import { checkDemoCall, type DemoCallKind } from "./guardrails";
import { structured } from "@/lib/mcp-output";
import { demoApp, type DemoApp } from "./apps";
import { DemoStoreError, normaliseCode } from "./common";
import { FAMILY_LISTING, familyTools, isFamilyCode } from "./family/bridge";
import { HOSPITAL_LISTING, hospitalTools, isHospitalCode } from "./hospital/bridge";
import { isShopCode, openShop, shopEditsFor, shopTools } from "./shop/bridge";
import { withLedgerEdits } from "@/lib/order-ledger-tools";

/* A demo by its code: the Family demo, the Hospital demo, and a Shop joined by a SHOP- code. */
const appToolsFor = (code: unknown) => (isFamilyCode(code) ? familyTools : isHospitalCode(code) ? hospitalTools : isShopCode(code) ? shopTools : null);

/** The demo a code an agent passed belongs to, or a refusal that says what a code looks like. */
function toolsOf(code: unknown) {
  const tools = appToolsFor(code);
  if (!tools) throw new DemoStoreError(`${String(code)} is not a demo's code. Codes look like SHOP-KX7Q2A; demo_start opens one, or joins the one the person's page shows.`);
  return tools;
}

/* The demo a code belongs to, by the id a pause names it by (`npm run demos -- pause rift`): a code's own prefix is not that id. */
const demoOf = (code: unknown) => (isShopCode(code) ? "rift" : isFamilyCode(code) ? FAMILY_LISTING.id : isHospitalCode(code) ? HOSPITAL_LISTING.id : undefined);

const mcpRequest = new AsyncLocalStorage<Request>();

/** Runs an MCP request with the request in reach of the demo tools. */
export const withMcpRequest = (request: Request, run: () => Promise<Response>) => mcpRequest.run(request, run);

type ToolResult = { content: { type: "text"; text: string }[]; structuredContent: Record<string, unknown>; isError?: boolean };
/* JSON as text, and the same value as structured content, which each tool's output schema (lib/mcp-output.ts) describes. */
const reply = (value: unknown): ToolResult => ({ content: [{ type: "text", text: JSON.stringify(value) }], structuredContent: structured(value) });
const refusal = (message: string): ToolResult => ({ content: [{ type: "text", text: JSON.stringify({ error: message }) }], structuredContent: { error: message }, isError: true });

const MAX_ROWS = 25;

/** The page's address on the host the agent reached. */
function originOf() {
  const request = mcpRequest.getStore();
  if (!request) return "";
  const url = new URL(request.url);
  const host = request.headers.get("x-forwarded-host") ?? url.host;
  const proto = request.headers.get("x-forwarded-proto") ?? url.protocol.replace(":", "");
  return `${proto}://${host}`;
}

/** An agent's name as it gave it, for the page's toast: letters, digits and a few marks only. */
const agentName = (value: unknown) => (typeof value === "string" ? value.replace(/[^\w .-]/g, "").trim().slice(0, 40) : "") || undefined;

/**
 * Every demo call: the guardrails first, then the work, with a refusal in words
 * an agent can pass on. The app notes each agent's call itself, so the page
 * shows it working.
 */
async function guarded(kind: DemoCallKind, code: string | undefined, work: () => Promise<unknown>): Promise<ToolResult> {
  const request = mcpRequest.getStore();
  if (request) {
    const gate = await checkDemoCall(request, { kind, code, demo: demoOf(code) });
    if (gate) return refusal(gate.notice);
  }
  try {
    return reply(await work());
  } catch (error) {
    if (error instanceof DemoStoreError) return refusal(error.message);
    console.error("[demos] tool failed:", error);
    return refusal("The demo could not answer just now. Try again.");
  }
}

const pageLink = (path: string, code: string) => `${originOf()}${path}?store=${code}`;

/* ------------------------------------------------------------ the tools */

export const demoList = () =>
  guarded("poll", undefined, async () => ({
    /* The Family and Hospital demos are listed by their own bridges (lib/demos/family/bridge.ts, lib/demos/hospital/bridge.ts), and joined by the code its page shows. */
    demos: [...DEMOS.filter((demo) => demo.listed).map((demo) => ({ id: demo.id, label: demo.label, pitch: demo.pitch, pages: allDemoPages(demo).map((page) => ({ title: page.title, url: `${originOf()}${page.path}` })) })), FAMILY_LISTING, HOSPITAL_LISTING],
    count: DEMO_COUNT,
    next: "demo_start opens a store for a demo (or joins one by its code, which the person sees on the page's Connect panel).",
  }));

/**
 * demo_start. With a code, the agent joins the demo the code names. With none, it opens a Shop nobody has yet, and the
 * link it is handed makes the person's browser that Shop's. The Family and Hospital demos are joined only by the code
 * their page shows.
 */
export const demoStart = (input: { demo?: string; code?: string; agent_name?: string }) =>
  guarded(input.code ? "poll" : "start", input.code ? normaliseCode(input.code) ?? undefined : undefined, async () => {
    if (input.code) return toolsOf(input.code).start(input.code, agentName(input.agent_name), originOf());
    if (input.demo === FAMILY_LISTING.id) throw new DemoStoreError(FAMILY_LISTING.joins);
    if (input.demo === HOSPITAL_LISTING.id) throw new DemoStoreError(HOSPITAL_LISTING.joins);
    /* No demo named: the first listed one. */
    const demo = input.demo ? demoById(input.demo) : DEMOS.find((row) => row.listed);
    if (demo?.id !== "rift") throw new DemoStoreError(`No demo ${input.demo}. demo_list names them.`);
    const code = await openShop();
    const { joined: _joined, ...started } = await shopTools.start(code, agentName(input.agent_name), originOf());
    return { ...started, page: pageLink(demo.pages[0].path, code), next: "Give the person the page link to open: it shows the demo with this store, live. Then demo_overview." };
  });

export const demoOverview = (input: { store: string; agent_name?: string }) => guarded("agent", input.store, async () => toolsOf(input.store).overview(input.store, agentName(input.agent_name), originOf()));

type QueryArgs = { store: string; agent_name?: string; table?: string; filters?: QueryInput["filters"]; search?: string; group_by?: string; metric?: string; metric_column?: string; order?: "asc" | "desc"; limit?: number; list_orders?: boolean; sort_by?: string; report?: Record<string, unknown>; calendar?: { from?: string; to?: string }; payments?: PaymentsAsk; chart?: Partial<Omit<ChartAsk, "filters" | "search">> };

export const demoQuery = (input: QueryArgs) =>
  guarded("agent", input.store, async () => {
    /* The Shop's reads are its own, over what the visitor has changed as its server keeps it: every figure, list, chart, report, the calendar and the payments, as its pages read them. */
    if (isShopCode(input.store)) {
      const app = demoApp("rift")!;
      const edits = await shopEditsFor(input.store, agentName(input.agent_name)).catch((error: unknown) => {
        throw new DemoStoreError(error instanceof Error ? error.message : "That code does not open a Shop.");
      });
      const table = input.payments ? "accounts" : (input.table ?? undefined);
      return withLedgerEdits(edits as never, () => queryAs(app, edits, table, input));
    }
    return toolsOf(input.store).query({ ...input, agent_name: agentName(input.agent_name) });
  });

function queryAs(app: DemoApp, edits: unknown, table: string | undefined, input: QueryArgs) {
    if (input.report) {
      if (!app.reads.report) throw new DemoStoreError("This demo has no reports.");
      const read = app.reads.report(edits, input.report);
      if ("problem" in read) throw new DemoStoreError(read.problem);
      return read;
    }
    if (input.calendar) {
      if (!app.reads.calendar) throw new DemoStoreError("This demo has no calendar to read this way.");
      const read = app.reads.calendar(edits, input.calendar);
      if ("problem" in read) throw new DemoStoreError(read.problem);
      return read;
    }
    if (input.payments) {
      const read = app.reads.payments!(edits, input.payments);
      if ("problem" in read) throw new DemoStoreError(read.problem);
      return read;
    }
    if (input.list_orders) {
      const { matching, rows } = app.reads.list(edits, { filters: input.filters ?? [], search: input.search ?? "", sortBy: input.sort_by, order: input.order ?? "desc", limit: Math.min(input.limit ?? 10, MAX_ROWS) }, table);
      /* The orders keep their own keys; any other table's rows are rows. */
      return !table || table === "orders" ? (app.tables.ids.includes("orders") ? { matching_orders: matching, orders: rows } : { matching, rows }) : { matching, rows };
    }
    if (input.chart) {
      /* One measure may be given the way a figure is, in metric and metric_column. */
      const measures = input.chart.measures ?? [{ metric: input.metric ?? "count", column: input.metric_column ?? null }];
      const plan = app.reads.chart(edits, { group_by: input.group_by ?? null, limit: input.limit ?? null, ...input.chart, measures, filters: input.filters ?? [], search: input.search ?? null }, table);
      if ("error" in plan) throw new DemoStoreError(plan.error);
      return { chart: { ...plan.spec, notes: [...plan.notes, ...(plan.includes ? [`${plan.includes}.`] : [])] } };
    }
    const result = app.reads.query(edits, {
      filters: input.filters ?? [],
      search: input.search ?? null,
      group_by: input.group_by ?? null,
      metric: input.metric ?? "count",
      metric_column: input.metric_column ?? null,
      order: input.order ?? "desc",
      limit: input.limit ?? 10,
    }, table) as Record<string, unknown>;
    if ("error" in result) throw new DemoStoreError(String(result.error));
    return result;
}

export const demoShow = (input: { store: string; table?: string; filters?: TableChange["filters"]; search?: string; sorts?: TableChange["sorts"]; grouping?: string[]; columns?: string[]; pinned_columns?: string[]; density?: TableChange["density"]; reset?: boolean; controls?: unknown; agent_name?: string }) =>
  guarded("agent", input.store, async () => toolsOf(input.store).show(input as never));

export const demoPreview = (input: { store: string; action?: string; steps?: Record<string, unknown>[]; agent_name?: string; order_ids?: string[]; record_ids?: string[]; filters?: QueryInput["filters"]; search?: string; selected?: boolean; params?: Record<string, unknown> }) =>
  guarded("agent", input.store, async () => toolsOf(input.store).preview({ ...input, agent_name: agentName(input.agent_name) }));

/** Makes a previewed change, or waits a little for the person where their page asks them first: the app decides which (rift-ds/app). */
export const demoApply = (input: { store: string; plan_id: string; agent_name?: string }) =>
  guarded("agent", input.store, async () => toolsOf(input.store).apply({ ...input, agent_name: agentName(input.agent_name) }));

export const demoUndo = (input: { store: string; change_id?: string; agent_name?: string }) =>
  guarded("agent", input.store, async () => toolsOf(input.store).undo({ ...input, agent_name: agentName(input.agent_name) }));
