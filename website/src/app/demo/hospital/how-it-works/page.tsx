/**
 * /demo/hospital/how-it-works: the Hospital demo's one page on how it works, the
 * page every demo has (components/demos/HowItWorks.tsx), drawn from this demo's own app.
 */

import type { Metadata } from "next";
import { PageHeader } from "rift-ds/components/PageHeader/PageHeader";
import { Stack } from "rift-ds/components/Stack/Stack";
import { HowItWorks, type DemoGuide } from "@/components/demos/HowItWorks";
import { HOSPITAL_CODE_PREFIX, HOSPITAL_PATH, hospitalApp } from "@/lib/demos/hospital/features";

export const metadata: Metadata = { title: "How it works" };

const GUIDE: DemoGuide = {
  app: hospitalApp,
  what: "An emergency department\u2019s front desk over one fictional evening of patients. Check them in and triage them yourself, ask Rift AI, or connect an agent such as Claude: every change shows everywhere at once, with who made it.",
  onPage: "Check a patient in, then triage them.",
  changes: [
    { action: "check-in", what: "Olivia Bergstr\u00f6m checked in" },
    { action: "triage", what: "Tomasz Kowalczyk triaged" },
    { action: "print-armband", what: "Jayden Thompson\u2019s armband printed" },
  ],
  codePrefix: HOSPITAL_CODE_PREFIX,
  specPath: `${HOSPITAL_PATH}/how-it-works/spec`,
  /* The first thing the app's own features say to try that makes a change. */
  ask: hospitalApp.features.flatMap((feature) => feature.prompts).find((prompt) => prompt.action)!.say,
};

export default function HospitalHowItWorksPage() {
  return (
    <Stack gap="1000">
      <PageHeader title="How it works" description={GUIDE.what} breadcrumbFromBar />
      <HowItWorks {...GUIDE} />
    </Stack>
  );
}
