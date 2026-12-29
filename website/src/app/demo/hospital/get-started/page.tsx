/**
 * /demo/hospital/get-started: the way on from the Hospital demo to building with Rift, the
 * page every demo has (components/demos/GetStarted.tsx), drawn in this demo's own shell.
 */

import type { Metadata } from "next";
import { Button } from "rift-ds/components/Button/Button";
import { PageHeader } from "rift-ds/components/PageHeader/PageHeader";
import { Stack } from "rift-ds/components/Stack/Stack";
import { GET_STARTED_ABOUT, GET_STARTED_GUIDE, GetStarted } from "@/components/demos/GetStarted";

export const metadata: Metadata = { title: "Get started" };

export default function HospitalGetStartedPage() {
  return (
    <Stack gap="1000">
      <PageHeader
        title="Get started"
        description={GET_STARTED_ABOUT}
        breadcrumbFromBar
        actions={<Button /* density: a reading page's one action, drawn at the article's size */ variant="primary" label="Read the full guide" iconRight="arrow_forward" href={GET_STARTED_GUIDE} />}
      />
      <GetStarted />
    </Stack>
  );
}
