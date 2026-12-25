"use client";

/** The Rift demo's Activity and Permissions pages: the demos' own (agentPages.tsx), under this demo's header and its way of connecting an agent. */

import { DemoActivity, DemoPermissions } from "./agentPages";
import { ActivityActions, ActivityOpening, useRiftActivity } from "./riftActivity";
import { DemoPageHeader, useDemo, useRiftConnect } from "./RiftDemo";

/** Activity: what waits for the person, and everything the agents did, Rift AI and the outside ones alike, each with the person it worked for. */
export function RiftDemoActivity() {
  const { beside, setBeside, showChange } = useDemo();
  const { waiting, closed, made, tab, setTab, openId, setOpenId, find } = useRiftActivity();
  return (
    <DemoActivity
      record={{ open: Boolean(beside), close: () => setBeside(null) }}
      agentsOnly
      header={DemoPageHeader}
      today={new Date().toISOString().slice(0, 10)}
      opened={{ id: openId, set: setOpenId }}
      panel={{
        needsYou: true,
        tab,
        onTabChange: setTab,
        /* What the change log has no line for (a request, and one that ended with no change), and several changes made in one go, which it words as one sentence. */
        more: [...waiting, ...closed.filter((item) => !made.has(item.id) || (item.steps && item.source !== "page"))],
        panelOf: (entry) => <ActivityOpening item={entry} />,
        actionsOf: (entry, where) => {
          const item = find(entry.id);
          return item ? <ActivityActions item={item} here={where === "panel"} onShow={showChange} /> : null;
        },
      }}
    />
  );
}

/** Permissions: every agent, Rift AI first, and what each may do. */
export function RiftDemoPermissions() {
  return <DemoPermissions header={DemoPageHeader} connect={useRiftConnect()} described={false} />;
}
