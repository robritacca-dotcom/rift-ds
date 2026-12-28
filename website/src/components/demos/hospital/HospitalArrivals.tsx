"use client";

/**
 * The department tonight, on one board: who waits for triage, who waits to be
 * seen and for how long, who is in care. It reads in the order the desk works:
 * the untriaged first, then the most urgent, then the longest wait. A row
 * opens the visit beside the page, where its next step is.
 */

import { useMemo } from "react";
import { usePathname } from "next/navigation";
import { AppActionButton } from "rift-ds/app/client";
import { Badge } from "rift-ds/components/Badge/Badge";
import { Banner } from "rift-ds/components/Banner/Banner";
import { DataTable, type DataTableColumn, type DataTableRow } from "rift-ds/components/DataTable/DataTable";
import { PageHeader } from "rift-ds/components/PageHeader/PageHeader";
import { TableToolbar } from "rift-ds/components/TableToolbar/TableToolbar";
import { FigureCard, FigureRow } from "@/components/demos/FigureCards";
import { useTemplateDensity, useTemplateTableSize } from "@/components/templates/TemplateShell/useTemplateLayout";
import { AREAS, ARRIVAL_MODES, COMPLAINTS, HOSPITAL_NAME, HOSPITAL_NOW } from "@/data/hospital-ledger";
import { VISIT_STATUSES, clockTime } from "@/lib/demos/hospital/features";
import { LevelBadge, Person, StatusBadge, besideHref, byUrgency, useDepartment, waitText } from "./shared";

const options = (values: readonly string[]) => values.map((value) => ({ value, label: value }));

const COLUMNS: DataTableColumn[] = [
  { key: "patientName", header: "Patient", rowHeader: true, width: "17rem", minWidth: 230, pin: "start", locked: true, cellText: "nowrap", render: (row) => <Person name={String(row.values.patientName)} line={String(row.values.who)} /> },
  { key: "complaint", header: "Complaint", minWidth: 190, options: options(COMPLAINTS), cellText: "truncate" },
  { key: "level", header: "Level", width: "9.5rem", minWidth: 150, sortable: true, render: (row) => <LevelBadge level={row.values.level as number | null} /> },
  { key: "arrived", header: "Arrived", width: "8.5rem", minWidth: 128, sortable: true, cellText: "nowrap", render: (row) => clockTime(String(row.values.arrived)) },
  {
    key: "waited",
    header: "Waited",
    align: "end",
    width: "9rem",
    minWidth: 140,
    sortable: true,
    type: "number",
    cellText: "nowrap",
    render: (row) => (row.values.status === "In care" ? "" : row.values.pastTarget ? <Badge label={waitText(Number(row.values.waited))} variant="warning" icon="schedule" /> : waitText(Number(row.values.waited))),
  },
  { key: "area", header: "Area", width: "10rem", minWidth: 150, options: options(AREAS), groupable: true },
  { key: "status", header: "Status", minWidth: 190, type: "status", options: options(VISIT_STATUSES), groupable: true, cellText: "nowrap", render: (row) => <StatusBadge status={row.values.status as never} /> },
  { key: "mode", header: "Arrival", width: "8rem", minWidth: 120, options: options(ARRIVAL_MODES), groupable: true },
];

export function HospitalArrivals() {
  const size = useTemplateDensity();
  const [tableSize, setTableSize] = useTemplateTableSize();
  const pathname = usePathname();
  const { visits, patientOf, loading, error } = useDepartment();
  const rows = useMemo<DataTableRow[]>(
    () =>
      [...(visits ?? [])].sort(byUrgency).map((visit) => {
        const patient = patientOf(visit)?.values;
        return { id: visit.id, values: { ...visit.values, who: patient ? `${patient.age}, ${patient.sex.toLowerCase()}` : "" } };
      }),
    [visits, patientOf],
  );
  const of = (status: string) => (visits ?? []).filter((visit) => visit.values.status === status);
  const [untriaged, toBeSeen, inCare] = [of("Waiting for triage"), of("Waiting to be seen"), of("In care")];
  const longest = Math.max(0, ...untriaged.map((visit) => visit.values.waited ?? 0));
  const late = toBeSeen.filter((visit) => visit.values.pastTarget).length;
  const incomplete = (visits ?? []).filter((visit) => visit.values.status !== "Left without being seen" && visit.values.missing).length;
  return (
    <>
      <PageHeader title="Arrivals" description={`${HOSPITAL_NAME} emergency department, ${clockTime(HOSPITAL_NOW)}`} breadcrumbFromBar actions={<AppActionButton action="check-in" label="Check in a patient" iconLeft="how_to_reg" size={size} variant="primary" />} />
      {error ? <Banner variant="error" title={error} /> : null}
      <FigureRow label="Key figures">
        <FigureCard label="Waiting for triage" caption={untriaged.length ? `Longest ${waitText(longest)}` : "Nobody is waiting"} value={String(untriaged.length)} loading={loading} />
        <FigureCard label="Waiting to be seen" caption={late ? `${late} past their level's time` : "All within their level's time"} value={String(toBeSeen.length)} loading={loading} />
        <FigureCard label="In care" caption="In a room or an assessment area" value={String(inCare.length)} loading={loading} />
        <FigureCard label="Registrations to finish" caption="Something is still missing" value={String(incomplete)} loading={loading} />
      </FigureRow>
      <DataTable
        frameless
        columns={COLUMNS}
        rows={rows}
        loading={loading}
        caption="Arrivals"
        rowHref={(row) => besideHref(pathname, "visits", row.id)}
        columnMenu
        resizableColumns
        phoneLayout="stack"
        size={tableSize}
        onSizeChange={setTableSize}
        toolbar={<TableToolbar /* density: follows its DataTable */ labels={{ search: "Search arrivals" }} />}
      />
    </>
  );
}
