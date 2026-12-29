"use client";

/**
 * The department's tracking board: where every patient is in their visit
 * tonight, a column a stage, in the order a visit passes through them. It is
 * the other half of Triage. Triage sorts the patients who wait by how sick
 * they are; this follows each one from the door to the way out, and a
 * patient's triage level rides on their card as a fact about them, never as
 * their place on the board.
 *
 * A card moved is one of the app's own actions asked for, so the board never
 * writes anything itself: into Waiting to be seen it is a triage, into
 * treatment a move to an area, into Departed a patient who left without
 * being seen. A discharge is a clinician's to sign off and is locked here.
 */

import { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAppAction, useAppConnection } from "rift-ds/app/client";
import { Badge } from "rift-ds/components/Badge/Badge";
import { Banner } from "rift-ds/components/Banner/Banner";
import { Board, type BoardCard, type BoardMove } from "rift-ds/components/Board/Board";
import { Button } from "rift-ds/components/Button/Button";
import { PageHeader } from "rift-ds/components/PageHeader/PageHeader";
import { Stack } from "rift-ds/components/Stack/Stack";
import { FigureCard, FigureRow } from "@/components/demos/FigureCards";
import { useTemplateDensity } from "@/components/templates/TemplateShell/useTemplateLayout";
import { hasGone } from "@/data/hospital-ledger";
import { DISCHARGE_LOCKED, HOSPITAL_PATH, clockTime } from "@/lib/demos/hospital/features";
import { makeChange } from "./act";
import { LevelBadge, besideHref, byUrgency, useDepartment, waitText } from "./shared";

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

export function HospitalTracking() {
  const density = useTemplateDensity();
  const pathname = usePathname();
  const connection = useAppConnection();
  const { visits, patientOf, loading, error } = useDepartment();
  const [problem, setProblem] = useState<string | null>(null);
  const triage = useAppAction("triage", { label: "Triage" });
  const move = useAppAction("move-patient", { label: "Move patient" });
  const change = (action: string, id: string, params: Record<string, unknown> = {}) => makeChange(connection, action, [id], params).then(() => setProblem(null), (failure: unknown) => setProblem(failure instanceof Error ? failure.message : "That could not be changed."));
  /* One order: each stage as the department works it (the most urgent, then the longest wait), until a card is dragged to a place of its own. */
  const [order, setOrder] = useState<string[]>([]);
  const everyone = useMemo(() => {
    const natural = [...(visits ?? [])].sort(byUrgency);
    const at = (id: string) => (order.includes(id) ? order.indexOf(id) : order.length + natural.findIndex((visit) => visit.id === id));
    return natural.sort((a, b) => at(a.id) - at(b.id));
  }, [visits, order]);
  const cards = useMemo<BoardCard[]>(
    () =>
      everyone.map((visit) => {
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
          columnId: stageOf(values.status),
          title: values.patientName,
          context: values.complaint,
          tags: (
            <Stack direction="row" gap="100" wrap>
              <LevelBadge level={values.level} />
              {standing}
            </Stack>
          ),
          meta: `${patient ? `${patient.age}, ${patient.sex.toLowerCase()} · ` : ""}${clockTime(values.arrived)}`,
          href: besideHref(pathname, "visits", visit.id),
        };
      }),
    [everyone, patientOf, pathname],
  );
  const moved = ({ cardId, from, to, index }: BoardMove) => {
    if (from === to) {
      const ids = everyone.map((visit) => visit.id).filter((id) => id !== cardId);
      const inColumn = everyone.filter((visit) => stageOf(visit.values.status) === to && visit.id !== cardId);
      const before = inColumn[index]?.id;
      ids.splice(before ? ids.indexOf(before) : inColumn.length ? ids.indexOf(inColumn[inColumn.length - 1].id) + 1 : ids.length, 0, cardId);
      return setOrder(ids);
    }
    setProblem(null);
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
  const count = (stage: string) => everyone.filter((visit) => stageOf(visit.values.status) === stage).length;
  const departed = everyone.filter((visit) => hasGone(visit.values.status));
  const lwbs = departed.filter((visit) => visit.values.status === "Left without being seen").length;
  const late = everyone.filter((visit) => visit.values.status === "Waiting to be seen" && visit.values.pastTarget).length;
  return (
    <>
      <PageHeader
        title="Tracking"
        description="Where every patient is in their visit tonight. Each card carries the patient's triage level; who is seen first among those who wait is on Triage."
        breadcrumbFromBar
        actions={<Button /* reach: tool open_page */ href={`${HOSPITAL_PATH}/triage`} linkComponent={Link} variant="secondary" tone="neutral" size={density} iconLeft="monitor_heart" label="Triage" />}
      />
      {error || problem ? <Banner variant="error" title={error ?? problem ?? ""} /> : null}
      <FigureRow label="Key figures">
        <FigureCard label="Waiting for triage" caption="Checked in, not yet triaged" value={String(count(QUEUE))} loading={loading} />
        <FigureCard label="Waiting to be seen" caption={late ? `${late} past their level's time` : "All within their level's time"} value={String(count(WAITING))} loading={loading} />
        <FigureCard label="In treatment" caption="In a room or an assessment area" value={String(count(TREATMENT))} loading={loading} />
        <FigureCard label="Departed" caption={`${departed.length - lwbs} discharged, ${lwbs} left without being seen`} value={String(departed.length)} loading={loading} />
      </FigureRow>
      <Board /* reach: action triage, action return-to-triage, action move-patient, action mark-left, action mark-returned */ fit reorderable columns={STAGES} cards={cards} onCardMove={moved} size={density} columnTitleAs="h2" aria-label="Tonight's patients, by the stage of their visit" />
      {triage.dialog}
      {move.dialog}
    </>
  );
}
