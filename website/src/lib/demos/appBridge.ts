/**
 * A demo built on rift-ds/app, behind the site's shared demo tools (`demo_*`,
 * lib/demos/mcp.ts), so an agent joins it the way it joins the Shop: by a short
 * code the person reads off their page, through the one connector they already
 * have. A key in a header (the app's own MCP route) only reaches agents that
 * can send one; a code reaches any of them. Written once here; each such demo
 * (Family, Hospital) gives its app, its store and its words.
 *
 * A code names one visitor's records and nothing else. Each agent that joins
 * by it is connected in the app under the name it gives, so it has permissions
 * of its own, its changes are logged as its, and a change on Ask first is put
 * to the person on their page, exactly as over the app's own route. Every tool
 * here is the app's own agent tool (rift-ds/app `appTools`), called with that
 * person and that agent: nothing is read or written any other way.
 */

import { appTools, type AppPerson, type AppServer, type AppStore } from "rift-ds/app/server";
import { DemoStoreError, normaliseCode } from "@/lib/demos/store";

export interface AppBridgeOptions {
  /** The demo's id and name, as demo_list gives them: "family", "Family". */
  id: string;
  label: string;
  /** What demo_list says of it, in a line. */
  pitch: string;
  /** What its codes start with: "FAM". */
  prefix: string;
  /** Where its pages start: "/demo/family". */
  path: string;
  /** Whether the demo is switched on. */
  on: () => boolean;
  server: AppServer;
  /** The same memory the app's server keeps. */
  store: AppStore;
  /** The person a visitor is, in the app. */
  personOf: (visitor: string) => AppPerson;
  /** What one visitor's records are called: "household", "department". */
  place: string;
  /** Which changes ask the person first, completing "asks them first for": "the ones that move money". */
  asksFor: string;
  /** The kinds of record, as demo_query's help names them, and the one read when none is named. */
  kinds: string;
  defaultKind: string;
  /** A table whose controls the help points at: "transactions". */
  exampleTable: string;
}

const DAY = 60 * 60 * 24;
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
/** The bridge for one demo: whether a code is its own, the code a visitor is joined by, the demo tools over its app, and its line in demo_list. */
export function createAppBridge({ id, label, pitch, prefix: PREFIX, path, on, server, store, personOf, place, asksFor, kinds, defaultKind, exampleTable }: AppBridgeOptions) {
  const agentTools = appTools(server, "agent");

  /** Whether a store code is one of this demo's. */
  const isCode = (value: unknown): boolean => normaliseCode(value)?.startsWith(`${PREFIX}-`) ?? false;

  /** The code a visitor's records are joined by: the one they have, or a new one. Kept as long as they are used. */
  async function codeFor(visitor: string): Promise<string> {
    const held = (await store.get([`pairof:${visitor}`]))[0] as string | null;
    const code = held ?? `${PREFIX}-${[...globalThis.crypto.getRandomValues(new Uint8Array(6))].map((byte) => ALPHABET[byte % ALPHABET.length]).join("")}`;
    await store.set(`pairof:${visitor}`, code, { ttlSeconds: DAY });
    await store.set(`paircode:${code}`, { visitor }, { ttlSeconds: DAY });
    return code;
  }

  const GONE = `That code does not open a ${label} ${place}: it may have expired, or the demo was reset. The person's page shows the current one under MCP in its top bar.`;

  /** The person a code acts for, and the agent of that name, connected once and found again after. */
  async function joined(value: string, name: string | undefined): Promise<{ person: AppPerson; agent: { id: string; name: string } }> {
    if (!on()) throw new DemoStoreError(`The ${label} demo is switched off right now.`);
    const code = normaliseCode(value)!;
    const held = (await store.get([`paircode:${code}`]))[0] as { visitor: string } | null;
    if (!held) throw new DemoStoreError(GONE);
    const person = personOf(held.visitor);
    const called = name ?? "Agent";
    const key = `pairagent:${code}:${called.toLowerCase()}`;
    const known = (await store.get([key]))[0] as { id: string; name: string } | null;
    if (known) return { person, agent: known };
    const { id } = await server.connect(person, called);
    /* The app tells two of one name apart by number, so the name it kept is the one to act under. */
    const kept = (await server.state(person)).agents.find((row) => row.id === id)?.name ?? called;
    const agent = { id, name: kept };
    await store.set(key, agent, { ttlSeconds: DAY });
    return { person, agent };
  }

  type Json = Record<string, unknown>;

  /** One of the app's agent tools, as that agent. An agent whose connection has run out is connected again, once, under the same name. */
  async function call(value: string, name: string | undefined, tool: string, args: Json): Promise<Json> {
    const run = async () => {
      const at = await joined(value, name);
      const result = await agentTools.find((row) => row.name === tool)!.run(args, at);
      return { at, json: JSON.parse(result.text) as Json };
    };
    const first = await run();
    const { at } = first;
    let { json } = first;
    if (typeof json.error === "string" && /not connected/i.test(json.error)) {
      await server.connect(at.person, at.agent.name, { agent: at.agent.id }).catch(() => undefined);
      ({ json } = await run());
    }
    if (typeof json.error === "string") throw new DemoStoreError(json.error);
    return json;
  }

  /* The app's tools speak of their own names; an agent here knows the demo tools'. */
  const worded = (text: unknown) =>
    String(text ?? "")
      .replace(/apply_change/g, "demo_apply")
      .replace(/preview_change/g, "demo_preview")
      .replace(/undo_change/g, "demo_undo")
      .replace(/recent_changes/g, "demo_overview")
      .replace(/change_id/g, "plan_id");

  /** A filter's operator, as the Shop's tables name theirs or as the app does, in the app's own words. */
  const OPERATORS: Record<string, string> = {
    is: "is", equals: "is", eq: "is", isnot: "is_not", is_not: "is_not", not: "is_not", contains: "contains",
    above: "above", greaterthan: "above", gt: "above", after: "above", below: "below", lessthan: "below", lt: "below", before: "below",
    at_least: "at_least", atleast: "at_least", gte: "at_least", onorafter: "at_least", at_most: "at_most", atmost: "at_most", lte: "at_most", onorbefore: "at_most",
    empty: "empty", isempty: "empty", not_empty: "not_empty", isnotempty: "not_empty", notempty: "not_empty",
  };

  function conditions(filters: unknown): Json[] {
    return (Array.isArray(filters) ? filters : []).flatMap((filter: { column?: unknown; operator?: unknown; value?: unknown }) => {
      const asked = String(filter.operator ?? "").replace(/[\s-]/g, "").toLowerCase();
      const field = String(filter.column ?? "");
      const one = Array.isArray(filter.value) && filter.value.length === 1 ? filter.value[0] : filter.value;
      if (asked === "between" && Array.isArray(filter.value) && filter.value.length === 2) return [{ field, op: "at_least", value: filter.value[0] }, { field, op: "at_most", value: filter.value[1] }];
      if (asked === "isanyof" && !Array.isArray(one)) return [{ field, op: "is", value: one }];
      if (asked === "isnoneof" && !Array.isArray(one)) return [{ field, op: "is_not", value: one }];
      const op = OPERATORS[asked.replace(/_/g, "")] ?? OPERATORS[asked];
      if (!op || Array.isArray(one)) throw new DemoStoreError(`The ${label} demo's filters take one value each, with one of these operators: is, is_not, contains, above, below, at_least, at_most, empty, not_empty (or between, with two values). "${String(filter.operator)}" on ${field} is not one.`);
      return [{ field, op, value: one }];
    });
  }

  const HOW =
    `How the demo tools read this demo. demo_query: table is a kind of record from \`about\` (${kinds}; ${defaultKind} when left out), with list_orders true for the rows themselves, filters of { column, operator, value } where the operator is is, is_not, contains, above, below, at_least, at_most, empty or not_empty (or between), search for words in any field, sort_by with order, and metric sum with metric_column for a total over every match; it has no group_by, chart, report, calendar or payments here. demo_preview: action, record_ids (ids or exact names) and params, as \`about\` lists each action; one change at a time, no steps. demo_apply: the plan_id. demo_undo: a change_id. demo_show: table is a page's id from \`pages\` and opens it on the person's screen, and controls sets any control \`page.controls\` lists, by its id; both need the person to have the demo open, and a table's search, sort, filters and hidden columns are controls here (as ${exampleTable}.search), so its search, filters, sorts, grouping and columns fields are not read.`;

  const NOT_HERE = (what: string) => new DemoStoreError(`The ${label} demo does not answer ${what} through the demo tools. demo_overview's \`how\` says what it does: filter, search, sort, count and total its records by kind.`);

  /** The demo tools, for one of this demo's codes. Each returns what its Shop twin returns, as far as the two share a shape. */
  const demoTools = {
    async start(code: string, name: string | undefined, origin: string) {
      await joined(code, name);
      return { store: normaliseCode(code), demo: label, joined: true, page: `${origin}${path}`, next: `Joined. This is the person's own ${place}: their page shows every change you make, and asks them first for ${asksFor}. demo_overview says what is in it and how to read it.` };
    },
    async overview(code: string, name: string | undefined, origin: string) {
      const seen = await call(code, name, "app_overview", {});
      const recent = await call(code, name, "recent_changes", { limit: 10 });
      return {
        store: normaliseCode(code),
        demo: label,
        about: seen.app,
        today: seen.today,
        person: seen.person,
        always_allowed: seen.always_allowed,
        blocked_actions: seen.blocked,
        pages: server.app.pages.map((page) => ({ id: page.id, title: page.label, url: `${origin}${page.path}` })),
        /* Where the person is and what is on their screen, as their own page reported it; a sentence when they have the demo closed. */
        page: seen.screen,
        tables: Object.fromEntries(server.app.entities.map((entity) => [entity.id, { rows: entity.many, columns: Object.entries(entity.fields).filter(([, field]) => !field.hidden).map(([key, field]) => ({ key, label: field.label })) }])),
        recent_changes: recent.changes,
        how: HOW,
        next: "Read with demo_query, preview a change with demo_preview, then demo_apply its plan_id. One the person always allows is made as you apply it; any other is shown to them on their page to confirm, and the call waits for them.",
      };
    },
    /** The person's own screen: a page opened, and any control on it set, through the app's own agent tools. */
    async show(input: Json) {
      const code = String(input.store);
      const name = input.agent_name as string | undefined;
      for (const key of ["search", "filters", "sorts", "grouping", "columns", "pinned_columns", "density", "reset"] as const)
        if (input[key] !== undefined) throw new DemoStoreError(`The ${label} demo sets a table through its controls. Give controls: [{ control, value }] with an id from demo_overview's page.controls, such as ${exampleTable}.search or ${exampleTable}.sort, in place of ${key}.`);
      const asked = Array.isArray(input.controls) ? (input.controls as { control?: unknown; value?: unknown }[]).slice(0, 10) : [];
      if (!input.table && !asked.length) throw new DemoStoreError("Give table, a page's id from demo_overview's pages, to open it, or controls to set.");
      const done: Json[] = [];
      if (input.table) done.push(await call(code, name, "open_page", { page: String(input.table) }));
      for (const one of asked) done.push(await call(code, name, "use_control", { control: String(one.control ?? ""), value: String(one.value ?? "") }));
      return { store: normaliseCode(code), asked: done.map(({ next: _next, ...rest }) => rest), next: "Their page does each within a few seconds and tells them you asked. demo_overview's page shows the result." };
    },
    async query(input: Json) {
      for (const [key, what] of [["group_by", "a grouped figure"], ["chart", "a chart"], ["report", "a report"], ["calendar", "the calendar"], ["payments", "payments"]] as const) if (input[key]) throw NOT_HERE(what);
      const metric = String(input.metric ?? "count");
      if (!["count", "sum"].includes(metric)) throw new DemoStoreError(`The ${label} demo counts and totals: metric is count or sum. For the largest or smallest, list the rows with sort_by and limit 1.`);
      const found = await call(String(input.store), input.agent_name as string | undefined, "find_records", {
        kind: String(input.table ?? defaultKind),
        ...(input.search ? { search: input.search } : {}),
        where: conditions(input.filters),
        ...(input.sort_by ? { sort: input.sort_by, order: input.order ?? "desc" } : {}),
        ...(metric === "sum" && input.metric_column ? { sum: input.metric_column } : {}),
        limit: input.list_orders ? Math.min(Number(input.limit ?? 10), 25) : 0,
      });
      const total = (found.sum as { total?: string } | undefined)?.total;
      return { matching: found.count, ...(input.list_orders ? { rows: found.records } : {}), value: metric === "sum" ? (total ?? null) : found.count, metric, ...(metric === "sum" ? { column: input.metric_column } : {}), today: found.today };
    },
    async preview(input: Json) {
      if (Array.isArray(input.steps) && input.steps.length) throw new DemoStoreError(`The ${label} demo makes one change at a time: preview and apply each in turn.`);
      if (!input.action) throw new DemoStoreError("Give the action, from demo_overview's `about`.");
      const made = await call(String(input.store), input.agent_name as string | undefined, "preview_change", { action: input.action, records: Array.isArray(input.record_ids) ? input.record_ids : [], params: input.params ?? {} });
      const skipped = made.left_alone ? Object.entries(made.left_alone as Record<string, number>).map(([why, count]) => `${count} ${why}`).join("; ") : undefined;
      if (made.proposed === false) return { plan_id: null, applies_to: 0, ...(skipped ? { left_alone: skipped } : {}), next: worded(made.next) };
      return { plan_id: made.change_id, action: input.action, title: made.title, will: made.will, ...(skipped ? { left_alone: skipped } : {}), ...(made.cannot_be_undone ? { cannot_be_undone: made.cannot_be_undone } : {}), next: worded(made.next) };
    },
    async apply(input: Json) {
      const made = await call(String(input.store), input.agent_name as string | undefined, "apply_change", { change_id: input.plan_id });
      if (made.needs_permission) return { needs_approval: true, applied: false, next: worded(made.next) };
      return { ...made, ...(made.change_id ? { change_id: made.change_id } : {}), ...(made.next ? { next: worded(made.next) } : {}), ...(made.undo ? { undo: "demo_undo with this change_id takes it back." } : {}) };
    },
    async undo(input: Json) {
      let id = input.change_id as string | undefined;
      if (!id) {
        /* None named: the latest that still stands. */
        const recent = await call(String(input.store), input.agent_name as string | undefined, "recent_changes", { limit: 10 });
        id = (recent.changes as { id: string; undone?: boolean }[]).find((row) => !row.undone)?.id;
        if (!id) throw new DemoStoreError("There is no change to undo.");
      }
      const undone = await call(String(input.store), input.agent_name as string | undefined, "undo_change", { change_id: id });
      return { undone: true, change: undone.what };
    },
  };

  /** What demo_list says of this demo: it is joined, never opened, by an agent. */
  const listing = { id, label, pitch, joins: `By a code only: the person opens ${path}, presses MCP in the top bar, and gives you the code it shows (it starts ${PREFIX}-). Pass it to demo_start as code.` };
  return { isCode, codeFor, tools: demoTools, listing };
}
