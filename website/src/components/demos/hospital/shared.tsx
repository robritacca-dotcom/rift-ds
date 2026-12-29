"use client";

/**
 * What every page of the hospital demo draws the same way: a triage level, a
 * visit's status, a wait, a patient's name beside their initials, and the
 * visits and patients themselves, read from the app and joined once.
 */

import { useMemo } from "react";
import { useAppRecords } from "rift-ds/app/client";
import { Avatar } from "rift-ds/components/Avatar/Avatar";
import { Badge } from "rift-ds/components/Badge/Badge";
import { filterMentionItems, type MentionItem, type MentionSource } from "rift-ds/components/Mention/mentions";
import { Under } from "@/components/demos/Under";
import { CARD_STATUS, maskedCard, triageLevel, type CardStatus } from "@/data/hospital-ledger";
import { HOSPITAL_PATH, type PatientValues, type VisitValues } from "@/lib/demos/hospital/features";
import styles from "./hospital.module.css";

export type VisitRecord = { id: string; values: VisitValues };
export type PatientRecord = { id: string; values: PatientValues };

/** A wait as the desk reads it: "48 min", "1 h 12 min". */
export const waitText = (minutes: number) => (minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`);

/* The levels wear their usual colours: 1 blue, 2 red, 3 yellow, 4 green, 5 white. */
const LEVEL_VARIANT = { 1: "info", 2: "error", 3: "warning", 4: "positive", 5: "neutral" } as const;
/** A triage level by number and name, or that the nurse has not given one yet. */
export function LevelBadge({ level }: { level: number | null }) {
  return level === null ? <Badge label="Not triaged" variant="neutral" /> : <Badge label={`${level} ${triageLevel(level).name}`} variant={LEVEL_VARIANT[level as keyof typeof LEVEL_VARIANT]} />;
}

const STATUS_VARIANT = { "Waiting for triage": "warning", "Waiting to be seen": "info", "In care": "positive", Discharged: "neutral", "Left without being seen": "neutral" } as const;
export const StatusBadge = ({ status }: { status: VisitValues["status"] }) => <Badge label={status} variant={STATUS_VARIANT[status]} />;

const CARD_VARIANT: Record<CardStatus, "positive" | "warning" | "error" | "neutral" | "info"> = { valid: "positive", expired: "warning", "wrong-version": "error", invalid: "error", "not-checked": "info", none: "neutral" };
export const CardBadge = ({ status }: { status: CardStatus }) => <Badge label={CARD_STATUS[status]} variant={CARD_VARIANT[status]} />;

/** A registration as a badge: complete, or what it still lacks. */
export const RegistrationBadge = ({ missing }: { missing: string }) => (missing ? <Badge label={`Missing: ${missing.toLowerCase()}`} variant="warning" /> : <Badge label="Complete" variant="positive" />);

/** A person by their initials and name, with a quieter line under it. */
export function Person({ name, line }: { name: string; line?: string }) {
  return (
    <span className={styles.marked}>
      <Avatar name={name} size="sm" round />
      <Under line={line}>{name}</Under>
    </span>
  );
}

/** A patient's card as the desk shows it: the last three digits and the version, never the whole number. */
export const cardLine = (patient: Pick<PatientValues, "healthNumber" | "version">) => maskedCard(patient.healthNumber, patient.version) || "No Ontario card";

/** When a waiting patient is due another look: "Due in 12 min", or how far overdue. Empty for one not waiting, or watched without a break. */
export const reassessText = (due: number | null | undefined) => (due === null || due === undefined ? "" : due < 0 ? `Overdue ${waitText(-due)}` : `Due in ${waitText(due)}`);

/** The address that opens a record beside the page it is listed on. */
export const besideHref = (pathname: string, kind: "visits" | "patients", id: string) => `${pathname}?open=${encodeURIComponent(`${kind}:${id}`)}`;
export const PATIENTS_PATH = `${HOSPITAL_PATH}/patients`;

/* Waiting for triage first, then those waiting to be seen, then in care, then gone. */
const ORDER = ["Waiting for triage", "Waiting to be seen", "In care", "Discharged", "Left without being seen"];
/** The order the board reads in: by status, then the most urgent, then the longest wait. */
export const byUrgency = (a: VisitRecord, b: VisitRecord) =>
  ORDER.indexOf(a.values.status) - ORDER.indexOf(b.values.status) || (a.values.level ?? 9) - (b.values.level ?? 9) || (b.values.waited ?? 0) - (a.values.waited ?? 0);

/** Tonight's visits and the patients on file, each visit with its patient. Null while either is still arriving. */
export function useDepartment() {
  const { records: visits, error } = useAppRecords<VisitValues>("visits");
  const { records: patients, error: patientError } = useAppRecords<PatientValues>("patients");
  return useMemo(() => {
    const byId = new Map((patients ?? []).map((record) => [record.id, record]));
    return { visits: visits as VisitRecord[] | null | undefined, patients: patients as PatientRecord[] | null | undefined, patientOf: (visit: VisitRecord) => byId.get(visit.values.patient), loading: !visits || !patients, error: error ?? patientError ?? null };
  }, [visits, patients, error, patientError]);
}

/* The department's records behind an @ in the composer: tonight's visits first, then everyone on file. */
export function useMentions(): MentionSource[] {
  const visits = useAppRecords<VisitValues>("visits").records;
  const patients = useAppRecords<PatientValues>("patients").records;
  return useMemo(() => {
    const here = new Set((visits ?? []).map((row) => row.values.patient));
    const items = (patients ?? []).map((record): MentionItem => ({ id: `patients:${record.id}`, label: record.values.name, description: here.has(record.id) ? "Here tonight" : "Patient", icon: "person" }));
    const opening = items.filter((item) => item.description === "Here tonight").slice(0, 6);
    return [{ trigger: "@", label: "Patients", items, search: (query: string) => (query.trim() ? filterMentionItems(items, query).slice(0, 30) : opening), button: { label: "Add a patient" } }];
  }, [visits, patients]);
}
