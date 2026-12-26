"use client";

/**
 * The family's records behind an @ in Rift AI's composer, the panel's and the
 * Dashboard's alike: typed, or picked from the @ button's search. What is
 * picked stays in the message as its name, which is how the app's own tools
 * find a record, so the answer is about that record and a change is to it.
 */

import { useMemo } from "react";
import { useAppRecords } from "rift-ds/app/client";
import { filterMentionItems, type MentionItem, type MentionSource } from "rift-ds/components/Mention/mentions";

/* Of each kind before anything is typed, so every kind is seen to be there; then the most a query lists. */
const OPENING = 3;
const MOST = 30;

const KINDS = [
  { kind: "accounts", word: "Account", icon: "account_balance" },
  { kind: "members", word: "Family member", icon: "person" },
  { kind: "bills", word: "Bill", icon: "receipt" },
  { kind: "recipients", word: "Recipient", icon: "contacts" },
  { kind: "schedules", word: "Scheduled transfer", icon: "event_repeat" },
] as const;

/** The source to hand a Composer or the chat widget as `mentions`. */
export function useFamilyMentions(): MentionSource[] {
  const accounts = useAppRecords("accounts").records;
  const members = useAppRecords("members").records;
  const bills = useAppRecords("bills").records;
  const recipients = useAppRecords("recipients").records;
  const schedules = useAppRecords("schedules").records;
  return useMemo(() => {
    const held = { accounts, members, bills, recipients, schedules };
    const byKind = KINDS.map(({ kind, word, icon }) => (held[kind] ?? []).map((record): MentionItem => ({ id: `${kind}:${record.id}`, label: record.name ?? record.id, description: word, icon })));
    const items = byKind.flat();
    const opening = byKind.flatMap((kind) => kind.slice(0, OPENING));
    const search = (query: string) => (query.trim() ? filterMentionItems(items, query).slice(0, MOST) : opening);
    return [{ trigger: "@", label: "Records", items, search, button: { label: "Add a record" } }];
  }, [accounts, members, bills, recipients, schedules]);
}
