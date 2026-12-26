"use client";

/**
 * The Rift demo's search: the library's CommandPalette, opened from the app bar's
 * search and by Cmd+K (the site's palette does not mount on the demo's chromeless
 * routes). It searches what the demo holds:
 * - orders, by id, customer or product, read through the page's edits; picking one
 *   shows it alone in the Orders table and pulses its row;
 * - customers, products, storefronts and accounts, by name, each opening beside the
 *   page as a link to it does, the reports, saved ones first, and the plans, each
 *   opening on the calendar;
 * - the demo's pages, from the registry;
 * - the demo's own actions (connect an agent, ask Rift AI);
 * and a last row hands the query to Rift AI as a question.
 */

/* reach-file: control search.open, control record.panel, control chat.message, tool open_page */
import React from "react";
import { useRouter, usePathname } from "next/navigation";
import { useChatWidget } from "rift-ds/chat";
import { CommandPalette, type CommandPaletteCommand, type CommandPaletteGroup } from "rift-ds/components/CommandPalette/CommandPalette";
import type { DemoPage } from "@/data/demos";
import { listedRecords } from "@/lib/demos/rift-catalogue";
import { KIND_WORDS } from "@/lib/demos/rift-record-actions";
import { riftRecordPath } from "@/lib/demos/rift-records";
import { planPath } from "@/lib/demos/rift-plans";
import { REPORT_DEFAULTS, REPORT_IDS, reportName, reportPath } from "@/lib/demos/report-settings";
import type { OrderEdits } from "@/lib/order-actions";
import { findOrders } from "@/lib/demos/record-search";
import { AskChip } from "@/components/SitePalette/AskChip";
import { markOf } from "./BusinessMark";

/** Orders shown for a query: enough to pick from, few enough to read. */
const MAX_ORDERS = 6;
/** A query shorter than this lists no records. */
const MIN_QUERY = 2;
/** The records with a panel of their own, and how many of each a query lists. */
const RECORD_KINDS = ["customers", "products", "storefronts", "accounts"] as const;
const MAX_RECORDS = 4;

const money = (value: unknown) => (typeof value === "number" ? value.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }) : "");

export interface DemoSearchProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pages: DemoPage[];
  /** The page's edits, so an order is found as it now stands. */
  edits: OrderEdits;
  /** Shows one order in the Sales table. */
  onShowOrder: (id: string) => void;
  /** Opens an address: a record beside the page, a report on its own. */
  onOpen: (path: string) => void;
  /** The demo's own actions, as palette commands. */
  actions: CommandPaletteCommand[];
}

export function DemoSearch({ open, onOpenChange, pages, edits, onShowOrder, onOpen, actions }: DemoSearchProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { setOpen: setChatOpen, send } = useChatWidget();
  const [query, setQuery] = React.useState("");
  const needle = query.trim().toLowerCase();

  const orders = React.useMemo<CommandPaletteCommand[]>(() => {
    return findOrders(needle, edits, MAX_ORDERS).map(({ id, values }) => ({
      id: `order-${id}`,
      label: `${id} · ${values.customer}`,
      description: `${values.product}, ${money(values.netRevenue)}, ${values.status}`,
      icon: "receipt_long",
      onSelect: () => onShowOrder(id),
    }));
  }, [needle, edits, onShowOrder]);

  const records = React.useMemo<CommandPaletteCommand[]>(() => {
    if (needle.length < MIN_QUERY) return [];
    return RECORD_KINDS.flatMap((kind) =>
      listedRecords(kind, edits)
        .filter(({ values }) => String(values.name).toLowerCase().includes(needle))
        .slice(0, MAX_RECORDS)
        .map(({ id, values }) => ({
          id: `${kind}-${id}`,
          label: String(values.name),
          description: KIND_WORDS[kind].one.replace(/^./, (letter) => letter.toUpperCase()),
          icon: markOf(String(values.name), "row") ?? pages.find((page) => page.id === kind)?.icon,
          onSelect: () => onOpen(riftRecordPath(kind, id)),
        })),
    );
  }, [needle, edits, onOpen, pages]);

  const reports = React.useMemo<CommandPaletteCommand[]>(
    () =>
      needle.length < MIN_QUERY
        ? []
        : [
            ...listedRecords("reports", edits).map(({ id, values }) => ({ id, name: String(values.name), about: "Saved report" })),
            ...REPORT_IDS.map((id) => ({ id, name: reportName(REPORT_DEFAULTS[id]), about: "Report" })),
          ]
            .filter(({ name }) => name.toLowerCase().includes(needle))
            .map(({ id, name, about }) => ({ id: `report-${id}`, label: name, description: about, icon: "description", onSelect: () => onOpen(reportPath(id)) })),
    [needle, edits, onOpen],
  );

  const plans = React.useMemo<CommandPaletteCommand[]>(
    () =>
      needle.length < MIN_QUERY
        ? []
        : listedRecords("plans", edits)
            .filter(({ values }) => String(values.name).toLowerCase().includes(needle))
            .slice(0, MAX_RECORDS)
            .map(({ id, values }) => ({ id: `plan-${id}`, label: String(values.name), description: "On the calendar", icon: "event", onSelect: () => onOpen(planPath(id)) })),
    [needle, edits, onOpen],
  );

  const matches = (command: CommandPaletteCommand) => !needle || `${command.label} ${command.description ?? ""} ${(command.keywords ?? []).join(" ")}`.toLowerCase().includes(needle);

  const groups = React.useMemo<CommandPaletteGroup[]>(() => {
    const pageCommands = pages.map((page) => ({
      id: `page-${page.id}`,
      label: page.title,
      icon: page.icon,
      description: page.path === pathname ? "You are here" : page.description,
      onSelect: () => router.push(page.path),
    }));
    const ask: CommandPaletteCommand[] = needle
      ? [
          {
            id: "ask",
            label: query.trim(),
            description: "Get an answer from Rift AI",
            /* The site search's own chip, so the row points at what answers it. */
            trailing: <AskChip assistant="Rift AI" />,
            icon: "auto_awesome",
            onSelect: () => {
              setChatOpen(true);
              send(query.trim());
            },
          },
        ]
      : [];
    return [
      { label: "Records", commands: records },
      { label: "Reports", commands: reports },
      { label: "Plans", commands: plans },
      { label: "Orders", commands: orders },
      { label: "Pages", commands: pageCommands.filter(matches) },
      { label: "Actions", commands: actions.filter(matches) },
      { label: "Ask", commands: ask },
    ].filter((group) => group.commands.length > 0);
    // matches reads needle, which is listed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orders, records, reports, plans, pages, pathname, actions, needle, query, router, setChatOpen, send]);

  return (
    <CommandPalette
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) setQuery("");
      }}
      groups={groups}
      placeholder="Search records, orders, pages, or ask"
      emptyMessage="No matches. Try an order number, a customer or a product."
      hotkey
      manualFiltering
      onSearchChange={setQuery}
    />
  );
}
