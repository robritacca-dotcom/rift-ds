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
import { usePathname } from "next/navigation";
import { useAppAction, useAppConnection } from "rift-ds/app/client";
import { useAppControl } from "rift-ds/behaviors/AppControls";
import { Badge } from "rift-ds/components/Badge/Badge";
import { Board, type BoardCard, type BoardMove } from "rift-ds/components/Board/Board";
import { SegmentedControl } from "rift-ds/components/SegmentedControl/SegmentedControl";
import { Banner } from "rift-ds/components/Banner/Banner";
import { DataTable, type DataTableColumn, type DataTableRow } from "rift-ds/components/DataTable/DataTable";
import { PageHeader } from "rift-ds/components/PageHeader/PageHeader";
import { TableToolbar } from "rift-ds/components/TableToolbar/TableToolbar";
import { FigureCard, FigureRow } from "@/components/demos/FigureCards";
import { useTemplateDensity, useTemplateTableSize } from "@/components/templates/TemplateShell/useTemplateLayout";
import { TRIAGE_LEVELS, hasGone } from "@/data/hospital-ledger";
import { DISCHARGE_LOCKED, clockTime } from "@/lib/demos/hospital/features";
import { makeChange } from "./act";
import { LevelBadge, Person, besideHref, reassessText, useDepartment, waitText, type VisitRecord } from "./shared";

const PATIENT: DataTableColumn = { key: "patientName", header: "Patient", rowHeader: true, width: "17rem", minWidth: 230, pin: "start", locked: true, cellText: "nowrap", render: (row) => <Person name={String(row.values.patientName)} line={String(row.values.who)} /> };
const ARRIVED: DataTableColumn = { key: "arrived", header: "Arrived", width: "8.5rem", minWidth: 128, sortable: true, cellText: "nowrap", render: (row) => clockTime(String(row.values.arrived)) };
const waited = (row: DataTableRow) => waitText(Number(row.values.waited));

/* Everyone tonight, in one table under the board's own headings, as a backlog reads: the queue still to triage, a group a level, then who is in treatment and who has departed. */
const QUEUE_LABEL = "Waiting for triage";
const CARE_LABEL = "In treatment";
const GONE_LABEL = "Departed";
const STAGES = [QUEUE_LABEL, ...TRIAGE_LEVELS.map((row) => `${row.level} ${row.name}`), CARE_LABEL, GONE_LABEL];
const QUEUE_COLUMN = "queue";
const CARE_COLUMN = "care";
const GONE_COLUMN = "gone";
/* A visit's place on both views: the queue or its level while it waits, then in treatment, then departed (discharged, or left without being seen). */
const stageOf = ({ level, status }: { level: number | null; status: string }) => (hasGone(status) ? GONE_LABEL : status === "In care" ? CARE_LABEL : level === null ? QUEUE_LABEL : STAGES[level]);
const columnOf = ({ level, status }: { level: number | null; status: string }) => (hasGone(status) ? GONE_COLUMN : status === "In care" ? CARE_COLUMN : level === null ? QUEUE_COLUMN : String(level));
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

/* The board's columns, in the order a visit passes through them: the queue, a column a level with the most urgent first, in treatment, and departed. */
const BOARD_COLUMNS = [
  { id: QUEUE_COLUMN, label: QUEUE_LABEL, emptyLabel: "Nobody is waiting" },
  ...TRIAGE_LEVELS.map((row) => ({ id: String(row.level), label: `${row.level} ${row.name}`, emptyLabel: "Nobody at this level" })),
  { id: CARE_COLUMN, label: CARE_LABEL, emptyLabel: "Nobody is in treatment" },
  { id: GONE_COLUMN, label: GONE_LABEL, emptyLabel: "Nobody has departed" },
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
            stage: stageOf(visit.values),
            vitals: heartRate === null ? "" : `HR ${heartRate} · BP ${systolic}/${diastolic} · ${temperature} °C · O₂ ${oxygen}%`,
          },
        };
      },
    [patientOf],
  );
  const queue = useMemo(() => (visits ?? []).filter((visit) => visit.values.status === "Waiting for triage").sort((a, b) => a.values.arrived.localeCompare(b.values.arrived)), [visits]);
  const seen = useMemo(() => (visits ?? []).filter((visit) => visit.values.status === "Waiting to be seen").sort((a, b) => (a.values.level ?? 9) - (b.values.level ?? 9) || (b.values.waited ?? 0) - (a.values.waited ?? 0)), [visits]);
  const inCare = useMemo(() => (visits ?? []).filter((visit) => visit.values.status === "In care").sort((a, b) => (a.values.level ?? 9) - (b.values.level ?? 9) || a.values.arrived.localeCompare(b.values.arrived)), [visits]);
  const gone = useMemo(() => (visits ?? []).filter((visit) => hasGone(visit.values.status)).sort((a, b) => String(b.values.leftAt ?? "").localeCompare(String(a.values.leftAt ?? ""))), [visits]);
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
    const natural = [...queue, ...seen, ...inCare, ...gone];
    const at = (id: string) => (order.includes(id) ? order.indexOf(id) : order.length + natural.findIndex((visit) => visit.id === id));
    return [...natural].sort((a, b) => at(a.id) - at(b.id));
  }, [queue, seen, inCare, gone, order]);
  /* Everyone tonight, as cards, in that order: a wait while they wait, where they are while they are seen, and how their visit ended once they have gone. */
  const cards = useMemo<BoardCard[]>(
    () =>
      waiting.map((visit) => {
        const { values } = visit;
        const patient = patientOf(visit)?.values;
        return {
          id: visit.id,
          columnId: columnOf(values),
          title: values.patientName,
          context: values.complaint,
          tags: hasGone(values.status) ? (
            <Badge label={values.status === "Discharged" ? "Discharged" : "LWBS"} variant="neutral" icon={values.status === "Discharged" ? "logout" : "directions_walk"} />
          ) : values.status === "In care" ? (
            <Badge label={values.area} variant="positive" icon="stethoscope" />
          ) : (values.reassessDue ?? 0) < 0 ? (
            <Badge label={`${waitText(-(values.reassessDue ?? 0))} over`} variant="error" icon="alarm" />
          ) : (
            <Badge label={waitText(values.waited ?? 0)} variant="neutral" icon="schedule" />
          ),
          meta: `${patient ? `${patient.age}, ${patient.sex.toLowerCase()} · ` : ""}${clockTime(values.arrived)}`,
          href: besideHref(pathname, "visits", visit.id),
        };
      }),
    [waiting, patientOf, pathname],
  );
  const change = (action: string, id: string) => makeChange(connection, action, [id]).then(() => setProblem(null), (failure: unknown) => setProblem(failure instanceof Error ? failure.message : "That could not be changed."));
  /* A card moved is an action asked for: out of the queue it is a triage, with the vital signs still to give; between levels, a reassessment; back into the queue, a triage made in error cleared; into Being seen, a move to an area; into Gone, a walk-out for someone still waiting. */
  const moved = ({ cardId, from, to, index }: BoardMove) => {
    if (from === to) {
      /* A new place in its own column: the same move the table makes with a dragged row. */
      const ids = waiting.map((visit) => visit.id).filter((id) => id !== cardId);
      const inColumn = waiting.filter((visit) => columnOf(visit.values) === to && visit.id !== cardId);
      const before = inColumn[index]?.id;
      ids.splice(before ? ids.indexOf(before) : inColumn.length ? ids.indexOf(inColumn[inColumn.length - 1].id) + 1 : ids.length, 0, cardId);
      return setOrder(ids);
    }
    setProblem(null);
    const visit = waiting.find((row) => row.id === cardId);
    /* Out of Departed: only someone who left without being seen comes back, to where they waited. */
    if (from === GONE_COLUMN) return visit?.values.status === "Left without being seen" ? void change("mark-returned", cardId) : setProblem("A discharged patient's visit is closed: they are checked in again if they come back.");
    /* Into Departed: someone still waiting has left without being seen. Someone in treatment leaves by a discharge, which is a clinician's to sign and is locked here. */
    if (to === GONE_COLUMN) return from === CARE_COLUMN ? setProblem(DISCHARGE_LOCKED) : void change("mark-left", cardId);
    /* Into treatment: the form asks which area they go to. */
    if (to === CARE_COLUMN) return visit?.values.level === null ? setProblem("A patient is triaged before they go into treatment.") : move.run({ records: [cardId] });
    /* Out of treatment, back to waiting: they return to the waiting room at the level they hold. */
    if (from === CARE_COLUMN) return to === QUEUE_COLUMN ? setProblem("A patient in treatment keeps their triage level: move them to the waiting room, or reassess them.") : void makeChange(connection, "move-patient", [cardId], { to: "Waiting room" }).then(() => setProblem(null), (failure: unknown) => setProblem(failure instanceof Error ? failure.message : "That could not be changed."));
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
    const column = group === CARE_LABEL ? CARE_COLUMN : group === GONE_LABEL ? GONE_COLUMN : to === 0 ? QUEUE_COLUMN : String(to);
    if (visit && to !== -1) moved({ cardId: rowId, from: columnOf(visit.values), to: column, index: 0 });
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
        <Board /* reach: action triage, action reassess, action return-to-triage, action move-patient, action mark-left, action mark-returned */ fit reorderable columns={BOARD_COLUMNS} cards={cards} onCardMove={moved} size={density} columnTitleAs="h2" aria-label="Tonight's patients, from the triage queue to departed" />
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
          caption="Tonight's patients"
          emptyStateLabels={{ title: "Nobody is here", description: "A patient appears here the moment they are checked in." }}
          rowActions={(row) =>
            hasGone(row.values.status)
              ? row.values.status === "Left without being seen"
                ? [{ /* reach: action mark-returned */ id: "returned", label: "Back in the department", icon: "undo", onSelect: () => void change("mark-returned", row.id) }]
                : []
              : row.values.status === "In care"
                ? [
                    { /* reach: action move-patient */ id: "move", label: "Move", icon: "transfer_within_a_station", onSelect: () => move.run({ records: [row.id] }) },
                    /* Shown and locked: a discharge is a clinician's to sign, so nobody at the desk makes one (features.ts, DISCHARGE_LOCKED). */
                    { /* reach: action discharge */ id: "discharge", label: "Discharge (clinician sign-off)", icon: "lock", disabled: true, onSelect: () => setProblem(DISCHARGE_LOCKED) },
                  ]
              : row.values.level === null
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
          toolbar={<TableToolbar /* density: follows its DataTable */ labels={{ search: "Search tonight's patients" }} />}
        />
      )}
      {triage.dialog}
      {giveLevel.dialog}
      {reassess.dialog}
      {move.dialog}
    </>
  );
}
