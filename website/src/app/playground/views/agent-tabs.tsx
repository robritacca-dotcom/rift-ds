"use client";

/**
 * The playground chat's agent panel: the demo agent's tabs, with Activity and
 * Permissions drawn by the blocks' own files (src/cli/templates/blocks) over the
 * sample app (lib/sample-app.ts), which the chat's cards change. So playing the
 * "Permission and confirmation" events moves both. A few earlier lines stand in
 * the log so the panel has something to theme before anything is asked.
 */

import { useMemo } from "react";
import { createAppScript, useApp } from "rift-ds/app/client";
import { createDemoTransport, demoAgentTabs } from "rift-ds/chat/demo";
import type { ChatTransport } from "rift-ds/chat";
import { SAMPLE_LINES, SAMPLE_PERSON, startSampleApp } from "@/lib/sample-app";
import { ActivityLog, type ActivityLogEntry } from "../../../../../src/cli/templates/blocks/components/blocks/ActivityLog";
import { AppPermissionsPanel } from "../../../../../src/cli/templates/blocks/components/blocks/AppPermissionsPanel";

/** The sample app the whole playground chat acts in, for the visit. */
const sample = startSampleApp();
export const playgroundApp = sample.connection;
/** Puts the sample's records back, so an event plays the same however often it is pressed. */
export const restockPlayground = sample.restock;

/** The demo conversation, with the sample app's prompts and every press on its cards played over the app itself. */
export function createPlaygroundTransport(): ChatTransport {
  const demo = createDemoTransport();
  const app = createAppScript(playgroundApp, SAMPLE_LINES);
  const prompts = new Set(SAMPLE_LINES.map((line) => line.prompt));
  return (messages, signal) => {
    const latest = messages[messages.length - 1];
    return (latest?.change || prompts.has(latest?.content ?? "") ? app : demo)(messages, signal);
  };
}

const HOUR = 3_600_000;
/* Counted back from now, so they read as yesterday's and the day before's whenever the page opens. */
const earlier = (now: number): ActivityLogEntry[] => [
  { id: "earlier-1", action: "send-invoice", title: "INV-1040 sent", at: new Date(now - 25 * HOUR).toISOString(), person: SAMPLE_PERSON.name, source: "assistant", client: "Assistant", permission: "once", facts: [{ label: "Status", value: "Draft → Sent" }] },
  { id: "earlier-2", action: "add-expense", title: "Expense added", at: new Date(now - 27 * HOUR).toISOString(), person: SAMPLE_PERSON.name, source: "page", facts: [{ label: "Vendor", value: "Monitor" }, { label: "Amount", value: "$240.00" }] },
  { id: "earlier-3", action: "log-time", title: "Design logged", at: new Date(now - 49 * HOUR).toISOString(), person: SAMPLE_PERSON.name, source: "agent", client: "Claude", permission: "always", facts: [{ label: "Unbilled", value: "5:00 → 6:30" }] },
];

function ActivityPane() {
  const { state } = useApp();
  // eslint-disable-next-line react-hooks/purity -- read once as the pane opens, to date the sample lines
  const now = useMemo(() => Date.now(), []);
  return <ActivityLog narrow entries={[...earlier(now), ...(state?.log ?? [])]} today={new Date(now).toISOString().slice(0, 10)} />;
}

/** The demo agent's tabs, its activity and its approvals replaced by the two patterns. */
export const playgroundAgentTabs = (name: string) =>
  demoAgentTabs(name).map((tab) =>
    tab.id === "activity" ? { ...tab, content: <ActivityPane /> } : tab.id === "approvals" ? { ...tab, id: "permissions", label: "Permissions", icon: "shield_person", content: <AppPermissionsPanel narrow /> } : tab,
  );
