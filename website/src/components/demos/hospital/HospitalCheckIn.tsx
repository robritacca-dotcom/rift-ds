"use client";

/**
 * The registration desk. Checking someone in takes who they are and what
 * brought them in, and puts them in the triage queue at once; the rest of the
 * registration is one record that fills in over the visit, and this page is
 * the list of what each still lacks. Every step is one of the app's own
 * actions, so Rift AI and an agent do the same.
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
import { CARD_STATUS, type CardStatus } from "@/data/hospital-ledger";
import { clockTime } from "@/lib/demos/hospital/features";
import { makeChange } from "./act";
import { CardBadge, Person, RegistrationBadge, besideHref, cardLine, useDepartment } from "./shared";

const COLUMNS: DataTableColumn[] = [
  { key: "patientName", header: "Patient", rowHeader: true, sortable: true, width: "17rem", minWidth: 230, pin: "start", locked: true, cellText: "nowrap", render: (row) => <Person name={String(row.values.patientName)} line={String(row.values.card)} /> },
  { key: "arrived", header: "Arrived", width: "8.5rem", minWidth: 128, sortable: true, cellText: "nowrap", render: (row) => clockTime(String(row.values.arrived)) },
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
      [...here]
        /* What still needs the desk comes first, the latest arrival at the top of each half. */
        .sort((a, b) => Number(Boolean(b.values.missing)) - Number(Boolean(a.values.missing)) || b.values.arrived.localeCompare(a.values.arrived))
        .map((visit) => {
          const patient = patientOf(visit)?.values;
          return { id: visit.id, values: { ...visit.values, card: patient ? cardLine(patient) : "", cardStatus: patient?.cardStatus ?? "none" } };
        }),
    [here, patientOf],
  );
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
        <FigureCard label="In the department" caption="Checked in and still here" value={String(here.length)} loading={loading} />
        <FigureCard label="Registrations to finish" caption="Something is still missing" value={String(here.filter((visit) => visit.values.missing).length)} loading={loading} />
        <FigureCard label="Cards to check" caption="On file and not checked yet" value={String(rows.filter((row) => cardOf(row) === "not-checked").length)} loading={loading} />
        <FigureCard label="No armband" caption="Checked in, not banded" value={String(here.filter((visit) => !visit.values.armband).length)} loading={loading} />
      </FigureRow>
      <DataTable
        frameless
        columns={COLUMNS}
        rows={rows}
        loading={loading}
        caption="Registrations"
        rowHref={(row) => besideHref(pathname, "visits", row.id)}
        columnMenu
        resizableColumns
        phoneLayout="stack"
        size={tableSize}
        onSizeChange={setTableSize}
        rowActions={(row) => [
          { /* reach: action update-details */ id: "details", label: "Update details", icon: "edit_note", onSelect: () => details.run({ records: [String(row.values.patient)] }) },
          ...(cardOf(row) === "not-checked" ? [{ /* reach: action check-card */ id: "card", label: "Check card", icon: "badge", onSelect: () => void change("check-card", String(row.values.patient)) }] : []),
          ...(row.values.armband ? [] : [{ /* reach: action print-armband */ id: "armband", label: "Print armband", icon: "print", onSelect: () => void change("print-armband", row.id) }]),
        ]}
        toolbar={<TableToolbar /* density: follows its DataTable */ labels={{ search: "Search registrations" }} />}
      />
      {details.dialog}
    </>
  );
}
