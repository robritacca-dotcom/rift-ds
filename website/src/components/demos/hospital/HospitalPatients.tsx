"use client";

/**
 * Everyone on file: the people in the department tonight and those from
 * earlier visits. A health number is shown by its last three digits only. A
 * row opens the patient beside the page, where their details are completed
 * and their card is checked.
 */

import { useMemo } from "react";
import { usePathname } from "next/navigation";
import { AppActionButton } from "rift-ds/app/client";
import { Banner } from "rift-ds/components/Banner/Banner";
import { DataTable, type DataTableColumn, type DataTableRow } from "rift-ds/components/DataTable/DataTable";
import { PageHeader } from "rift-ds/components/PageHeader/PageHeader";
import { TableToolbar } from "rift-ds/components/TableToolbar/TableToolbar";
import { FigureCard, FigureRow } from "@/components/demos/FigureCards";
import { useTemplateDensity, useTemplateTableSize } from "@/components/templates/TemplateShell/useTemplateLayout";
import { CARD_STATUS, type CardStatus } from "@/data/hospital-ledger";
import { CardBadge, Person, RegistrationBadge, besideHref, cardLine, useDepartment } from "./shared";

const COLUMNS: DataTableColumn[] = [
  { key: "name", header: "Patient", rowHeader: true, sortable: true, width: "17rem", minWidth: 230, pin: "start", locked: true, cellText: "nowrap", render: (row) => <Person name={String(row.values.name)} line={String(row.values.who)} /> },
  { key: "card", header: "Health card", width: "11rem", minWidth: 170, cellText: "nowrap" },
  { key: "cardStatus", header: "Card check", width: "13rem", minWidth: 200, type: "status", options: Object.entries(CARD_STATUS).map(([value, label]) => ({ value, label })), groupable: true, cellText: "nowrap", render: (row) => <CardBadge status={row.values.cardStatus as CardStatus} /> },
  { key: "phone", header: "Phone", width: "9rem", minWidth: 136, cellText: "nowrap" },
  { key: "familyDoctor", header: "Family doctor", minWidth: 160, cellText: "truncate" },
  { key: "registration", header: "Registration", minWidth: 240, type: "status", options: [{ value: "Complete", label: "Complete" }, { value: "Incomplete", label: "Incomplete" }], groupable: true, render: (row) => <RegistrationBadge missing={String(row.values.missing ?? "")} /> },
  { key: "pastVisits", header: "Earlier visits", align: "end", width: "8rem", minWidth: 120, sortable: true, type: "number" },
];

export function HospitalPatients() {
  const size = useTemplateDensity();
  const [tableSize, setTableSize] = useTemplateTableSize();
  const pathname = usePathname();
  const { visits, patients, loading, error } = useDepartment();
  const here = useMemo(() => new Set((visits ?? []).filter((visit) => visit.values.status !== "Left without being seen").map((visit) => visit.values.patient)), [visits]);
  const rows = useMemo<DataTableRow[]>(() => (patients ?? []).map(({ id, values }) => ({ id, values: { ...values, who: `${values.age}, ${values.sex.toLowerCase()}`, card: cardLine(values) } })), [patients]);
  return (
    <>
      <PageHeader title="Patients" breadcrumbFromBar actions={<AppActionButton action="register-patient" label="New patient" iconLeft="person_add" size={size} variant="primary" />} />
      {error ? <Banner variant="error" title={error} /> : null}
      <FigureRow label="Key figures">
        <FigureCard label="On file" caption="Everyone registered here" value={String(rows.length)} loading={loading} />
        <FigureCard label="Here tonight" caption="Checked in and still in the department" value={String(here.size)} loading={loading} />
        <FigureCard label="Registrations to finish" caption="Something is still missing" value={String(rows.filter((row) => row.values.missing).length)} loading={loading} />
        <FigureCard label="No Ontario card" caption="Visitors, newcomers and the unidentified" value={String(rows.filter((row) => row.values.cardStatus === "none").length)} loading={loading} />
      </FigureRow>
      <DataTable
        frameless
        columns={COLUMNS}
        rows={rows}
        loading={loading}
        caption="Patients"
        rowHref={(row) => besideHref(pathname, "patients", row.id)}
        defaultSort={{ key: "name", direction: "asc" }}
        columnMenu
        resizableColumns
        phoneLayout="stack"
        size={tableSize}
        onSizeChange={setTableSize}
        toolbar={<TableToolbar /* density: follows its DataTable */ labels={{ search: "Search patients" }} />}
      />
    </>
  );
}
