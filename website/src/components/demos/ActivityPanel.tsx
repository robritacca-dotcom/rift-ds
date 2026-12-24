"use client";

/**
 * The Rift demo's activity: every change, newest first, whoever made it (you on
 * the page, you on Rift AI's card, or an agent over MCP), each with its own Undo
 * while it still stands. It is the bar's bell, so the bell only ever reports
 * something real. Read from the page's change log (OrderEditsProvider's
 * `events`, the store's once paired) and worded as the Activity page words it
 * (lib/demos/rift-log.ts); drawn with the library's NotificationCenter and
 * NotificationItem. Under the visit's own changes it lists the latest of the
 * seeded year (lib/demos/rift-history.ts), already seen and with no Undo. Clear
 * empties this list alone: the changes stand, and the Activity page keeps its own.
 */

import { useMemo, useSyncExternalStore } from "react";
import type { AppLogEntry } from "rift-ds/app/server";
import { Button } from "rift-ds/components/Button/Button";
import { NotificationCenter, NotificationItem } from "rift-ds/components/NotificationCenter/NotificationCenter";
import { formatRelative } from "rift-ds/format";
import { AgentMark } from "../../../../src/cli/templates/blocks/components/blocks/AgentMark";
import BrandMark from "@/components/BrandMark/BrandMark";
import { useOrderEdits } from "@/components/templates/MerchantSales/orderEdits";
import { riftHistory } from "@/lib/demos/rift-history";
import { riftLog } from "@/lib/demos/rift-log";
import { RIFT_ACTIONS, isRiftAction } from "@/lib/order-actions";

/* The seeded changes are told by how long ago they were, which a page built hours earlier gets wrong, so they are drawn in the browser alone. */
const never = () => () => {};
const useInBrowser = () => useSyncExternalStore(never, () => true, () => false);

/** How many changes the panel lists. */
const MAX_SHOWN = 20;

/** The person's own changes and those made for them: "You", "Claude, for Priya Nair". */
const who = (entry: AppLogEntry) => (entry.source === "page" ? "You, on the page" : `${entry.client}, for ${entry.person}`);
const markOf = (entry: AppLogEntry) => (entry.source === "assistant" ? <BrandMark /> : entry.source === "agent" ? <AgentMark name={entry.client ?? "Agent"} /> : isRiftAction(entry.action) ? RIFT_ACTIONS[entry.action].icon : "edit");

/** The visit's changes since the list was last cleared, newest first, each with the records it touched and the log's ids for it, and how many arrived since `seenAt`. */
export function useActivity(seenAt: number, clearedAt: number) {
  const { events } = useOrderEdits();
  return useMemo(() => {
    const changes = riftLog(events)
      .filter((entry) => !entry.undoes && Date.parse(entry.at) > clearedAt)
      .map((entry) => {
        /* A sequence is one line, and undone as one. */
        const made = events.flatMap((event) => (event.kind === "change" && (event.group ?? event.id) === entry.id ? [event] : []));
        return { entry, steps: made.map(({ id }) => id), ids: [...new Set(made.flatMap(({ ids }) => ids))] };
      });
    return { changes, unread: changes.filter(({ entry }) => Date.parse(entry.at) > seenAt).length };
  }, [events, seenAt, clearedAt]);
}

export function ActivityPanel({ seenAt, clearedAt, onSeen, onClear, seeAllHref, onShow }: { seenAt: number; clearedAt: number; onSeen: () => void; /** Empties the list, and nothing else. */ onClear: () => void; /** The Activity page, which keeps every agent's change. */ seeAllHref: string; /** Takes the reader to the records a change touched. */ onShow?: (ids: string[]) => void }) {
  const { undoChange } = useOrderEdits();
  const { changes, unread } = useActivity(seenAt, clearedAt);
  const shown = changes.slice(0, MAX_SHOWN);
  const inBrowser = useInBrowser();
  const earlier = clearedAt || !inBrowser ? [] : riftHistory().slice(0, MAX_SHOWN - shown.length);
  return (
    <NotificationCenter
      title="Activity"
      unreadCount={unread}
      /* Offered only once there is a change to mark, so the menu never holds a row with nothing to do. */
      onMarkAllRead={shown.length > 0 ? onSeen : undefined}
      markAllLabel="Mark all seen"
      onClearAll={onClear}
      seeAllHref={seeAllHref}
      emptyStateLabels={{ title: "All clear", description: "New changes show here, whether you, Rift AI or an agent made them, each with its Undo." }}
    >
      {shown.map(({ entry, steps, ids }) => (
        <NotificationItem
          key={entry.id}
          media={markOf(entry)}
          title={entry.title}
          time={formatRelative(entry.at, { style: "short" })}
          unread={Date.parse(entry.at) > seenAt}
          /* Show takes the reader to the records it touched, from any page; Undo takes it back while it stands. */
          actions={
            <>
              {onShow && <Button /* reach: tool set_table */ /* density: compact by design, an action on an activity row */ variant="secondary" tone="neutral" size="compact" label="Show" onClick={() => onShow(ids)} />}
              {entry.undone ? null : <Button /* reach: tool undo_change */ /* density: compact by design, an action on an activity row */ variant="tertiary" size="compact" iconLeft="undo" label="Undo" onClick={() => [...steps].reverse().forEach((step) => undoChange(step, "bar"))} />}
            </>
          }
        >
          {`${who(entry)}.${entry.undone ? " Undone." : ""}`}
        </NotificationItem>
      ))}
      {earlier.map(({ entry, ids }) => (
        <NotificationItem
          key={entry.id}
          media={markOf(entry)}
          title={entry.title}
          time={formatRelative(entry.at, { style: "short" })}
          actions={onShow && <Button /* reach: tool set_table */ /* density: compact by design, an action on an activity row */ variant="secondary" tone="neutral" size="compact" label="Show" onClick={() => onShow(ids)} />}
        >
          {`${who(entry)}.${entry.undone ? " Undone." : ""}`}
        </NotificationItem>
      ))}
    </NotificationCenter>
  );
}
