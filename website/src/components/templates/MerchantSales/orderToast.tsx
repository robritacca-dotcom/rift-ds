"use client";

/**
 * The one toast an order change lands with, whoever made it: the person from the
 * page's bar, Rift AI once the reader confirms its card, or an agent over MCP
 * (agent-ready.md rule 5, actions and toasts match both ways). The positive
 * status, the change in words, then Show (the orders it touched, filtered and
 * pulsed on the Orders table) and Undo, always last. Only the words differ: the
 * page writes them, and an agent's name leads its own.
 *
 * A toast is keyed by the change it stands for, so a card that is undone from
 * its own Undo withdraws the toast for the same change, and the two never both
 * offer a way back.
 *
 * A host with a list of every change (the Rift demo's Activity) says how one lands
 * through `ChangeLandingContext`: with no toast while the reader is already looking
 * at the change, and otherwise in the list's own words, with the way to the
 * Activity page and to the chat in place of Show. With no host it lands as it always has.
 */

import React, { createContext, useCallback, useContext } from "react";
import { Button } from "rift-ds/components/Button/Button";
import { Stack } from "rift-ds/components/Stack/Stack";
import { useToast } from "rift-ds/components/Toast/Toast";
import { MOTION_ACTION_DISMISS_MS } from "rift-ds/tokens/motion";
import { nextView } from "@/lib/demos/engine/table-change";
import { flashRows } from "./chatFocus";
import type { TableBridge } from "./MerchantChat";

/** Filters a drawn Orders table to these orders and pulses their rows, scrolled into view. */
export function showOrdersIn(table: TableBridge, ids: string[]) {
  table.applyView(
    nextView(table.view, { search: "", filters: [{ column: "orderId", operator: "isAnyOf", value: ids }], sorts: null, visibleColumns: null, pinnedColumns: null, grouping: [], density: null }),
  );
  requestAnimationFrame(() => requestAnimationFrame(() => flashRows(ids, { scroll: true })));
}

/** The toast standing for each change, by the change's key, so its card can withdraw it. */
const toastOf = new Map<string, string>();

export type OrderChangeToast = {
  /** The change the toast stands for, so its card can withdraw it. */
  key?: string;
  /** The changes it announces, by id, and who made them, for a host that decides how a change lands. */
  changes?: string[];
  source?: "chat" | "mcp";
  /** A headline over the description. */
  title?: string;
  icon?: string;
  /** The change in words: "4 orders marked fulfilled." */
  description: string;
  /** `info` for a toast that only says what was undone. */
  variant?: "positive" | "info";
  /** Holds the timer while the reader is away, for a change made from another app. */
  holdWhileAway?: boolean;
  /** Shows the orders it touched; omitted when there are none to show. */
  onShow?: () => void;
  /** Something waits for the reader: takes them to where it is answered. */
  onReview?: () => void;
  /** Opens the change on the Activity page, and takes it up in the chat. */
  onActivity?: () => void;
  onChat?: () => void;
  /** Reverses the change, by the same path the change's own Undo takes; omitted once there is nothing to undo. */
  onUndo?: () => void;
  /** "Undo both", for several changes made in one go. */
  undoLabel?: string;
};

/** How a host lands a change: the toast to show, or null for none. */
export const ChangeLandingContext = createContext<((change: OrderChangeToast) => OrderChangeToast | null) | null>(null);

export function useOrderChangeToast() {
  const landing = useContext(ChangeLandingContext);
  const { toast, dismiss } = useToast();
  const show = useCallback(
    (change: OrderChangeToast) => {
      const landed = change.changes && landing ? landing(change) : change;
      if (!landed) return "";
      const { key, title, icon, description, variant = "positive", holdWhileAway = false, onShow, onUndo, undoLabel = "Undo" } = landed;
      const ways = [
        { label: "Review", icon: "front_hand", press: landed.onReview },
        { label: "Activity", icon: "history", press: landed.onActivity },
        { label: "Chat", icon: "chat_bubble", press: landed.onChat },
        { label: "Show", icon: undefined, press: onShow },
      ].filter((way) => way.press);
      let toastId = "";
      toastId = toast({
        variant,
        title,
        icon,
        description,
        duration: MOTION_ACTION_DISMISS_MS,
        holdWhileAway,
        action:
          ways.length || onUndo ? (
            <Stack direction="row" gap="200">
              {ways.map((way) => (
                <Button
                  key={way.label}
                  /* density: compact by design, a toast's action */
                  variant="secondary"
                  tone="neutral"
                  size="compact"
                  iconLeft={way.icon}
                  label={way.label}
                  onClick={() => {
                    way.press!();
                    dismiss(toastId);
                  }}
                />
              ))}
              {onUndo ? (
                <Button
                  /* density: compact by design, a toast's action */
                  variant="secondary"
                  tone="neutral"
                  size="compact"
                  iconLeft="undo"
                  label={undoLabel}
                  onClick={() => {
                    if (key) toastOf.delete(key);
                    onUndo();
                    dismiss(toastId);
                  }}
                />
              ) : null}
            </Stack>
          ) : undefined,
      });
      if (key) toastOf.set(key, toastId);
      return toastId;
    },
    [toast, dismiss, landing],
  );
  /* The change was undone another way (its card's Undo): its toast goes, so only one way back is ever offered. */
  const withdraw = useCallback(
    (key: string) => {
      const toastId = toastOf.get(key);
      if (!toastId) return;
      toastOf.delete(key);
      dismiss(toastId);
    },
    [dismiss],
  );
  return { show, withdraw };
}
