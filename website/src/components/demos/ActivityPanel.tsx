"use client";

/**
 * The Rift demo's activity: every change to the orders, newest first, whoever made
 * it (you on the page, you on the assistant's card, or an agent over
 * MCP), each with its own Undo while it still stands. It is the bar's bell, so the
 * bell only ever reports something real. Read from the page's change log
 * (OrderEditsProvider's `events`, the store's once paired); drawn with the
 * library's NotificationCenter and NotificationItem.
 */

import { Button } from "rift-ds/components/Button/Button";
import { NotificationCenter, NotificationItem } from "rift-ds/components/NotificationCenter/NotificationCenter";
import { formatRelative } from "rift-ds/format";
import { useOrderEdits } from "@/components/templates/MerchantSales/orderEdits";
import { ORDER_ACTIONS, type ChangeEvent } from "@/lib/order-actions";

/** How many changes the panel lists. */
const MAX_SHOWN = 20;

type Change = Extract<ChangeEvent, { kind: "change" }>;

const who = (change: Change) =>
  change.source === "mcp" ? `${change.client ?? "Your agent"}, over MCP` : change.source === "chat" ? "You, on Rift AI's card" : "You, on the page";

/** The changes, newest first, with whether each was undone, and how many arrived since `seenAt`. */
export function useActivity(seenAt: number) {
  const { events } = useOrderEdits();
  const undone = new Set(events.flatMap((event) => (event.kind === "undo" ? [event.change] : [])));
  const changes = events.filter((event): event is Change => event.kind === "change").reverse();
  return { changes: changes.slice(0, MAX_SHOWN).map((change) => ({ change, undone: undone.has(change.id) })), unread: changes.filter((change) => change.at > seenAt).length };
}

export function ActivityPanel({ seenAt, onSeen, seeAllHref, onShow }: { seenAt: number; onSeen: () => void; /** The Activity page, which lists every change and undo. */ seeAllHref: string; /** Takes the reader to the orders a change touched. */ onShow?: (ids: string[]) => void }) {
  const { undoChange } = useOrderEdits();
  const { changes, unread } = useActivity(seenAt);
  return (
    <NotificationCenter
      title="Activity"
      unreadCount={unread}
      /* Offered only once there is a change to mark, so the header never holds a menu with nothing to do. */
      onMarkAllRead={changes.length > 0 ? onSeen : undefined}
      markAllLabel="Mark all seen"
      seeAllHref={seeAllHref}
      emptyStateLabels={{ title: "No changes yet", description: "Changes to the orders show here, from the page, the assistant or an agent, each with its Undo." }}
    >
      {changes.map(({ change, undone }) => {
        const action = ORDER_ACTIONS[change.action];
        const count = change.ids.length;
        return (
          <NotificationItem
            key={change.id}
            media={change.source === "mcp" ? "smart_toy" : action.icon}
            title={`${count.toLocaleString("en-US")} ${count === 1 ? "order" : "orders"} ${action.done}`}
            time={formatRelative(change.at, { style: "short" })}
            unread={change.at > seenAt}
            /* Show takes the reader to the orders it touched, from any page; Undo takes it back while it stands. */
            actions={
              <>
                {onShow && <Button /* density: compact by design, an action on an activity row */ variant="secondary" tone="neutral" size="compact" label="Show" onClick={() => onShow(change.ids)} />}
                {undone ? null : <Button /* density: compact by design, an action on an activity row */ variant="tertiary" size="compact" iconLeft="undo" label="Undo" onClick={() => undoChange(change.id, "bar")} />}
              </>
            }
          >
            {undone ? `${who(change)}. Undone.` : `${who(change)}.`}
          </NotificationItem>
        );
      })}
    </NotificationCenter>
  );
}
