"use client";

/**
 * The triage nurse's list: everyone waiting, in one table grouped as a backlog
 * is. Waiting for triage comes first, then a group for each level, each row
 * with how long they have waited and when they are due another look. A group
 * folds away, and a row drags to a new place.
 *
 * The same list stands on a board too, a column for the queue and one for
 * each level, in the same order: the two are one list drawn two ways, so a
 * move made in either shows in the other. Dragging a card out of the queue opens Triage with that level
 * picked, for the vital signs; dragging it between levels opens a reassessment
 * on that level, for the nurse's reason.
 * Both are the app's own actions, so the board never writes anything itself.
 */

import { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAppAction, useAppConnection } from "rift-ds/app/client";
import { useAppControl } from "rift-ds/behaviors/AppControls";
import { Badge } from "rift-ds/components/Badge/Badge";
import { Board, type BoardCard, type BoardMove } from "rift-ds/components/Board/Board";
import { SegmentedControl } from "rift-ds/components/SegmentedControl/SegmentedControl";
import { Banner } from "rift-ds/components/Banner/Banner";
import { DataTable, type DataTableColumn, type DataTableRow } from "rift-ds/components/DataTable/DataTable";
import { Button } from "rift-ds/components/Button/Button";
import { PageHeader } from "rift-ds/components/PageHeader/PageHeader";
import { Stack } from "rift-ds/components/Stack/Stack";
import { TableToolbar } from "rift-ds/components/TableToolbar/TableToolbar";
import { FigureCard, FigureRow } from "@/components/demos/FigureCards";
import { useTemplateDensity, useTemplateTableSize } from "@/components/templates/TemplateShell/useTemplateLayout";
import { TRIAGE_LEVELS } from "@/data/hospital-ledger";
import { HOSPITAL_PATH, clockTime } from "@/lib/demos/hospital/features";
import { makeChange } from "./act";
import { LevelBadge, Person, besideHref, reassessText, useDepartment, waitText, type VisitRecord } from "./shared";

const PATIENT: DataTableColumn = { key: "patientName", header: "Patient", rowHeader: true, width: "17rem", minWidth: 230, pin: "start", locked: true, cellText: "nowrap", render: (row) => <Person name={String(row.values.patientName)} line={String(row.values.who)} /> };
const ARRIVED: DataTableColumn = { key: "arrived", header: "Arrived", width: "8.5rem", minWidth: 128, sortable: true, cellText: "nowrap", render: (row) => clockTime(String(row.values.arrived)) };
const waited = (row: DataTableRow) => waitText(Number(row.values.waited));

/* Everyone waiting, in one table under the board's own headings, as a backlog reads: the queue still to triage, then a group a level. */
const QUEUE_LABEL = "Waiting for triage";
const STAGES = [QUEUE_LABEL, ...TRIAGE_LEVELS.map((row) => `${row.level} ${row.name}`)];
/* A visit's place on both views: the queue, or its level. */
const stageOf = (level: number | null) => (level === null ? QUEUE_LABEL : STAGES[level]);
const columnOf = (level: number | null) => (level === null ? "queue" : String(level));
const COLUMNS: DataTableColumn[] = [
  PATIENT,
  { key: "level", header: "Level", width: "9.5rem", minWidth: 150, sortable: true, render: (row) => <LevelBadge level={row.values.level as number | null} /> },
  { key: "complaint", header: "Complaint", minWidth: 200, cellText: "truncate" },
  ARRIVED,
  { key: "waited", header: "Waited", align: "end", width: "9rem", minWidth: 140, sortable: true, type: "number", cellText: "nowrap", render: (row) => (row.values.pastTarget ? <Badge label={waited(row)} variant="warning" icon="schedule" /> : waited(row)) },
  { key: "reassess", header: "Reassess", width: "11rem", minWidth: 170, cellText: "nowrap", render: (row) => (Number(row.values.reassessDue) < 0 ? <Badge label={String(row.values.reassess)} variant="error" icon="alarm" /> : String(row.values.reassess)) },
  { key: "vitals", header: "Vital signs", minWidth: 260, cellText: "nowrap" },
  { key: "allergies", header: "Allergies", minWidth: 160, cellText: "truncate" },
  { key: "mode", header: "Arrival", width: "8rem", minWidth: 120 },
  { key: "stage", header: "Stage", width: "11rem", minWidth: 170, groupable: true, groupOrder: STAGES },
];

/* The board's columns: the queue, then a column a level, the most urgent first. */
const QUEUE_COLUMN = "queue";
const BOARD_COLUMNS = [
  { id: QUEUE_COLUMN, label: QUEUE_LABEL, emptyLabel: "Nobody is waiting" },
  ...TRIAGE_LEVELS.map((row) => ({ id: String(row.level), label: `${row.level} ${row.name}`, emptyLabel: "Nobody at this level" })),
];
const VIEWS = [{ value: "board", label: "Board", icon: "view_kanban" }, { value: "table", label: "Table", icon: "table_rows" }];

export function HospitalTriage() {
  const density = useTemplateDensity();
  const [view, setView] = useState<"table" | "board">("board");
  useAppControl({ id: "triage.view", label: "Triage: view", does: "Shows the patients waiting as a board with a column for each triage level, or as a table grouped by level.", values: ["board", "table"], value: view, set: (next) => setView(next === "board" ? "board" : "table") });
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
            stage: stageOf(visit.values.level),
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
  const giveLevel = useAppAction("give-level", { label: "Give a level" });
  const move = useAppAction("move-patient", { label: "Move patient" });
  const left = (id: string) => makeChange(connection, "mark-left", [id]).then(() => setProblem(null), (failure: unknown) => setProblem(failure instanceof Error ? failure.message : "That could not be changed."));
  const triagedTonight = (visits ?? []).filter((visit) => visit.values.level !== null);
  /*
   * One order for both views. It starts as the queue by arrival, then each level by the longest wait, and a row or a card
   * dragged to a new place moves in both: the table and the board are the same list drawn two ways. Anyone new joins at
   * the end of their group.
   */
  const [order, setOrder] = useState<string[]>([]);
  const waiting = useMemo(() => {
    const natural = [...queue, ...seen];
    const at = (id: string) => (order.includes(id) ? order.indexOf(id) : order.length + natural.findIndex((visit) => visit.id === id));
    return [...natural].sort((a, b) => at(a.id) - at(b.id));
  }, [queue, seen, order]);
  /* Everyone still waiting, as cards, in that order. */
  const cards = useMemo<BoardCard[]>(
    () =>
      waiting.map((visit) => {
        const { values } = visit;
        const patient = patientOf(visit)?.values;
        return {
          id: visit.id,
          columnId: columnOf(values.level),
          title: values.patientName,
          context: values.complaint,
          tags: (values.reassessDue ?? 0) < 0 ? <Badge label={`${waitText(-(values.reassessDue ?? 0))} over`} variant="error" icon="alarm" /> : <Badge label={waitText(values.waited ?? 0)} variant="neutral" icon="schedule" />,
          meta: `${patient ? `${patient.age}, ${patient.sex.toLowerCase()} · ` : ""}${clockTime(values.arrived)}`,
          href: besideHref(pathname, "visits", visit.id),
        };
      }),
    [waiting, patientOf, pathname],
  );
  const change = (action: string, id: string) => makeChange(connection, action, [id]).then(() => setProblem(null), (failure: unknown) => setProblem(failure instanceof Error ? failure.message : "That could not be changed."));
  /* A card moved is an action asked for: out of the queue it is a triage, with the vital signs still to give; between levels, a reassessment; back into the queue, a triage made in error cleared. */
  const moved = ({ cardId, from, to, index }: BoardMove) => {
    if (from === to) {
      /* A new place in its own column: the same move the table makes with a dragged row. */
      const ids = waiting.map((visit) => visit.id).filter((id) => id !== cardId);
      const inColumn = waiting.filter((visit) => columnOf(visit.values.level) === to && visit.id !== cardId);
      const before = inColumn[index]?.id;
      ids.splice(before ? ids.indexOf(before) : inColumn.length ? ids.indexOf(inColumn[inColumn.length - 1].id) + 1 : ids.length, 0, cardId);
      return setOrder(ids);
    }
    setProblem(null);
    /* Back into the queue: a triage made in error is cleared, and they wait for triage again. */
    if (to === QUEUE_COLUMN) return void change("return-to-triage", cardId);
    if (from === QUEUE_COLUMN) return triage.run({ records: [cardId], startWith: { level: to } });
    /* Between levels the nurse is giving a level of their own: the form opens on it, for the reason. */
    reassess.run({ records: [cardId], startWith: { level: to } });
  };
  /* A row moved in among another group's rows is the board's own move to that column, which asks for what a triage or a reassessment takes. */
  const regrouped = ({ rowId, group }: { rowId: string; group: string }) => {
    const visit = waiting.find((row) => row.id === rowId);
    const to = STAGES.indexOf(group);
    if (visit && to !== -1) moved({ cardId: rowId, from: columnOf(visit.values.level), to: to === 0 ? QUEUE_COLUMN : String(to), index: 0 });
  };
  const table = { frameless: true, loading, columnMenu: true, resizableColumns: true, phoneLayout: "stack" as const, size: tableSize, onSizeChange: setTableSize, rowHref: (row: DataTableRow) => besideHref(pathname, "visits", row.id) };
  return (
    <>
      <PageHeader
        title="Triage"
        description="The patients who wait, by how urgent they are. Where each one is in their visit is on the tracking board."
        breadcrumbFromBar
        actions={
          <Stack direction="row" gap="200">
            {/* The other half of the same patients: by the stage of their visit. A patient moved into treatment here is in treatment there. */}
            <Button /* reach: tool open_page */ href={`${HOSPITAL_PATH}/tracking`} linkComponent={Link} variant="secondary" tone="neutral" size={density} iconLeft="view_kanban" label="Tracking board" />
            <SegmentedControl /* reach: control triage.view */ aria-label="View" size={density} segments={VIEWS} value={view} onValueChange={(next) => setView(next === "board" ? "board" : "table")} />
          </Stack>
        }
      />
      {error || problem ? <Banner variant="error" title={error ?? problem ?? ""} /> : null}
      <FigureRow label="Key figures">
        <FigureCard label="Waiting for triage" caption={queue.length ? `Longest ${waitText(queue[0].values.waited ?? 0)}` : "Nobody is waiting"} value={String(queue.length)} loading={loading} />
        <FigureCard label="Waiting to be seen" caption="Triaged, not yet in care" value={String(seen.length)} loading={loading} />
        <FigureCard label="Reassessments overdue" caption="Due another look by their level" value={String(seen.filter((visit) => (visit.values.reassessDue ?? 0) < 0).length)} loading={loading} />
        <FigureCard label="Triaged tonight" caption={`${triagedTonight.filter((visit) => (visit.values.level ?? 9) <= 2).length} at level 1 or 2`} value={String(triagedTonight.length)} loading={loading} />
      </FigureRow>
      {view === "board" ? (
        <Board /* reach: action triage, action reassess, action return-to-triage */ fit reorderable columns={BOARD_COLUMNS} cards={cards} onCardMove={moved} size={density} columnTitleAs="h2" aria-label="Patients waiting, by triage level" />
      ) : (
        <DataTable
          {...table}
          columns={COLUMNS}
          rows={waiting.map(asRow)}
          defaultGrouping={["stage"]}
          reorderableRows
          /* The grip hangs outside the table's start edge, so the patients line up with the page's title and figures. */
          outerControl
          rowOrder={waiting.map((visit) => visit.id)}
          onRowOrderChange={setOrder}
          onRowGroupChange={regrouped}
          caption="Patients waiting"
          emptyStateLabels={{ title: "Nobody is waiting", description: "A patient appears here the moment they are checked in." }}
          rowActions={(row) =>
            row.values.level === null
              ? [
                  { /* reach: action triage */ id: "triage", label: "Triage", icon: "monitor_heart", onSelect: () => triage.run({ records: [row.id] }) },
                  { /* reach: action give-level */ id: "level", label: "Give a level", icon: "low_priority", onSelect: () => giveLevel.run({ records: [row.id] }) },
                  { /* reach: action mark-left */ id: "left", label: "Left without being seen", icon: "directions_walk", destructive: true, onSelect: () => void left(row.id) },
                ]
              : [
                  { /* reach: action move-patient */ id: "move", label: "Move", icon: "transfer_within_a_station", onSelect: () => move.run({ records: [row.id] }) },
                  { /* reach: action reassess */ id: "reassess", label: "Reassess", icon: "ecg_heart", onSelect: () => reassess.run({ records: [row.id] }) },
                  { /* reach: action reassess */ id: "no-change", label: "No change", icon: "alarm_on", onSelect: () => void change("reassess", row.id) },
                  { /* reach: action return-to-triage */ id: "back", label: "Send back to triage", icon: "undo", onSelect: () => void change("return-to-triage", row.id) },
                  { /* reach: action mark-left */ id: "left", label: "Left without being seen", icon: "directions_walk", destructive: true, onSelect: () => void left(row.id) },
                ]
          }
          toolbar={<TableToolbar /* density: follows its DataTable */ labels={{ search: "Search patients waiting" }} />}
        />
      )}
      {triage.dialog}
      {giveLevel.dialog}
      {reassess.dialog}
      {move.dialog}
    </>
  );
}
