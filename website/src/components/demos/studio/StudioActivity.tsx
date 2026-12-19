"use client";

/**
 * Fernwork Studio's Activity page: the log of every change (the engine's,
 * lib/demos/engine/activity.ts, worded in lib/demos/studio/records.ts), drawn by the
 * activity block's own file (src/cli/templates/blocks/components/blocks/ActivityLog.tsx).
 * It holds only what was done in this visit, so it opens empty, fills as the demo is
 * used, and empties on a reset. It is read only: a change is undone from its toast,
 * its card or by asking.
 *
 * The same log is the `activity` table Rift AI and an agent read, so "what did
 * Claude change?" is answered from the lines a person sees here.
 */

import React from "react";
import { useAppContext } from "@/lib/demos/engine/context";
import { STUDIO_LOCALE } from "@/data/studio-ledger";
import { demoById } from "@/data/demos";
import { useTemplateDensity } from "@/components/templates/TemplateShell/useTemplateLayout";
import { activityIn, type StudioActivityRow } from "@/lib/demos/studio/tables";
import BrandMark from "@/components/BrandMark/BrandMark";
import { ActivityLog, type ActivityLogEntry } from "../../../../../src/cli/templates/blocks/components/blocks/ActivityLog";
import { agentMark } from "../AgentLogo";
import { useStudioRecords } from "./records";
import { StudioPageHeader, pageOf } from "./StudioDemo";

const STUDIO = demoById("studio")!;

/** A line of the studio's log in the pattern's own terms (ActionLogEntry, rift-ds/chat/actions). */
const entryOf = (row: StudioActivityRow): ActivityLogEntry => ({
  id: row.id,
  action: row.action,
  title: row.change,
  at: row.at,
  person: row.person,
  source: row.through === "The page" ? "page" : row.through === "Rift AI" ? "assistant" : "agent",
  ...(row.through === "The page" ? {} : { client: row.through }),
  ...(row.allowed ? { permission: row.allowed === "Always allowed" ? "always" : "once" } : {}),
  facts: row.facts.map(([label, value]) => ({ label, value })),
  ...(row.state === "undone" ? { undone: true } : {}),
  categories: row.area.split(", "),
});

export function StudioActivity() {
  useAppContext("activity-log");
  const { ledger, today } = useStudioRecords();
  return (
    <>
      <StudioPageHeader title="Activity" description={pageOf("activity").description} />
      <ActivityLog
        size={useTemplateDensity()}
        locale={STUDIO_LOCALE}
        today={today}
        entries={activityIn(ledger).map(entryOf)}
        people={STUDIO.roles.map((role) => role.person)}
        categories={STUDIO.features.map((feature) => feature.label)}
        assistantName="Rift AI"
        markOf={(entry) => (entry.source === "assistant" ? <BrandMark /> : agentMark(entry.client ?? null, "idle").logo)}
      />
    </>
  );
}
