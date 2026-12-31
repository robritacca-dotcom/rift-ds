/**
 * /demo/family/how-it-works/spec: the Family demo's spec, the page every demo
 * has under its How it works (components/demos/DemoSpec.tsx), drawn from this
 * demo's own spec and app.
 */

import type { Metadata } from "next";
import { PageHeader } from "rift-ds/components/PageHeader/PageHeader";
import { Stack } from "rift-ds/components/Stack/Stack";
import { DemoSpec } from "@/components/demos/DemoSpec";
import { FAMILY_PATH, familyApp } from "@/lib/demos/family/features";
import { familySpec } from "@/lib/demos/family/spec";

export const metadata: Metadata = { title: "Spec" };

export default function FamilySpecPage() {
  return (
    <Stack gap="1000">
      <PageHeader title="Spec" description="What this demo is for, flow by flow: who uses it, what they want from it, what the app can do for them, the whole conversations it is held to, and how each of those is tested." breadcrumbFromBar />
      <DemoSpec app={familyApp} spec={familySpec} howItWorksPath={`${FAMILY_PATH}/how-it-works`} />
    </Stack>
  );
}
