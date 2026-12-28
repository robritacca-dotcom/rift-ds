/**
 * An app of the framework (rift-ds/app) behind the site's shared demo tools
 * (`demo_*`, lib/demos/mcp.ts), so an agent joins it by a short code the
 * person reads off their page, through the one connector they already have.
 * The joining is the framework's (`createAppPairing`): a code names one
 * person's records, each agent that joins is connected in the app under its
 * own name with permissions of its own, and every call is one of the app's
 * own agent tools. What is here is only the wording between the two: the
 * demo tools' names and shapes on one side, the app's on the other.
 *
 * One bridge for every demo built on the framework. A demo gives its server,
 * its pairing, its name and where its page is, and writes nothing else.
 */

import { AppError, type AppPairing, type AppServer } from "rift-ds/app/server";
import { DemoStoreError, normaliseCode } from "@/lib/demos/store";

type Json = Record<string, unknown>;

export interface AppDemoOptions {
  /** The demo's name, as an agent reads it: "Family". */
  label: string;
  server: AppServer;
  pairing: AppPairing;
  /** Where its page is on the site: "/demo/family". */
  path: string;
  /** Whether it is switched on. */
  on: () => boolean;
  /** What an agent is told once it has joined, after "Joined.": whose records these are and what the person is asked first. */
  joined: string;
  /** More of the demo for its overview, beyond what the app says of itself: what its pages show, the parts on them, its controls, its workflows, its rules. */
  more?: (origin: string, code: string) => Json;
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
    if (!op || Array.isArray(one)) throw new DemoStoreError(`This demo's filters take one value each, with one of these operators: is, is_not, contains, above, below, at_least, at_most, empty, not_empty (or between, with two values). "${String(filter.operator)}" on ${field} is not one.`);
    return [{ field, op, value: one }];
  });
}


/** The demo tools for one app. Each returns what its Shop twin returns, as far as the two share a shape. */
export function appDemoTools({ label, server, pairing, path, on, joined: joinedNote, more }: AppDemoOptions) {
  /* The kinds of record it keeps, the first of them read when none is named. */
  const kinds = server.app.entities.map((entity) => entity.id);
  const demo = `The ${label} demo`;
  /* The framework's refusals are said as the demo tools say theirs. */
  const guarded = async <T>(work: () => Promise<T>): Promise<T> => {
    if (!on()) throw new DemoStoreError(`${demo} is switched off right now.`);
    try {
      return await work();
    } catch (error) {
      if (error instanceof AppError) throw new DemoStoreError(error.message);
      throw error;
    }
  };
  const joined = (code: string, name: string | undefined) => guarded(() => pairing.join(code, name));
  const call = (code: string, name: string | undefined, tool: string, args: Json) => guarded(() => pairing.call(code, name, tool, args));
  const HOW =
  `How the demo tools read this demo. demo_query: table is a kind of record from \`about\` (${kinds.slice(0, 3).join(", ")}${kinds.length > 3 ? " and the rest" : ""}; ${kinds[0]} when left out), with list_orders true for the rows themselves, filters of { column, operator, value } where the operator is is, is_not, contains, above, below, at_least, at_most, empty or not_empty (or between), search for words in any field, sort_by with order, and metric sum with metric_column for a total over every match; it has no group_by, chart, report, calendar or payments here. demo_preview: action, record_ids (ids or exact names) and params, as \`about\` lists each action; one change at a time, no steps. demo_apply: the plan_id. demo_undo: a change_id. demo_show: table is a page's id from \`pages\` and opens it on the person's screen, and controls sets any control \`page.controls\` lists, by its id; both need the person to have the demo open, and a table's search, sort, filters and hidden columns are controls here (as ${kinds[0]}.search), so its search, filters, sorts, grouping and columns fields are not read.`;


  /* Which records a change is for, as the demo tools let an agent say it: by ids (record_ids, or order_ids for orders), by filters and a search, or the ones the person has ticked, read from what their page last reported. */
  const aimOf = async (code: string, name: string | undefined, input: Json): Promise<Json> => {
    const ids = [...(Array.isArray(input.record_ids) ? input.record_ids : []), ...(Array.isArray(input.order_ids) ? input.order_ids : [])].map(String);
    if (ids.length) return { records: ids };
    if ((Array.isArray(input.filters) && input.filters.length) || input.search) return { where: conditions(input.filters), ...(input.search ? { search: String(input.search) } : {}) };
    if (input.selected === true) {
      const seen = await call(code, name, "app_overview", {});
      const ticked = ((seen.screen as { controls?: { id: string; value: string }[] } | undefined)?.controls ?? []).filter((control) => control.id.endsWith(".selection")).flatMap((control) => control.value.split(",").map((id) => id.trim()).filter(Boolean));
      if (!ticked.length) throw new DemoStoreError("The person has nothing ticked on their page, or the page is not open. Name the records by their ids, or by filters.");
      return { records: ticked };
    }
    return { records: [] };
  };

  /* How many records a held change applies to, and each of its steps: read from the change as the app holds it. */
  const appliesTo = async (code: string, name: string | undefined, id: unknown) => {
    const { person } = await joined(code, name);
    const held = await guarded(() => server.look(person, String(id)));
    return { applies_to: held.ids.length, ...(held.steps ? { steps: held.steps.map((step) => ({ action: step.action, title: step.title, applies_to: step.ids?.length ?? 0, will: Object.fromEntries(step.facts.map((fact) => [fact.label, fact.value])) })) } : {}) };
  };

  const NOT_HERE = (what: string) => new DemoStoreError(`${demo} does not answer ${what} through the demo tools. demo_overview's \`how\` says what it does: filter, search, sort, count, total, group and chart its records by kind.`);

  return {
  async start(code: string, name: string | undefined, origin: string) {
    await joined(code, name);
    return { store: normaliseCode(code), demo: label, joined: true, page: `${origin}${path}`, next: `Joined. ${joinedNote} demo_overview says what is in it and how to read it.` };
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
      ...(more?.(origin, normaliseCode(code) ?? code) ?? {}),
      how: HOW,
      next: "Read with demo_query, preview a change with demo_preview, then demo_apply its plan_id. One the person always allows is made as you apply it; any other is shown to them on their page to confirm, and the call waits for them.",
    };
  },
  /** The person's own screen: a page opened, and any control on it set, through the app's own agent tools. */
  async show(input: Json) {
    const code = String(input.store);
    const name = input.agent_name as string | undefined;
    for (const key of ["search", "filters", "sorts", "grouping", "columns", "pinned_columns", "density", "reset"] as const)
      if (input[key] !== undefined) throw new DemoStoreError(`${demo} sets a table through its controls. Give controls: [{ control, value }] with an id from demo_overview's page.controls, such as ${kinds[0]}.search or ${kinds[0]}.sort, in place of ${key}.`);
    const asked = Array.isArray(input.controls) ? (input.controls as { control?: unknown; value?: unknown }[]).slice(0, 10) : [];
    if (!input.table && !asked.length) throw new DemoStoreError("Give table, a page's id from demo_overview's pages, to open it, or controls to set.");
    const done: Json[] = [];
    if (input.table) done.push(await call(code, name, "open_page", { page: String(input.table) }));
    for (const one of asked) done.push(await call(code, name, "use_control", { control: String(one.control ?? ""), value: String(one.value ?? "") }));
    return { store: normaliseCode(code), asked: done.map(({ next: _next, ...rest }) => rest), next: "Their page does each within a few seconds and tells them you asked. demo_overview's page shows the result." };
  },
  async query(input: Json): Promise<{ matching: unknown; metric: string; today: unknown; value?: unknown; column?: unknown; rows?: unknown; group_by?: unknown; groups?: { group: unknown; value: unknown; count: unknown }[]; chart?: unknown; matching_orders?: unknown; orders?: unknown }> {
    for (const [key, what] of [["report", "a report"], ["calendar", "the calendar"], ["payments", "payments"]] as const) if (input[key]) throw NOT_HERE(what);
    /* A chart, planned by the app's own engine from the records: every point worked out there. One measure may be given the way a figure is, in metric and metric_column. */
    if (input.chart) {
      const asked = input.chart as Json;
      const measures = asked.measures ?? [{ metric: input.metric ?? "count", column: input.metric_column ?? null }];
      const drawn = await call(String(input.store), input.agent_name as string | undefined, "draw_chart", { records: String(input.table ?? kinds[0]), group_by: input.group_by ?? null, ...asked, measures, filters: Array.isArray(input.filters) ? input.filters : [], search: input.search ?? null });
      return { matching: (drawn.chart as { rows?: { count?: number } } | undefined)?.rows?.count ?? null, metric: "chart", today: null, chart: drawn.chart };
    }
    const metric = String(input.metric ?? "count");
    if (!["count", "sum"].includes(metric)) throw new DemoStoreError(`${demo} counts and totals: metric is count or sum. For the largest or smallest, list the rows with sort_by and limit 1.`);
    const found = await call(String(input.store), input.agent_name as string | undefined, "find_records", {
      kind: String(input.table ?? kinds[0]),
      ...(input.search ? { search: input.search } : {}),
      where: conditions(input.filters),
      ...(input.sort_by ? { sort: input.sort_by, order: input.order ?? "desc" } : {}),
      ...(metric === "sum" && input.metric_column ? { sum: input.metric_column } : {}),
      ...(input.group_by ? { group_by: String(input.group_by) } : {}),
      limit: input.group_by ? Math.min(Number(input.limit ?? 10), 25) : input.list_orders ? Math.min(Number(input.limit ?? 10), 25) : 0,
    });
    /* One figure a group: its count, or its total where a sum was asked for. */
    if (input.group_by) {
      const groups = ((found.groups as Json[] | undefined) ?? []).map((group) => ({ group: group[String(input.group_by)], value: metric === "sum" ? ((group.sum as { total?: string } | undefined)?.total ?? null) : group.count, count: group.count }));
      return { matching: found.count, group_by: input.group_by, metric, ...(metric === "sum" ? { column: input.metric_column } : {}), groups, today: found.today };
    }
    const total = (found.sum as { total?: string } | undefined)?.total;
    /* The orders keep the keys an agent has always read them by. */
    const asOrders = String(input.table ?? kinds[0]) === "orders" ? { matching_orders: found.count, ...(input.list_orders ? { orders: (found.records as Json[] | undefined)?.map((row) => ({ orderId: row.id, ...row })) } : {}) } : {};
    return { matching: found.count, ...asOrders, ...(input.list_orders ? { rows: found.records } : {}), value: metric === "sum" ? (total ?? null) : found.count, metric, ...(metric === "sum" ? { column: input.metric_column } : {}), today: found.today };
  },
  async preview(input: Json) {
    /* Several changes in order, held as one: each worked out over the records as the ones before it leave them. */
    if (Array.isArray(input.steps) && input.steps.length) {
      const steps = await Promise.all((input.steps as Json[]).map(async (step) => {
        const aim = await aimOf(String(input.store), input.agent_name as string | undefined, step);
        /* A step names its records; one aimed by a filter is found first, since several changes are held by the records each acts on. */
        const records = aim.records ?? ((await call(String(input.store), input.agent_name as string | undefined, "find_records", { kind: server.app.action(String(step.action))?.entity ?? kinds[0], ...aim, limit: 25 })).records as { id: string }[] | undefined)?.map((row) => row.id) ?? [];
        return { action: step.action, records, params: step.params ?? {} };
      }));
      if (steps.length < 2) throw new DemoStoreError("Give two or more steps, or one change as action with record_ids.");
      const several = await call(String(input.store), input.agent_name as string | undefined, "preview_changes", { changes: steps });
      if (several.proposed === false) return { plan_id: null, applies_to: 0, next: worded(several.next) };
      return { plan_id: several.change_id, title: several.title, ...(await appliesTo(String(input.store), input.agent_name as string | undefined, several.change_id)), ...(several.cannot_be_undone ? { cannot_be_undone: several.cannot_be_undone } : {}), next: worded(several.next) };
    }
    if (!input.action) throw new DemoStoreError("Give the action, from demo_overview's `about`.");
    const made = await call(String(input.store), input.agent_name as string | undefined, "preview_change", { action: input.action, ...(await aimOf(String(input.store), input.agent_name as string | undefined, input)), params: input.params ?? {} });
    const skipped = made.left_alone ? Object.entries(made.left_alone as Record<string, number>).map(([why, count]) => `${count} ${why}`).join("; ") : undefined;
    if (made.proposed === false) return { plan_id: null, applies_to: 0, ...(skipped ? { left_alone: skipped } : {}), next: worded(made.next) };
    return { plan_id: made.change_id, action: input.action, title: made.title, ...(await appliesTo(String(input.store), input.agent_name as string | undefined, made.change_id)), will: made.will, ...(skipped ? { left_alone: skipped } : {}), ...(made.cannot_be_undone ? { cannot_be_undone: made.cannot_be_undone } : {}), next: worded(made.next) };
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
}
