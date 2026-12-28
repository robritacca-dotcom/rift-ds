/**
 * A change's records, packed for the store.
 *
 * A change over many records is mostly the same thing said many times: 493
 * orders each going from Placed to Cancelled. Written out record by record,
 * with what each field was and what it becomes, that is tens of kilobytes,
 * kept with the preview, again with the log line and again for the undo.
 * Packed, a run of edits to one kind that move the same fields is kept once:
 * its ids, and for each field either the one value they all share or a value
 * an id, in the ids' order. Nothing is lost and nothing is replayed: unpacked,
 * it is the same list in the same order.
 *
 * Only the server's store sees the packed form. A data adapter, a handler
 * and an action are handed the plain list, as before.
 */
import { sameValue, type RecordChange, type RecordValues } from './define';

/** One field of a run of edits: the value every record shares, or each record's own, in the ids' order. */
type PackedField = { all: unknown } | { each: unknown[] };

/** A run of edits to one kind that move the same fields. */
interface PackedEdits {
  kind: 'edits';
  entity: string;
  ids: string[];
  before: Record<string, PackedField>;
  after: Record<string, PackedField>;
}

/** A change's records as the store keeps them: runs of like edits packed, everything else as it was, in order. */
export interface PackedChanges {
  packed: 1;
  items: (PackedEdits | RecordChange)[];
}

const shape = (change: Extract<RecordChange, { kind: 'edit' }>) => `${change.entity}\n${Object.keys(change.before).join('\n')}\n\n${Object.keys(change.after).join('\n')}`;

const packField = (values: readonly unknown[]): PackedField => (values.every((value) => sameValue(value ?? null, values[0] ?? null)) ? { all: values[0] ?? null } : { each: values.map((value) => value ?? null) });

const packSide = (run: readonly Extract<RecordChange, { kind: 'edit' }>[], side: 'before' | 'after') =>
  Object.fromEntries(Object.keys(run[0][side]).map((key) => [key, packField(run.map((change) => change[side][key]))]));

/** Packs a change's records for the store. */
export function packChanges(changes: readonly RecordChange[]): PackedChanges {
  const items: PackedChanges['items'] = [];
  for (let at = 0; at < changes.length; ) {
    const first = changes[at];
    if (first.kind !== 'edit') {
      items.push(first);
      at += 1;
      continue;
    }
    /* The run of edits from here that move the same fields of the same kind, kept in their order. */
    const like = shape(first);
    let end = at + 1;
    while (end < changes.length && changes[end].kind === 'edit' && shape(changes[end] as typeof first) === like) end += 1;
    const run = changes.slice(at, end) as (typeof first)[];
    /* One alone gains nothing from being packed. */
    if (run.length === 1) items.push(first);
    else items.push({ kind: 'edits', entity: first.entity, ids: run.map((change) => change.id), before: packSide(run, 'before'), after: packSide(run, 'after') });
    at = end;
  }
  return { packed: 1, items };
}

const unpackSide = (side: Record<string, PackedField>, index: number): RecordValues => Object.fromEntries(Object.entries(side).map(([key, field]) => [key, 'all' in field ? field.all : field.each[index]]));

/** The plain list a packed change stands for, in its order. A list that was never packed is given back as it is, so what an older version kept still reads. */
export function unpackChanges(held: PackedChanges | readonly RecordChange[] | undefined | null): RecordChange[] {
  if (!held) return [];
  if (Array.isArray(held)) return held as RecordChange[];
  return (held as PackedChanges).items.flatMap((item) =>
    item.kind === 'edits' ? item.ids.map((id, index): RecordChange => ({ kind: 'edit', entity: item.entity, id, before: unpackSide(item.before, index), after: unpackSide(item.after, index) })) : [item]
  );
}
