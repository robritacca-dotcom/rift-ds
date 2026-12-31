/**
 * An app, declared once as the features a builder is making. This is the whole
 * of the wiring: name a feature, its records and what can be done to them, and
 * the rest follows from it with nothing else to register.
 *
 *   features/invoicing.ts
 *     const invoices = defineEntity<Invoice>('invoices', {
 *       one: 'invoice', many: 'invoices', name: (invoice) => invoice.number,
 *       fields: { status: 'Status', balance: { label: 'Owed', format: 'money', currency: 'CAD' } },
 *     });
 *     export const invoicing = defineFeature({
 *       id: 'invoicing', label: 'Invoicing', icon: 'receipt', path: '/invoices',
 *       records: [invoices],
 *       actions: [
 *         invoices.action({
 *           id: 'void-invoice', label: 'Void invoice', done: 'voided', icon: 'block',
 *           description: 'Cancels invoices so nothing is owed on them.',
 *           skip: (invoice) => (invoice.status === 'paid' ? 'already paid' : null),
 *           apply: () => ({ status: 'void', balance: '0.00' }),
 *         }),
 *       ],
 *     });
 *
 *   app.ts
 *     export const app = defineApp({ name: 'Acme', features: [invoicing, expenses, time] });
 *
 * What follows from that:
 *   permissions   a row for each action, starting where its `impact` puts it, under its feature
 *   the chat      can find each record, propose each action, open each page and record,
 *                 and set each control on screen
 *   MCP           the same, for an outside agent, on the person's own screen
 *   the cards     from → to, asking to be allowed on Ask first, then the record with Undo
 *   activity      a line for every change and every undo, whoever made it
 *
 * A malformed app throws as it is defined, naming what is wrong and where, so a
 * mistake is found when the app starts and not in a conversation.
 *
 * `planChange` is the one dry run: who a change applies to, who it leaves alone
 * and why, and exactly what it would write. It writes nothing. No dependencies,
 * so a page and its server share all of this.
 */

import { compareDecimal, formatMoney, sumDecimal } from '../format';
import type { ChartRules } from './chart';
import { isDevelopment, warnOnce } from '../behaviors/devWarning';
import type { ActionImpact } from '../chat/permissions';
import { checkParamSpec, isCleared, missingParams, validateParams, type ParamKind, type ParamSpec, type ParamsOf, type ParamValues } from './params';

/** A record's fields. */
export type RecordValues = Record<string, unknown>;

/** A record and its id. */
export interface ActionRecord<Values = RecordValues> {
  id: string;
  values: Values;
  /** What a person calls it, as the entity's `name` works it out. A page's records carry it, so a field that picks a record lists names, never ids; the app's own data need not. */
  name?: string;
}

/** One thing that changes. A change made is a list of these, and its undo is the same list turned round. */
export type RecordChange =
  | { kind: 'edit'; entity: string; id: string; /** The fields as they were, and nothing else. */ before: RecordValues; /** The same fields as they will be. */ after: RecordValues }
  | { kind: 'create'; entity: string; id: string; values: RecordValues }
  | { kind: 'remove'; entity: string; id: string; values: RecordValues };

/** One line of what moved: a label, and "Sent → Void". */
export interface ChangeFact {
  label: string;
  value: string;
}

/** What a change is, for the action to word and to list: the records it changes as they stood before, what it writes, and the checked params. */
export interface ChangeContext {
  /** The records it changes, as they were before. None for an action that makes one. */
  records: readonly ActionRecord[];
  /** Everything it writes, in order: the edits, and whatever else changes with them. */
  changes: readonly RecordChange[];
  params: ParamValues;
  /** The locale figures are written in. */
  locale: string;
}

/** An action's card in its own words, where its label set beside the record's name reads wrongly. */
export interface ActionWording {
  /** The card's title, given the record's name or how many: "Move money from Family Account". */
  title?: (name: string, change: ChangeContext) => string;
  /** What was done, given the same: "Money moved from Family Account". With the change itself it can say a sum too: "69 orders cancelled, $4,180 refunded". It is the log's line and the toast's. */
  done?: (name: string, change: ChangeContext) => string;
  /** The question that asks for the record when none was named, where "Which account?" would not say which is meant: "From which account?". */
  record?: string;
  /** What a person calls the thing the action is for, where that is not the record's own kind: a card, for an action on the account that holds it. When their message says the one and an assistant aims the change at several, they are asked which. */
  thing?: { one: string; many: string };
  /** The one question asked when a change is asked for with nothing said of what: "What should change?" unless it says another. */
  change?: string;
  /** What the assistant asks to be allowed, said as the thing it would do, to follow "Allow Rift AI to": "refund ORD-1019956", "cancel 3 orders". Its card then asks "Allow Rift AI to refund ORD-1019956?". Left out, the card asks to allow the change by its title. */
  ask?: (name: string, change: ChangeContext) => string;
}

/** How a field is named and written wherever a change is shown. A plain string is its label. */
export interface EntityField {
  label: string;
  /** How its value is written. Left out, it is written as it is. */
  format?: 'money' | 'date' | 'number' | 'minutes' | ((value: unknown) => string);
  /** The currency of a `money` field, as "USD". */
  currency?: string;
  /** Words for stored values: `{ sent: 'Sent' }`. */
  options?: Readonly<Record<string, string>>;
  /** Left out of the change's facts, and of what the assistant reads. */
  hidden?: boolean;
  /** Worked out by the app, never given by the person (a place in a list, a limit that follows from the kind): left out of the receipt of a record just made, which lists what was asked for. A later change to it still shows, and the assistant still reads it. */
  derived?: boolean;
}

/** `Derived` names the fields the app works out (`derive`): a sample record and a new one are written without them. */
export interface EntityInput<Values, Derived extends keyof Values & string = never> {
  /** The word for one: "invoice". */
  one: string;
  /** The word for several: "invoices". */
  many: string;
  /** What a person calls a record: its number, its name. Its id when left out. */
  name?: (values: Values, id: string) => string;
  /** The fields to name in a change, by key. A field left out is named from its key. */
  fields?: { readonly [Key in keyof Values]?: string | EntityField };
  /** Sample records, for `createMemoryData` to start a test app from. They ship with the page, so nothing real belongs here. */
  sample?: readonly ActionRecord<Omit<Values, Derived>>[];
  /** The id of a new record, given the ids there are. A random one when left out. */
  nextId?: (ids: readonly string[]) => string;
  /** Where one record is shown: its own page, or its list with it open, as "/invoices/INV-1". With it the assistant can take the person to any record by name, and is told which one they are on when the address is the record's own page. */
  page?: (id: string, values: Values) => string;
  /** Where the kind is listed: the page a change to several of them leads to, with what to set on it so it shows only those. `show` is given the ids and returns controls of that page to set, by id (a table's filter); left out, the page opens as it is. `table` is the id of that page's table as its controls go by it (DataTable's `appControlsId`, or its caption's slug): with it a chart of the kind leads to the rows it counts, with the table's filters and search set to them. */
  list?: { path: string; title: string; table?: string; show?: (ids: readonly string[]) => readonly { control: string; value: string }[] };
  /** The rules every chart of the kind keeps, the ones its page keeps: rows its money leaves out, what an empty column is called, what a rate is a share of, the stages of a status. A chart the assistant or an agent draws follows them with nothing said. */
  charts?: ChartRules;
  /**
   * Whether a record the store holds is there for a person: false for one
   * that waits to be brought in (a service not connected yet, a place kept
   * for a record nobody has made) or that was put away. One that is not there
   * is left out of every read, count, chart and question, and is found by
   * name only by an action that would take it, or by that action's own `find`.
   * Left out, every record is there.
   */
  exists?: (values: Values, id: string) => boolean;
  /**
   * Fields worked out, never kept: a balance from the payments that moved
   * it, what a customer's orders add up to, how long a visit has waited.
   * `from` is handed the records being read and a reader of any other kind
   * (as the store holds them, with nothing worked out), and gives each
   * record's worked-out values by its id. They are laid on the record for
   * everything that reads it (a search, a filter, a total, a chart, a card,
   * an action's own `skip` and `check`), so a figure a page shows is one the
   * assistant and an agent can read, and they are dropped from whatever is
   * written, so a store never keeps them. Name every one in `fields`.
   */
  derive?: {
    fields: readonly ([Derived] extends [never] ? keyof Values & string : Derived)[];
    from: (records: readonly ActionRecord<Values>[], all: (kind: string) => Promise<readonly ActionRecord[]>, context: { today: string; /** Who is reading, where a figure depends on them: what they may see, a share that is theirs. */ person?: ActingPerson }) => Promise<Readonly<Record<string, Partial<Values>>>> | Readonly<Record<string, Partial<Values>>>;
  };
}

/**
 * How a change is taken back. `revert` puts every record back as it was, and refuses when any of them has changed since: right where the fields of a change depend on each other (a balance and the payment that moved it). `fields` puts back each field that still stands as the change left it and leaves the ones changed again since, so an order cancelled and then noted is uncancelled with its note kept: right where a record's fields stand alone. Or it cannot be undone, with why.
 */
export type ActionUndo = 'revert' | 'fields' | { irreversible: string };

/** What a wider change is worked out from. */
export interface AlsoContext<Values, Params> {
  /** The records the action acts on, as they were. Empty for one that acts on none. */
  records: readonly ActionRecord<Values>[];
  params: Params;
  /** Every record of a kind the action names in `reads`. */
  all: <Other = RecordValues>(entity: string) => readonly ActionRecord<Other>[];
  /** A new record's id. */
  newId: (entity: string) => string;
  /** Today, as YYYY-MM-DD. */
  today: string;
  /** Who the change is for, where the caller says: what a rule that turns on who is asking reads (a child may not open an account, an owner cannot remove themself). */
  person?: ActingPerson;
}

/** Who a change is worked out for: the person signed in, as the app names them. */
export interface ActingPerson {
  id: string;
  name: string;
  team?: string;
}

/** A further change an action makes beside its own: an edit to another record, a new one, or one taken away. */
export type AlsoChange = { entity: string; id: string; set: RecordValues } | { entity: string; id?: string; create: RecordValues } | { entity: string; id: string; remove: true };

export interface EntityActionInput<Values, Spec extends ParamSpec = ParamSpec, /** What a new record is written as: the values, less what the app works out. */ Made = Values> {
  /** A stable id the server, the page and the log share: "void-invoice". */
  id: string;
  /** The action's name, and its card's title: "Void invoice". */
  label: string;
  /** When to use it, written for a model choosing among actions. */
  description: string;
  /** What was done, after the record's name: "voided". */
  done: string;
  /**
   * The card's two lines in the action's own words, where the label and the record's name set side by side read wrongly: an action on the account money leaves is "Move money from Family Account" and "Money moved from Family Account", never "Family Account moved". Each is given the record's name, or how many. `record` is the question asked when no record was named.
   */
  wording?: ActionWording;
  /** A Material Symbol. */
  icon: string;
  /** What the change does, in a line on its card, given how many it changes. */
  effect?: string | ((count: number) => string);
  /** Drawn as destructive on its card. Asked of several records at once, it always waits on the person, whatever they allow for one. */
  destructive?: boolean;
  /**
   * The most harm one use of it can do, judged by its worst use: `none` only adds
   * something the person alone sees, `low` edits such a thing, `medium` is seen or
   * worked from by others and Undo puts it right, `high` is money that moves, prices
   * changed across many, a core record deleted, or anything that cannot be undone.
   * It sets where its permission starts: Ask first for `high`, Always allow for the
   * rest. `high` when left out.
   */
  impact?: ActionImpact;
  /** A few words for its row on the Permissions page, when a person deciding needs more than its name. */
  details?: string;
  /** How it is taken back. `revert` when left out. */
  undo?: ActionUndo;
  /** Other actions whose work it also does, so blocking one of them blocks this. */
  uses?: readonly string[];
  /** Other actions whose work it does only with some values: an edit that sets a price is also a price change, and one that does not is not. Given the params the caller gave, checked (never the ones filled in from the record), it names those actions, and the change then goes by their permissions as well as its own: blocked if one is blocked, asked first if one asks. */
  usesWhen?: (params: ParamsOf<Spec>) => readonly string[];
  /** Where it sits on the Permissions and Activity pages. Its feature's label when left out. */
  category?: string;
  /** What it takes beyond the records: an amount, a date, a choice. */
  params?: Spec;
  /** The params a caller left out, given the first record (none for an action that acts on none) and today, the person's own date. */
  defaults?: (values: Values | undefined, today: string) => Partial<ParamsOf<Spec>>;
  /** Acts on one record at a time, as an amount up to one invoice's balance must. */
  single?: boolean;
  /** Why a record is left alone ("already paid"), or null when the action applies. */
  skip?: (values: Values, params: ParamsOf<Spec>, context?: { /** Who the change is for. */ person?: ActingPerson }) => string | null;
  /** What it writes to each record it applies to. */
  apply?: (values: Values, params: ParamsOf<Spec>, /** The record it is applied to, for a rule that turns on which one it is, and the other kinds the action reads, as they stand. */ record?: { id: string; all: AlsoContext<Values, ParamsOf<Spec>>['all'] }) => Partial<Values>;
  /** Takes each record it applies to away ("Delete report", "Close account") in place of writing to it. Undo puts the record back as it was. */
  remove?: boolean;
  /** Makes a new record from the params alone, so it acts on no record ("Add expense"). */
  create?: (params: ParamsOf<Spec>, context: AlsoContext<Values, ParamsOf<Spec>>) => Made;
  /** The records it acts on when a caller names none ("everything past due"). */
  find?: (records: readonly ActionRecord<Values>[], params: ParamsOf<Spec>, today: string) => readonly string[];
  /** The other kinds of record `also` and `create` read through `all`. */
  reads?: readonly string[];
  /** True for an action that brings in a record that was not there yet (one its entity's `exists` hid, which `find` picks a place for): it is asked about as a new record is, the rest of its form with what is missing. */
  brings?: boolean;
  /** What else changes with it: a payment added beside the invoice it pays, time marked billed. One change, undone together. */
  also?: (context: AlsoContext<Values, ParamsOf<Spec>>) => readonly AlsoChange[];
  /** A problem no one param shows (a project that is not this client's, a day's payments over a limit), or null. `all` reads any kind the action names in `reads`, as `also` does. */
  check?: (context: { records: readonly ActionRecord<Values>[]; params: ParamsOf<Spec>; today: string; all: AlsoContext<Values, ParamsOf<Spec>>['all']; /** Who the change is for. */ person?: ActingPerson }) => string | ActionProblem<keyof Spec & string> | null;
  /** For a choice whose answers depend on the records as they stand (the services not yet connected, the storefronts a product is not on): the values on offer now, by param. A choice it names is asked with only those, and a value outside them is refused with the ones there are. `all` reads the action's own kind and any it names in `reads`. */
  offers?: (context: { all: AlsoContext<Values, ParamsOf<Spec>>['all']; today: string; /** The records the change is for, when they are known: a choice can follow them (the storefronts this product is not on yet). */ records?: readonly ActionRecord[] }) => Partial<Record<string, readonly string[]>>;
  /**
   * What the card lists for this change, in place of what the framework works out from the fields that moved. For a change whose point no field-by-field list shows: 69 orders cancelled read "Placed 40 · Picking 29 → Cancelled 69" and "Refund $4,180 across 31 orders", where the fields alone would say "Changed on each". Given the change, it returns the lines, or null for the framework's own.
   */
  facts?: (change: ChangeContext) => readonly ChangeFact[] | null;
}

/** An action as the app holds it, every default filled in. */
export interface AppAction {
  id: string;
  entity: string;
  label: string;
  description: string;
  done: string;
  wording?: ActionWording;
  icon: string;
  effect?: (count: number) => string;
  destructive: boolean;
  impact: ActionImpact;
  details?: string;
  undo: ActionUndo;
  uses: readonly string[];
  usesWhen?: (params: ParamValues) => readonly string[];
  facts?: (change: ChangeContext) => readonly ChangeFact[] | null;
  offers?: (context: { all: (kind: string) => readonly ActionRecord[]; today: string; /** The records the change is for, when they are known: a choice can follow them (the storefronts this product is not on yet). */ records?: readonly ActionRecord[] }) => Partial<Record<string, readonly string[]>>;
  /** The feature it belongs to, by id. */
  feature: string;
  /** Where it sits on the Permissions and Activity pages: its feature's label, unless it names another. */
  category: string;
  params: ParamSpec;
  single: boolean;
  /** Acts on no record: it makes one. */
  standalone: boolean;
  /** Finds its own records when none are named. */
  finds: boolean;
  /** Makes a record or brings one in: its form is a new record's. */
  creates: boolean;
  reads: readonly string[];
  defaults: (values: RecordValues | undefined, today: string) => ParamValues;
  skip: (values: RecordValues, params: ParamValues, context?: { person?: ActingPerson }) => string | null;
  apply: (values: RecordValues, params: ParamValues, record?: { id: string; all: (kind: string) => readonly ActionRecord[] }) => RecordValues;
  /** Takes its records away in place of writing to them. */
  removes: boolean;
  create?: (params: ParamValues, context: AlsoContext<RecordValues, ParamValues>) => RecordValues;
  find?: (records: readonly ActionRecord[], params: ParamValues, today: string) => readonly string[];
  also?: (context: AlsoContext<RecordValues, ParamValues>) => readonly AlsoChange[];
  check?: (context: { records: readonly ActionRecord[]; params: ParamValues; today: string; all: AlsoContext<RecordValues, ParamValues>['all']; person?: ActingPerson }) => string | ActionProblem | null;
}

/** A kind of record as the app reads it. */
export interface AppEntity {
  id: string;
  one: string;
  many: string;
  name: (values: RecordValues, id: string) => string;
  fields: Readonly<Record<string, EntityField>>;
  nextId?: (ids: readonly string[]) => string;
  /** Where one record is shown, when it has a place of its own. */
  page?: (id: string, values: RecordValues) => string;
  list?: { path: string; title: string; table?: string; show?: (ids: readonly string[]) => readonly { control: string; value: string }[] };
  /** The rules every chart of the kind keeps. */
  charts?: ChartRules;
  /** Whether a record the store holds is there for a person. Left out, every one is. */
  exists?: (values: RecordValues, id: string) => boolean;
  /** Fields worked out as the records are read, and never kept. */
  derive?: { fields: readonly string[]; from: (records: readonly ActionRecord[], all: (kind: string) => Promise<readonly ActionRecord[]>, context: { today: string; /** Who is reading, where a figure depends on them: what they may see, a share that is theirs. */ person?: ActingPerson }) => Promise<Readonly<Record<string, RecordValues>>> | Readonly<Record<string, RecordValues>> };
  sample: readonly ActionRecord[];
}

/** A kind of record, and the way its actions are declared. */
export interface Entity<Values = RecordValues, Derived extends keyof Values & string = never> extends AppEntity {
  /** Declares an action on these records, typed by them and by its own params. */
  action: <const Spec extends ParamSpec = Record<never, never>>(input: EntityActionInput<Values, Spec, Omit<Values, Derived>>) => AppAction;
}

/** Something a person might ask for, short enough for a chip (30 characters). With an action, a chat with no model behind it can carry it out. */
export interface AppPrompt {
  say: string;
  action?: string;
  records?: readonly string[];
  params?: ParamValues;
}

/** One feature of an app: what a person would call a part of it. Permissions, the chat, MCP and the activity log all read it. */
export interface AppFeature {
  id: string;
  /** Its name: "Invoicing". Its actions sit under it on the Permissions and Activity pages. */
  label: string;
  /** What it is for, in a line, for an assistant and an agent. */
  about?: string;
  /** A Material Symbol. */
  icon?: string;
  /** Its page. The assistant can open it, and a nav can be drawn from it. */
  path?: string;
  /** The kinds of record it keeps. */
  records: readonly AppEntity[];
  /** What can be done in it. */
  actions: readonly AppAction[];
  /** Things to ask the assistant for: the chat's starters, and what a chat with no model yet can play. */
  prompts: readonly AppPrompt[];
}

/** A page of the app that is not a feature's own: a sub-page, a dashboard, a settings page. The assistant can open it, and the chat's composer names it while the person is on it. */
export interface AppPage {
  /** Lowercase, words joined by hyphens: "year-over-year". */
  id: string;
  /** Its name, as the nav writes it: "Year over year". */
  label: string;
  /** Where it is, as "/reports/year-over-year". */
  path: string;
  /** What it shows, in a line, so an assistant knows when to open it. */
  about?: string;
  /** A Material Symbol. */
  icon?: string;
}

/** An app: its features, and everything worked out from them. */
export interface AppDefinition {
  /** The app's name. */
  name: string;
  /** The name of the app's own assistant, the host agent: its chat, its tab on Permissions and its lines in the log go by it. "Assistant" when left out. */
  assistant: string;
  /** Where its Permissions page is, as "/permissions": the card for something blocked leads there. */
  permissionsPath?: string;
  /** Where its Activity page is, as "/activity": the card of a change that was made leads to its line there. */
  activityPath?: string;
  features: readonly AppFeature[];
  /** Every page the assistant can open: each feature with a `path`, then the pages the app declared. */
  pages: readonly AppPage[];
  entities: readonly AppEntity[];
  actions: readonly AppAction[];
  entity: (id: string) => AppEntity | undefined;
  action: (id: string) => AppAction | undefined;
}

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const ID = /^[a-z][a-z0-9-]*$/;
const SITE_PATH = /^\/(?!\/)[A-Za-z0-9/_-]*$/;

/** Declares a kind of record: its words, its fields, and (through `.action`) what can be done to it. */
export function defineEntity<Values extends object = RecordValues, Derived extends keyof Values & string = never>(id: string, input: EntityInput<Values, Derived>): Entity<Values, Derived> {
  const fields = Object.fromEntries(Object.entries(input.fields ?? {}).map(([key, field]) => [key, typeof field === 'string' ? { label: field } : (field as EntityField)]));
  return {
    id,
    one: input.one,
    many: input.many,
    sample: (input.sample ?? []) as readonly ActionRecord[],
    name: (input.name as AppEntity['name'] | undefined) ?? ((_values, recordId) => recordId),
    fields,
    ...(input.nextId ? { nextId: input.nextId } : {}),
    ...(input.page ? { page: input.page as AppEntity['page'] } : {}),
    ...(input.list ? { list: input.list } : {}),
    ...(input.charts ? { charts: input.charts } : {}),
    ...(input.exists ? { exists: input.exists as AppEntity['exists'] } : {}),
    ...(input.derive ? { derive: input.derive as unknown as AppEntity['derive'] } : {}),
    action: (given) => {
      const row = given as unknown as EntityActionInput<RecordValues>;
      const { effect } = row;
      return {
        id: row.id,
        entity: id,
        label: row.label,
        description: row.description,
        done: row.done,
        ...(row.wording ? { wording: row.wording } : {}),
        icon: row.icon,
        ...(effect ? { effect: typeof effect === 'string' ? () => effect : effect } : {}),
        destructive: row.destructive ?? false,
        impact: row.impact ?? 'high',
        ...(row.details ? { details: row.details } : {}),
        undo: row.undo ?? 'revert',
        uses: row.uses ?? [],
        ...(row.usesWhen ? { usesWhen: row.usesWhen as AppAction['usesWhen'] } : {}),
        ...(row.facts ? { facts: row.facts } : {}),
        ...(row.offers ? { offers: row.offers as AppAction['offers'] } : {}),
        feature: '',
        category: row.category ?? '',
        params: row.params ?? {},
        single: row.single ?? false,
        standalone: Boolean(row.create),
        finds: Boolean(row.find),
        creates: Boolean(row.create) || Boolean(row.brings),
        reads: row.reads ?? [],
        defaults: (row.defaults as AppAction['defaults'] | undefined) ?? (() => ({})),
        skip: (row.skip as AppAction['skip'] | undefined) ?? (() => null),
        apply: (row.apply as AppAction['apply'] | undefined) ?? (() => ({})),
        removes: Boolean(row.remove),
        ...(row.create ? { create: row.create as AppAction['create'] } : {}),
        ...(row.find ? { find: row.find as AppAction['find'] } : {}),
        ...(row.also ? { also: row.also as AppAction['also'] } : {}),
        ...(row.check ? { check: row.check as AppAction['check'] } : {}),
      };
    },
  };
}

/** The most characters an action's description may run to: every one rides on every chat request. */
const MAX_DESCRIPTION = 512;

/** Declares a feature: its records and its actions, with its name as their category. */
export function defineFeature(input: Omit<AppFeature, 'records' | 'actions' | 'prompts'> & { records?: readonly AppEntity[]; actions?: readonly AppAction[]; prompts?: readonly AppPrompt[] }): AppFeature {
  return {
    ...input,
    records: input.records ?? [],
    prompts: input.prompts ?? [],
    actions: (input.actions ?? []).map((action) => ({ ...action, feature: input.id, category: action.category || input.label })),
  };
}

/* A value of each kind, so an action can be tried on the sample records before anyone uses it. */
const sampleParam = (kind: ParamKind, tables: ReadonlyMap<string, readonly ActionRecord[]>): unknown => {
  switch (kind.kind) {
    case 'amount':
      return '1.00';
    case 'date':
      return new Date().toISOString().slice(0, 10);
    case 'time':
      return '09:00';
    case 'choice':
      return kind.multiple ? kind.options.slice(0, 1).map((option) => option.value) : kind.options[0]?.value;
    case 'record':
      return tables.get(kind.entity)?.[0]?.id;
    case 'flag':
      return true;
    case 'text':
      return 'Sample';
    case 'lines':
      return [Object.fromEntries(Object.entries(kind.fields).map(([name, field]) => [name, sampleParam(field, tables)]))];
    default:
      return 1;
  }
};

/**
 * The other kinds of record an action's `also` and `create` use without naming them
 * in `reads`, found by trying both on the sample records. A change to one would
 * otherwise fail only once somebody asked for it, and a read of one quietly finds
 * no records. It finds nothing where there is no
 * sample to try, and an action that cannot be tried is left for the plan to check.
 */
function unnamedReads(action: AppAction, entities: readonly AppEntity[]): { changed: ReadonlySet<string>; read: ReadonlySet<string> } {
  const changed = new Set<string>();
  const read = new Set<string>();
  if (!action.also && !action.create) return { changed, read };
  const tables = new Map(entities.map((entity) => [entity.id, entity.sample]));
  const named = new Set(planReads(action));
  const today = new Date().toISOString().slice(0, 10);
  const guess = Object.fromEntries(Object.entries(action.params).map(([name, kind]) => [name, sampleParam(kind, tables)]));
  for (const record of action.standalone ? [undefined] : (tables.get(action.entity) ?? []).slice(0, 20)) {
    try {
      const records = structuredClone(record ? [record] : []) as ActionRecord[];
      const context: AlsoContext<RecordValues, ParamValues> = {
        records,
        params: { ...guess, ...startingParams(action, records, today) },
        all: ((kind: string) => {
          if (!named.has(kind)) read.add(kind);
          return structuredClone(tables.get(kind) ?? []);
        }) as AlsoContext<RecordValues, ParamValues>['all'],
        newId: () => 'sample',
        today,
      };
      action.create?.(context.params, context);
      for (const more of action.also?.(context) ?? []) if (!('create' in more) && !named.has(more.entity)) changed.add(more.entity);
    } catch {
      /* The sample was not enough to try it on. */
    }
  }
  return { changed, read };
}

/** Declares the app from its features, checked as it is defined: every problem found, in one error. */
export function defineApp({ name, assistant = 'Assistant', permissionsPath, activityPath, features, pages: declared = [] }: { name: string; assistant?: string; permissionsPath?: string; /** Where the app's Activity page is: a made change's card leads to its line there. */ activityPath?: string; features: readonly AppFeature[]; /** The pages beyond each feature's own: sub-pages, a dashboard, settings. Every page a person can reach belongs here, or the assistant cannot take them to it. */ pages?: readonly AppPage[] }): AppDefinition {
  const pages: AppPage[] = [...features.flatMap((feature) => (feature.path ? [{ id: feature.id, label: feature.label, path: feature.path, ...(feature.about ? { about: feature.about } : {}), ...(feature.icon ? { icon: feature.icon } : {}) }] : [])), ...declared];
  const entities = features.flatMap((feature) => feature.records);
  const actions = features.flatMap((feature) => feature.actions);
  const byEntity = new Map(entities.map((entity) => [entity.id, entity]));
  const byAction = new Map(actions.map((action) => [action.id, action]));
  const problems: string[] = [];
  if (byEntity.size !== entities.length) problems.push('two kinds of record share an id');
  if (byAction.size !== actions.length) problems.push('two actions share an id');
  if (new Set(features.map((feature) => feature.id)).size !== features.length) problems.push('two features share an id');
  if (permissionsPath !== undefined && !SITE_PATH.test(permissionsPath)) problems.push('`permissionsPath` needs a path on this site, as "/permissions"');
  if (activityPath !== undefined && !SITE_PATH.test(activityPath)) problems.push('`activityPath` needs a path on this site, as "/activity"');
  if (new Set(pages.map((page) => page.id)).size !== pages.length) problems.push('two pages share an id, or a page shares one with a feature');
  for (const page of declared) {
    if (!ID.test(page.id)) problems.push(`the page "${page.id}" needs a lowercase id, words joined by hyphens`);
    if (!SITE_PATH.test(page.path)) problems.push(`the page "${page.id}" needs a path on this site, as "/reports/yearly"`);
  }
  for (const feature of features) {
    if (!ID.test(feature.id)) problems.push(`the feature "${feature.id}" needs a lowercase id, words joined by hyphens`);
    for (const prompt of feature.prompts) if (prompt.action && !byAction.has(prompt.action)) problems.push(`the prompt "${prompt.say}" asks for "${prompt.action}", which is not an action`);
    if (feature.path !== undefined && !SITE_PATH.test(feature.path)) problems.push(`the feature "${feature.id}" needs a path on this site, as "/invoices"`);
  }
  for (const entity of entities) if (!ID.test(entity.id)) problems.push(`the record kind "${entity.id}" needs a lowercase id, words joined by hyphens`);
  for (const action of actions) {
    const at = `the action "${action.id}"`;
    if (!ID.test(action.id)) problems.push(`${at} needs a lowercase id, words joined by hyphens`);
    if (!byEntity.has(action.entity)) problems.push(`${at} acts on "${action.entity}", which is not in \`entities\``);
    if (!action.description?.trim()) problems.push(`${at} has no description, so an assistant cannot tell when to use it`);
    else if (action.description.length > MAX_DESCRIPTION) problems.push(`${at} has a description over ${MAX_DESCRIPTION} characters`);
    for (const used of action.uses) if (!byAction.has(used)) problems.push(`${at} says it uses "${used}", which is not an action`);
    for (const read of action.reads) if (!byEntity.has(read)) problems.push(`${at} reads "${read}", which is not in \`entities\``);
    if (typeof action.undo === 'object' && !action.undo.irreversible.trim()) problems.push(`${at} cannot be undone but gives no reason`);
    if (typeof action.undo === 'object' && action.impact !== 'high') problems.push(`${at} cannot be undone, so its impact is high`);
    if (action.standalone && action.find) problems.push(`${at} both creates a record and finds records to change`);
    for (const [name, kind] of Object.entries(action.params)) for (const each of kind.kind === 'record' ? (kind.also ?? []) : []) if (!byEntity.has(each)) problems.push(`${at}'s param "${name}" also names "${each}", which is no kind of record`);
    for (const [name, kind] of Object.entries(action.params)) if (kind.kind === 'record' && !byEntity.has(kind.entity)) problems.push(`${at}'s param "${name}" names "${kind.entity}", which is not in \`entities\``);
    try {
      checkParamSpec(action.id, action.params);
    } catch (error) {
      problems.push((error as Error).message);
    }
  }
  if (isDevelopment && !problems.length) {
    for (const action of actions) {
      const { changed, read } = unnamedReads(action, entities);
      for (const kind of changed) problems.push(`the action "${action.id}" changes "${kind}", which it did not read. Name "${kind}" in its \`reads\``);
      /* It has always run, on no records, so it is said and not refused. */
      for (const kind of read) if (!changed.has(kind)) warnOnce(`The action "${action.id}" reads "${kind}" and is given none of its records. Name "${kind}" in its \`reads\`.`);
    }
  }
  if (problems.length) throw new Error(`The app ${problems.length === 1 ? 'has a problem' : `has ${problems.length} problems`}: ${problems.join('; ')}.`);
  return { name, assistant, ...(permissionsPath ? { permissionsPath } : {}), ...(activityPath ? { activityPath } : {}), features, pages, entities, actions, entity: (id) => byEntity.get(id), action: (id) => byAction.get(id) };
}

/* ============================================
   What moved, in words
   ============================================ */

/** Whether two values are the same, read by their contents. */
export function sameValue(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (a instanceof Date || b instanceof Date) return a instanceof Date && b instanceof Date && a.getTime() === b.getTime();
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return (a ?? null) === (b ?? null);
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const [left, right] = [a as RecordValues, b as RecordValues];
  return [...new Set([...Object.keys(left), ...Object.keys(right)])].every((key) => sameValue(left[key], right[key]));
}

/* "billedOn" and "billed_on" read as "Billed on". */
const worded = (key: string) => capital(key.replace(/[_-]+/g, ' ').replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase());
const fieldOf = (entity: AppEntity, key: string): EntityField => entity.fields[key] ?? { label: worded(key) };
const DECIMAL = /^-?\d+(\.\d+)?$/;

/** A field's value as a person reads it. */
export function writeValue(field: EntityField, value: unknown, locale = 'en-US'): string {
  /* Nothing is "None" however the field writes a value, so a field's own format is never handed an empty one. */
  if (value === null || value === undefined || value === '') return 'None';
  if (typeof field.format === 'function') return field.format(value);
  if (field.options && Array.isArray(value)) return value.length ? value.map((one) => field.options![String(one)] ?? String(one)).join(', ') : 'None';
  if (field.options && String(value) in field.options) return field.options[String(value)];
  if (field.format === 'money' && DECIMAL.test(String(value))) return field.currency ? formatMoney(String(value), { currency: field.currency, locale }) : String(value);
  if (field.format === 'number' && Number.isFinite(Number(value))) return Number(value).toLocaleString(locale);
  if (field.format === 'minutes' && Number.isFinite(Number(value))) return `${Math.floor(Number(value) / 60)}:${String(Number(value) % 60).padStart(2, '0')}`;
  if (field.format === 'date') {
    const date = new Date(String(value).length === 10 ? `${String(value)}T00:00:00Z` : String(value));
    if (!Number.isNaN(date.getTime())) return date.toLocaleDateString(locale, { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
  }
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (Array.isArray(value)) return value.length === 1 ? '1 item' : `${value.length} items`;
  if (typeof value === 'object') return 'Set';
  const text = String(value);
  /* A stored word ("partly paid") starts a fact as a word does; anything else is left as it is. */
  return /^[a-z][a-z ]*$/.test(text) ? capital(text) : text;
}

/**
 * Words as a person types them, for telling whether two names are one: case,
 * runs of spaces, an accent ("Chloe" for "Chloé"), a hyphen ("Mei Ling" for
 * "Mei-Ling") and the shape of a quote mark ("Mia's" for "Mia’s") are not
 * differences anyone means.
 */
export const plainWords = (text: unknown): string =>
  String(text ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u2018\u2019\u02BC]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2010-\u2015-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

/** A record's name, as a person calls it. */
export const nameOf = (entity: AppEntity, record: ActionRecord) => entity.name(record.values, record.id);
const counted = (entity: AppEntity, count: number, locale: string) => `${count.toLocaleString(locale)} ${count === 1 ? entity.one : entity.many}`;

/* The fields of one kind's edits, as facts: one record's own from → to, or what several share. */
/* The most records a field that moves differently on each is written out for, one line a record. */
const EACH_MAX = 4;

function editFacts(entity: AppEntity, edits: readonly Extract<RecordChange, { kind: 'edit' }>[], locale: string, named?: (id: string) => string | undefined): ChangeFact[] {
  const keys = [...new Set(edits.flatMap((edit) => Object.keys(edit.after)))].filter((key) => !fieldOf(entity, key).hidden);
  return keys.flatMap((key) => {
    const field = fieldOf(entity, key);
    const touched = edits.filter((edit) => key in edit.after);
    const [first] = touched;
    const write = (value: unknown) => writeValue(field, value, locale);
    const sameBefore = touched.every((edit) => sameValue(edit.before[key], first.before[key]));
    const sameAfter = touched.every((edit) => sameValue(edit.after[key], first.after[key]));
    if (sameBefore && sameAfter) return [{ label: field.label, value: `${write(first.before[key])} → ${write(first.after[key])}` }];
    /* A few records that each move their own way are a line each, by name: money moved between two accounts is two balances, never their unchanged sum. */
    const names = touched.length <= EACH_MAX ? touched.map((edit) => named?.(edit.id)) : [];
    if (names.length && names.every(Boolean)) return touched.map((edit, index) => ({ label: `${field.label}, ${names[index]}`, value: `${write(edit.before[key])} → ${write(edit.after[key])}` }));
    /* Money many records move is worth its sum. */
    if (field.format === 'money' && touched.every((edit) => DECIMAL.test(String(edit.before[key] ?? '0')) && DECIMAL.test(String(edit.after[key] ?? '0'))))
      return [{ label: field.label, value: `${write(sumDecimal(touched.map((edit) => String(edit.before[key] ?? '0'))))} → ${write(sumDecimal(touched.map((edit) => String(edit.after[key] ?? '0'))))}` }];
    return [{ label: field.label, value: sameAfter ? write(first.after[key]) : 'Changed on each' }];
  });
}

/** How many records a card names before it counts the rest. */
const NAMED_ON_A_CARD = 3;

/** What a change does, a line for each thing that moves: the facts on its card and in the log. */
export function changeFacts(app: AppDefinition, action: AppAction, changes: readonly RecordChange[], locale = 'en-US', /** A record's name by its kind and id, so a few records that each move differently are named. Left out, they are summed or counted. */ named?: (entity: string, id: string) => string | undefined): ChangeFact[] {
  const facts: ChangeFact[] = [];
  /* How many, and which: the first few by name and the rest counted, so a change to eight bills says which eight and one to eight hundred orders still fits a card. */
  const which = (count: number, names: readonly (string | undefined)[], word = '') => {
    const known = [...new Set(names.filter((name): name is string => Boolean(name)))];
    const said = `${count.toLocaleString(locale)}${word ? ` ${word}` : ''}`;
    if (known.length < Math.min(count, NAMED_ON_A_CARD)) return said;
    const shown = known.slice(0, NAMED_ON_A_CARD);
    return `${said}: ${shown.join(', ')}${count > shown.length ? ` and ${(count - shown.length).toLocaleString(locale)} more` : ''}`;
  };
  const kinds = [...new Set([action.entity, ...changes.map((change) => change.entity)])];
  for (const kind of kinds) {
    const entity = app.entity(kind);
    if (!entity) continue;
    const own = kind === action.entity;
    const edits = changes.filter((change): change is Extract<RecordChange, { kind: 'edit' }> => change.kind === 'edit' && change.entity === kind);
    const made = changes.filter((change): change is Extract<RecordChange, { kind: 'create' }> => change.kind === 'create' && change.entity === kind);
    if (own) {
      const lines = editFacts(entity, edits, locale, (id) => named?.(kind, id));
      /* How many, unless each is already a line by its name: two balances named say there are two accounts. */
      const eachNamed = edits.every((edit) => { const name = named?.(kind, edit.id); return name && lines.some((line) => line.label.endsWith(`, ${name}`)); });
      if (edits.length > 1 && !eachNamed) facts.push({ label: capital(entity.many), value: which(edits.length, edits.slice(0, NAMED_ON_A_CARD).map((edit) => named?.(kind, edit.id))) });
      facts.push(...lines);
    } else if (edits.length === 1) facts.push(...editFacts(entity, edits, locale).map((fact) => ({ label: `${capital(entity.one)} ${fact.label.toLowerCase()}`, value: fact.value })));
    else if (edits.length > 1) facts.push({ label: capital(entity.many), value: which(edits.length, edits.slice(0, NAMED_ON_A_CARD).map((edit) => named?.(kind, edit.id)), 'changed') });
    if (made.length === 1 && (own && action.standalone))
      facts.push(...Object.entries(made[0].values).filter(([key, value]) => key in entity.fields && !entity.fields[key].hidden && !entity.fields[key].derived && value !== null && value !== undefined).map(([key, value]) => ({ label: fieldOf(entity, key).label, value: writeValue(fieldOf(entity, key), value, locale) })));
    else if (made.length === 1) facts.push({ label: `New ${entity.one}`, value: nameOf(entity, made[0]) });
    else if (made.length > 1) facts.push({ label: capital(entity.many), value: which(made.length, made.slice(0, NAMED_ON_A_CARD).map((record) => nameOf(entity, record)), 'added') });
    const gone = changes.filter((change): change is Extract<RecordChange, { kind: 'remove' }> => change.kind === 'remove' && change.entity === kind);
    if (gone.length === 1) facts.push({ label: `${capital(entity.one)} removed`, value: nameOf(entity, { id: gone[0].id, values: gone[0].values }) });
    else if (gone.length > 1) facts.push({ label: capital(entity.many), value: which(gone.length, gone.slice(0, NAMED_ON_A_CARD).map((record) => nameOf(entity, { id: record.id, values: record.values })), 'removed') });
  }
  return facts;
}

/* ============================================
   The dry run
   ============================================ */

export interface ChangePlanInput {
  action: string;
  /** The records it acts on: ids, or the names a person calls them. Empty for one that finds its own or makes one. */
  ids?: readonly string[];
  params?: unknown;
  /** Every record of each kind the plan reads, as `planReads` lists them. */
  records: Readonly<Record<string, readonly ActionRecord[]>>;
  today: string;
  newId?: (entity: string) => string;
  locale?: string;
  /** Who the change is for, handed to the action's `skip`, `check`, `create` and `also`. */
  person?: ActingPerson;
}

export interface ChangePlan {
  action: string;
  /** The records it acts on that it applies to. */
  ids: string[];
  params: ParamValues;
  /** How many it leaves alone, by reason. */
  skipped: Record<string, number>;
  changes: RecordChange[];
  /** "Void invoice: INV-1042". */
  title: string;
  /** "INV-1042 voided". */
  done: string;
  effect?: string;
  facts: ChangeFact[];
  /** The other actions whose work this change does with the values it was given (`usesWhen`), whose permissions it goes by too. */
  uses?: string[];
  /** What the assistant asks to be allowed, in the action's own words (`wording.ask`). */
  ask?: string;
}

/** The kinds of record planning an action reads, its own first. */
export const planReads = (action: AppAction) => [
  ...new Set([action.entity, ...action.reads, ...Object.values(action.params).flatMap((kind) => (kind.kind === 'record' ? [kind.entity, ...(kind.also ?? [])] : []))]),
];

/** What an action's params start from: the record's own fields of the same names, then the action's defaults. An edit that names one field leaves the others as they are. */
export function startingParams(action: AppAction, records: readonly ActionRecord[], today: string): ParamValues {
  const [first] = records;
  const held = Object.fromEntries(
    Object.keys(action.params)
      .filter((name) => !action.params[name].fresh && first && first.values[name] !== null && first.values[name] !== undefined && records.every((record) => sameValue(record.values[name], first.values[name])))
      .map((name) => [name, first.values[name]])
  );
  return { ...held, ...action.defaults(first?.values, today) };
}

/** One record's params, checked: what it starts from, under what was given. A value left out keeps the record's own; one given empty is cleared, as null, or refused when it is required. */
export function paramsFor(action: AppAction, record: ActionRecord | undefined, given: ParamValues, today: string) {
  /* A record being brought in starts as a new one does: from the action's own defaults, never from whatever held its place before. */
  const from = { ...startingParams(action, record && !action.creates ? [record] : [], today), ...given };
  const checked = validateParams(action.params, from, action.creates ? {} : (record?.values ?? {}));
  if (!checked.ok) return { ...checked, missing: missingParams(action.params, from) };
  for (const [name, kind] of Object.entries(action.params)) if (kind.optional && name in given && given[name] !== undefined && isCleared(kind, given[name])) checked.params[name] = null;
  return checked;
}

/** What stands in the way of a change, from an action's `check`, with the params to ask the person for when an answer of theirs would settle it. */
export interface ActionProblem<Name extends string = string> {
  problem: string;
  /** The params to ask for on a card, by name: a reason, a missing figure. */
  ask?: readonly Name[];
}

/** What a change still needs before it can be worked out, when nothing given was wrong. */
export interface ChangeAsk {
  /** The required params nothing was given for, by name. */
  params: string[];
  /** No record was named, and the action acts on one. */
  record?: boolean;
  /** The records to pick from: the ones named for an action that takes one at a time, or the ones a name as it was typed could mean. */
  among?: string[];
  /** The records a record param's answer could mean, by the param's name, when what was given names several. */
  options?: Record<string, string[]>;
  /** Which change of several this is about, counting from 0. */
  step?: number;
  /** Nothing was said of what to change, and every param left out keeps the record's own value: what to change is the one thing to ask. */
  open?: boolean;
}

/**
 * Works out a change and makes none: who it applies to, who it leaves alone and
 * why, every record it would change, and how that reads. A plan with no changes
 * is an answer ("already paid"); a problem is something the caller must fix.
 */
export function planChange(app: AppDefinition, input: ChangePlanInput): { ok: true; plan: ChangePlan } | { ok: false; problems: string[]; /** What is left to ask for, when that is all that stands in the way: the required params nothing was given for, and whether no record was named. */ ask?: ChangeAsk } {
  const { records, today, locale = 'en-US' } = input;
  const fail = (...problems: string[]) => ({ ok: false as const, problems });
  const action = app.action(input.action);
  if (!action) return fail(`There is no action "${input.action}". The actions are ${app.actions.map((row) => row.id).join(', ')}.`);
  const entity = app.entity(action.entity)!;
  const own = records[action.entity] ?? [];

  /*
   * An id first, then a name as a person says it, so "invoice 1042" typed into a tool still finds its record: the whole
   * name, then the one record whose name holds every word given ("hockey" for "Guelph Minor Hockey"), or whose id ends
   * with what was typed ("1042" for "INV-1042"). What several records answer to is handed back as those records, for
   * the person to pick among, and is never guessed at.
   */
  /* A record that is not there (`exists`) answers to its name only for an action that would take it: a service is connected by name, and is nobody's to edit until it is. */
  const there = (kind: string, record: ActionRecord, forAction: boolean) => {
    if (app.entity(kind)?.exists?.(record.values, record.id) !== false) return true;
    if (!forAction || kind !== action.entity) return false;
    try {
      return !action.skip(record.values, (input.params ?? {}) as ParamValues, { person: input.person });
    } catch {
      return true;
    }
  };
  const match = (kind: string, asked: string, forAction = false): { one?: ActionRecord; several?: ActionRecord[] } => {
    const all = records[kind] ?? [];
    const exact = all.find((record) => record.id === asked);
    if (exact) return { one: exact };
    const list = all.filter((record) => there(kind, record, forAction));
    const said = plainWords(asked);
    if (!said) return {};
    const names = list.map((record) => [record, plainWords(nameOf(app.entity(kind)!, record))] as const);
    const named = names.filter(([, name]) => name === said).map(([record]) => record);
    if (named.length) return named.length === 1 ? { one: named[0] } : { several: named };
    const byId = list.filter((record) => plainWords(record.id) === said || plainWords(record.id).endsWith(` ${said}`));
    if (byId.length === 1) return { one: byId[0] };
    const words = said.split(' ');
    const holds = names.filter(([, name]) => words.every((word) => name.includes(word))).map(([record]) => record);
    return holds.length === 1 ? { one: holds[0] } : holds.length ? { several: holds } : {};
  };
  /* The names nearest to one that matched nothing: those sharing a word of it, for the reply to offer. */
  const near = (kind: string, asked: string) => {
    const words = plainWords(asked).split(' ').filter((word) => word.length > 2);
    const close = (records[kind] ?? []).filter((record) => there(kind, record, false)).filter((record) => words.some((word) => plainWords(nameOf(app.entity(kind)!, record)).includes(word))).slice(0, 5);
    return close.length ? ` The nearest are ${close.map((record) => nameOf(app.entity(kind)!, record)).join(', ')}.` : '';
  };
  const called = (kind: string, list: readonly ActionRecord[]) => {
    const names = list.slice(0, 6).map((record) => nameOf(app.entity(kind)!, record));
    /* Two of one name are told apart by their ids. */
    return (new Set(names).size < names.length ? list.slice(0, 6).map((record) => `${nameOf(app.entity(kind)!, record)} (${record.id})`) : names).join(', ') + (list.length > 6 ? ` and ${list.length - 6} more` : '');
  };

  const asked = [...new Set((input.ids ?? []).map(String))];
  let targets: ActionRecord[] = [];
  if (!action.standalone) {
    const found = new Map<string, ActionRecord>();
    for (const id of asked) {
      const { one, several } = match(action.entity, id, true);
      if (one) found.set(one.id, one);
      else if (several) {
        /* Of several one name fits, the ones the action would take come first: a visit that has left is not the one meant by a change it cannot take. */
        const takes = several.filter((record) => {
          try {
            return !action.skip(record.values, (input.params ?? {}) as ParamValues, { person: input.person });
          } catch {
            return true;
          }
        });
        if (takes.length === 1) found.set(takes[0].id, takes[0]);
        else {
          const among = takes.length ? takes : several;
          return { ...fail(`"${id}" could be ${called(action.entity, among)}. Nothing was proposed: the person is asked which.`), ask: { params: [], record: true, among: among.map((record) => record.id) } };
        }
      } else return fail(`No ${entity.one} is named ${id}.${near(action.entity, id)}`);
    }
    targets = [...found.values()];
  }

  const given: ParamValues = { ...(typeof input.params === 'object' && input.params !== null && !Array.isArray(input.params) ? (input.params as ParamValues) : {}) };
  for (const [key, value] of Object.entries(given)) if (value === undefined) delete given[key];
  for (const [name, kind] of Object.entries(action.params)) {
    if (kind.kind !== 'record' || given[name] === undefined || given[name] === null || given[name] === '') continue;
    /* The first of its kinds that holds a record of this name: a plan's subject is a customer, or failing that a product. */
    const kindsNamed = [kind.entity, ...(kind.also ?? [])];
    const found = kindsNamed.map((each) => match(each, String(given[name]))).find((hit) => hit.one || hit.several) ?? {};
    const { one: named, several } = found as ReturnType<typeof match>;
    if (several) {
      const fits = several.filter((record) => !kind.takes?.(record.values, record.id) && !targets.some((target) => target.id === record.id && kind.entity === action.entity));
      if (fits.length !== 1) {
        const among = fits.length ? fits : several;
        return { ...fail(`${kind.label}: "${String(given[name])}" could be ${called(kind.entity, among)}. Nothing was proposed: the person is asked which.`), ask: { params: [name], options: { [name]: among.map((record) => record.id) } } };
      }
      given[name] = fits[0].id;
      continue;
    }
    if (!named) return fail(`${kind.label}: no ${app.entity(kind.entity)!.one} is named ${String(given[name])}.${near(kind.entity, String(given[name]))}`);
    /* What the record holds can rule it out: a payout cannot go to a credit card. */
    const no = kind.takes?.(named.values, named.id);
    if (no) return fail(`${kind.label} ${no}.`);
    given[name] = named.id;
  }
  /* An answer of the person's own, where a list is only a start, is written the way a record of the kind already holds it: typed in another case, it is that answer and never a second one beside it. */
  for (const [name, kind] of Object.entries(action.params)) {
    const typed = given[name];
    if (kind.kind !== 'choice' || !kind.other || kind.multiple || typeof typed !== 'string' || kind.options.some((option) => option.value === typed)) continue;
    const held = (records[action.entity] ?? []).map((record) => record.values[name]).find((value) => typeof value === 'string' && value !== typed && plainWords(value) === plainWords(typed));
    if (typeof held === 'string') given[name] = held;
  }
  /* A choice whose answers follow the records takes only the ones on offer now. */
  const offered = action.offers?.({ all: (kind: string) => records[kind] ?? [], today, records: targets }) ?? {};
  for (const [name, values] of Object.entries(offered)) {
    const [kind, value] = [action.params[name], given[name]];
    if (!values || kind?.kind !== 'choice' || typeof value !== 'string' || !kind.options.some((option) => option.value === value) || values.includes(value)) continue;
    const labels = kind.options.filter((option) => values.includes(option.value)).map((option) => option.label);
    return fail(labels.length ? `${kind.label} can be ${labels.join(', ')}.` : `${kind.label}: none is left to pick.`);
  }
  /* One at a time, asked of several: which to start with is a question for the person, among the ones named, never a refusal. Asked before anything else, since every other answer is one record's own. */
  if (action.single && targets.length > 1) return { ...fail(`${action.label} takes one ${entity.one} at a time.`), ask: { params: [], record: true, among: targets.map((target) => target.id) } };
  const unnamed = !targets.length && !action.find && !action.standalone;
  const checked = paramsFor(action, targets[0], given, today);
  /* Only what was left out is asked for: a value given wrongly is a problem to put right in words. With no record named, the record is asked for first, with whatever no record could answer (an amount, where it goes) beside it in the same set; what the record's own fields may answer waits for the record. */
  const beyond = (names: readonly string[]) => names.filter((name) => !own.some((record) => record.values[name] !== null && record.values[name] !== undefined));
  if (!checked.ok) return { ...fail(...checked.problems, ...(unnamed ? [`Name the ${entity.one} to change.`] : [])), ...(checked.missing?.length === checked.problems.length ? { ask: unnamed ? { params: beyond(checked.missing ?? []), record: true } : { params: checked.missing } } : {}) };
  const params = checked.params;

  if (!targets.length && action.find) {
    const found = new Set(action.find(own, params, today));
    targets = own.filter((record) => found.has(record.id));
  } else if (!targets.length && !action.standalone) return { ...fail(`Name the ${entity.one} to change.`), ask: { params: [], record: true } };

  /* Each record is changed by its own params: what was left out is that record's own, and a bound is its own too. */
  const its = new Map<string, ParamValues>();
  for (const target of targets) {
    const own = paramsFor(action, target, given, today);
    if (!own.ok) return { ...fail(...own.problems.map((problem) => (targets.length > 1 ? `${nameOf(entity, target)}: ${problem}` : problem))), ...(targets.length === 1 && own.missing?.length === own.problems.length ? { ask: { params: own.missing } } : {}) };
    its.set(target.id, own.params);
  }

  const skipped: Record<string, number> = {};
  const leave = (reason: string) => {
    skipped[reason] = (skipped[reason] ?? 0) + 1;
  };
  const takes = targets.filter((target) => {
    const reason = action.skip(target.values, its.get(target.id)!, { person: input.person });
    if (reason) leave(reason);
    return !reason;
  });
  const stands = action.check?.({ records: takes, params, today, person: input.person, all: ((kind: string) => records[kind] ?? []) as AlsoContext<RecordValues, ParamValues>['all'] });
  /* A problem only the person can settle (a reason, a figure the rule needs) names what to ask them for, and is asked on a card. */
  if (stands) return typeof stands === 'string' ? fail(stands) : { ...fail(stands.problem), ...(stands.ask?.length ? { ask: { params: [...stands.ask] } } : {}) };

  const taken = Object.fromEntries(Object.entries(records).map(([kind, list]) => [kind, list.map((record) => record.id)]));
  const newId = (kind: string) => {
    const next = app.entity(kind)?.nextId;
    const id = next ? next(taken[kind] ?? []) : (input.newId?.(kind) ?? globalThis.crypto.randomUUID());
    (taken[kind] ??= []).push(id);
    return id;
  };
  const context = {
    records: takes,
    params,
    all: ((kind: string) => records[kind] ?? []) as AlsoContext<RecordValues, ParamValues>['all'],
    newId,
    today,
    ...(input.person ? { person: input.person } : {}),
  };

  const edits = new Map<string, Extract<RecordChange, { kind: 'edit' }>>();
  const changes: RecordChange[] = [];
  const edit = (kind: string, record: ActionRecord, set: RecordValues) => {
    const key = `${kind}/${record.id}`;
    const held = edits.get(key);
    const before: RecordValues = { ...held?.before };
    const after: RecordValues = { ...held?.after };
    for (const [field, value] of Object.entries(set)) {
      const was = field in before ? before[field] : (record.values[field] ?? null);
      if (sameValue(was, value)) {
        delete before[field];
        delete after[field];
      } else {
        before[field] = was;
        after[field] = value;
      }
    }
    if (held) Object.assign(held, { before, after });
    else {
      const change = { kind: 'edit' as const, entity: kind, id: record.id, before, after };
      edits.set(key, change);
      changes.push(change);
    }
  };
  for (const target of takes) {
    if (action.removes) changes.push({ kind: 'remove', entity: action.entity, id: target.id, values: target.values });
    else edit(action.entity, target, action.apply(target.values, its.get(target.id)!, { id: target.id, all: context.all as (kind: string) => readonly ActionRecord[] }));
  }
  if (action.create) changes.push({ kind: 'create', entity: action.entity, id: newId(action.entity), values: action.create(params, context) });
  if (takes.length || action.standalone)
    for (const more of action.also?.(context) ?? []) {
      if ('create' in more) changes.push({ kind: 'create', entity: more.entity, id: more.id ?? newId(more.entity), values: more.create });
      else {
        const record = (records[more.entity] ?? []).find((row) => row.id === more.id);
        if (!record) return fail(`${action.label} changes ${more.entity} ${more.id}, which it did not read. Name "${more.entity}" in its \`reads\`.`);
        if ('remove' in more) changes.push({ kind: 'remove', entity: more.entity, id: record.id, values: record.values });
        else edit(more.entity, record, more.set);
      }
    }
  const real = changes.filter((change) => change.kind !== 'edit' || Object.keys(change.after).length);

  /* A record nothing would change on is left alone, unless something beside it changes with it. */
  const ids = takes.filter((target) => action.also || real.some((change) => change.entity === action.entity && change.id === target.id)).map((target) => target.id);
  for (let index = ids.length; index < takes.length; index += 1) leave('already so');

  /* Asked for with nothing said about what to change (a limit to lower, with no figure): nothing would move, so what it could change is what is left to ask. */
  const open = Object.entries(action.params).filter(([name, kind]) => kind.kind !== 'lines' && isCleared(kind, given[name])).map(([name]) => name);
  if (!real.length && takes.length && open.length && open.length === Object.keys(action.params).length) return { ...fail(`Say what to change: ${open.map((name) => action.params[name].label).join(', ')}.`), ask: { params: open, open: true } };

  const shown = takes.filter((target) => ids.includes(target.id));
  /* A record brought in is named as it will be, never as whatever held its place before. */
  const after = (record: ActionRecord): ActionRecord => { const made = real.find((change) => change.kind === 'edit' && change.entity === action.entity && change.id === record.id); return action.creates && made && made.kind === 'edit' ? { ...record, values: { ...record.values, ...made.after } } : record; };
  const named = shown.length === 1 ? nameOf(entity, after(shown[0])) : counted(entity, shown.length, locale);
  const change: ChangeContext = { records: shown, changes: real, params, locale };
  /* The action's own lines where it gives some; the framework's, from the fields that moved, where it gives none. */
  const ownFacts = action.facts?.(change);
  /* Whose work it also does, from what was asked for alone: a price the record already had is no price change. */
  const used = [...new Set(action.usesWhen?.(Object.fromEntries(Object.entries(params).filter(([name]) => name in given))) ?? [])];
  return {
    ok: true,
    plan: {
      action: action.id,
      ids,
      /* For several records, only what was asked for: the rest is each one's own. */
      params: targets.length > 1 ? given : params,
      skipped,
      changes: real,
      title: action.standalone ? action.label : (action.wording?.title?.(named, change) ?? `${action.label}: ${named}`),
      done: action.standalone ? `${capital(entity.one)} ${action.done}` : (action.wording?.done?.(named, change) ?? `${named} ${action.done}`),
      ...(action.effect ? { effect: action.effect(action.standalone ? 1 : shown.length) } : {}),
      ...(used.length ? { uses: used } : {}),
      ...(!action.standalone && action.wording?.ask ? { ask: action.wording.ask(named, change) } : {}),
      facts: ownFacts?.length ? [...ownFacts] : changeFacts(app, action, real, locale, (kind, id) => { const record = (records[kind] ?? []).find((row) => row.id === id); return record && nameOf(app.entity(kind)!, record); }),
    },
  };
}

/** The same change turned round, in reverse order: what an undo writes. */
export const reverseChanges = (changes: readonly RecordChange[]): RecordChange[] =>
  [...changes].reverse().map((change) =>
    change.kind === 'edit'
      ? { ...change, before: change.after, after: change.before }
      : change.kind === 'create'
        ? { kind: 'remove', entity: change.entity, id: change.id, values: change.values }
        : { kind: 'create', entity: change.entity, id: change.id, values: change.values }
  );

/* Kept for `find_records`, which compares amounts as decimals and everything else by its own order. */
export const compareValues = (a: unknown, b: unknown): number => {
  if (DECIMAL.test(String(a)) && DECIMAL.test(String(b))) return compareDecimal(String(a), String(b));
  return String(a ?? '').localeCompare(String(b ?? ''), 'en', { numeric: true });
};
