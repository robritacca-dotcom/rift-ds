/**
 * Every record of the Rift demo found by name, as a visit's edits leave them:
 * orders, customers, products, storefronts, accounts, reports and calendar plans. The search
 * (components/demos/DemoSearch.tsx) and an @ in Rift AI's composer
 * (components/demos/recordMentions.tsx) both look records up here, and
 * `mentionedIn` reads back the ones a message names, so the request can carry
 * them by id. Pure, with no React.
 */

import { splitMentions, type MentionItem, type MentionSource } from "rift-ds/components/Mention/mentions";
import { ledgerRows } from "@/data/order-ledger";
import { withEdit } from "@/lib/order-actions";
import { listedRecords, seededValues, type CatalogueKind, type FlatEdits, type RiftEntity } from "./rift-catalogue";
import { REPORT_IDS, reportWords } from "./report-settings";

type Values = Record<string, unknown>;
export type FoundRecord = { entity: RiftEntity; id: string; name: string; values: Values };
export type RecordRef = { entity: RiftEntity; id: string };

/** The kinds, in the order a list of them all reads. */
export const FOUND_KINDS = ["customers", "products", "storefronts", "accounts", "reports", "plans"] as const satisfies readonly CatalogueKind[];

/** A query shorter than this finds no orders: one letter matches thousands. */
const MIN_ORDER_QUERY = 2;

/** Orders whose id, customer or product holds the query, newest id last, up to `most`. */
export function findOrders(query: string, edits: FlatEdits, most: number): FoundRecord[] {
  const needle = query.trim().toLowerCase();
  if (needle.length < MIN_ORDER_QUERY) return [];
  const found: FoundRecord[] = [];
  for (const row of ledgerRows()) {
    const values = withEdit(row.values, edits[row.id]);
    if (!`${row.id} ${values.customer} ${values.product}`.toLowerCase().includes(needle)) continue;
    found.push({ entity: "orders", id: row.id, name: row.id, values });
    if (found.length === most) break;
  }
  return found;
}

/** Every record of a kind the business has now; for reports, the saved ones first, then the six that come with the demo. */
export const recordsOf = (kind: CatalogueKind, edits: FlatEdits): FoundRecord[] => [
  ...listedRecords(kind, edits).map(({ id, values }) => ({ entity: kind, id, name: String(values.name), values })),
  ...(kind === "reports" ? REPORT_IDS.map((id) => ({ entity: kind, id: id as string, name: reportWords(id).title, values: {} })) : []),
];

/* ------------------------------------------------------------ @ in the chat */

export const MENTION_TRIGGER = "@";
const ORDER = /^ORD-\d{7}/;

/** A mention's id, unique across the kinds, and back. */
export const mentionId = ({ entity, id }: RecordRef) => `${entity}:${id}`;
const refOf = (id: string): RecordRef => {
  const at = id.indexOf(":");
  return { entity: id.slice(0, at) as RiftEntity, id: id.slice(at + 1) };
};

/** The order a text opens with, as a mention: there are too many to list. */
export function orderMention(text: string): MentionItem | null {
  const id = text.match(ORDER)?.[0];
  return id && seededValues(id) ? { id: mentionId({ entity: "orders", id }), label: id } : null;
}

/** The records a message names with @, in the order it names them, each once. */
export function mentionedIn(text: string, edits: FlatEdits): RecordRef[] {
  if (!text.includes(MENTION_TRIGGER)) return [];
  const source: MentionSource = {
    trigger: MENTION_TRIGGER,
    items: FOUND_KINDS.flatMap((kind) => recordsOf(kind, edits)).map((record) => ({ id: mentionId(record), label: record.name })),
    match: orderMention,
  };
  const ids = splitMentions(text, [source]).flatMap((segment) => (segment.type === "mention" ? [segment.item.id] : []));
  return [...new Set(ids)].map(refOf);
}

/** What the reader's messages name, oldest first: the newest message's own records, or, when it names none, those of the last one that did (`earlier`). */
export function mentionsFrom(said: readonly string[], edits: FlatEdits): { records: RecordRef[]; earlier: boolean } | undefined {
  for (let at = said.length - 1; at >= 0; at -= 1) {
    const records = mentionedIn(said[at], edits);
    if (records.length) return { records, earlier: at < said.length - 1 };
  }
  return undefined;
}
