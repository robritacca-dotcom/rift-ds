"use client";

/** The Rift demo's Activity and Permissions pages: the demos' own (agentPages.tsx), under this demo's header and its way of connecting an agent. */

import { DemoActivity, DemoPermissions } from "./agentPages";
import { DemoPageHeader, pageOf, useRiftConnect } from "./RiftDemo";

/** Activity: every change to the orders, whoever made it. */
export function RiftDemoActivity() {
  return <DemoActivity header={DemoPageHeader} description={pageOf("activity").description} today={new Date().toISOString().slice(0, 10)} />;
}

/** Permissions: every agent, Rift AI first, and what each may do. */
export function RiftDemoPermissions() {
  return <DemoPermissions header={DemoPageHeader} connect={useRiftConnect()} />;
}
