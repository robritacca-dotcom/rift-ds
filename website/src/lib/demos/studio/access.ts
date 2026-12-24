/**
 * Fernwork Studio's records as someone may see them: the one place a blocked
 * feature's data is taken out, so every page, table, total, search, answer and
 * export reads a ledger that never held it. A list that can be left out is
 * empty; a client or a project, which other records point to, keeps its id and
 * loses everything that names it. Planning a change reads the whole ledger
 * (lib/demos/studio/records.ts), behind the action's own `needs`. Client-safe.
 */

import { STUDIO_SERVICES, type StudioLedger, type StudioLine } from "@/data/studio-ledger";
import { demoById } from "@/data/demos";
import { accessOf, actorSettings, type AccessSettings } from "@/lib/demos/access";
import { accessRefusal, allows, blockedBy, canRead, canSee, type Actor, type AppAccess } from "@/lib/demos/engine/permissions";
import { STUDIO_ACTIONS, STUDIO_ACTION_IDS, isStudioAction, type StudioActionId } from "./actions";
import { STUDIO_TABLES, activityIn, setActivity, type StudioTable, type StudioTableId } from "./tables";
import type { DataTableRow } from "rift-ds/components/DataTable/DataTable";

const FEATURES = ["clients", "projects", "time", "estimates", "invoices", "payments", "expenses"] as const;
const keyOf = (access: AppAccess) => FEATURES.map((feature) => (canRead(access, feature) ? "1" : "0")).join("");

/** Why someone may not use an action, in words to pass on: their access, or, for whoever acts for the person, a block on it or on an action whose work it does. Null when they may. The one check the page, Rift AI and an agent all go through. `despiteBlock` plans a change of Rift AI's all the same, for the card that says it is blocked; it never makes one, and never lifts their access. */
export function actionRefusal(settings: AccessSettings | undefined, who: "person" | Actor, action: StudioActionId, despiteBlock = false): string | null {
  const refusal = accessRefusal(accessOf("studio", settings, who), STUDIO_ACTIONS[action].needs, demoById("studio")!.features);
  const by = refusal || who === "person" || despiteBlock ? null : (blockedBy(actorSettings(settings, who), STUDIO_ACTIONS[action]) as StudioActionId | null);
  if (!by) return refusal;
  return `${STUDIO_ACTIONS[action].label} is blocked on the Permissions page${by === action ? "" : `, because it includes ${STUDIO_ACTIONS[by].label}, which is blocked`}. Only the person can allow it there.`;
}

/** The actions someone may use, in the catalogue's order. */
export const usableActions = (settings: AccessSettings | undefined, who: "person" | Actor) =>
  STUDIO_ACTION_IDS.filter((id) => allows(accessOf("studio", settings, who), STUDIO_ACTIONS[id].needs) && (who === "person" || !blockedBy(actorSettings(settings, who), STUDIO_ACTIONS[id])));

const views = new WeakMap<StudioLedger, Map<string, StudioLedger>>();

/** The ledger with every blocked feature taken out. */
export function ledgerFor(ledger: StudioLedger, access: AppAccess): StudioLedger {
  const key = keyOf(access);
  if (!key.includes("0")) return ledger;
  let made = views.get(ledger);
  if (!made) views.set(ledger, (made = new Map()));
  const cached = made.get(key);
  if (cached) return cached;
  const sees = (feature: (typeof FEATURES)[number]) => canRead(access, feature);
  /* A line's description is written from its project's name. */
  const lines = (rows: StudioLine[]) => (sees("projects") ? rows : rows.map((line) => ({ ...line, description: STUDIO_SERVICES.find((service) => service.id === line.service)?.name ?? "Work" })));
  const view: StudioLedger = {
    ...ledger,
    clients: sees("clients") ? ledger.clients : ledger.clients.map((client) => ({ ...client, name: "Client hidden", contact: "", email: "", city: "" })),
    projects: sees("projects") ? ledger.projects : ledger.projects.map((project) => ({ ...project, name: "Project hidden" })),
    time: sees("time") ? ledger.time : [],
    estimates: sees("estimates") ? ledger.estimates.map((estimate) => ({ ...estimate, lines: lines(estimate.lines) })) : [],
    invoices: sees("invoices") ? ledger.invoices.map((invoice) => ({ ...invoice, lines: lines(invoice.lines), ...(sees("estimates") ? {} : { estimate: undefined }) })) : [],
    payments: sees("payments") ? ledger.payments : [],
    expenses: sees("expenses") ? ledger.expenses : [],
  };
  /* A change to a feature they cannot read leaves no line for them. */
  setActivity(view, () => activityIn(ledger).filter((row) => isStudioAction(row.action) && canSee(access, STUDIO_ACTIONS[row.action].needs)));
  made.set(key, view);
  return view;
}

/** The feature a table belongs to; null for the activity log, whose rows are held one by one. */
export const featureOfTable = (id: StudioTableId): string | null => (id === "timesheet" ? "time" : id === "activity" ? null : id);

export const canReadTable = (id: StudioTableId, access: AppAccess) => canRead(access, featureOfTable(id));

const specs = new Map<string, StudioTable>();

/** A table as someone may see it: a column worked out from a blocked feature is gone, and so are its values. */
export function studioTableFor(id: StudioTableId, access: AppAccess): StudioTable {
  const spec: StudioTable = STUDIO_TABLES[id];
  const hidden = Object.entries(spec.columnFeatures ?? {}).flatMap(([column, feature]) => (canRead(access, feature ?? null) ? [] : [column]));
  if (!hidden.length) return spec;
  const key = `${id}:${hidden.join(",")}`;
  let made = specs.get(key);
  if (!made) {
    const strip = (row: DataTableRow): DataTableRow => ({ ...row, values: Object.fromEntries(Object.entries(row.values).filter(([column]) => !hidden.includes(column))) });
    const columns = spec.columns.filter((column) => !hidden.includes(column.key));
    made = { ...spec, columns, rows: (ledger) => spec.rows(ledger).map(strip), sort: hidden.includes(spec.sort.key) ? { key: spec.rowKey, direction: "asc" } : spec.sort };
    specs.set(key, made);
  }
  return made;
}
