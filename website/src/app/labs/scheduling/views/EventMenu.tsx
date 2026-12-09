"use client";

/**
 * The right-click over a scheduling view. On an event it opens the event's
 * own panel, the one a press opens, which holds every action on it (Edit,
 * Duplicate, Colour, Delete): one surface, never a menu beside it. On empty
 * time it is the library's ContextMenu with whatever the station passes as
 * `emptyItems` (New event, Go to today). Both answer a right-click, the
 * keyboard's menu key or Shift+F10 on a focused event, and a finger held
 * until it lifts and then let go (useScheduleDrag sends that hold as a
 * right-click, and holds back the browser's own long-press menu first).
 *
 * A plain click on empty time opens the same menu (the station calls
 * `openEmptyMenu` with where the click landed, and its New event then makes
 * the event there); `onEmptyMenu` hears every opening on empty time, with
 * whether a click opened it, so a right-click can forget that click's slot.
 *
 * It reads which event was pressed from the element under the press
 * (`data-event-id`, or `data-event-ref` on a row that repeats an event,
 * and the timeline's `data-event-key`). A press inside an open event panel
 * is the panel's own, and keeps the browser's menu (a text field's Paste).
 */

import React from "react";
import { ContextMenu } from "rift-ds/components/ContextMenu/ContextMenu";
import type { DropdownMenuEntry } from "rift-ds/components/DropdownMenu/DropdownMenu";

/** What a right-click landed on: an event, and its timeline key when it has one. */
export interface MenuTarget {
  id: string;
  key?: string;
}

interface EventMenuProps {
  children: React.ReactNode;
  className?: string;
  /** Whether a right-click on this id opens its panel; a draft is not an event yet, and gets the empty-time menu. */
  opens: (id: string) => boolean;
  onOpen: (target: MenuTarget) => void;
  /** The menu on empty time. */
  emptyItems: DropdownMenuEntry[];
  /** Hears the empty-time menu open: `fromClick` when openEmptyMenu opened it. */
  onEmptyMenu?: (fromClick: boolean) => void;
  label?: string;
}

/** Marks the right-click openEmptyMenu sends, so the menu knows a click opened it. */
const FROM_CLICK = new WeakSet<Event>();

/** Opens the empty-time menu of the view under a point, as a right-click there would. */
export function openEmptyMenu(x: number, y: number) {
  const event = new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: x, clientY: y });
  FROM_CLICK.add(event);
  document.elementFromPoint(x, y)?.dispatchEvent(event);
}

export function EventMenu({ children, className, opens, onOpen, emptyItems, onEmptyMenu, label = "Calendar actions" }: EventMenuProps) {
  return (
    <ContextMenu items={emptyItems} aria-label={label} className={className}>
      <div
        onContextMenuCapture={(event) => {
          // An open panel's own right-click: the browser's menu, not the view's.
          if ((event.target as HTMLElement).closest('[role="dialog"]')) event.stopPropagation();
        }}
        onContextMenu={(event) => {
          // Bubbling, so a view's own capture handler (a touch press held down) has had its say first.
          const el = (event.target as HTMLElement).closest<HTMLElement>("[data-event-id], [data-event-ref]");
          const id = el?.dataset.eventId ?? el?.dataset.eventRef;
          if (!id || !opens(id)) {
            onEmptyMenu?.(FROM_CLICK.has(event.nativeEvent));
            return;
          }
          event.preventDefault();
          event.stopPropagation();
          onOpen({ id, key: el?.dataset.eventKey });
        }}
      >
        {children}
      </div>
    </ContextMenu>
  );
}
