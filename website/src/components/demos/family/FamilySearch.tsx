"use client";

/**
 * The family demo's search: the library's CommandPalette, opened from the bar's
 * search and by Cmd+K, as the Shop's is (DemoSearch.tsx). It searches what the
 * app holds, read from the app's own records as they now stand:
 * - accounts, family members, bills, recipients, scheduled transfers and
 *   documents, by name, each opening where a link to it does (beside the page,
 *   or a member's own page);
 * - transactions, by who was paid or which account, newest first;
 * - the reports and every page of the app;
 * - the app's own actions (connect an agent, ask Rift AI);
 * and a last row hands the query to Rift AI as a question.
 */

/* reach-file: control search.open, control record.panel, control chat.message, tool open_page */
import { useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAppRecords } from "rift-ds/app/client";
import { useChatWidget } from "rift-ds/chat";
import { CommandPalette, type CommandPaletteCommand, type CommandPaletteGroup } from "rift-ds/components/CommandPalette/CommandPalette";
import { AskChip } from "@/components/SitePalette/AskChip";
import { FAMILY_PATH, type TransactionValues } from "@/lib/demos/family/features";
import { besidePath, type BesideKind } from "./beside";
import { cad, shortDate } from "./money";
import { FAMILY_REPORTS, reportPath } from "./reports";

/** A query shorter than this lists no records. */
const MIN_QUERY = 2;
/** How many of each kind a query lists: enough to pick from, few enough to read. */
const MOST = 4;
const MOST_TRANSACTIONS = 6;

/** The kinds found by name, what each is called, and where one opens. */
const KINDS: readonly { kind: string; word: string; icon: string; open: (id: string) => string }[] = [
  { kind: "accounts", word: "Account", icon: "account_balance", open: (id) => `${FAMILY_PATH}/accounts/${id}` },
  { kind: "members", word: "Family member", icon: "person", open: (id) => `${FAMILY_PATH}/people/${id}` },
  { kind: "bills", word: "Bill", icon: "receipt", open: (id) => besidePath("bills", id) },
  { kind: "recipients", word: "Recipient", icon: "contacts", open: (id) => besidePath("recipients", id) },
  { kind: "schedules", word: "Scheduled transfer", icon: "event_repeat", open: (id) => besidePath("schedules" as BesideKind, id) },
  { kind: "documents", word: "Document", icon: "description", open: (id) => besidePath("documents" as BesideKind, id) },
];

export interface FamilySearchProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Every page of the app, as the rail lists them. */
  pages: readonly { key: string; label: string; icon: string; href: string }[];
  /** Opens an address: a record beside the page where it has a panel, else the page itself. */
  onOpen: (href: string) => void;
  /** The app's own actions, as palette commands. */
  actions: CommandPaletteCommand[];
}

export function FamilySearch({ open, onOpenChange, pages, onOpen, actions }: FamilySearchProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { setOpen: setChatOpen, send } = useChatWidget();
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const accounts = useAppRecords("accounts").records;
  const members = useAppRecords("members").records;
  const bills = useAppRecords("bills").records;
  const recipients = useAppRecords("recipients").records;
  const schedules = useAppRecords("schedules").records;
  const documents = useAppRecords("documents").records;
  const transactions = useAppRecords<TransactionValues>("transactions").records;

  const records = useMemo<CommandPaletteCommand[]>(() => {
    if (needle.length < MIN_QUERY) return [];
    const held = { accounts, members, bills, recipients, schedules, documents } as Record<string, typeof accounts>;
    return KINDS.flatMap(({ kind, word, icon, open: where }) =>
      (held[kind] ?? [])
        .filter((record) => (record.name ?? record.id).toLowerCase().includes(needle))
        .slice(0, MOST)
        .map((record) => ({ id: `${kind}-${record.id}`, label: record.name ?? record.id, description: kind === "documents" ? `${word}, ${String((record.values as { accountName?: string; owner?: string }).accountName ?? (record.values as { owner?: string }).owner ?? "")}` : word, icon, onSelect: () => onOpen(where(record.id)) })),
    );
  }, [needle, accounts, members, bills, recipients, schedules, documents, onOpen]);

  const moved = useMemo<CommandPaletteCommand[]>(() => {
    if (needle.length < MIN_QUERY) return [];
    return [...(transactions ?? [])]
      .filter(({ values }) => `${values.payee} ${values.accountName} ${values.category}`.toLowerCase().includes(needle))
      .sort((a, b) => b.values.date.localeCompare(a.values.date))
      .slice(0, MOST_TRANSACTIONS)
      .map(({ id, values }) => ({ id: `transaction-${id}`, label: `${values.payee} · ${cad(values.amount)}`, description: `${shortDate(values.date)}, ${values.accountName}, ${values.category}`, icon: "receipt_long", onSelect: () => onOpen(besidePath("transactions", id)) }));
  }, [needle, transactions, onOpen]);

  const groups = useMemo<CommandPaletteGroup[]>(() => {
    const matches = (command: CommandPaletteCommand) => !needle || `${command.label} ${command.description ?? ""} ${(command.keywords ?? []).join(" ")}`.toLowerCase().includes(needle);
    const reports: CommandPaletteCommand[] = needle.length < MIN_QUERY ? [] : FAMILY_REPORTS.map((report) => ({ id: `report-${report.id}`, label: report.title, description: "Report", icon: report.icon, onSelect: () => router.push(reportPath(report.id)) }));
    const pageCommands: CommandPaletteCommand[] = pages.map((page) => ({ id: `page-${page.key}`, label: page.label, icon: page.icon, description: page.href === pathname ? "You are here" : "Page", onSelect: () => router.push(page.href) }));
    const ask: CommandPaletteCommand[] = needle
      ? [
          {
            id: "ask",
            label: query.trim(),
            description: "Get an answer from Rift AI",
            icon: "auto_awesome",
            /* The site search's own chip, so the row points at what answers it. */
            trailing: <AskChip assistant="Rift AI" />,
            onSelect: () => {
              setChatOpen(true);
              send(query.trim());
            },
          },
        ]
      : [];
    return [
      { label: "Records", commands: records },
      { label: "Transactions", commands: moved },
      { label: "Reports", commands: reports.filter(matches) },
      { label: "Pages", commands: pageCommands.filter(matches) },
      { label: "Actions", commands: actions.filter(matches) },
      { label: "Ask", commands: ask },
    ].filter((group) => group.commands.length > 0);
  }, [records, moved, pages, pathname, actions, needle, query, router, setChatOpen, send]);

  return (
    <CommandPalette
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) setQuery("");
      }}
      groups={groups}
      placeholder="Search accounts, people, bills, pages, or ask"
      emptyMessage="No matches. Try an account, a payee or a page."
      hotkey
      manualFiltering
      onSearchChange={setQuery}
    />
  );
}
