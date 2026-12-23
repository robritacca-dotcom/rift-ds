"use client";

/** The Rift demo's Activity and Permissions pages: the demos' own (agentPages.tsx), under this demo's header and its way of connecting an agent. */

import { DemoActivity, DemoPermissions } from "./agentPages";
import { DemoPageHeader, useRiftConnect } from "./RiftDemo";

/** Activity: everything the agents did, Rift AI and the outside ones alike, each with the person it worked for. */
export function RiftDemoActivity() {
  return <DemoActivity agentsOnly header={DemoPageHeader} today={new Date().toISOString().slice(0, 10)} />;
}

/** Permissions: every agent, Rift AI first, and what each may do. */
export function RiftDemoPermissions() {
  return <DemoPermissions header={DemoPageHeader} connect={useRiftConnect()} described={false} />;
}
