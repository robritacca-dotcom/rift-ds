"use client";

/**
 * The Rift demo's bell: its activity (riftActivity.tsx), newest first, in the
 * Activity page's own three tabs. Every change is here, whoever made it (you on
 * the page, you on Rift AI's card, or an agent over MCP), with every request that
 * waits for you, each with the buttons it has on the Activity page. Drawn with the
 * library's NotificationCenter and NotificationItem. Under the visit's own changes
 * it lists the latest of the seeded year (lib/demos/rift-history.ts), already seen.
 * Marking it read takes the dots off and empties nothing: every change stays
 * listed, and a request is counted until it is answered.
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

/** How many lines the panel lists; the Activity page has the rest. */
const MAX_SHOWN = 6;

const SEE_ALL: Record<ActivityLogTab, string> = { all: "See all", needs: "See what needs you", closed: "See closed" };

const markOf = (item: RiftActivityItem) => (item.source === "assistant" ? <BrandMark /> : item.source === "agent" ? <AgentMark name={item.client ?? "Agent"} /> : isRiftAction(item.action) ? RIFT_ACTIONS[item.action].icon : "edit");

/** How many changes and requests arrived since `seenAt`. */
export function useUnreadActivity(seenAt: number) {
  const { waiting, closed } = useRiftActivity();
  return [...waiting, ...closed].filter((item) => Date.parse(item.at) > seenAt).length;
}

export function ActivityPanel({ seenAt, onSeen, seeAllHref, onShow }: { seenAt: number; onSeen: () => void; /** The Activity page, which keeps every agent's change. */ seeAllHref: string; /** Takes the reader to the records a change touched. */ onShow: (ids: string[]) => void }) {
  const { waiting, closed, tab, setTab, openActivity, review } = useRiftActivity();
  const unread = useUnreadActivity(seenAt);
  const inBrowser = useInBrowser();
  const earlier: RiftActivityItem[] = !inBrowser ? [] : riftHistory().slice(0, MAX_SHOWN).map(({ entry, ids }) => ({ ...entry, ids }));
  const newest = (list: RiftActivityItem[]) => [...list].sort((a, b) => b.at.localeCompare(a.at));
  /* A request is never pushed out by newer changes. */
  const asked = tab === "closed" ? [] : waiting.slice(0, MAX_SHOWN);
  const items = tab === "needs" ? asked : newest([...asked, ...newest([...closed, ...earlier]).slice(0, MAX_SHOWN - asked.length)]);
  const seeded = new Set(earlier.map(({ id }) => id));
  return (
    <NotificationCenter
      title="Activity"
      unreadCount={unread}
      tabs={[
        { value: "all", label: "All" },
        { value: "needs", label: "Needs you", attention: true, ...(waiting.length ? { count: waiting.length } : {}) },
        { value: "closed", label: "Closed" },
      ]}
      value={tab}
      onValueChange={(next) => /* reach: control activity.tab */ setTab(next as ActivityLogTab)}
      onMarkAllRead={onSeen}
      /* Half the window: these rows are tall, and the list scrolls. */
      maxHeight="max(50dvh, 400px)"
      /* The page opens on the tab picked here, so the link says which. */
      seeAllLabel={SEE_ALL[tab]}
      seeAllHref={seeAllHref}
      emptyStateLabels={
        tab === "needs"
          ? { title: "Nothing needs you", description: "Requests from Rift AI and your agents wait here until you answer." }
          : { title: "Nothing yet", description: "New changes show here, whether you, Rift AI or an agent made them." }
      }
    >
      {items.map((item) => (
        <NotificationItem
          key={item.id}
          media={markOf(item)}
          title={item.title}
          time={formatRelative(item.at, { style: "short" })}
          unread={!seeded.has(item.id) && Date.parse(item.at) > seenAt}
          /* A press anywhere on the row opens it, as its first button does. */
          onSelect={() => /* reach: control activity.open */ (item.waiting ? review(item.id) : void openActivity(item.id))}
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
