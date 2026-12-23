/**
 * The demo engine's records: several kinds of record (entities), each seeded
 * and shared read-only, with the changes a visit makes held as a log and
 * replayed over the seed, the same way on the page and on the server. A change
 * edits records of one entity; a create adds a record, with structured values
 * only; an undo reverses either. Pure, and named for no business: the Rift
 * demo's orders are one entity of it (lib/order-actions.ts), and a demo with
 * clients, invoices and payments is several.
 *
 * Incubated here in the package's shape (the master plan's `rift-ds/app`): it
 * imports nothing from the website.
 *
 * The rules:
 * - A record is an id and its values. The seed is read through `valuesOf`; a
 *   created record's values live in the log, so a store keeps them as the
 *   structured values an action built (ids, numbers, enum values, dates), never
 *   words a visitor typed, but for a `text` param an app declares.
 * - A change writes an edit over each record it touches; an undo puts back what
 *   each held, unless a later change has changed it again, which then owns it.
 * - A create adds one record under an id the engine gives it (`nextId`); its
 *   undo removes it, unless a standing record links to it (a payment against an
 *   invoice), which must be undone first.
 * - A change event that names no entity is the first entity's, so a log written
 *   before entities existed (the Rift demo's) replays as it always did.
 */

import type { Approved } from "./permissions";

export type RecordValues = Record<string, unknown>;
export type RecordEdit = Record<string, unknown>;
/** Edits by record id. */
export type RecordEdits = Record<string, RecordEdit>;

/** Where a change was made: the page's own controls, a card the chat proposed, or an agent over MCP. */
export type ChangeSource = "bar" | "chat" | "mcp";

/** One entry in a held log, in the order it was made. */
export type RecordEvent =
  | {
      kind: "change";
      id: string;
      action: string;
      /** The entity it changes; absent means the first entity. */
      entity?: string;
      ids: string[];
      /** The action's params as the validator left them (lib/demos/engine/params.ts): structured values only. */
      params?: Record<string, unknown>;
      source: ChangeSource;
      client?: string;
      /** The person it was made by or for, by id, in an app with more than one. */
      user?: string;
      /** How an assistant's or an agent's change was let through: allowed once, or always allowed. */
      approved?: Approved;
      at: number;
      /** The sequence it was a step of: its steps are undone together. */
      group?: string;
    }
  | {
      kind: "create";
      id: string;
      action: string;
      entity: string;
      /** The new record's id, as `nextId` gave it. */
      record: string;
      values: RecordValues;
      /** The record it was made from (the invoice a payment is recorded against), when it was made from one: with `params`, what a server rebuilds `values` from rather than trust them. */
      from?: string;
      /** The action's params as the validator left them. */
      params?: Record<string, unknown>;
      source: ChangeSource;
      client?: string;
      /** The person it was made by or for, by id, in an app with more than one. */
      user?: string;
      /** How an assistant's or an agent's change was let through: allowed once, or always allowed. */
      approved?: Approved;
      at: number;
      group?: string;
    }
  | { kind: "undo"; id: string; change: string; source: ChangeSource; client?: string; user?: string; at: number };

/** A demo's entities, as the engine reads them. */
export interface RecordModel {
  /** The entities' names, the first being the one an unnamed change edits. */
  entities: readonly string[];
  /** A seeded record's values, or undefined for an id the seed lacks. */
  valuesOf: (entity: string, id: string) => RecordValues | undefined;
  /** What an action writes to one record, given its values as they stand, the change's validated params, and the records as they stand, for one that reads a record beside it (a client's terms). */
  apply: (action: string, values: RecordValues, params?: Record<string, unknown>, state?: RecordState) => RecordEdit;
  /** Each entity's link fields: the field, and the entity whose id it holds ("invoice" on a payment names an invoice). */
  links?: Readonly<Record<string, Readonly<Record<string, string>>>>;
  /** Whether a field of this record stands on its own, so an undo puts it back even after a later change to another field. Left out, a record changed again since is left as it is. */
  ownField?: (id: string, field: string) => boolean;
}

/**
 * One record's edit with a change taken back: whole when it still holds what the
 * change wrote, else each field that stands on its own and still holds it.
 * Undefined when a later change owns all of it.
 */
export function takenBack(now: RecordEdit | undefined, wrote: RecordEdit, was: RecordEdit | null, ownField?: (field: string) => boolean): RecordEdit | null | undefined {
  const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
  if (same(now, wrote)) return was;
  if (!now || !ownField) return undefined;
  const fields = Object.keys(wrote).filter((field) => ownField(field) && !same(wrote[field], was?.[field]) && same(now[field], wrote[field]));
  if (!fields.length) return undefined;
  const next: Record<string, unknown> = { ...now };
  for (const field of fields) {
    if (was && field in was) next[field] = was[field];
    else delete next[field];
  }
  return Object.keys(next).length ? (next as RecordEdit) : null;
}

/** What a change or a create did, which is all its undo needs. */
export type AppliedRecordChange =
  | { kind: "change"; entity: string; written: RecordEdits; before: Record<string, RecordEdit | null> }
  | { kind: "create"; entity: string; record: string };

/** One line of the log as an assistant reads it. */
export interface RecordLogEntry {
  id: string;
  action: string;
  entity: string;
  count: number;
  source: ChangeSource;
  client?: string;
  undone?: boolean;
}

/** A visit's state: every entity's edits and created records, rebuilt from the log. */
export interface RecordState {
  edits: Record<string, RecordEdits>;
  created: Record<string, Record<string, RecordValues>>;
}

const entityOf = (model: RecordModel, event: { entity?: string }) => event.entity ?? model.entities[0];

/** A record's values as they stand: the seed or the created record, with its edit laid over. */
export function currentValues(model: RecordModel, state: RecordState, entity: string, id: string): RecordValues | undefined {
  const base = state.created[entity]?.[id] ?? model.valuesOf(entity, id);
  if (!base) return undefined;
  const edit = state.edits[entity]?.[id];
  return edit ? { ...base, ...edit } : base;
}

/** Every created record of an entity, as it stands. */
export const createdRecords = (model: RecordModel, state: RecordState, entity: string) =>
  Object.keys(state.created[entity] ?? {}).map((id) => ({ id, values: currentValues(model, state, entity, id)! }));

/** The standing records that link to one record, through any entity's link fields, as "entity:id". */
export function linkersOf(model: RecordModel, state: RecordState, entity: string, id: string): string[] {
  const found: string[] = [];
  for (const [from, fields] of Object.entries(model.links ?? {})) {
    for (const [field, to] of Object.entries(fields)) {
      if (to !== entity) continue;
      for (const record of createdRecords(model, state, from)) if (record.values[field] === id) found.push(`${from}:${record.id}`);
      for (const [recordId, edit] of Object.entries(state.edits[from] ?? {})) if (edit[field] === id) found.push(`${from}:${recordId}`);
    }
  }
  return found;
}

/**
 * The next id for an entity's new record: its prefix and the number after the
 * highest in use, padded as the prefix's ids are ("INV-0142" after "INV-0141").
 */
export function nextId(existing: Iterable<string>, prefix: string, width = 4): string {
  let highest = 0;
  for (const id of existing) {
    if (!id.startsWith(prefix)) continue;
    const n = Number(id.slice(prefix.length));
    if (Number.isInteger(n) && n > highest) highest = n;
  }
  return `${prefix}${String(highest + 1).padStart(width, "0")}`;
}

/**
 * Replays a log over the seed, in order: each change writes its edits, each
 * create adds its record, each undo reverses one at the point it was made.
 * Returns the state, the log as an assistant reads it, and what each standing
 * change did, for an undo and its readout.
 */
export function replayRecords(events: readonly RecordEvent[], model: RecordModel): { state: RecordState; log: RecordLogEntry[]; applied: Map<string, AppliedRecordChange> } {
  const state: RecordState = { edits: {}, created: {} };
  const applied = new Map<string, AppliedRecordChange>();
  const actions = new Map<string, string>();
  const log: RecordLogEntry[] = [];
  const who = (event: RecordEvent) => ({ source: event.source, ...(event.client ? { client: event.client } : {}) });

  for (const event of events) {
    if (event.kind === "change") {
      const entity = entityOf(model, event);
      const edits = (state.edits[entity] ??= {});
      const written: RecordEdits = {};
      const before: Record<string, RecordEdit | null> = {};
      for (const id of event.ids) {
        const values = currentValues(model, state, entity, id);
        if (!values) continue;
        before[id] = edits[id] ?? null;
        written[id] = { ...edits[id], ...model.apply(event.action, values, event.params, state) };
        edits[id] = written[id];
      }
      applied.set(event.id, { kind: "change", entity, written, before });
      actions.set(event.id, event.action);
      log.push({ id: event.id, action: event.action, entity, count: event.ids.length, ...who(event) });
    } else if (event.kind === "create") {
      const records = (state.created[event.entity] ??= {});
      if (records[event.record] || model.valuesOf(event.entity, event.record)) continue;
      records[event.record] = event.values;
      applied.set(event.id, { kind: "create", entity: event.entity, record: event.record });
      actions.set(event.id, event.action);
      log.push({ id: event.id, action: event.action, entity: event.entity, count: 1, ...who(event) });
    } else {
      const change = applied.get(event.change);
      const action = actions.get(event.change);
      if (!change || !action) continue;
      /* A create something still links to stays: its undo does not stand. A change's undo always
         settles, putting back what it still owns, and logs what it wrote. */
      if (!canRevert(model, state, change)) continue;
      revertRecordChange(model, state, change);
      applied.delete(event.change);
      log.push({ id: event.change, action, entity: change.entity, count: change.kind === "create" ? 1 : Object.keys(change.written).length, ...who(event), undone: true });
    }
  }
  return { state, log, applied };
}

/**
 * Reverses one change in place: puts back the records a change touched that
 * still hold what it wrote, or removes a created record no standing record links
 * to. Returns the ids it put back (none when a later change owns them all, or a
 * record still links to the one created).
 */
export function revertRecordChange(model: RecordModel, state: RecordState, change: AppliedRecordChange): string[] {
  if (change.kind === "create") {
    if (linkersOf(model, state, change.entity, change.record).length) return [];
    const records = state.created[change.entity];
    if (!records?.[change.record]) return [];
    delete records[change.record];
    delete state.edits[change.entity]?.[change.record];
    return [change.record];
  }
  const edits = (state.edits[change.entity] ??= {});
  const restored: string[] = [];
  for (const [id, wrote] of Object.entries(change.written)) {
    const was = takenBack(edits[id], wrote, change.before[id] ?? null, model.ownField && ((field) => model.ownField!(id, field)));
    if (was === undefined) continue;
    if (was) edits[id] = was;
    else delete edits[id];
    restored.push(id);
  }
  return restored;
}

/** Whether an undo of this change would stand: false for a created record something still links to. */
export function canRevert(model: RecordModel, state: RecordState, change: AppliedRecordChange): boolean {
  return change.kind !== "create" || !linkersOf(model, state, change.entity, change.record).length;
}

/* ------------------------------------------------------------ sequences */

/** Which records a step acts on: ids named, the records an earlier step touched or created, or every record a query finds. */
export type StepTargets = { ids: string[] } | { fromStep: number } | { query: (records: { id: string; values: RecordValues }[]) => string[] };

/** One step of a sequence: change records of an entity, or create one. */
export type SequenceStep =
  | { kind: "change"; action: string; entity?: string; targets: StepTargets; params?: Record<string, unknown>; skip?: (values: RecordValues) => string | null }
  | { kind: "create"; action: string; entity: string; prefix: string; build: (previous: PlannedStep[], state: RecordState) => RecordValues };

/** A step as planned: the records it will change or the one it will create, and why it skips the rest. */
export type PlannedStep =
  | { kind: "change"; action: string; entity: string; ids: string[]; skipped: Record<string, number> }
  | { kind: "create"; action: string; entity: string; record: string; values: RecordValues };

/**
 * Plans a sequence over the records as each step before leaves them, without
 * changing anything: a step's targets may be the records an earlier step
 * touched (so a created invoice's id carries into "send it"), or every record
 * of its entity a query finds as things then stand. The events it returns are
 * what an apply appends, under one group, so one undo takes them all back.
 */
export function planRecordSequence(
  steps: readonly SequenceStep[],
  model: RecordModel,
  events: readonly RecordEvent[],
  seedIds: (entity: string) => string[],
  meta: { source: ChangeSource; client?: string; at: number; group: string; newId: () => string },
): { steps: PlannedStep[]; events: RecordEvent[] } {
  const planned: PlannedStep[] = [];
  const out: RecordEvent[] = [];
  let state = replayRecords(events, model).state;
  const allIds = (entity: string) => [...seedIds(entity), ...Object.keys(state.created[entity] ?? {})];

  steps.forEach((step) => {
    if (step.kind === "create") {
      const record = nextId(allIds(step.entity), step.prefix);
      const values = step.build(planned, state);
      planned.push({ kind: "create", action: step.action, entity: step.entity, record, values });
      out.push({ kind: "create", id: meta.newId(), action: step.action, entity: step.entity, record, values, source: meta.source, ...(meta.client ? { client: meta.client } : {}), at: meta.at, group: meta.group });
    } else {
      const entity = step.entity ?? model.entities[0];
      const targets = step.targets;
      const candidates =
        "ids" in targets
          ? targets.ids
          : "fromStep" in targets
            ? (() => {
                const from = planned[targets.fromStep];
                return !from ? [] : from.kind === "create" ? [from.record] : from.ids;
              })()
            : targets.query(allIds(entity).flatMap((id) => {
                const values = currentValues(model, state, entity, id);
                return values ? [{ id, values }] : [];
              }));
      const ids: string[] = [];
      const skipped: Record<string, number> = {};
      for (const id of [...new Set(candidates)]) {
        const values = currentValues(model, state, entity, id);
        if (!values) continue;
        const reason = step.skip?.(values) ?? null;
        if (reason) skipped[reason] = (skipped[reason] ?? 0) + 1;
        else ids.push(id);
      }
      planned.push({ kind: "change", action: step.action, entity, ids, skipped });
      if (ids.length)
        out.push({ kind: "change", id: meta.newId(), action: step.action, entity, ids, ...(step.params ? { params: step.params } : {}), source: meta.source, ...(meta.client ? { client: meta.client } : {}), at: meta.at, group: meta.group });
    }
    /* The next step plans over the records as this one leaves them. */
    state = replayRecords([...events, ...out], model).state;
  });
  return { steps: planned, events: out };
}
