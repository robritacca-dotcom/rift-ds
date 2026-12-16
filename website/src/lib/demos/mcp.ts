/**
 * The demo tools' implementations, for the `demo_*` registrations in
 * app/api/mcp/route.ts. That route's docs tools read published data only; these
 * act on a demo store, under the demo group's own rule: they read only the
 * seeded, fictional demo data, write only to a store that expires, store ids and
 * action names but never free text, call no model, and run behind the demo
 * guardrails (lib/demos/guardrails.ts) rather than unmetered.
 *
 * The request is held for the length of a call (`withMcpRequest`), so the
 * guardrails can key on the caller, and a link to the page is built on the host
 * the agent connected to.
 */

import { AsyncLocalStorage } from "node:async_hooks";
import { CHANGEABLE_TABLES, tableViewProblems, tablesForAgents } from "./table-capabilities";
import type { ModelTableId } from "@/lib/model-tables";
import { DEMOS, DEMO_COUNT, allDemoPages, demoById, demoByPrefix } from "@/data/demos";
import { LEDGER_TODAY } from "@/data/order-ledger";
import { ORDER_ACTIONS, ORDER_ACTION_IDS, type OrderActionId } from "@/lib/order-actions";
import { matchingRows, queryData, withLedgerEdits, type QueryInput } from "@/lib/order-ledger-tools";
import type { TableViewChange } from "@/lib/table-view";
import { MERCHANT_SHOWN_COLUMNS } from "@/data/merchant-sales";
import { checkDemoCall, type DemoCallKind } from "./guardrails";
import { demoManifest } from "./manifest";
import { structured } from "@/lib/mcp-output";
import { applyPlan, describeStore, noteAgentCall, planSummary, previewAction, previewSequence, requestView, undoLatest, type SequenceTargets, type Targets } from "./rift";
import { DemoStoreError, codePrefix, createStore, normaliseCode, readStore } from "./store";
import { controlRequestsOf } from "./controls";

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
 * an agent can pass on. An agent's call on a store is noted on it afterwards
 * (noteAgentCall), with the name it gave and whether it failed, so the page can
 * show the agent working, or its failure; a note that cannot be written never
 * changes the answer.
 */
async function guarded(kind: DemoCallKind, code: string | undefined, work: () => Promise<unknown>, client?: string): Promise<ToolResult> {
  const request = mcpRequest.getStore();
  if (request) {
    const gate = await checkDemoCall(request, { kind, code });
    if (gate) return refusal(gate.notice);
  }
  const note = async (failed: boolean) => {
    const store = kind === "agent" && code ? normaliseCode(code) : null;
    if (store) await noteAgentCall(store, client, failed).catch(() => undefined);
  };
  try {
    const result = await work();
    await note(false);
    return reply(result);
  } catch (error) {
    await note(true);
    if (error instanceof DemoStoreError) return refusal(error.message);
    console.error("[demos] tool failed:", error);
    return refusal("The demo store could not answer just now. Try again.");
  }
}

/** A store code an agent passed, for a demo that exists. */
function codeOf(value: string) {
  const code = normaliseCode(value);
  if (!code || !demoByPrefix(codePrefix(code))) throw new DemoStoreError(`${value} is not a demo store code. Codes look like RIFT-KX7Q2A; demo_start opens one.`);
  return code;
}

const pageLink = (path: string, code: string) => `${originOf()}${path}?store=${code}`;

/* ------------------------------------------------------------ the tools */

export const demoList = () =>
  guarded("poll", undefined, async () => ({
    demos: DEMOS.filter((demo) => demo.listed).map((demo) => ({ id: demo.id, label: demo.label, pitch: demo.pitch, pages: allDemoPages(demo).map((page) => ({ title: page.title, url: `${originOf()}${page.path}` })) })),
    count: DEMO_COUNT,
    next: "demo_start opens a store for a demo (or joins one by its code, which the person sees on the page's Connect panel).",
  }));

export const demoStart = (input: { demo?: string; code?: string; agent_name?: string }) =>
  guarded(input.code ? "poll" : "open", input.code ? normaliseCode(input.code) ?? undefined : undefined, async () => {
    if (input.code) {
      const code = codeOf(input.code);
      const record = await readStore(code);
      /* Joining is an agent arriving: the person's page shows its mark from now, named when it gave its name. */
      await noteAgentCall(code, agentName(input.agent_name), false).catch(() => undefined);
      const demo = demoById(record.demo)!;
      return { store: code, demo: demo.label, joined: true, page: pageLink(demo.pages[0].path, code), next: "Joined. The person's page shows every change you make. demo_overview says what is on it." };
    }
    const demo = demoById(input.demo ?? "rift");
    if (!demo) throw new DemoStoreError(`No demo ${input.demo}. demo_list names them.`);
    const record = await createStore(demo.id, demo.codePrefix);
    await noteAgentCall(record.code, agentName(input.agent_name), false).catch(() => undefined);
    return {
      store: record.code,
      demo: demo.label,
      page: pageLink(demo.pages[0].path, record.code),
      next: "Give the person the page link to open: it shows the demo with this store, live. Then demo_overview.",
    };
  });

export const demoOverview = (input: { store: string; agent_name?: string }) =>
  guarded("agent", input.store, async () => {
    const code = codeOf(input.store);
    const { record, log, edits } = await describeStore(code);
    /* What the demo is comes from its app manifest (lib/demos/manifest.ts), the same one its own assistant reads. */
    const manifest = demoManifest(record.demo);
    const [orders] = manifest.entities;
    return {
      store: code,
      demo: manifest.name,
      about: manifest.summary,
      today: LEDGER_TODAY,
      parts: manifest.parts,
      pages: manifest.pages.map((page) => ({ id: page.id, title: page.title, about: page.description, url: pageLink(page.path, code), ...(page.shows?.length ? { shows: page.shows } : {}) })),
      entity: { name: orders.name, count: orders.count, columns: orders.columns, shown_on_page: MERCHANT_SHOWN_COLUMNS, filtering: "Each filter names a column, one of that column's operators, and a value: a choice column (such as status) takes isAnyOf or isNoneOf with a list of its choices; dates are YYYY-MM-DD." },
      controls: manifest.controls.map(({ label, where, does, actions }) => ({ label, where, does, ...(actions ? { actions } : {}) })),
      actions: manifest.actions,
      ...(manifest.workflows.length ? { workflows: manifest.workflows } : {}),
      rules: manifest.instructions,
      page: record.page
        ? {
            open_on: record.page.path,
            selected_orders: record.page.selected,
            table_filters: record.page.filters,
            matching_orders: record.page.matching,
            ...(record.page.controls ? { controls: record.page.controls } : {}),
            reported_seconds_ago: Math.round((Date.now() - record.page.at) / 1000),
          }
        : "The page has not reported yet: it may not be open.",
      orders_changed: Object.keys(edits).length,
      recent_changes: log.slice(-10).map((entry) => ({ change: `${entry.count} ${entry.count === 1 ? "order" : "orders"} ${ORDER_ACTIONS[entry.action].done}`, by: entry.source === "mcp" ? (entry.client ?? "an agent") : entry.source === "chat" ? "the page's chat" : "the person", undone: Boolean(entry.undone) })),
      how: "Read with demo_query. Change orders in two steps: demo_preview (changes nothing; show the person what it will do), then demo_apply once they agree. For several changes in order, give demo_preview steps instead of action: they apply together and demo_undo takes them all back. demo_undo reverses the latest change. demo_show changes a table's view on the person's page: the orders table, or another table named in tables (its columns are there); off that table's page, the person is taken to it. Every control on the person's screen is listed under page.controls with its value now and what it accepts (the side rail's Appearance rows, the bell's count, the table's page and selection, the chat, the panels and the rest); demo_show's controls sets any settable one by its id, with the same notice and Undo the person's own pick gets. Setting chat.message opens Rift AI, the page's own assistant, and sends it that message.",
      tables: tablesForAgents(),
    };
  }, agentName(input.agent_name));

type QueryArgs = { store: string; agent_name?: string; filters?: QueryInput["filters"]; search?: string; group_by?: string; metric?: string; metric_column?: string; order?: "asc" | "desc"; limit?: number; list_orders?: boolean; sort_by?: string };

export const demoQuery = (input: QueryArgs) =>
  guarded("agent", input.store, async () => {
    const { edits } = await describeStore(codeOf(input.store));
    return withLedgerEdits(edits, () => {
      if (input.list_orders) {
        const rows = matchingRows(input.filters ?? [], input.search ?? "");
        const key = input.sort_by ?? "placedOn";
        const sign = input.order === "asc" ? 1 : -1;
        const sorted = [...rows].sort((a, b) => {
          const [x, y] = [a.values[key], b.values[key]];
          return (typeof x === "number" && typeof y === "number" ? x - y : String(x ?? "").localeCompare(String(y ?? ""))) * sign;
        });
        return { matching_orders: rows.length, orders: sorted.slice(0, Math.min(input.limit ?? 10, MAX_ROWS)).map((row) => Object.fromEntries(MERCHANT_SHOWN_COLUMNS.map((column) => [column, row.values[column]]))) };
      }
      const result = queryData({
        filters: input.filters ?? [],
        search: input.search ?? null,
        group_by: input.group_by ?? null,
        metric: input.metric ?? "count",
        metric_column: input.metric_column ?? null,
        order: input.order ?? "desc",
        limit: input.limit ?? 10,
      });
      if ("error" in result) throw new DemoStoreError(String(result.error));
      return result;
    });
  }, agentName(input.agent_name));

export const demoShow = (input: { store: string; table?: ModelTableId; filters?: TableViewChange["filters"]; search?: string; sorts?: TableViewChange["sorts"]; grouping?: string[]; controls?: unknown; agent_name?: string }) =>
  guarded("agent", input.store, async () => {
    const code = codeOf(input.store);
    const view: TableViewChange = {
      search: input.search ?? null,
      filters: input.filters ?? null,
      sorts: input.sorts ?? null,
      visibleColumns: null,
      pinnedColumns: null,
      grouping: input.grouping ?? null,
      density: null,
    };
    /* The same check Rift AI's table tools run (lib/demos/table-capabilities.ts). */
    const table = input.table ?? "orders";
    if (!(CHANGEABLE_TABLES as readonly string[]).includes(table)) throw new DemoStoreError(`No table ${table}. The tables are ${CHANGEABLE_TABLES.join(", ")}.`);
    const problems = tableViewProblems(table, view);
    if (problems.length) throw new DemoStoreError(problems.join(" "));
    /* Any control on the page, by the id its page reported (page.controls in demo_overview); the page checks each value against the control's own registration. */
    const { requests, problems: controlProblems } = controlRequestsOf(input.controls);
    if (controlProblems.length) throw new DemoStoreError(controlProblems.join(" "));
    return requestView(code, view, agentName(input.agent_name), table, requests);
  }, agentName(input.agent_name));

export const demoPreview = (input: { store: string; action?: string; steps?: SequenceTargets[]; agent_name?: string } & Targets) =>
  guarded("agent", input.store, async () => {
    /* Several changes in order, planned and applied as one. */
    if (input.steps?.length) return previewSequence(codeOf(input.store), input.steps, agentName(input.agent_name));
    if (!input.action) throw new DemoStoreError("Give action for one change, or steps for several in order.");
    if (!ORDER_ACTION_IDS.includes(input.action as OrderActionId)) throw new DemoStoreError(`No action ${input.action}. The actions are ${ORDER_ACTION_IDS.join(", ")}.`);
    return previewAction(codeOf(input.store), input.action as OrderActionId, { order_ids: input.order_ids, filters: input.filters, search: input.search, selected: input.selected }, agentName(input.agent_name));
  }, agentName(input.agent_name));

export const demoApply = (input: { store: string; plan_id: string; agent_name?: string }) =>
  guarded("agent", input.store, async () => applyPlan(codeOf(input.store), input.plan_id, agentName(input.agent_name)), agentName(input.agent_name));

/** The question a client that can confirm natively shows the person before demo_apply runs: what the plan will do. */
export const demoConfirmQuestion = (input: { store: string; plan_id: string }) =>
  guarded("agent", input.store, async () => {
    const question = await planSummary(codeOf(input.store), input.plan_id);
    if (!question) throw new DemoStoreError("That preview has expired or was already applied. Preview the change again.", 410);
    return { question };
  });

/** A person who declined the client's confirm: nothing changed, and the preview still stands. */
export const demoDeclined = () =>
  reply({ applied: false, declined: true, next: "The person declined in their client, so nothing changed. The preview still stands: apply it later if they change their mind, or preview something else." });

/**
 * Whether this request's client can show a confirm of its own mid-call: protocol
 * 2026-07-28 (multi round-trip) and an elicitation capability, both from the
 * request's own envelope. Anything older keeps preview, then apply, with the person
 * agreeing in the conversation: the endpoint holds no session for the SDK's legacy shim.
 */
export function confirmsNatively(envelope: Record<string, unknown> | undefined): boolean {
  if (!envelope || envelope["io.modelcontextprotocol/protocolVersion"] !== "2026-07-28") return false;
  const capabilities = envelope["io.modelcontextprotocol/clientCapabilities"] as { elicitation?: unknown } | undefined;
  return Boolean(capabilities?.elicitation);
}

export const demoUndo = (input: { store: string; agent_name?: string }) =>
  guarded("agent", input.store, async () => undoLatest(codeOf(input.store), agentName(input.agent_name)), agentName(input.agent_name));
