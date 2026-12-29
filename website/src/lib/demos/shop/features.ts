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
import { LEDGER_CHART, ledgerRows } from "@/data/order-ledger";
import { allDemoPages, demoById } from "@/data/demos";
import { RIFT_ACTIONS, type RiftActionId } from "@/lib/order-actions";
import { accountRows, customerRows, productRows, storefrontRows } from "../rollups";
import { layEdits } from "../rift-catalogue";
import { CATALOGUE_FIELDS, CATALOGUE_KINDS, OWN, PLACES, PLAN_SUBJECT, catalogueIds, isMade, isOwnKind, kindOfId, ownToAdd, placeProblem, planSubject, seededRecord, slugOf, type CatalogueKind, type FlatEdits, type RiftEntity } from "../rift-catalogue";
import { FEATURE_OF, KIND_WORDS, addActionOf, paramsNow, type RecordActionId } from "../rift-record-actions";
import { NO_PLAN_ROOM } from "../rift-plans";
import { RIFT_RECORD_PAGES, riftRecordPath, type RiftRecordPage } from "../rift-records";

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

/* A record's own page, for the kinds that have one, so the assistant and an agent can open it and a card leads to it. */
const pageFor = (kind: RiftEntity) => ((RIFT_RECORD_PAGES as readonly string[]).includes(kind) ? { page: (id: string) => riftRecordPath(kind as RiftRecordPage, id) } : {});

const DAY_FIELD = { format: "date" } as const;
const orders = defineEntity<Values>("orders", {
  one: "order",
  many: "orders",
  ...listOf("orders"),
  ...pageFor("orders"),
  name: (_values, id) => id,
  /* The page's own rules for a chart of the orders: its money leaves out cancelled ones, as every figure on the page does. */
  charts: LEDGER_CHART,
  /* What an order says, as the Orders table reads it: every one of these can be filtered, sorted, grouped and totalled by. */
  fields: {
    placedOn: { label: "Placed on", ...DAY_FIELD },
    customer: "Customer",
    segment: "Segment",
    product: "Product",
    category: "Category",
    storefront: "Storefront",
    status: "Status",
    payment: "Payment",
    netRevenue: { label: "Net revenue", ...USD },
    marginPct: { label: "Margin %", format: "number" },
    region: "Region",
    country: "Country",
    carrier: "Carrier",
    accountOwner: "Account owner",
    salesRep: "Sales rep",
    promisedOn: { label: "Promised on", ...DAY_FIELD },
    shippedOn: { label: "Shipped on", ...DAY_FIELD },
    deliveredOn: { label: "Delivered on", ...DAY_FIELD },
    daysLate: { label: "Days late", format: "number" },
    refund: { label: "Refunded", ...USD },
  },
});

/*
 * What each kind's page works out from the orders, for the last twelve months and with cancelled orders left out: the
 * same rows its table draws (lib/demos/rollups.ts), laid on the record as fields nobody keeps, so the figure a page
 * shows is the one Rift AI and an agent read. Each is told what it is in its label.
 */
const NUMBER = { format: "number" } as const;
const WORKED: Partial<Record<CatalogueKind, { rows: (ledger: readonly { id: string; values: Values }[]) => readonly { id: string; values: Values }[]; fields: Record<string, EntityField> }>> = {
  customers: { rows: customerRows as never, fields: { orders: { label: "Orders, last 12 months", ...NUMBER }, netRevenue: { label: "Net revenue, last 12 months", ...USD }, marginPct: { label: "Margin %", ...NUMBER }, overdue: { label: "Overdue", ...USD }, nps: { label: "NPS", ...NUMBER }, lastOrder: { label: "Last order", ...DAY_FIELD } } },
  products: { rows: productRows as never, fields: { orders: { label: "Orders, last 12 months", ...NUMBER }, units: { label: "Units sold, last 12 months", ...NUMBER }, netRevenue: { label: "Net revenue, last 12 months", ...USD }, marginPct: { label: "Margin %", ...NUMBER }, discountPct: { label: "Discount %", ...NUMBER }, returnPct: { label: "Return %", ...NUMBER } } },
  storefronts: { rows: storefrontRows as never, fields: { orders: { label: "Orders, last 12 months", ...NUMBER }, netRevenue: { label: "Net revenue, last 12 months", ...USD }, averageOrder: { label: "Average order", ...USD }, fees: { label: "Fees, last 12 months", ...USD }, products: { label: "Products sold there", ...NUMBER } } },
  accounts: { rows: accountRows as never, fields: { balance: { label: "Balance", ...USD }, onTheWay: { label: "On the way", ...USD }, spent: { label: "Spent this month", ...USD }, used: { label: "Budget used %", ...NUMBER } } },
};
const LEDGERS = new WeakMap<readonly ActionRecord[], { ledger: { id: string; values: Values }[]; tables: Map<string, Map<string, Values>> }>();
const workedOut = (kind: CatalogueKind) => {
  const worked = WORKED[kind];
  if (!worked) return {};
  const fields = Object.keys(worked.fields);
  return {
    derive: {
      fields,
      from: async (records: readonly ActionRecord<Values>[], all: (kind: string) => Promise<readonly ActionRecord[]>) => {
        /* The orders as every catalogue record now reads them, then the kind's own table of them, by name. */
        const orders = await all("orders");
        /* Laid once for the same read of the orders, whichever kinds ask: the ledger, then each kind's table of it. */
        let made = LEDGERS.get(orders);
        if (!made) {
          const held = (await Promise.all(CATALOGUE_KINDS.map((each) => all(each)))).flat();
          made = { ledger: layEdits([...orders] as { id: string; values: Values }[], Object.fromEntries(held.map((record) => [record.id, record.values as Values]))), tables: new Map() };
          LEDGERS.set(orders, made);
        }
        const byName = made.tables.get(kind) ?? made.tables.set(kind, new Map(worked.rows(made.ledger).map((row) => [String(row.id), row.values]))).get(kind)!;
        return Object.fromEntries(records.flatMap((record) => {
          const row = byName.get(String(record.values.name));
          return row ? [[record.id, Object.fromEntries(fields.map((field) => [field, row[field] ?? null]))]] : [];
        }));
      },
    },
  };
};

/* A catalogue record is there once it is listed: a service not connected yet, and a place kept for a product, a customer, a report or a plan nobody has made, wait unseen until an action brings them in. The business's direct sales are always there. */
const listedNow = (values: Values) => Boolean(values.listed) || Boolean(values.direct);
const catalogue = Object.fromEntries(
  CATALOGUE_KINDS.map((kind) => [kind, defineEntity<Values>(kind, { ...KIND_WORDS[kind], ...listOf(kind), ...pageFor(kind), ...workedOut(kind), exists: listedNow, name: (values, id) => String(values.name ?? id), fields: { ...fieldsOf(CATALOGUE_FIELDS[kind]), ...Object.fromEntries(Object.entries(WORKED[kind]?.fields ?? {}).map(([name, field]) => [name, { ...field, derived: true }])) } })])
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
/* A record of either kind, by its name or id as the framework finds any record: one added a step earlier in the same ask is found too. */
const ABOUT: ParamKind = { kind: "record", label: "About", description: `The customer a follow-up is with, or the product a promotion or a restock is of, by its name or id (${PLAN_SUBJECT}). Leave it out for a plan that is about neither.`, entity: "customers", also: ["products"], optional: true };

const OWN_WORDS = ["name", "contact", "email", "phone"] as const;
/* What an action takes, as the framework holds it: the row's own params, with the two the rows settle per request said here once. A new product or customer must have a name, and a plan's subject is taken by name. */
function paramsOf(id: RiftActionId): ParamSpec {
  const spec = { ...((RIFT_ACTIONS[id].params ?? {}) as ParamSpec) };
  if ((id === "add-product" || id === "add-customer") && spec.name) spec.name = { ...spec.name, optional: false };
  if ((id === "add-plan" || id === "edit-plan") && spec.about) spec.about = ABOUT;
  /* A name, a contact, an email and a phone are the person's own words: the assistant may pass one only when their messages hold it (spec.md, A4). A description is the one thing it may write when asked. */
  if (isOwnKind(RIFT_ACTIONS[id].entity)) for (const name of OWN_WORDS) if (spec[name]?.kind === "text") spec[name] = { ...spec[name], said: true };
  /* A form asks for what its action's own questions name: the rest a person may give, and is never prompted for. */
  const asks = (RIFT_ACTIONS[id] as { asks?: readonly { param?: string; optional?: boolean; usual?: string }[] }).asks ?? [];
  const named = asks.flatMap(({ param }) => (param ? [param] : []));
  if (id.startsWith("add-") && asks.length) for (const name of Object.keys(spec)) if (!named.includes(name)) spec[name] = { ...spec[name], ask: false };
  /* What an edit offers to change is its own short list: the rest can still be changed when it is named. */
  const changes = (asks as readonly { ask?: string; options?: readonly string[] }[]).find((asked) => asked.ask === "What should change?")?.options;
  if (changes?.length) for (const name of Object.keys(spec)) if (!changes.includes(spec[name].label)) spec[name] = { ...spec[name], ask: false };
  /* What a question suggests is its form's usual answer, and what a new record cannot do without is asked for, never made up. */
  for (const { param, optional, usual } of asks) {
    if (!param || !spec[param]) continue;
    if (usual) spec[param] = { ...spec[param], usual };
    /* A plan of the person's own kind is about nobody, so what it is about stays the row's rule. */
    if (!optional && param !== "about" && id.startsWith("add-") && id !== "add-storefront" && id !== "add-account") spec[param] = { ...spec[param], optional: false };
  }
  return spec;
}
const paramsAs = (id: RiftActionId, params: ParamValues): ParamValues => ((id === "add-plan" || id === "edit-plan") && params.about ? { ...params, about: aboutId(params.about) } : params);

/* Only the fields a row really moves: an edit that restates what a record already says changes nothing. */
const moved = (values: Values, edit: Values): Values => Object.fromEntries(Object.entries(edit).filter(([field, value]) => JSON.stringify(values[field] ?? null) !== JSON.stringify(value ?? null)));

/* Every catalogue record as the Shop's own rules read them: what each says now, by its id. The rules (a name not taken, a place the business has, a plan's subject) are the page's own, so the page, Rift AI and an agent are held to the same ones. */
const editsFrom = (all: (kind: string) => readonly ActionRecord[]): FlatEdits => Object.fromEntries(CATALOGUE_KINDS.flatMap((kind) => all(kind).map((record) => [record.id, record.values as Values])));

/* The place a new record takes when none is named: a product or a customer by the name it is given (the one it had before, when it was deleted), a report or a plan the first one free. None when the demo holds as many as it can. */
const placeFor = (kind: CatalogueKind) => (own: readonly ActionRecord[], params: ParamValues): readonly string[] => {
  if (isOwnKind(kind)) {
    const add = ownToAdd(kind, params, Object.fromEntries(own.map((record) => [record.id, record.values as Values])));
    return "id" in add ? [add.id] : [];
  }
  if (!isMade(kind)) return [];
  const free = own.find((record) => PLACES[kind].ids.includes(record.id) && !(record.values as Values).listed);
  return free ? [free.id] : [];
};
const FULL: Readonly<Record<string, string>> = { products: OWN.products.full, customers: OWN.customers.full, plans: NO_PLAN_ROOM, reports: "The demo holds as many saved reports as it can. Delete one first." };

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
        /* What a row calls destructive (records removed, an order cancelled or refunded) the framework holds as such: asked of several at once, it always waits on the person. */
        ...((row as { risk?: string }).risk === "destructive" ? { destructive: true } : {}),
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
        /* Adding a product, a customer, a report or a plan names no record: it takes a place of its own, found here. */
        ...(kind !== "orders" && id === addActionOf(kind) && (isOwnKind(kind) || isMade(kind)) ? { find: placeFor(kind), brings: true } : {}),
        /* Connecting a storefront or an account brings in one of the services that wait unseen: asked as a new record is, which one and what its form asks. */
        ...(id === "add-storefront" || id === "add-account" ? { brings: true } : {}),
        /* The Shop's own rules over a change, as the page holds them: read over every catalogue record as it stands. */
        ...(kind !== "orders"
          ? {
              reads: CATALOGUE_KINDS.filter((each) => each !== kind),
              /* A storefront to sell on is one the business has, and an account sales go into is one that is connected: the choices on offer follow the records as they stand, by the page's own rule. */
              offers: ({ all, records }: { all: (kind: string) => readonly ActionRecord[]; records?: readonly ActionRecord[] }) => {
                const there = new Set(CATALOGUE_KINDS.flatMap((each) => all(each).map((record) => record.id)));
                const now = paramsNow(id as RecordActionId, (one) => there.has(one), undefined, editsFrom(all));
                /* For one product, the storefronts it is not on yet to sell on, and the ones it is on to come off. */
                const on = records?.length === 1 && Array.isArray((records[0].values as Values).storefronts) ? ((records[0].values as Values).storefronts as string[]) : null;
                const fits = (name: string, value: string) => name !== "storefront" || !on || (id === "sell-on" ? !on.includes(value) : id === "stop-selling-on" ? on.includes(value) : true);
                return Object.fromEntries(["into", "storefront", "storefronts"].flatMap((name) => { const kind = now[name]; return kind?.kind === "choice" ? [[name, kind.options.map((option) => option.value).filter((value) => fits(name, value))]] : []; }));
              },
              check: ({ records, params, all }: { records: readonly ActionRecord[]; params: ParamValues; all: (kind: string) => readonly ActionRecord[] }) => {
                if (id === addActionOf(kind) && (isOwnKind(kind) || isMade(kind)) && !records.length) {
                  /* One of that name is there already: said so, never as a list that is full. */
                  const same = isOwnKind(kind) && typeof params.name === "string" && all(kind).find((record) => slugOf(String((record.values as Values).name ?? "")) === slugOf(params.name as string));
                  return same ? `A ${KIND_WORDS[kind].one} called ${String((same.values as Values).name)} is already there.` : FULL[kind];
                }
                /* The name the app gives one nobody has named is not a name a person gives. */
                if (kind === "reports" && typeof params.name === "string" && slugOf(params.name) === "new-report") return 'Name cannot be "New report", which the app uses itself.';
                const everything = (each: string) => (each === kind ? [...all(each), ...records.filter((record) => !all(each).some((other) => other.id === record.id))] : all(each));
                /* Only what the change would move: a value a record already holds, carried into its form, is not something asked for. */
                const asked = Object.fromEntries(Object.entries(paramsAs(id, params)).filter(([name, value]) => !records.length || records.some((record) => JSON.stringify((record.values as Values)[name] ?? null) !== JSON.stringify(value ?? null))));
                return placeProblem(id, asked, editsFrom(everything), records.map((record) => record.id));
              },
            }
          : {}),
        /* One brought back under its own name comes back as it was, so the name is not said again to the row, which starts any other clean. */
        apply: (values: Values, params: ParamValues, record?: { id: string; all?: (kind: string) => readonly ActionRecord[] }) => {
          /* A plan is named from who or what it is about as they are called now: a customer added a step earlier, by that name. */
          if (kind === "plans" && record?.all) return moved(values, row.apply({ ...values, called: Object.fromEntries([...record.all("customers"), ...record.all("products")].map((one) => [one.id, String((one.values as Values).name ?? one.id)])) }, paramsAs(id, params)) as Values);
          const back = kind !== "orders" && id === addActionOf(kind) && typeof params.name === "string" && slugOf(String(values.name ?? "")) === slugOf(params.name);
          const rest = Object.fromEntries(Object.entries(params).filter(([name]) => name !== "name"));
          return moved(values, row.apply(values, paramsAs(id, back ? rest : params)) as Values);
        },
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
