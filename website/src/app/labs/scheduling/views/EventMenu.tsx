"use client";

/**
 * The right-click menu over a scheduling view, built on the library's
 * ContextMenu. On an event it offers Open, Edit, Duplicate, the colours
 * (the event's own ticked) and Delete; on empty time, whatever the station passes as `emptyItems` (New
 * event). It opens with a right-click, the keyboard's menu key or Shift+F10
 * on a focused event, and a finger held on an event until it lifts and then
 * let go (useScheduleDrag sends that hold as a right-click).
 *
 * One menu serves the whole view: it reads which event was pressed from the
 * element under the press (`data-event-id`, or `data-event-ref` on a row
 * that repeats an event, and the timeline's `data-event-key`). A press
 * inside an open event panel is the panel's own, and keeps the browser's
 * menu (a text field's Paste).
 */

import React, { useState } from "react";
import { ContextMenu } from "rift-ds/components/ContextMenu/ContextMenu";
import type { DropdownMenuEntry } from "rift-ds/components/DropdownMenu/DropdownMenu";
import { ACCENT_TOKEN, SCHEDULE_COLORS, type ScheduleColor } from "../engine/model";
import styles from "./EventPanel.module.css";

/** What a right-click landed on: an event, and its timeline key when it has one. */
export interface MenuTarget {
  id: string;
  key?: string;
}

const COLOR_WORD: Record<ScheduleColor, string> = {
  neutral: "Grey",
  coral: "Coral",
  violet: "Violet",
  cobalt: "Cobalt",
  amber: "Amber",
  gold: "Gold",
  mint: "Mint",
};

interface EventMenuProps {
  children: React.ReactNode;
  className?: string;
  /** The event's current colour, for the ticked swatch; null when the id is not an event the menu acts on (a draft). */
  colorOf: (id: string) => ScheduleColor | null;
  onOpen: (target: MenuTarget) => void;
  onEdit: (target: MenuTarget) => void;
  onDuplicate: (id: string) => void;
  onColor: (id: string, color: ScheduleColor) => void;
  onDelete: (id: string) => void;
  /** The menu on empty time. */
  emptyItems: DropdownMenuEntry[];
  label?: string;
}

export function EventMenu({
  children,
  className,
  colorOf,
  onOpen,
  onEdit,
  onDuplicate,
  onColor,
  onDelete,
  emptyItems,
  label = "Event actions",
}: EventMenuProps) {
  const [target, setTarget] = useState<MenuTarget | null>(null);
  const color = target ? colorOf(target.id) : null;

  const items: DropdownMenuEntry[] =
    target && color
      ? [
          { label: "Open", icon: "open_in_new", onClick: () => onOpen(target) },
          { label: "Edit", icon: "edit", onClick: () => onEdit(target) },
          { label: "Duplicate", icon: "content_copy", onClick: () => onDuplicate(target.id) },
          { type: "separator" },
          {
            // A group, not a submenu: ContextMenu tracks keyboard focus only at its top level, so the
            // arrows reach every colour here and would reach none inside a submenu.
            type: "group",
            label: "Colour",
            items: SCHEDULE_COLORS.map((c) => ({
              label: COLOR_WORD[c],
              selected: c === color,
              icon: <span className={styles.optionSwatch} style={{ ["--lab-accent" as string]: ACCENT_TOKEN[c] }} />,
              onClick: () => onColor(target.id, c),
            })),
          },
          { type: "separator" },
          { label: "Delete", icon: "delete", destructive: true, shortcut: "Del", onClick: () => onDelete(target.id) },
        ]
      : emptyItems;

  return (
    <ContextMenu
      items={items}
      aria-label={label}
      className={className}
      onContextMenu={(event) => {
        const el = (event.target as HTMLElement).closest<HTMLElement>("[data-event-id], [data-event-ref]");
        const id = el?.dataset.eventId ?? el?.dataset.eventRef;
        setTarget(id ? { id, key: el?.dataset.eventKey } : null);
      }}
    >
      <div
        onContextMenuCapture={(event) => {
          // An open panel's own right-click: the browser's menu, not the view's.
          if ((event.target as HTMLElement).closest('[role="dialog"]')) event.stopPropagation();
        }}
      >
        {children}
      </div>
    </ContextMenu>
  );
}
