"use client";

/**
 * The triage nurse's two lists. Those not yet triaged, longest wait first, each
 * with Triage: the vital signs and the level, which is the nurse's to give.
 * Then those triaged and waiting, the most urgent first, with how long each
 * has waited against the time its level allows.
 *
 * The same patients stand on a board too, a column for the queue and one for
 * each level. Dragging a card out of the queue opens Triage with that level
 * picked, for the vital signs; dragging it between levels opens a reassessment
 * on that level, for the nurse's reason.
 * Both are the app's own actions, so the board never writes anything itself.
 */

import { useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { useAppAction, useAppConnection } from "rift-ds/app/client";
import { useAppControl } from "rift-ds/behaviors/AppControls";
import { Badge } from "rift-ds/components/Badge/Badge";
import { Board, type BoardCard, type BoardMove } from "rift-ds/components/Board/Board";
import { SegmentedControl } from "rift-ds/components/SegmentedControl/SegmentedControl";
import { Banner } from "rift-ds/components/Banner/Banner";
import { DataTable, type DataTableColumn, type DataTableRow } from "rift-ds/components/DataTable/DataTable";
import { Heading } from "rift-ds/components/Heading/Heading";
import { PageHeader } from "rift-ds/components/PageHeader/PageHeader";
import { TableToolbar } from "rift-ds/components/TableToolbar/TableToolbar";
import { FigureCard, FigureRow } from "@/components/demos/FigureCards";
import { useTemplateDensity, useTemplateTableSize } from "@/components/templates/TemplateShell/useTemplateLayout";
import { TRIAGE_LEVELS } from "@/data/hospital-ledger";
import { clockTime } from "@/lib/demos/hospital/features";
import { makeChange } from "./act";
import styles from "./hospital.module.css";
import { LevelBadge, Person, besideHref, reassessText, useDepartment, waitText, type VisitRecord } from "./shared";

const PATIENT: DataTableColumn = { key: "patientName", header: "Patient", rowHeader: true, width: "17rem", minWidth: 230, pin: "start", locked: true, cellText: "nowrap", render: (row) => <Person name={String(row.values.patientName)} line={String(row.values.who)} /> };
const ARRIVED: DataTableColumn = { key: "arrived", header: "Arrived", width: "8.5rem", minWidth: 128, sortable: true, cellText: "nowrap", render: (row) => clockTime(String(row.values.arrived)) };
const waited = (row: DataTableRow) => waitText(Number(row.values.waited));

const QUEUE: DataTableColumn[] = [
  PATIENT,
  { key: "complaint", header: "Complaint", minWidth: 200, cellText: "truncate" },
  ARRIVED,
  { key: "waited", header: "Waited", align: "end", width: "8rem", minWidth: 120, sortable: true, type: "number", cellText: "nowrap", render: waited },
  { key: "mode", header: "Arrival", width: "8rem", minWidth: 120 },
  { key: "allergies", header: "Allergies", minWidth: 160, cellText: "truncate" },
];
const TRIAGED: DataTableColumn[] = [
  PATIENT,
  { key: "level", header: "Level", width: "9.5rem", minWidth: 150, sortable: true, render: (row) => <LevelBadge level={row.values.level as number} /> },
  { key: "complaint", header: "Complaint", minWidth: 190, cellText: "truncate" },
  { key: "waited", header: "Waited", align: "end", width: "9rem", minWidth: 140, sortable: true, type: "number", cellText: "nowrap", render: (row) => (row.values.pastTarget ? <Badge label={waited(row)} variant="warning" icon="schedule" /> : waited(row)) },
  { key: "reassess", header: "Reassess", width: "11rem", minWidth: 170, cellText: "nowrap", render: (row) => (Number(row.values.reassessDue) < 0 ? <Badge label={String(row.values.reassess)} variant="error" icon="alarm" /> : String(row.values.reassess)) },
  { key: "vitals", header: "Vital signs", minWidth: 260, cellText: "nowrap" },
];

/* The board's columns: the queue, then a column a level, the most urgent first. */
const QUEUE_COLUMN = "queue";
const BOARD_COLUMNS = [
  { id: QUEUE_COLUMN, label: "Waiting for triage", emptyLabel: "Nobody is waiting" },
  ...TRIAGE_LEVELS.map((row) => ({ id: String(row.level), label: `${row.level} ${row.name}`, emptyLabel: "Nobody at this level" })),
];
const VIEWS = [{ value: "table", label: "Table", icon: "table_rows" }, { value: "board", label: "Board", icon: "view_kanban" }];

export function HospitalTriage() {
  const density = useTemplateDensity();
  const [view, setView] = useState<"table" | "board">("table");
  useAppControl({ id: "triage.view", label: "Triage: view", does: "Shows the patients waiting as two tables or as a board with a column for each triage level.", values: ["table", "board"], value: view, set: (next) => setView(next === "board" ? "board" : "table") });
  const [tableSize, setTableSize] = useTemplateTableSize();
  const pathname = usePathname();
  const connection = useAppConnection();
  const { visits, patientOf, loading, error } = useDepartment();
  const [problem, setProblem] = useState<string | null>(null);
  const asRow = useMemo(
    () =>
      (visit: VisitRecord): DataTableRow => {
        const patient = patientOf(visit)?.values;
        const { heartRate, systolic, diastolic, temperature, oxygen } = visit.values;
        return {
          id: visit.id,
          values: {
            ...visit.values,
            who: patient ? `${patient.age}, ${patient.sex.toLowerCase()}` : "",
            allergies: patient?.allergies ?? "",
            reassess: reassessText(visit.values.reassessDue),
            vitals: heartRate === null ? "" : `HR ${heartRate} · BP ${systolic}/${diastolic} · ${temperature} °C · O₂ ${oxygen}%`,
          },
        };
      },
    [patientOf],
  );
  const queue = useMemo(() => (visits ?? []).filter((visit) => visit.values.status === "Waiting for triage").sort((a, b) => a.values.arrived.localeCompare(b.values.arrived)), [visits]);
  const seen = useMemo(() => (visits ?? []).filter((visit) => visit.values.status === "Waiting to be seen").sort((a, b) => (a.values.level ?? 9) - (b.values.level ?? 9) || (b.values.waited ?? 0) - (a.values.waited ?? 0)), [visits]);
  const triage = useAppAction("triage", { label: "Triage" });
  const reassess = useAppAction("reassess", { label: "Reassess" });
  const move = useAppAction("move-patient", { label: "Move patient" });
  const change = (action: string, id: string) => makeChange(connection, action, [id]).then(() => setProblem(null), (failure: unknown) => setProblem(failure instanceof Error ? failure.message : "That could not be changed."));
  const left = (id: string) => makeChange(connection, "mark-left", [id]).then(() => setProblem(null), (failure: unknown) => setProblem(failure instanceof Error ? failure.message : "That could not be changed."));
  const triagedTonight = (visits ?? []).filter((visit) => visit.values.level !== null);
  /* Everyone still waiting, as cards: the queue in order of arrival, each level by the longest wait. */
  const cards = useMemo<BoardCard[]>(
    () =>
      [...queue, ...seen].map((visit) => {
        const { values } = visit;
        const patient = patientOf(visit)?.values;
        return {
          id: visit.id,
          columnId: values.level === null ? QUEUE_COLUMN : String(values.level),
          title: values.patientName,
          context: values.complaint,
          tags: (values.reassessDue ?? 0) < 0 ? <Badge label={`Reassess, ${waitText(-(values.reassessDue ?? 0))} over`} variant="error" icon="alarm" /> : <Badge label={`Waited ${waitText(values.waited ?? 0)}`} variant="neutral" icon="schedule" />,
          meta: `${patient ? `${patient.age}, ${patient.sex.toLowerCase()} · ` : ""}${clockTime(values.arrived)}`,
          href: besideHref(pathname, "visits", visit.id),
        };
      }),
    [queue, seen, patientOf, pathname],
  );
  /* A card moved is an action asked for: out of the queue it is a triage, with the vital signs still to give; between levels, a reassessment. Nobody goes back into the queue. */
  const moved = ({ cardId, from, to }: BoardMove) => {
    if (from === to) return;
    if (to === QUEUE_COLUMN) return setProblem("A patient who has been triaged does not go back to the queue. Reassess them to change their level.");
    setProblem(null);
    if (from === QUEUE_COLUMN) return triage.run({ records: [cardId], startWith: { level: to } });
    /* Between levels the nurse is giving a level of their own: the form opens on it, for the reason. */
    reassess.run({ records: [cardId], startWith: { level: to } });
  };
  const table = { frameless: true, loading, columnMenu: true, resizableColumns: true, phoneLayout: "stack" as const, size: tableSize, onSizeChange: setTableSize, rowHref: (row: DataTableRow) => besideHref(pathname, "visits", row.id) };
  return (
    <>
      <PageHeader title="Triage" breadcrumbFromBar actions={<SegmentedControl /* reach: control triage.view */ aria-label="View" size={density} segments={VIEWS} value={view} onValueChange={(next) => setView(next === "board" ? "board" : "table")} />} />
      {error || problem ? <Banner variant="error" title={error ?? problem ?? ""} /> : null}
      <FigureRow label="Key figures">
        <FigureCard label="Waiting for triage" caption={queue.length ? `Longest ${waitText(queue[0].values.waited ?? 0)}` : "Nobody is waiting"} value={String(queue.length)} loading={loading} />
        <FigureCard label="Waiting to be seen" caption="Triaged, not yet in care" value={String(seen.length)} loading={loading} />
        <FigureCard label="Reassessments overdue" caption="Due another look by their level" value={String(seen.filter((visit) => (visit.values.reassessDue ?? 0) < 0).length)} loading={loading} />
        <FigureCard label="Triaged tonight" caption={`${triagedTonight.filter((visit) => (visit.values.level ?? 9) <= 2).length} at level 1 or 2`} value={String(triagedTonight.length)} loading={loading} />
      </FigureRow>
      {view === "board" ? (
        <Board /* reach: action triage, action reassess */ columns={BOARD_COLUMNS} cards={cards} onCardMove={moved} size={density} columnTitleAs="h2" aria-label="Patients waiting, by triage level" />
      ) : (
      <>
      <section className={styles.queue} aria-labelledby="triage-queue">
        <Heading level={2} tier="title-body" id="triage-queue">Waiting for triage</Heading>
        <DataTable
          {...table}
          columns={QUEUE}
          rows={queue.map(asRow)}
          caption="Waiting for triage"
          emptyStateLabels={{ title: "Nobody is waiting for triage", description: "A patient appears here the moment they are checked in." }}
          rowActions={(row) => [
            { /* reach: action triage */ id: "triage", label: "Triage", icon: "monitor_heart", onSelect: () => triage.run({ records: [row.id] }) },
            { /* reach: action mark-left */ id: "left", label: "Left without being seen", icon: "directions_walk", destructive: true, onSelect: () => void left(row.id) },
          ]}
          toolbar={<TableToolbar /* density: follows its DataTable */ labels={{ search: "Search the triage queue" }} />}
        />
      </section>
      <section className={styles.queue} aria-labelledby="triage-seen">
        <Heading level={2} tier="title-body" id="triage-seen">Waiting to be seen</Heading>
        <DataTable
          {...table}
          columns={TRIAGED}
          rows={seen.map(asRow)}
          caption="Waiting to be seen"
          emptyStateLabels={{ title: "Nobody is waiting to be seen", description: "Everyone triaged is in care." }}
          rowActions={(row) => [
            { /* reach: action move-patient */ id: "move", label: "Move", icon: "transfer_within_a_station", onSelect: () => move.run({ records: [row.id] }) },
            { /* reach: action reassess */ id: "reassess", label: "Reassess", icon: "ecg_heart", onSelect: () => reassess.run({ records: [row.id] }) },
            { /* reach: action reassess */ id: "no-change", label: "No change", icon: "alarm_on", onSelect: () => void change("reassess", row.id) },
            { /* reach: action mark-left */ id: "left", label: "Left without being seen", icon: "directions_walk", destructive: true, onSelect: () => void left(row.id) },
          ]}
          toolbar={<TableToolbar /* density: follows its DataTable */ labels={{ search: "Search those waiting to be seen" }} />}
        />
      </section>
      </>
      )}
      {triage.dialog}
      {reassess.dialog}
      {move.dialog}
    </>
  );
}
