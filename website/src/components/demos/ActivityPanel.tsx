"use client";

/**
 * The Rift demo's bell: its activity (riftActivity.tsx), newest first, in the
 * Activity page's own three tabs. Every change is here, whoever made it (you on
 * the page, you on Rift AI's card, or an agent over MCP), with every request that
 * waits for you, each with the buttons it has on the Activity page. Drawn with the
 * library's NotificationCenter and NotificationItem. Under the visit's own changes
 * it lists the latest of the seeded year (lib/demos/rift-history.ts), already seen.
 * Clear empties this list of what is closed and nothing else: the changes stand,
 * a request still waits, and the Activity page keeps its own.
 */

import { useSyncExternalStore } from "react";
import { Badge } from "rift-ds/components/Badge/Badge";
import { NotificationCenter, NotificationItem } from "rift-ds/components/NotificationCenter/NotificationCenter";
import { formatRelative } from "rift-ds/format";
import { AgentMark } from "../../../../src/cli/templates/blocks/components/blocks/AgentMark";
import type { ActivityLogTab } from "../../../../src/cli/templates/blocks/components/blocks/ActivityLog";
import BrandMark from "@/components/BrandMark/BrandMark";
import { riftHistory } from "@/lib/demos/rift-history";
import { RIFT_ACTIONS, isRiftAction } from "@/lib/order-actions";
import { ActivityActions, useRiftActivity, whoOf, type RiftActivityItem } from "./riftActivity";

/* The seeded changes are told by how long ago they were, which a page built hours earlier gets wrong, so they are drawn in the browser alone. */
const never = () => () => {};
const useInBrowser = () => useSyncExternalStore(never, () => true, () => false);

/** How many lines the panel lists. */
const MAX_SHOWN = 20;

const markOf = (item: RiftActivityItem) => (item.source === "assistant" ? <BrandMark /> : item.source === "agent" ? <AgentMark name={item.client ?? "Agent"} /> : isRiftAction(item.action) ? RIFT_ACTIONS[item.action].icon : "edit");

/** What is closed since the list was last cleared, and how many of those arrived since `seenAt`. */
export function useClosedActivity(seenAt: number, clearedAt: number) {
  const { closed } = useRiftActivity();
  const items = closed.filter((item) => Date.parse(item.at) > clearedAt);
  return { items, unread: items.filter((item) => Date.parse(item.at) > seenAt).length };
}

export function ActivityPanel({ seenAt, clearedAt, onSeen, onClear, seeAllHref, onShow }: { seenAt: number; clearedAt: number; onSeen: () => void; /** Empties the list of what is closed, and nothing else. */ onClear: () => void; /** The Activity page, which keeps every agent's change. */ seeAllHref: string; /** Takes the reader to the records a change touched. */ onShow: (ids: string[]) => void }) {
  const { waiting, tab, setTab } = useRiftActivity();
  const { items: closed, unread } = useClosedActivity(seenAt, clearedAt);
  const inBrowser = useInBrowser();
  const earlier: RiftActivityItem[] = clearedAt || !inBrowser ? [] : riftHistory().slice(0, MAX_SHOWN).map(({ entry, ids }) => ({ ...entry, ids }));
  const items = tab === "needs" ? waiting : [...(tab === "all" ? waiting : []), ...closed, ...earlier].sort((a, b) => b.at.localeCompare(a.at)).slice(0, MAX_SHOWN);
  const seeded = new Set(earlier.map(({ id }) => id));
  return (
    <NotificationCenter
      title="Activity"
      unreadCount={unread + waiting.length}
      tabs={[
        { value: "all", label: "All" },
        { value: "needs", label: "Needs you", attention: true, ...(waiting.length ? { count: waiting.length } : {}) },
        { value: "closed", label: "Closed" },
      ]}
      value={tab}
      onValueChange={(next) => /* reach: control activity.tab */ setTab(next as ActivityLogTab)}
      /* Offered only once there is a change to mark, so the menu never holds a row with nothing to do. */
      onMarkAllRead={closed.length > 0 ? onSeen : undefined}
      markAllLabel="Mark all seen"
      onClearAll={onClear}
      seeAllHref={seeAllHref}
      emptyStateLabels={
        tab === "needs"
          ? { title: "Nothing needs you", description: "Requests from Rift AI and your agents wait here until you answer." }
          : { title: "All clear", description: "New changes show here, whether you, Rift AI or an agent made them." }
      }
    >
      {items.map((item) => (
        <NotificationItem
          key={item.id}
          media={markOf(item)}
          title={item.title}
          time={formatRelative(item.at, { style: "short" })}
          unread={item.waiting || (!seeded.has(item.id) && Date.parse(item.at) > seenAt)}
          actions={<ActivityActions item={item} onShow={onShow} />}
        >
          {`${whoOf(item)}.`}
          {/* Changes made in one go are one line, each step on its own row. */}
          {item.steps?.map((step, index) => <div key={index}>{`${index + 1}. ${step.title}`}</div>)}
          {item.outcome || item.undone ? (
            <>
              {" "}
              <Badge variant="neutral" label={item.outcome ?? "Undone"} />
            </>
          ) : null}
        </NotificationItem>
      ))}
    </NotificationCenter>
  );
}
