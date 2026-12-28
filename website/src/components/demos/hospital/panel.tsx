"use client";

/**
 * A visit or a patient, opened beside the page: what is on file, in the
 * panel's sections, and what can be done, in its foot. Each button is one of
 * the app's own actions (lib/demos/hospital/features.ts), so Rift AI and an
 * agent do the same.
 */

import { useMemo } from "react";
import { usePathname } from "next/navigation";
import { AppActionButton, useAppAction, useAppRecords } from "rift-ds/app/client";
import { Dropdown } from "rift-ds/components/Dropdown/Dropdown";
import { Link } from "rift-ds/components/Link/Link";
import { Stack } from "rift-ds/components/Stack/Stack";
import { recordFacts, type PanelRecord, type RecordParts } from "@/components/demos/recordPanel";
import { useTemplateDensity } from "@/components/templates/TemplateShell/useTemplateLayout";
import { TRIAGE_LEVELS } from "@/data/hospital-ledger";
import { HOSPITAL_PATH, clockTime, type PatientValues, type VisitValues } from "@/lib/demos/hospital/features";
import { CardBadge, LevelBadge, StatusBadge, besideHref, cardLine, reassessText, waitText } from "./shared";

type Size = "default" | "compact";

/** The record an address names: `?open=kind:id` on any page of the demo. */
export const recordAt = (href: string): PanelRecord | null => {
  const [path, query] = href.split("?");
  const open = query && path.startsWith(HOSPITAL_PATH) ? new URLSearchParams(query).get("open") : null;
  if (!open) return null;
  const [kind, ...rest] = open.split(":");
  return kind === "visits" || kind === "patients" ? { page: kind, id: rest.join(":") } : null;
};

/** A record's own page, and the list it is shown beside. */
export const recordPath = (kind: string, id: string) => `${HOSPITAL_PATH}/${kind}/${encodeURIComponent(id)}`;
export const listPath = (kind: string) => (kind === "patients" ? `${HOSPITAL_PATH}/patients` : `${HOSPITAL_PATH}/check-in`);

const fullDate = (date: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString("en-CA", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" });

/** The stages a waiting patient stands at, which are the Triage board's columns and the table's groups: the queue, then a level. */
const QUEUE_STAGE = "queue";
const STAGE_OPTIONS = [{ value: QUEUE_STAGE, label: "Waiting for triage" }, ...TRIAGE_LEVELS.map((row) => ({ value: String(row.level), label: `${row.level} ${row.name}` }))];

/**
 * A waiting patient's status, as a control: the same value the Triage table groups by and the board draws as a column,
 * so changing it here moves the row and the card. Out of the queue it is a triage, which opens on that level for the
 * vital signs; between levels it is a reassessment, which opens on that level for the nurse's reason; back to the queue
 * clears a triage made in error.
 */
export function VisitStage({ id, level, size }: { id: string; level: number | null; size: Size }) {
  const triage = useAppAction("triage", { label: "Triage" });
  const reassess = useAppAction("reassess", { label: "Reassess" });
  const back = useAppAction("return-to-triage", { label: "Send back to triage" });
  return (
    <>
      <Dropdown /* reach: action triage, action reassess, action return-to-triage */
        aria-label="Status"
        size={size}
        value={level === null ? QUEUE_STAGE : String(level)}
        options={STAGE_OPTIONS}
        onValueChange={(next) => {
          if (next === (level === null ? QUEUE_STAGE : String(level))) return;
          if (next === QUEUE_STAGE) return back.run({ records: [id] });
          (level === null ? triage : reassess).run({ records: [id], startWith: { level: next } });
        }}
      />
      {triage.dialog}
      {reassess.dialog}
      {back.dialog}
    </>
  );
}

/** What the panel shows for the record open in it, or null while it is still arriving. */
export function useRecordParts(record: PanelRecord | null, size: Size): RecordParts | null {
  const pathname = usePathname();
  const { records: visits } = useAppRecords<VisitValues>("visits");
  const { records: patients } = useAppRecords<PatientValues>("patients");
  return useMemo(() => {
    if (!record) return null;
    const none = "Not on file";
    if (record.page === "visits") {
      const visit = visits?.find((row) => row.id === record.id)?.values;
      if (!visit) return null;
      const patient = patients?.find((row) => row.id === visit.patient)?.values;
      const waiting = visit.status === "Waiting for triage" || visit.status === "Waiting to be seen";
      return {
        title: visit.patientName,
        description: `${visit.complaint}, arrived ${clockTime(visit.arrived)}`,
        banner: visit.pastTarget ? { variant: "warning", title: "Waiting past the level's time", description: `Waited ${waitText(visit.waited ?? 0)} at level ${visit.level}.` } : null,
        sections: [
          {
            id: "visit",
            title: "This visit",
            body: recordFacts(size, [
              /* While they wait, the status is theirs to change here, and the Triage table and board follow it. */
              { term: "Status", details: waiting ? <VisitStage id={record.id} level={visit.level} size={size} /> : (visit.disposition ?? <StatusBadge status={visit.status} />) },
              { term: "Complaint", details: visit.complaint },
              { term: "Arrived", details: `${clockTime(visit.arrived)}, ${visit.mode.toLowerCase()}` },
              { term: waiting ? "Waiting" : "Waited", details: visit.status === "In care" ? "Seen" : waitText(visit.waited ?? 0) },
              { term: "Area", details: visit.area },
              { term: "Armband", details: visit.armband ? "On" : "Not printed" },
            ], false, "facts"),
          },
          {
            id: "triage",
            title: "Triage",
            body:
              visit.level === null
                ? recordFacts(size, [{ term: "Level", details: <LevelBadge level={null} /> }], false, "facts")
                : recordFacts(size, [
                    { term: "Level", details: <LevelBadge level={visit.level} /> },
                    ...(visit.overrideReason ? [{ term: "Calculated", details: `${visit.calculated}, overridden: ${visit.overrideReason.toLowerCase()}` }] : []),
                    { term: "Triaged", details: visit.triagedAt ? clockTime(visit.triagedAt) : "" },
                    ...(reassessText(visit.reassessDue) ? [{ term: "Reassess", details: reassessText(visit.reassessDue) }] : []),
                    { term: "Heart rate", details: `${visit.heartRate} a minute` },
                    { term: "Blood pressure", details: `${visit.systolic}/${visit.diastolic}` },
                    { term: "Temperature", details: `${visit.temperature} °C` },
                    { term: "Breathing", details: `${visit.respRate} a minute` },
                    { term: "Oxygen", details: `${visit.oxygen}%` },
                    { term: "Pain", details: `${visit.pain} of 10${visit.pain ? `, ${visit.painSite?.toLowerCase()}, ${visit.painKind?.toLowerCase()}` : ""}` },
                    { term: "Coma scale", details: String(visit.gcs) },
                  ], false, "facts"),
          },
          {
            id: "patient",
            title: "Patient",
            aside: true,
            body: recordFacts(size, [
              { term: "On file", details: <Link size={size} href={besideHref(pathname, "patients", visit.patient)}>{visit.patientName}</Link> },
              { term: "Age", details: patient ? `${patient.age}, ${patient.sex.toLowerCase()}` : "" },
              { term: "Allergies", details: patient?.allergies ?? "None on file" },
              { term: "Registration", details: visit.missing ? `Missing ${visit.missing.toLowerCase()}` : "Complete" },
            ], !patient, "facts"),
          },
        ],
      };
    }
    const found = patients?.find((row) => row.id === record.id);
    if (!found) return null;
    const patient = found.values;
    const tonight = visits?.find((row) => row.values.patient === found.id && row.values.status !== "Left without being seen");
    return {
      title: patient.name,
      description: `${patient.age}, ${patient.sex.toLowerCase()}, born ${fullDate(patient.born)}`,
      banner: patient.cardStatus === "wrong-version" ? { variant: "error", title: "The version code is out of date", description: "Ask for their newest card and correct the version code, then check it again." } : patient.cardStatus === "invalid" ? { variant: "error", title: "That is not a health number", description: "It was likely mistyped. Correct it from the card, then check it again." } : patient.cardStatus === "expired" ? { variant: "warning", title: "The card has expired", description: "They are still covered tonight. Remind them to renew it." } : null,
      sections: [
        {
          id: "coverage",
          title: "Health card",
          body: recordFacts(size, [
            { term: "Card", details: cardLine(patient) },
            { term: "Check", details: <CardBadge status={patient.cardStatus} /> },
            { term: "Record number", details: found.id },
          ], false, "facts"),
        },
        {
          id: "contact",
          title: "Contact",
          body: recordFacts(size, [
            { term: "Phone", details: patient.phone ?? none },
            { term: "Address", details: patient.address ?? none },
            { term: "Language", details: patient.language },
            { term: "Emergency contact", details: patient.contactName ? `${patient.contactName}${patient.contactPhone ? `, ${patient.contactPhone}` : ""}` : none },
            { term: "Family doctor", details: patient.familyDoctor ?? none },
            { term: "Allergies", details: patient.allergies ?? "None on file" },
          ], false, "facts"),
        },
        {
          id: "visits",
          title: "Visits",
          aside: true,
          body: recordFacts(size, [
            { term: "Registration", details: patient.missing ? `Missing ${patient.missing.toLowerCase()}` : "Complete" },
            { term: "Tonight", details: tonight ? <Link size={size} href={besideHref(pathname, "visits", tonight.id)}>{`${tonight.values.complaint}, ${tonight.values.status.toLowerCase()}`}</Link> : "Not in the department" },
            { term: "Earlier visits", details: String(patient.pastVisits) },
          ], false, "facts"),
        },
      ],
    };
  }, [record, size, visits, patients, pathname]);
}

/** What can be done to a visit, in the panel's foot: the next step first. */
export function VisitActions({ id }: { id: string }) {
  const size = useTemplateDensity();
  const { records } = useAppRecords<VisitValues>("visits");
  const visit = records?.find((row) => row.id === id)?.values;
  if (!visit || visit.status === "Left without being seen") return null;
  return (
    <Stack direction="row" gap="200" wrap>
      {visit.status === "Waiting for triage" ? (
        <AppActionButton action="triage" records={[id]} label="Triage" iconLeft="monitor_heart" size={size} variant="primary" />
      ) : (
        <>
          <AppActionButton action="move-patient" records={[id]} label="Move" iconLeft="transfer_within_a_station" size={size} variant="primary" />
          <AppActionButton action="reassess" records={[id]} label="Reassess" iconLeft="ecg_heart" size={size} variant="secondary" tone="neutral" />
        </>
      )}
      {visit.armband ? null : <AppActionButton action="print-armband" records={[id]} label="Print armband" iconLeft="print" size={size} variant="secondary" tone="neutral" />}
      {visit.status === "In care" ? null : <AppActionButton action="mark-left" records={[id]} label="Left" iconLeft="directions_walk" size={size} variant="secondary" tone="destructive" />}
    </Stack>
  );
}

/** What can be done to a patient on file. */
export function PatientActions({ id }: { id: string }) {
  const size = useTemplateDensity();
  const { records } = useAppRecords<PatientValues>("patients");
  const { records: visits } = useAppRecords<VisitValues>("visits");
  const patient = records?.find((row) => row.id === id)?.values;
  if (!patient || !visits) return null;
  const here = visits.some((row) => row.values.patient === id && row.values.status !== "Left without being seen");
  return (
    <Stack direction="row" gap="200" wrap>
      {here ? null : <AppActionButton action="check-in" startWith={{ patient: id }} label="Check in" iconLeft="how_to_reg" size={size} variant="primary" />}
      <AppActionButton action="update-details" records={[id]} label="Update details" iconLeft="edit_note" size={size} variant={here ? "primary" : "secondary"} tone={here ? undefined : "neutral"} />
      {patient.healthNumber && patient.cardStatus === "not-checked" ? <AppActionButton action="check-card" records={[id]} label="Check card" iconLeft="badge" size={size} variant="secondary" tone="neutral" /> : null}
      <AppActionButton action="correct-card" records={[id]} label="Correct card" iconLeft="credit_card_gear" size={size} variant="secondary" tone="neutral" />
    </Stack>
  );
}
