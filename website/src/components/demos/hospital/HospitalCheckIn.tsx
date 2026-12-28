"use client";

/**
 * The registration desk, and everyone it has checked in tonight, on one page:
 * who is here, how they came, where they stand (waiting for triage, waiting
 * to be seen, in care, gone) and what each registration still lacks. Checking
 * someone in takes who they are and what brought them in, and puts them in
 * the triage queue at once; the rest of the registration fills in over the
 * visit. What still needs the desk comes first, then the order the department
 * works in. Every step is one of the app's own actions, so Rift AI and an
 * agent do the same.
 */

import { useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { AppActionButton, useAppAction, useAppConnection } from "rift-ds/app/client";
import { Badge } from "rift-ds/components/Badge/Badge";
import { Banner } from "rift-ds/components/Banner/Banner";
import { DataTable, type DataTableColumn, type DataTableRow } from "rift-ds/components/DataTable/DataTable";
import { PageHeader } from "rift-ds/components/PageHeader/PageHeader";
import { Stack } from "rift-ds/components/Stack/Stack";
import { TableToolbar } from "rift-ds/components/TableToolbar/TableToolbar";
import { FigureCard, FigureRow } from "@/components/demos/FigureCards";
import { useTemplateDensity, useTemplateTableSize } from "@/components/templates/TemplateShell/useTemplateLayout";
import { AREAS, ARRIVAL_MODES, CARD_STATUS, COMPLAINTS, type CardStatus } from "@/data/hospital-ledger";
import { VISIT_STATUSES, clockTime } from "@/lib/demos/hospital/features";
import { makeChange } from "./act";
import { CardBadge, LevelBadge, Person, RegistrationBadge, StatusBadge, besideHref, byUrgency, cardLine, useDepartment, waitText } from "./shared";

const options = (values: readonly string[]) => values.map((value) => ({ value, label: value }));

const COLUMNS: DataTableColumn[] = [
  { key: "patientName", header: "Patient", rowHeader: true, sortable: true, width: "17rem", minWidth: 230, pin: "start", locked: true, cellText: "nowrap", render: (row) => <Person name={String(row.values.patientName)} line={String(row.values.card)} /> },
  { key: "arrived", header: "Arrived", width: "8.5rem", minWidth: 128, sortable: true, cellText: "nowrap", render: (row) => clockTime(String(row.values.arrived)) },
  { key: "mode", header: "Arrival", width: "8rem", minWidth: 120, options: options(ARRIVAL_MODES), groupable: true },
  { key: "complaint", header: "Complaint", minWidth: 190, options: options(COMPLAINTS), cellText: "truncate" },
  { key: "status", header: "Status", minWidth: 190, type: "status", options: options(VISIT_STATUSES), groupable: true, cellText: "nowrap", render: (row) => <StatusBadge status={row.values.status as never} /> },
  { key: "level", header: "Level", width: "9.5rem", minWidth: 150, sortable: true, render: (row) => <LevelBadge level={row.values.level as number | null} /> },
  {
    key: "waited",
    header: "Waited",
    align: "end",
    width: "9rem",
    minWidth: 140,
    sortable: true,
    type: "number",
    cellText: "nowrap",
    render: (row) => (row.values.status === "In care" || row.values.status === "Left without being seen" ? "" : row.values.pastTarget ? <Badge label={waitText(Number(row.values.waited))} variant="warning" icon="schedule" /> : waitText(Number(row.values.waited))),
  },
  { key: "area", header: "Area", width: "10rem", minWidth: 150, options: options(AREAS), groupable: true },
  { key: "cardStatus", header: "Health card", width: "13rem", minWidth: 200, type: "status", options: Object.entries(CARD_STATUS).map(([value, label]) => ({ value, label })), groupable: true, cellText: "nowrap", render: (row) => <CardBadge status={row.values.cardStatus as CardStatus} /> },
  { key: "registration", header: "Registration", minWidth: 260, type: "status", options: [{ value: "Complete", label: "Complete" }, { value: "Incomplete", label: "Incomplete" }], groupable: true, render: (row) => <RegistrationBadge missing={String(row.values.missing ?? "")} /> },
  { key: "armband", header: "Armband", width: "8rem", minWidth: 120, render: (row) => <Badge label={row.values.armband ? "On" : "Not printed"} variant={row.values.armband ? "positive" : "neutral"} /> },
];

export function HospitalCheckIn() {
  const size = useTemplateDensity();
  const [tableSize, setTableSize] = useTemplateTableSize();
  const pathname = usePathname();
  const connection = useAppConnection();
  const { visits, patientOf, loading, error } = useDepartment();
  const [problem, setProblem] = useState<string | null>(null);
  const here = useMemo(() => (visits ?? []).filter((visit) => visit.values.status !== "Left without being seen"), [visits]);
  const rows = useMemo<DataTableRow[]>(
    () =>
      [...(visits ?? [])]
        /* Whoever is still here before whoever has gone; of those here, what still needs the desk first, then the order the department works in: the untriaged, the most urgent, the longest wait. */
        .sort((a, b) => Number(a.values.status === "Left without being seen") - Number(b.values.status === "Left without being seen") || Number(Boolean(b.values.missing)) - Number(Boolean(a.values.missing)) || byUrgency(a, b))
        .map((visit) => {
          const patient = patientOf(visit)?.values;
          return { id: visit.id, values: { ...visit.values, card: patient ? cardLine(patient) : "", cardStatus: patient?.cardStatus ?? "none" } };
        }),
    [visits, patientOf],
  );
  const untriaged = here.filter((visit) => visit.values.status === "Waiting for triage");
  const details = useAppAction("update-details", { label: "Update details" });
  const change = (action: string, id: string) => makeChange(connection, action, [id]).then(() => setProblem(null), (failure: unknown) => setProblem(failure instanceof Error ? failure.message : "That could not be changed."));
  const cardOf = (row: DataTableRow) => String(row.values.cardStatus);
  return (
    <>
      <PageHeader
        title="Check-in"
        breadcrumbFromBar
        actions={
          <Stack direction="row" gap="200">
            <AppActionButton action="register-patient" label="New patient" iconLeft="person_add" size={size} variant="secondary" tone="neutral" />
            <AppActionButton action="check-in" label="Check in a patient" iconLeft="how_to_reg" size={size} variant="primary" />
          </Stack>
        }
      />
      {error || problem ? <Banner variant="error" title={error ?? problem ?? ""} /> : null}
      <FigureRow label="Key figures">
        <FigureCard label="In the department" caption={untriaged.length ? `${untriaged.length} waiting for triage` : "Nobody is waiting for triage"} value={String(here.length)} loading={loading} />
        <FigureCard label="Registrations to finish" caption="Something is still missing" value={String(here.filter((visit) => visit.values.missing).length)} loading={loading} />
        <FigureCard label="Cards to check" caption="On file and not checked yet" value={String(rows.filter((row) => row.values.status !== "Left without being seen" && cardOf(row) === "not-checked").length)} loading={loading} />
        <FigureCard label="No armband" caption="Checked in, not banded" value={String(here.filter((visit) => !visit.values.armband).length)} loading={loading} />
      </FigureRow>
      <DataTable
        frameless
        columns={COLUMNS}
        rows={rows}
        loading={loading}
        caption="Tonight's visits"
        rowHref={(row) => besideHref(pathname, "visits", row.id)}
        columnMenu
        resizableColumns
        phoneLayout="stack"
        size={tableSize}
        onSizeChange={setTableSize}
        rowActions={(row) => [
          { /* reach: action update-details */ id: "details", label: "Update details", icon: "edit_note", onSelect: () => details.run({ records: [String(row.values.patient)] }) },
          ...(row.values.status !== "Left without being seen" && cardOf(row) === "not-checked" ? [{ /* reach: action check-card */ id: "card", label: "Check card", icon: "badge", onSelect: () => void change("check-card", String(row.values.patient)) }] : []),
          ...(row.values.status === "Left without being seen" ? [{ /* reach: action mark-returned */ id: "returned", label: "Back in the department", icon: "undo", onSelect: () => void change("mark-returned", row.id) }] : []),
          ...(row.values.armband || row.values.status === "Left without being seen" ? [] : [{ /* reach: action print-armband */ id: "armband", label: "Print armband", icon: "print", onSelect: () => void change("print-armband", row.id) }]),
        ]}
        toolbar={<TableToolbar /* density: follows its DataTable */ labels={{ search: "Search tonight's visits" }} />}
      />
      {details.dialog}
    </>
  );
}
