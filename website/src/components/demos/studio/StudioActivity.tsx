"use client";

/**
 * Fernwork Studio's Activity page: the demos' own (components/demos/agentPages.tsx),
 * over the studio's log. It holds only what was done in this visit, so it opens
 * empty, fills as the demo is used, and empties on a reset. The same log is the
 * `activity` table Rift AI and an agent read, so "what did Claude change?" is
 * answered from the lines a person sees here.
 */

import { STUDIO_LOCALE } from "@/data/studio-ledger";
import { DemoActivity } from "../agentPages";
import { useStudioRecords } from "./records";
import { StudioPageHeader, pageOf, useStudio } from "./StudioDemo";

export function StudioActivity() {
  const { today } = useStudioRecords();
  const { beside, setBeside } = useStudio();
  return <DemoActivity record={{ open: Boolean(beside), close: () => setBeside(null) }} header={StudioPageHeader} description={pageOf("activity").description} locale={STUDIO_LOCALE} today={today} />;
}
