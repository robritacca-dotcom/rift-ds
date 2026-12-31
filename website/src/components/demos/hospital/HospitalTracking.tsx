"use client";

/**
 * The department's tracking board: every patient tonight on one page, from
 * the door to the way out. A visit is one path (checked in and waiting for
 * triage, waiting to be seen, in treatment, departed), and everything else is
 * a fact the patient carries along it: the triage level they were given, what
 * their registration still lacks, whether they wear an armband.
 *
 * Two questions are asked of the same patients, so the page has two ways to
 * group them. By stage is where each one is in their visit. By acuity is the
 * triage nurse's view: the patients who wait, the queue first and then a
 * column a level, the most urgent first. Either is a board or a table, and a
 * move made in one shows in the others, since all four are one list.
 *
 * Triage is a step on the path and never a place of its own: a card dragged
 * out of the queue opens it, for the vital signs the level is calculated
 * from. Every move is one of the app's own actions, so the board never writes
 * anything itself, and Rift AI and an agent make the same ones. A discharge
 * is a clinician's to sign off and is locked here.
 */

import { useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { AppActionButton, useAppAction, useAppConnection, useAppRecords } from "rift-ds/app/client";
import { useAppControl } from "rift-ds/behaviors/AppControls";
import { Badge } from "rift-ds/components/Badge/Badge";
import { Banner } from "rift-ds/components/Banner/Banner";
import { Board, type BoardCard, type BoardMove } from "rift-ds/components/Board/Board";
import { DataTable, type DataTableColumn, type DataTableRow } from "rift-ds/components/DataTable/DataTable";
import { PageHeader } from "rift-ds/components/PageHeader/PageHeader";
import { SegmentedControl } from "rift-ds/components/SegmentedControl/SegmentedControl";
import { Stack } from "rift-ds/components/Stack/Stack";
import { TableToolbar } from "rift-ds/components/TableToolbar/TableToolbar";
import { ToggleSwitch } from "rift-ds/components/ToggleSwitch/ToggleSwitch";
import { FigureCard, FigureRow } from "@/components/demos/FigureCards";
import { useTemplateDensity, useTemplateTableSize } from "@/components/templates/TemplateShell/useTemplateLayout";
import { AREAS, ARRIVAL_MODES, CARD_STATUS, COMPLAINTS, TRIAGE_LEVELS, hasGone, type CardStatus } from "@/data/hospital-ledger";
import { DEPARTMENT_ID, DISCHARGE_LOCKED, clockTime, type DepartmentValues } from "@/lib/demos/hospital/features";
import { makeChange } from "./act";
import { CardBadge, LevelBadge, Person, RegistrationBadge, besideHref, byUrgency, cardLine, reassessText, useDepartment, waitText, type VisitRecord } from "./shared";

const options = (values: readonly string[]) => values.map((value) => ({ value, label: value }));

/* The stages of a visit, as an emergency department's tracking board names them. */
const QUEUE = "queue";
const WAITING = "waiting";
const TREATMENT = "treatment";
const DEPARTED = "departed";
const STAGES = [
  { id: QUEUE, label: "Waiting for triage", emptyLabel: "Nobody is waiting for triage" },
  { id: WAITING, label: "Waiting to be seen", emptyLabel: "Nobody is waiting to be seen" },
  { id: TREATMENT, label: "In treatment", emptyLabel: "Nobody is in treatment" },
  { id: DEPARTED, label: "Departed", emptyLabel: "Nobody has departed" },
];
const stageOf = (status: string) => (hasGone(status) ? DEPARTED : status === "In care" ? TREATMENT : status === "Waiting to be seen" ? WAITING : QUEUE);
const stageLabel = (status: string) => STAGES.find((stage) => stage.id === stageOf(status))!.label;

/* The triage nurse's columns: the queue still to triage, then a level each, the most urgent first. Only the patients who wait stand in them. */
const LEVELS = [{ id: QUEUE, label: "Waiting for triage", emptyLabel: "Nobody is waiting" }, ...TRIAGE_LEVELS.map((row) => ({ id: String(row.level), label: `${row.level} ${row.name}`, emptyLabel: "Nobody at this level" }))];
const levelOf = (level: number | null) => (level === null ? QUEUE : String(level));
const levelLabel = (level: number | null) => LEVELS.find((column) => column.id === levelOf(level))!.label;
const waits = (status: string) => status === "Waiting for triage" || status === "Waiting to be seen";

const VIEWS = [{ value: "board", label: "Board", icon: "view_kanban" }, { value: "table", label: "Table", icon: "table_rows" }];
const GROUPS = [{ value: "stage", label: "By stage", icon: "timeline" }, { value: "acuity", label: "By acuity", icon: "monitor_heart" }];

const waited = (row: DataTableRow) => (row.values.waited === undefined || row.values.waited === null ? "" : waitText(Number(row.values.waited)));
const COLUMNS: DataTableColumn[] = [
  { key: "patientName", header: "Patient", rowHeader: true, width: "17rem", minWidth: 230, pin: "start", locked: true, cellText: "nowrap", render: (row) => <Person name={String(row.values.patientName)} line={String(row.values.who)} /> },
  {
    key: "level",
    header: "Level",
    width: "16rem",
    minWidth: 150,
    sortable: true,
    render: (row) => (
      <Stack direction="row" gap="100" wrap>
        <LevelBadge level={row.values.level as number | null} />
        {/* Given by auto triage from the complaint alone, and still the nurse's to confirm. */}
        {row.values.provisional ? <Badge label="Provisional" variant="info" icon="auto_awesome" /> : null}
      </Stack>
    ),
  },
  { key: "complaint", header: "Complaint", minWidth: 200, options: options(COMPLAINTS), cellText: "truncate" },
  { key: "arrived", header: "Arrived", width: "8.5rem", minWidth: 128, sortable: true, cellText: "nowrap", render: (row) => clockTime(String(row.values.arrived)) },
  { key: "waited", header: "Waited", align: "end", width: "9rem", minWidth: 140, sortable: true, type: "number", cellText: "nowrap", render: (row) => (row.values.pastTarget ? <Badge label={waited(row)} variant="warning" icon="schedule" /> : waited(row)) },
  { key: "reassess", header: "Reassess", width: "11rem", minWidth: 170, cellText: "nowrap", render: (row) => (Number(row.values.reassessDue) < 0 ? <Badge label={String(row.values.reassess)} variant="error" icon="alarm" /> : String(row.values.reassess)) },
  { key: "area", header: "Area", width: "10rem", minWidth: 150, options: options(AREAS) },
  { key: "mode", header: "Arrival", width: "8rem", minWidth: 120, options: options(ARRIVAL_MODES) },
  { key: "cardStatus", header: "Health card", width: "13rem", minWidth: 200, type: "status", options: Object.entries(CARD_STATUS).map(([value, label]) => ({ value, label })), cellText: "nowrap", render: (row) => <CardBadge status={row.values.cardStatus as CardStatus} /> },
  { key: "registration", header: "Registration", minWidth: 260, type: "status", options: options(["Complete", "Incomplete"]), render: (row) => <RegistrationBadge missing={String(row.values.missing ?? "")} /> },
  { key: "armband", header: "Armband", width: "8rem", minWidth: 120, render: (row) => <Badge label={row.values.armband ? "On" : "Not printed"} variant={row.values.armband ? "positive" : "neutral"} /> },
  { key: "vitals", header: "Vital signs", minWidth: 260, cellText: "nowrap" },
  { key: "allergies", header: "Allergies", minWidth: 160, cellText: "truncate" },
  { key: "stage", header: "Stage", width: "12rem", minWidth: 180, groupable: true, groupOrder: STAGES.map((stage) => stage.label) },
  { key: "acuity", header: "Acuity", width: "12rem", minWidth: 180, groupable: true, groupOrder: LEVELS.map((column) => column.label) },
];

export function HospitalTracking() {
  const density = useTemplateDensity();
  const [tableSize, setTableSize] = useTemplateTableSize();
  const pathname = usePathname();
  const connection = useAppConnection();
  const { visits, patientOf, loading, error } = useDepartment();
  const [problem, setProblem] = useState<string | null>(null);
  /* The department's own setting, kept with its records: on, a patient is given the level their complaint carries as they are checked in and goes ahead in that order, provisional until a nurse triages them. */
  const autoTriage = Boolean(useAppRecords<DepartmentValues>("department").records?.[0]?.values.autoTriage);
  const [view, setView] = useState<"board" | "table">("board");
  const [group, setGroup] = useState<"stage" | "acuity">("stage");
  /* The board's own search, over what a card says: the patient, their complaint and where they are. The table keeps its own, in its toolbar. */
  const [query, setQuery] = useState("");
  useAppControl({ id: "tracking.view", label: "Tracking: view", does: "Shows tonight's patients as a board of cards or as a table.", values: ["board", "table"], value: view, set: (next) => setView(next === "table" ? "table" : "board") });
  useAppControl({ id: "tracking.group", label: "Tracking: grouped by", does: "Groups the patients by the stage of their visit (waiting for triage, waiting to be seen, in treatment, departed), or by acuity: the patients who wait, by triage level.", values: ["stage", "acuity"], value: group, set: (next) => setGroup(next === "acuity" ? "acuity" : "stage") });
  useAppControl({ id: "tracking.search", label: "Tracking: search the board", does: "Shows only the cards whose patient, complaint, area or status holds these words. Empty shows every card.", values: { kind: "text", maxLength: 200 }, value: query, set: (next) => setQuery(String(next ?? "")) });

  const triage = useAppAction("triage", { label: "Triage" });
  const giveLevel = useAppAction("give-level", { label: "Give a level" });
  const reassess = useAppAction("reassess", { label: "Reassess" });
  const move = useAppAction("move-patient", { label: "Move patient" });
  const details = useAppAction("update-details", { label: "Update details" });
  const change = (action: string, id: string, params: Record<string, unknown> = {}) => makeChange(connection, action, [id], params).then(() => setProblem(null), (failure: unknown) => setProblem(failure instanceof Error ? failure.message : "That could not be changed."));

  /* One order for every view: each stage as the department works it (the most urgent, then the longest wait), until a card or a row is dragged to a place of its own. */
  const [order, setOrder] = useState<string[]>([]);
  const everyone = useMemo(() => {
    const natural = [...(visits ?? [])].sort(byUrgency);
    const at = (id: string) => (order.includes(id) ? order.indexOf(id) : order.length + natural.findIndex((visit) => visit.id === id));
    return natural.sort((a, b) => at(a.id) - at(b.id));
  }, [visits, order]);
  /* By acuity, only the patients who wait: a level is what orders them, and it orders nobody who is already being treated or has gone. */
  const shown = useMemo(() => (group === "acuity" ? everyone.filter((visit) => waits(visit.values.status)) : everyone), [everyone, group]);
  const columnOf = (visit: VisitRecord) => (group === "acuity" ? levelOf(visit.values.level) : stageOf(visit.values.status));

  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const found = (visit: VisitRecord) => { const text = `${visit.values.patientName} ${visit.values.complaint} ${visit.values.area} ${visit.values.status}`.toLowerCase(); return words.every((word) => text.includes(word)); };
  const cards = useMemo<BoardCard[]>(
    () =>
      shown.filter(found).map((visit) => {
        const { values } = visit;
        const patient = patientOf(visit)?.values;
        /* Where they stand in the stage they are in: a wait while they wait, the area while they are treated, how the visit ended once they have departed. */
        const standing = hasGone(values.status) ? (
          <Badge label={values.status === "Discharged" ? "Discharged" : "LWBS"} variant="neutral" icon={values.status === "Discharged" ? "logout" : "directions_walk"} />
        ) : values.status === "In care" ? (
          <Badge label={values.area} variant="positive" icon="stethoscope" />
        ) : (values.reassessDue ?? 0) < 0 ? (
          <Badge label={`${waitText(-(values.reassessDue ?? 0))} over`} variant="error" icon="alarm" />
        ) : (
          <Badge label={waitText(values.waited ?? 0)} variant={values.pastTarget ? "warning" : "neutral"} icon="schedule" />
        );
        return {
          id: visit.id,
          columnId: group === "acuity" ? levelOf(values.level) : stageOf(values.status),
          title: values.patientName,
          context: values.complaint,
          tags: (
            <Stack direction="row" gap="100" wrap>
              {/* By stage the level rides on the card; by acuity the column already says it. */}
              {group === "stage" ? <LevelBadge level={values.level} /> : null}
              {values.provisional ? <Badge label="Provisional" variant="info" icon="auto_awesome" /> : null}
              {standing}
            </Stack>
          ),
          meta: `${patient ? `${patient.age}, ${patient.sex.toLowerCase()} · ` : ""}${clockTime(values.arrived)}`,
          href: besideHref(pathname, "visits", visit.id),
        };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `found` reads only `query`
    [shown, group, patientOf, pathname, query],
  );

  /* A card or a row moved to another group is an action asked for, by what the groups are. */
  const moved = ({ cardId, from, to, index }: BoardMove) => {
    if (from === to) {
      /* A new place in its own group: the same move in the board and the table. */
      const ids = everyone.map((visit) => visit.id).filter((id) => id !== cardId);
      const inColumn = shown.filter((visit) => columnOf(visit) === to && visit.id !== cardId);
      const before = inColumn[index]?.id;
      ids.splice(before ? ids.indexOf(before) : inColumn.length ? ids.indexOf(inColumn[inColumn.length - 1].id) + 1 : ids.length, 0, cardId);
      return setOrder(ids);
    }
    setProblem(null);
    if (group === "acuity") {
      /* Back into the queue: a triage made in error is cleared. Out of it: a triage, opened on that level for the vital signs. Between levels: a reassessment on the level the nurse is giving, for their reason. */
      if (to === QUEUE) return void change("return-to-triage", cardId);
      if (from === QUEUE) return triage.run({ records: [cardId], startWith: { level: to } });
      return reassess.run({ records: [cardId], startWith: { level: to } });
    }
    const visit = everyone.find((row) => row.id === cardId);
    /* Out of Departed: only a patient who left without being seen comes back, to where they waited. */
    if (from === DEPARTED) return visit?.values.status === "Left without being seen" ? void change("mark-returned", cardId) : setProblem("A discharged patient's visit is closed: they are checked in again if they come back.");
    /* Into Departed: a patient still waiting has left without being seen. One in treatment leaves by a discharge, which is locked here. */
    if (to === DEPARTED) return from === TREATMENT ? setProblem(DISCHARGE_LOCKED) : void change("mark-left", cardId);
    /* Into treatment: triaged first, then the form asks which area they go to. */
    if (to === TREATMENT) return from === QUEUE ? setProblem("A patient is triaged before they go into treatment.") : move.run({ records: [cardId] });
    /* Out of treatment: back to the waiting room at the level they hold. */
    if (from === TREATMENT) return to === QUEUE ? setProblem("A patient in treatment keeps their triage level: move them to the waiting room, or reassess them.") : void change("move-patient", cardId, { to: "Waiting room" });
    /* Out of the queue: a triage, whose form takes the vital signs. Back into it: a triage made in error is cleared. */
    if (to === WAITING) return triage.run({ records: [cardId] });
    void change("return-to-triage", cardId);
  };
  /* A row dragged in among another group's rows is the board's own move to that column. */
  const regrouped = ({ rowId, group: label }: { rowId: string; group: string }) => {
    const visit = everyone.find((row) => row.id === rowId);
    const to = (group === "acuity" ? LEVELS : STAGES).find((column) => column.label === label)?.id;
    if (visit && to) moved({ cardId: rowId, from: columnOf(visit), to, index: 0 });
  };

  /* The complaint filter offers every complaint on the board: the department's list, and any a visit was given in the desk's own words. */
  const columns = useMemo<DataTableColumn[]>(() => {
    const written = [...new Set(everyone.map((visit) => String(visit.values.complaint)))].filter((complaint) => !(COMPLAINTS as readonly string[]).includes(complaint)).sort();
    return written.length ? COLUMNS.map((column) => (column.key === "complaint" ? { ...column, options: options([...COMPLAINTS, ...written]) } : column)) : COLUMNS;
  }, [everyone]);
  const rows = useMemo<DataTableRow[]>(
    () =>
      shown.map((visit) => {
        const patient = patientOf(visit)?.values;
        const { heartRate, systolic, diastolic, temperature, oxygen } = visit.values;
        return {
          id: visit.id,
          values: {
            ...visit.values,
            who: patient ? `${patient.age}, ${patient.sex.toLowerCase()} · ${cardLine(patient)}` : "",
            cardStatus: patient?.cardStatus ?? "none",
            allergies: patient?.allergies ?? "",
            reassess: reassessText(visit.values.reassessDue),
            stage: stageLabel(visit.values.status),
            acuity: levelLabel(visit.values.level),
            vitals: heartRate === null ? "" : `HR ${heartRate} · BP ${systolic}/${diastolic} · ${temperature} °C · O₂ ${oxygen}%`,
          },
        };
      }),
    [shown, patientOf],
  );

  const here = everyone.filter((visit) => !hasGone(visit.values.status));
  const queue = here.filter((visit) => visit.values.status === "Waiting for triage");
  const toBeSeen = here.filter((visit) => visit.values.status === "Waiting to be seen");
  const late = toBeSeen.filter((visit) => visit.values.pastTarget).length;
  const longest = Math.max(0, ...queue.map((visit) => visit.values.waited ?? 0));
  const inTreatment = here.filter((visit) => visit.values.status === "In care").length;
  const unfinished = here.filter((visit) => visit.values.missing).length;

  const switches = (
    <>
        <SegmentedControl /* reach: control tracking.group */ aria-label="Group by" size={density} showLabels={false} segments={GROUPS} value={group} onValueChange={(next) => setGroup(next === "acuity" ? "acuity" : "stage")} />
        <SegmentedControl /* reach: control tracking.view */ aria-label="View" size={density} showLabels={false} segments={VIEWS} value={view} onValueChange={(next) => setView(next === "table" ? "table" : "board")} />
        {/* A change like any other: asked of the server, logged and undone, so Rift AI and an agent can turn it on too. */}
        <ToggleSwitch /* reach: action set-auto-triage */ size={density} label="Auto triage" checked={autoTriage} onCheckedChange={(on) => void change("set-auto-triage", DEPARTMENT_ID, { on })} />
    </>
  );
  return (
    <>
      <PageHeader
        title="Tracking"
        description="Every patient tonight, from the door to the way out."
        breadcrumbFromBar
        actions={
          <Stack direction="row" gap="200" wrap>
            <AppActionButton action="register-patient" label="New patient" iconLeft="person_add" size={density} variant="secondary" tone="neutral" />
            <AppActionButton action="check-in" label="Check in a patient" iconLeft="how_to_reg" size={density} variant="primary" />
          </Stack>
        }
      />
      {error || problem ? <Banner variant="error" title={error ?? problem ?? ""} /> : null}
      <FigureRow label="Key figures">
        <FigureCard label="Waiting for triage" caption={queue.length ? `Longest ${waitText(longest)}` : "Nobody is waiting"} value={String(queue.length)} loading={loading} />
        <FigureCard label="Waiting to be seen" caption={late ? `${late} past their level's time` : "All within their level's time"} value={String(toBeSeen.length)} loading={loading} />
        <FigureCard label="In treatment" caption="In a room or an assessment area" value={String(inTreatment)} loading={loading} />
        <FigureCard label="Registrations to finish" caption="Something is still missing" value={String(unfinished)} loading={loading} />
      </FigureRow>
      {/* One bar: the board has only these, and the table takes them into its own toolbar. */}
      {view === "board" ? <TableToolbar /* reach: control tracking.search */ size={density} search={query} onSearchChange={setQuery} filterable={false} sortable={false} groupable={false} columnsPanel={false} densitySwitch={false} showCount={false} labels={{ search: "Search tonight's patients" }} actions={switches} /> : null}
      {view === "board" ? (
        <Board
          /* reach: action triage, action reassess, action return-to-triage, action move-patient, action mark-left, action mark-returned */
          fit
          reorderable
          columns={group === "acuity" ? LEVELS : STAGES}
          cards={cards}
          onCardMove={moved}
          size={density}
          columnTitleAs="h2"
          aria-label={group === "acuity" ? "The patients who wait, by triage level" : "Tonight's patients, by the stage of their visit"}
        />
      ) : (
        <DataTable
          frameless
          columns={columns}
          rows={rows}
          loading={loading}
          caption="Tonight's patients"
          grouping={[group]}
          hiddenColumns={[group === "acuity" ? "stage" : "acuity"]}
          reorderableRows
          /* The grip hangs outside the table's start edge, so the patients line up with the page's title and figures. */
          outerControl
          rowOrder={shown.map((visit) => visit.id)}
          onRowOrderChange={setOrder}
          onRowGroupChange={regrouped}
          rowHref={(row) => besideHref(pathname, "visits", row.id)}
          columnMenu
          resizableColumns
          phoneLayout="stack"
          size={tableSize}
          onSizeChange={setTableSize}
          emptyStateLabels={{ title: "Nobody is here", description: "A patient appears here the moment they are checked in." }}
          rowActions={(row) => {
            const status = String(row.values.status);
            /* What the desk still owes a patient who is here, whatever stage they are at. */
            const desk = hasGone(status)
              ? []
              : [
                  { /* reach: action update-details */ id: "details", label: "Update details", icon: "edit_note", onSelect: () => details.run({ records: [String(row.values.patient)] }) },
                  ...(row.values.cardStatus === "not-checked" ? [{ /* reach: action check-card */ id: "card", label: "Check card", icon: "badge", onSelect: () => void change("check-card", String(row.values.patient)) }] : []),
                  ...(row.values.armband ? [] : [{ /* reach: action print-armband */ id: "armband", label: "Print armband", icon: "print", onSelect: () => void change("print-armband", row.id) }]),
                ];
            const left = { /* reach: action mark-left */ id: "left", label: "Left without being seen", icon: "directions_walk", destructive: true, onSelect: () => void change("mark-left", row.id) };
            if (status === "Left without being seen") return [{ /* reach: action mark-returned */ id: "returned", label: "Back in the department", icon: "undo", onSelect: () => void change("mark-returned", row.id) }];
            if (status === "Discharged") return [];
            if (status === "In care")
              return [
                { /* reach: action move-patient */ id: "move", label: "Move", icon: "transfer_within_a_station", onSelect: () => move.run({ records: [row.id] }) },
                /* Shown and locked: a discharge is a clinician's to sign, so nobody at the desk makes one (features.ts, DISCHARGE_LOCKED). */
                { /* reach: action discharge */ id: "discharge", label: "Discharge (clinician sign-off)", icon: "lock", disabled: true, onSelect: () => setProblem(DISCHARGE_LOCKED) },
                ...desk,
              ];
            if (row.values.level === null)
              return [
                { /* reach: action triage */ id: "triage", label: "Triage", icon: "monitor_heart", onSelect: () => triage.run({ records: [row.id] }) },
                { /* reach: action give-level */ id: "level", label: "Give a level", icon: "low_priority", onSelect: () => giveLevel.run({ records: [row.id] }) },
                ...desk,
                left,
              ];
            return [
              /* A provisional level is the nurse's to confirm, with the vital signs. */
              ...(row.values.provisional ? [{ /* reach: action triage */ id: "confirm", label: "Triage to confirm", icon: "monitor_heart", onSelect: () => triage.run({ records: [row.id] }) }] : []),
              { /* reach: action move-patient */ id: "move", label: "Move", icon: "transfer_within_a_station", onSelect: () => move.run({ records: [row.id] }) },
              { /* reach: action reassess */ id: "reassess", label: "Reassess", icon: "ecg_heart", onSelect: () => reassess.run({ records: [row.id] }) },
              { /* reach: action reassess */ id: "no-change", label: "No change", icon: "alarm_on", onSelect: () => void change("reassess", row.id) },
              { /* reach: action return-to-triage */ id: "back", label: "Send back to triage", icon: "undo", onSelect: () => void change("return-to-triage", row.id) },
              ...desk,
              left,
            ];
          }}
          toolbar={<TableToolbar /* density: follows its DataTable */ labels={{ search: "Search tonight's patients" }} actions={switches} />}
        />
      )}
      {triage.dialog}
      {giveLevel.dialog}
      {reassess.dialog}
      {move.dialog}
      {details.dialog}
    </>
  );
}
