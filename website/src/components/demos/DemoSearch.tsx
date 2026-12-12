"use client";

/**
 * The Rift demo's search: the library's CommandPalette, opened from the app bar's
 * search and by Cmd+K (the site's palette does not mount on the demo's chromeless
 * routes). It searches what the demo holds:
 * - orders, by id, customer or product, read through the page's edits; picking one
 *   shows it alone in the Orders table and pulses its row;
 * - the demo's pages, from the registry;
 * - the demo's own actions (connect an agent, reset);
 * and a last row hands the query to Larkspur AI as a question.
 */

import React from "react";
import { useRouter, usePathname } from "next/navigation";
import { useChatWidget } from "rift-ds/chat";
import { CommandPalette, type CommandPaletteCommand, type CommandPaletteGroup } from "rift-ds/components/CommandPalette/CommandPalette";
import { ledgerRows } from "@/data/order-ledger";
import type { DemoPage } from "@/data/demos";
import { withEdit, type OrderEdits } from "@/lib/order-actions";

/** Orders shown for a query: enough to pick from, few enough to read. */
const MAX_ORDERS = 6;
/** A query shorter than this lists no orders: one letter matches thousands. */
const MIN_ORDER_QUERY = 2;

const money = (value: unknown) => (typeof value === "number" ? value.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }) : "");

export interface DemoSearchProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pages: DemoPage[];
  /** The page's edits, so an order is found as it now stands. */
  edits: OrderEdits;
  /** Shows one order in the Sales table. */
  onShowOrder: (id: string) => void;
  /** The demo's own actions, as palette commands. */
  actions: CommandPaletteCommand[];
}

export function DemoSearch({ open, onOpenChange, pages, edits, onShowOrder, actions }: DemoSearchProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { setOpen: setChatOpen, send } = useChatWidget();
  const [query, setQuery] = React.useState("");
  const needle = query.trim().toLowerCase();

  const orders = React.useMemo<CommandPaletteCommand[]>(() => {
    if (needle.length < MIN_ORDER_QUERY) return [];
    const found: CommandPaletteCommand[] = [];
    for (const row of ledgerRows()) {
      const values = withEdit(row.values, edits[row.id]);
      const haystack = `${row.id} ${values.customer} ${values.product}`.toLowerCase();
      if (!haystack.includes(needle)) continue;
      found.push({
        id: `order-${row.id}`,
        label: `${row.id} · ${values.customer}`,
        description: `${values.product}, ${money(values.netRevenue)}, ${values.status}`,
        icon: "receipt_long",
        onSelect: () => onShowOrder(row.id),
      });
      if (found.length === MAX_ORDERS) break;
    }
    return found;
  }, [needle, edits, onShowOrder]);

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
            description: "Ask Larkspur AI",
            icon: "auto_awesome",
            onSelect: () => {
              setChatOpen(true);
              send(query.trim());
            },
          },
        ]
      : [];
    return [
      { label: "Orders", commands: orders },
      { label: "Pages", commands: pageCommands.filter(matches) },
      { label: "Actions", commands: actions.filter(matches) },
      { label: "Ask", commands: ask },
    ].filter((group) => group.commands.length > 0);
    // matches reads needle, which is listed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orders, pages, pathname, actions, needle, query, router, setChatOpen, send]);

  return (
    <CommandPalette
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) setQuery("");
      }}
      groups={groups}
      placeholder="Search orders, pages, or ask"
      emptyMessage="No matches. Try an order number or a customer."
      hotkey
      manualFiltering
      onSearchChange={setQuery}
    />
  );
}
