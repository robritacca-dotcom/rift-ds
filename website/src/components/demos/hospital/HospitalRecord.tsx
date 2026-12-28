"use client";

/**
 * A visit or a patient on a page of its own: the same record the panel beside
 * a list shows (panel.tsx draws both from one definition), with room for its
 * sections side by side and its actions in the header. The way back returns
 * to the list with the record open beside it again.
 */

import { useRouter } from "next/navigation";
import { Banner } from "rift-ds/components/Banner/Banner";
import { Button } from "rift-ds/components/Button/Button";
import { PageHeader } from "rift-ds/components/PageHeader/PageHeader";
import { Stack } from "rift-ds/components/Stack/Stack";
import { useReaderRecord } from "rift-ds/chat";
import { RecordColumns } from "@/components/demos/recordPanel";
import { useTemplateDensity } from "@/components/templates/TemplateShell/useTemplateLayout";
import { PatientActions, VisitActions, listPath, useRecordParts } from "./panel";
import { useDepartment } from "./shared";

export function HospitalRecord({ kind, id }: { kind: "visits" | "patients"; id: string }) {
  const size = useTemplateDensity();
  const router = useRouter();
  const { loading, error } = useDepartment();
  const parts = useRecordParts({ page: kind, id }, size);
  /* The record on the page is what the reader points at: "this patient" means it. */
  useReaderRecord(parts ? { id, label: parts.title, kind: kind === "visits" ? "visit" : "patient" } : null);
  const back = <Button /* reach: tool open_page */ size={size} variant="secondary" tone="neutral" label="Show beside the list" iconLeft="close_fullscreen" onClick={() => router.push(`${listPath(kind)}?beside=${encodeURIComponent(`${kind}:${id}`)}`)} />;
  if (!parts) return <>{error ? <Banner variant="error" title={error} /> : loading ? <PageHeader title="" breadcrumbFromBar /> : <Banner variant="warning" title={kind === "visits" ? "That visit is not on file." : "That patient is not on file."} />}</>;
  return (
    <>
      <PageHeader
        title={parts.title}
        description={parts.description}
        breadcrumbFromBar
        actions={
          <Stack direction="row" gap="200" wrap>
            {back}
            {kind === "visits" ? <VisitActions id={id} /> : <PatientActions id={id} />}
          </Stack>
        }
      />
      <RecordColumns parts={parts} size={size} empty="Nothing is on file yet." />
    </>
  );
}
