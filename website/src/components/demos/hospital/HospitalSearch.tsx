"use client";

/**
 * The hospital demo's search: the library's CommandPalette, opened from the
 * bar's search and by Cmd+K. It finds patients and tonight's visits by name,
 * each opening beside the page, then every page of the app and the app's own
 * actions, and a last row hands the query to Rift AI as a question.
 */

/* reach-file: control search.open, control record.panel, control chat.message, tool open_page */
import { useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useChatWidget } from "rift-ds/chat";
import { CommandPalette, type CommandPaletteCommand, type CommandPaletteGroup } from "rift-ds/components/CommandPalette/CommandPalette";
import { AskChip } from "@/components/SitePalette/AskChip";
import { besideHref, useDepartment } from "./shared";

const MIN_QUERY = 2;
const MOST = 6;

export interface HospitalSearchProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Every page of the app, as the rail lists them. */
  pages: readonly { key: string; label: string; icon: string; href: string }[];
  /** Opens an address: a record beside the page, else the page itself. */
  onOpen: (href: string) => void;
  /** The app's own actions, as palette commands. */
  actions: CommandPaletteCommand[];
}

export function HospitalSearch({ open, onOpenChange, pages, onOpen, actions }: HospitalSearchProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { setOpen: setChatOpen, send } = useChatWidget();
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const { visits, patients } = useDepartment();

  const groups = useMemo<CommandPaletteGroup[]>(() => {
    const found = needle.length >= MIN_QUERY;
    const tonight: CommandPaletteCommand[] = !found
      ? []
      : (visits ?? [])
          .filter(({ values }) => `${values.patientName} ${values.complaint}`.toLowerCase().includes(needle))
          .slice(0, MOST)
          .map(({ id, values }) => ({ id: `visit-${id}`, label: values.patientName, description: `Tonight: ${values.complaint}, ${values.status.toLowerCase()}`, icon: "emergency", onSelect: () => onOpen(besideHref(pathname, "visits", id)) }));
    const people: CommandPaletteCommand[] = !found
      ? []
      : (patients ?? [])
          .filter(({ id, values }) => `${values.name} ${id}`.toLowerCase().includes(needle))
          .slice(0, MOST)
          .map(({ id, values }) => ({ id: `patient-${id}`, label: values.name, description: `Patient, ${values.age}`, icon: "person", onSelect: () => onOpen(besideHref(pathname, "patients", id)) }));
    const matches = (command: CommandPaletteCommand) => !needle || `${command.label} ${command.description ?? ""} ${(command.keywords ?? []).join(" ")}`.toLowerCase().includes(needle);
    const pageCommands: CommandPaletteCommand[] = pages.map((page) => ({ id: `page-${page.key}`, label: page.label, icon: page.icon, description: page.href === pathname ? "You are here" : "Page", onSelect: () => router.push(page.href) }));
    const ask: CommandPaletteCommand[] = needle
      ? [{ id: "ask", label: query.trim(), description: "Get an answer from Rift AI", icon: "auto_awesome", trailing: <AskChip assistant="Rift AI" />, onSelect: () => { setChatOpen(true); send(query.trim()); } }]
      : [];
    return [
      { label: "Tonight", commands: tonight },
      { label: "Patients", commands: people },
      { label: "Pages", commands: pageCommands.filter(matches) },
      { label: "Actions", commands: actions.filter(matches) },
      { label: "Ask", commands: ask },
    ].filter((group) => group.commands.length > 0);
  }, [needle, query, visits, patients, pages, pathname, actions, onOpen, router, setChatOpen, send]);

  return (
    <CommandPalette
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) setQuery("");
      }}
      groups={groups}
      placeholder="Search patients, visits, pages, or ask"
      emptyMessage="No matches. Try a patient's name or a page."
      hotkey
      manualFiltering
      onSearchChange={setQuery}
    />
  );
}
