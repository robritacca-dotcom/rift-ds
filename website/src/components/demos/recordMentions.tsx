"use client";

/**
 * Every record of the Rift demo behind an @ in Rift AI's composer, the panel's
 * and the Dashboard's alike: typed, or picked from the @ button's search. What
 * is picked stays in the message as its name, and the request carries it by its
 * id (`mentionsFrom`, lib/demos/record-search.ts), so the answer is about that
 * record and a change is to it.
 */

import { useMemo } from "react";
import { filterMentionItems, type MentionItem, type MentionSource } from "rift-ds/components/Mention/mentions";
import { useOrderEdits } from "@/components/templates/MerchantSales/orderEdits";
import { allDemoPages, demoById } from "@/data/demos";
import { ledgerRows } from "@/data/order-ledger";
import { withEdit } from "@/lib/order-actions";
import { MENTION_TRIGGER, FOUND_KINDS, findOrders, mentionId, orderMention, recordsOf, type FoundRecord } from "@/lib/demos/record-search";
import type { RiftEntity } from "@/lib/demos/rift-catalogue";
import { markOf } from "./BusinessMark";

/* Of each kind before anything is typed, so every kind is seen to be there; then the most a query lists. */
const OPENING = 3;
const MOST_RECORDS = 30;
const MOST_ORDERS = 8;

const WORDS: Readonly<Record<RiftEntity, string>> = { orders: "Order", customers: "Customer", products: "Product", storefronts: "Storefront", accounts: "Account", reports: "Report", plans: "Plan" };
const pages = allDemoPages(demoById("rift")!);
const iconOf = (entity: RiftEntity) => pages.find((page) => page.id === (entity === "plans" ? "calendar" : entity))?.icon;

const itemOf = (record: FoundRecord): MentionItem => ({
  id: mentionId(record),
  label: record.name,
  description: record.entity === "orders" ? `${record.values.customer}, ${record.values.status}` : WORDS[record.entity],
  icon: (record.entity === "orders" ? null : markOf(record.name)) ?? iconOf(record.entity),
});

/** The source to hand a Composer or the chat widget as `mentions`. */
export function useRecordMentions(): MentionSource[] {
  const { edits } = useOrderEdits();
  return useMemo(() => {
    const byKind = FOUND_KINDS.map((kind) => recordsOf(kind, edits).map(itemOf));
    const items = byKind.flat();
    const opening = [
      ...byKind.flatMap((kind) => kind.slice(0, OPENING)),
      ...ledgerRows().slice(0, OPENING).map((row) => itemOf({ entity: "orders", id: row.id, name: row.id, values: withEdit(row.values, edits[row.id]) })),
    ];
    /* The composer asks on every render while its menu is open, and the orders are many: the last answer is kept. */
    const last = { query: "", found: opening };
    const search = (query: string) => {
      if (!query.trim()) return opening;
      if (last.query !== query) Object.assign(last, { query, found: [...filterMentionItems(items, query).slice(0, MOST_RECORDS), ...findOrders(query, edits, MOST_ORDERS).map(itemOf)] });
      return last.found;
    };
    return [{ trigger: MENTION_TRIGGER, label: "Records", items, search, match: orderMention, button: { label: "Add a record" } }];
  }, [edits]);
}
