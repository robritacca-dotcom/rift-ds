/**
 * The Shop declared as an app of the framework (rift-ds/app): its orders and
 * its products, customers, storefronts, accounts, saved reports and calendar
 * plans as records, and everything that can be done to them as actions, with
 * what each writes. From this the framework gives the Shop's assistant and a
 * connected agent their tools, their cards, the one permission an action,
 * the log and the undo, as it does for the Family demo.
 *
 * Nothing here says a rule twice. An action's words, its params, why it
 * leaves a record alone and what it writes are the Shop's own rows
 * (lib/order-actions.ts, lib/demos/rift-record-actions.ts), which the page
 * still runs through its own engine until it moves over (plans/master-plan.md,
 * stage 7). This module hands those same rows to the framework, so the two
 * cannot disagree about what "cancel" does.
 *
 * The records are the Shop's seed, apart from the engine (./server.ts lays a
 * visitor's changes over it): its 20,000 orders, and every catalogue record
 * including the ones that wait to be added, since until stage 7 adding one
 * is switching it on (`listed`).
 */

import { defineApp, defineEntity, defineFeature, type ActionRecord, type EntityField } from "rift-ds/app";
import type { ParamKind, ParamSpec, ParamValues } from "rift-ds/app";
import { ledgerRows } from "@/data/order-ledger";
import { allDemoPages, demoById } from "@/data/demos";
import { RIFT_ACTIONS, type RiftActionId } from "@/lib/order-actions";
import { CATALOGUE_FIELDS, CATALOGUE_KINDS, PLAN_SUBJECT, catalogueIds, kindOfId, planSubject, seededRecord, slugOf, type CatalogueKind, type RiftEntity } from "../rift-catalogue";
import { FEATURE_OF, KIND_WORDS } from "../rift-record-actions";

type Values = Record<string, unknown>;
/* A kind of record as `defineEntity` hands it back, with `.action` to declare what is done to it. */
type Kind = ReturnType<typeof defineEntity<Values>>;

/** The Shop's registry id. */
export const SHOP = "rift";

const USD = { format: "money", currency: "USD" } as const;

/* How each field reads on a card: the form's own label, as money where it is an amount. `listed` is how a record is switched on and off until stage 7, never something a person reads. */
const fieldsOf = (spec: ParamSpec): Record<string, EntityField> => ({
  ...Object.fromEntries(Object.entries(spec).map(([name, kind]) => [name, { label: kind.label, ...(kind.kind === "amount" ? USD : {}) }])),
  listed: { label: "Listed", hidden: true },
});

/* The Shop's pages, as its registry row lists them: where each kind of record is listed, and where Activity is. */
const PAGES = allDemoPages(demoById(SHOP)!);
const pageOf = (id: string) => PAGES.find((page) => page.id === id);
/* The page a kind is listed on, which a change to several of them leads to. Plans are on the calendar. */
const listOf = (kind: RiftEntity) => {
  const page = pageOf(kind === "plans" ? "calendar" : kind);
  /* Each kind's table goes by the kind's own id (lib/demos/tables.ts), so a chart of the kind leads to the rows it counts. The calendar has no table. */
  return page ? { list: { path: page.path, title: page.title, ...(kind === "plans" ? {} : { table: kind }) } } : {};
};

const orders = defineEntity<Values>("orders", {
  one: "order",
  many: "orders",
  ...listOf("orders"),
  name: (_values, id) => id,
  fields: { status: "Status", payment: "Payment", shippedOn: { label: "Shipped on", format: "date" }, refund: { label: "Refunded", ...USD } },
});

const catalogue = Object.fromEntries(
  CATALOGUE_KINDS.map((kind) => [kind, defineEntity<Values>(kind, { ...KIND_WORDS[kind], ...listOf(kind), name: (values, id) => String(values.name ?? id), fields: fieldsOf(CATALOGUE_FIELDS[kind]) })])
) as Record<CatalogueKind, Kind>;

const ENTITIES: Readonly<Record<RiftEntity, Kind>> = { orders, ...catalogue };

/* What a plan is about is a customer or a product: two kinds, where a record param names one. It is taken as their name or id and held to the records there are, and what is written is always the id. */
const aboutId = (said: unknown): string | undefined => {
  const text = typeof said === "string" ? said.trim() : "";
  if (!text) return undefined;
  if (planSubject(text)) return text;
  const slug = slugOf(text);
  return planSubject(slug) ? slug : undefined;
};
const ABOUT: ParamKind = { kind: "text", label: "About", description: `The customer a follow-up is with, or the product a promotion or a restock is of, by its exact name or id (${PLAN_SUBJECT}). Leave it out for a plan that is about neither.`, singleLine: true, optional: true, check: (text) => (aboutId(text) ? null : "must be one of the business's customers or products, by its exact name") };

/* What an action takes, as the framework holds it: the row's own params, with the two the rows settle per request said here once. A new product or customer must have a name, and a plan's subject is taken by name. */
function paramsOf(id: RiftActionId): ParamSpec {
  const spec = { ...((RIFT_ACTIONS[id].params ?? {}) as ParamSpec) };
  if ((id === "add-product" || id === "add-customer") && spec.name) spec.name = { ...spec.name, optional: false };
  if ((id === "add-plan" || id === "edit-plan") && spec.about) spec.about = ABOUT;
  return spec;
}
const paramsAs = (id: RiftActionId, params: ParamValues): ParamValues => ((id === "add-plan" || id === "edit-plan") && params.about ? { ...params, about: aboutId(params.about) } : params);

/* Only the fields a row really moves: an edit that restates what a record already says changes nothing. */
const moved = (values: Values, edit: Values): Values => Object.fromEntries(Object.entries(edit).filter(([field, value]) => JSON.stringify(values[field] ?? null) !== JSON.stringify(value ?? null)));

const actionsOf = (kind: RiftEntity) =>
  (Object.keys(RIFT_ACTIONS) as RiftActionId[])
    .filter((id) => RIFT_ACTIONS[id].entity === kind)
    .map((id) => {
      const row = RIFT_ACTIONS[id];
      return ENTITIES[kind].action({
        id,
        label: row.label,
        description: row.description.slice(0, 512),
        done: row.done,
        icon: row.icon,
        destructive: row.risk === "destructive",
        impact: row.impact,
        ...(row.effect ? { effect: row.effect } : {}),
        /* What its card asks to be allowed, from the words its yes would say: "Yes, refund ORD-1019956" asks "Allow Rift AI to refund ORD-1019956?". */
        wording: { ask: (name: string) => row.confirm(name).replace(/^Yes, /, "") },
        ...(row.uses ? { uses: row.uses } : {}),
        /* An edit that sets a price is a price change too: the row says which other actions its values make it. */
        ...(row.also ? { usesWhen: (params: ParamValues) => row.also!(params) } : {}),
        params: paramsOf(id),
        /* A record's fields stand alone here (a status, a price, a payout account), so a later change to one never stops another being put back. */
        undo: typeof row.undo === "object" ? row.undo : "fields",
        skip: (values: Values) => row.skip?.(values) ?? null,
        apply: (values: Values, params: ParamValues) => moved(values, row.apply(values, paramsAs(id, params)) as Values),
      });
    });

const about = new Map(demoById(SHOP)!.features.map((feature) => [feature.id, feature]));
const FEATURE_ORDER = demoById(SHOP)!.features.map((one) => one.id);
const feature = (id: string, kinds: readonly RiftEntity[]) =>
  defineFeature({ id, label: about.get(id)?.label ?? id, ...(about.get(id)?.about ? { about: about.get(id)!.about } : {}), records: kinds.map((kind) => ENTITIES[kind]), actions: kinds.flatMap(actionsOf) });

/** The Shop, as the framework reads it. */
export const shopApp = defineApp({
  name: demoById(SHOP)!.label,
  assistant: "Rift AI",
  ...(pageOf("permissions") ? { permissionsPath: pageOf("permissions")!.path } : {}),
  ...(pageOf("activity") ? { activityPath: pageOf("activity")!.path } : {}),
  /* In the order the Shop's own list of features has them, which its Permissions page follows. */
  features: [feature("orders", ["orders"]), ...CATALOGUE_KINDS.map((kind) => feature(FEATURE_OF[kind], [kind]))].sort((a, b) => FEATURE_ORDER.indexOf(a.id) - FEATURE_ORDER.indexOf(b.id)),
  /* Every page a person can reach, so the assistant can take them to any of them. */
  pages: PAGES.map((page) => ({ id: page.id, label: page.title, path: page.path, about: page.description, icon: page.icon })),
});

/** Where each kind of record starts: the Shop's own seed, made when the kind is first read. */
export function shopSeed(entity: string): readonly ActionRecord[] | undefined {
  if (entity === "orders") return ledgerRows() as unknown as ActionRecord[];
  if ((CATALOGUE_KINDS as readonly string[]).includes(entity)) return catalogueIds(entity as CatalogueKind).map((id) => ({ id, values: seededRecord(id)! }));
  return undefined;
}

/** The kind of record an id names: an order's, or one of the catalogue's. */
export const shopKindOf = (id: string): RiftEntity | undefined => (id.startsWith("ORD-") ? "orders" : kindOfId(id));
