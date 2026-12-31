/**
 * /demo/family/how-it-works: the Family demo's one page on how it works, the page
 * every demo has (components/demos/HowItWorks.tsx), drawn from this demo's own app.
 */

import type { Metadata } from "next";
import { PageHeader } from "rift-ds/components/PageHeader/PageHeader";
import { Stack } from "rift-ds/components/Stack/Stack";
import { HowItWorks, type DemoGuide } from "@/components/demos/HowItWorks";
import { FAMILY_CODE_PREFIX, FAMILY_PATH, familyApp } from "@/lib/demos/family/features";

export const metadata: Metadata = { title: "How it works" };

const GUIDE: DemoGuide = {
  app: familyApp,
  what: "A family\u2019s bank over one fictional household. Move its money yourself, ask Rift AI, or connect an agent such as Claude: every change shows everywhere at once, with who made it.",
  onPage: "Move money, pay a bill, lock a card.",
  changes: [
    { action: "move-money", what: "$50 moved to Mia\u2019s savings" },
    { action: "cancel-bill", what: "Gym membership cancelled" },
    { action: "lock-card", what: "Mia\u2019s card locked" },
  ],
  codePrefix: FAMILY_CODE_PREFIX,
  specPath: `${FAMILY_PATH}/how-it-works/spec`,
  /* The first thing the app's own features say to try that makes a change. */
  ask: familyApp.features.flatMap((feature) => feature.prompts).find((prompt) => prompt.action)!.say,
};

export default function FamilyHowItWorksPage() {
  return (
    <Stack gap="1000">
      <PageHeader title="How it works" description={GUIDE.what} breadcrumbFromBar />
      <HowItWorks {...GUIDE} />
    </Stack>
  );
}
