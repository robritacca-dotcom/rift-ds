"use client";

/**
 * A patient, on a card in the chat: the Hospital demo's own card. The engine
 * shows any record asked about by name on its record card (rift-ds/chat's
 * AppRecordCard); this fills that same shell for a person, with what a desk or
 * a triage nurse reads first: where they are tonight, their level, their
 * allergies, and what the registration still lacks. A visit asked about is
 * shown by its patient, since it is the person the question is about.
 *
 * It reads the department's records as they stand, so a card drawn a minute
 * ago shows a triage made since. Each button is the person speaking: it sends
 * a message, and the assistant does the rest.
 */

import { hasGone } from "@/data/hospital-ledger";
import { AppRecordCard, useSay, type AppRecordCardProps } from "rift-ds/chat";
import { Badge } from "rift-ds/components/Badge/Badge";
import { Button } from "rift-ds/components/Button/Button";
import { DescriptionList } from "rift-ds/components/DescriptionList/DescriptionList";
import { Stack } from "rift-ds/components/Stack/Stack";
import { HOSPITAL_PATH, clockTime } from "@/lib/demos/hospital/features";
import { CardBadge, LevelBadge, StatusBadge, cardLine, reassessText, useDepartment, waitText } from "./shared";

type Shown = AppRecordCardProps["record"];

/** The engine's record card, drawn the Hospital's way for a patient or a visit and left as it is for anything else. */
export function HospitalRecordCard({ record }: { record: Shown }) {
  return record.entity === "patients" || record.entity === "visits" ? <PatientCard record={record} /> : <AppRecordCard record={record} />;
}

function PatientCard({ record }: { record: Shown }) {
  const say = useSay();
  const { visits, patients } = useDepartment();
  const asked = record.entity === "visits" ? visits?.find((row) => row.id === record.id) : undefined;
  const patientId = record.entity === "visits" ? asked?.values.patient : record.id;
  const patient = patients?.find((row) => row.id === patientId)?.values;
  /* Still arriving, or gone since: the engine's own card, which holds what the server sent. */
  if (!patient || !patientId) return <AppRecordCard record={record} icon="person" />;
  const visit = asked ?? visits?.find((row) => row.values.patient === patientId && !hasGone(row.values.status));
  const tonight = visit?.values;
  const waiting = tonight && tonight.status !== "In care" && !hasGone(tonight.status);
  const button = { variant: "secondary", tone: "neutral" } as const;
  return (
    <AppRecordCard
      record={{ ...record, title: patient.name, one: "patient", opens: { path: `${HOSPITAL_PATH}/patients/${encodeURIComponent(patientId)}`, title: patient.name } }}
      icon="person"
      description={`${patient.age}, ${patient.sex.toLowerCase()} · ${patientId}`}
      actions={
        <>
          {!tonight ? <Button /* density: compact by design, as every chat card's foot is */ /* reach: action check-in */ /* says: checks them in, as the person's own message */ {...button} size="compact" iconLeft="how_to_reg" label="Check in" onClick={() => say(`Check in ${patient.name}`)} /> : null}
          {patient.healthNumber && patient.cardStatus === "not-checked" ? <Button /* density: compact by design, as every chat card's foot is */ /* reach: action check-card */ /* says: checks their card, as the person's own message */ {...button} size="compact" iconLeft="badge" label="Check card" onClick={() => say(`Check ${patient.name}’s health card`)} /> : null}
          {patient.missing ? <Button /* density: compact by design, as every chat card's foot is */ /* reach: action update-details */ /* says: asks to complete the registration, as the person's own message */ {...button} size="compact" iconLeft="edit_note" label="Update details" onClick={() => say(`Update ${patient.name}’s details`)} /> : null}
        </>
      }
    >
      <Stack gap="300">
        <Stack direction="row" gap="100" wrap>
          {tonight ? <StatusBadge status={tonight.status} /> : <Badge label="Not in the department" variant="neutral" />}
          {tonight && tonight.level !== null ? <LevelBadge level={tonight.level} /> : null}
          {patient.allergies ? <Badge label={`Allergy: ${patient.allergies}`} variant="warning" icon="warning" /> : null}
        </Stack>
        <DescriptionList /* density: compact by design, as every chat card's facts are */
          size="compact"
          layout="inline"
          dividers
          items={[
            ...(tonight ? [{ term: "Tonight", details: `${tonight.complaint}, arrived ${clockTime(tonight.arrived)}` }] : []),
            ...(tonight && waiting ? [{ term: "Waiting", details: `${waitText(tonight.waited ?? 0)}, ${tonight.area.toLowerCase()}` }] : []),
            ...(tonight && reassessText(tonight.reassessDue) ? [{ term: "Reassess", details: reassessText(tonight.reassessDue) }] : []),
            ...(tonight && !waiting ? [{ term: "Area", details: tonight.disposition ?? tonight.area }] : []),
            { term: "Health card", details: <Stack direction="row" gap="200" align="center" wrap>{cardLine(patient)}<CardBadge status={patient.cardStatus} /></Stack> },
            { term: "Registration", details: patient.missing ? `Missing ${patient.missing.toLowerCase()}` : "Complete" },
            ...(patient.contactName ? [{ term: "Emergency contact", details: `${patient.contactName}${patient.contactPhone ? `, ${patient.contactPhone}` : ""}` }] : []),
            ...(patient.familyDoctor ? [{ term: "Family doctor", details: patient.familyDoctor }] : []),
            { term: "Earlier visits", details: String(patient.pastVisits) },
          ]}
        />
      </Stack>
    </AppRecordCard>
  );
}
