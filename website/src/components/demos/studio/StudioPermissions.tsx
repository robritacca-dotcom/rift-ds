"use client";

/** Fernwork Studio's Permissions page: the demos' own (components/demos/agentPages.tsx), under the studio's header and its way of connecting an agent. */

import { DemoPermissions } from "../agentPages";
import { StudioPageHeader, useStudioConnect } from "./StudioDemo";

export function StudioPermissions() {
  return <DemoPermissions header={StudioPageHeader} connect={useStudioConnect()} />;
}
