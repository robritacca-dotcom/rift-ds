/**
 * The hospital demo, declared as its features (rift-ds/app): the front desk of
 * an emergency department, where a clerk checks people in and a nurse triages
 * them. This file is the whole of its wiring: the chat, the MCP endpoint,
 * permissions, the activity log and undo all read it. Its records start from
 * the seeded evening (data/hospital-ledger.ts).
 *
 * The demo stands alone: nothing outside lib/demos/hospital,
 * components/demos/hospital, app/demo/hospital and app/api/demos/hospital
 * knows it exists, but the switcher's row and the demo tools' listing.
 */
import { defineApp, defineEntity, defineFeature, type ActionRecord } from "rift-ds/app";
import {
  AREAS, CARD_STATUS, COMPLAINTS, FIRST_VISIT, HOSPITAL_NAME, HOSPITAL_NOW, HOSPITAL_TODAY, PATIENTS, TRIAGE_LEVELS, VISITS, VISIT_STATUSES,
  ageOn, healthNumberHolds, missingFrom, patientById, triageLevel, visitId, waitOf, type Area, type CardStatus, type Complaint, type VisitStatus,
} from "@/data/hospital-ledger";

export const HOSPITAL_PATH = "/demo/hospital";
export const HOSPITAL_API = "/api/demos/hospital";

export type PatientValues = {
  name: string;
  born: string;
  sex: "Female" | "Male" | "Another";
  healthNumber: string | null;
  version: string | null;
  cardStatus: CardStatus;
  /** What a check of the card answers: the ministry's side of the demo, never shown. */
  cardAnswer: CardStatus;
  phone: string | null;
  address: string | null;
  familyDoctor: string | null;
  contactName: string | null;
  contactPhone: string | null;
  allergies: string | null;
  language: string;
  pastVisits: number;
  /** Worked out as the patient is read, never kept. */
  age?: number;
  registration?: "Complete" | "Incomplete";
  missing?: string;
};

export type VisitValues = {
  patient: string;
  patientName: string;
  arrived: string;
  mode: "Walk-in" | "Ambulance";
  complaint: string;
  level: number | null;
  triagedAt: string | null;
  heartRate: number | null;
  systolic: number | null;
  diastolic: number | null;
  temperature: number | null;
  respRate: number | null;
  oxygen: number | null;
  pain: number | null;
  area: Area;
  status: VisitStatus;
  armband: boolean;
  leftAt: string | null;
  /** Worked out as the visit is read, never kept. */
  waited?: number;
  age?: number;
  registration?: "Complete" | "Incomplete";
  missing?: string;
  pastTarget?: boolean;
};

/** What a patient says of themself that is worked out: read with them by the page, Rift AI and an agent alike, and dropped before a write. */
export const DERIVED_PATIENT_FIELDS = ["age", "registration", "missing"] as const;
export const DERIVED_VISIT_FIELDS = ["waited", "age", "registration", "missing", "pastTarget"] as const;

export function patientFacts(values: PatientValues): Pick<PatientValues, "age" | "registration" | "missing"> {
  const missing = missingFrom(values);
  return { age: ageOn(values.born), registration: missing.length ? "Incomplete" : "Complete", missing: missing.join(", ") };
}

export function visitFacts(values: VisitValues, patient: PatientValues | undefined): Pick<VisitValues, "waited" | "age" | "registration" | "missing" | "pastTarget"> {
  const waited = waitOf(values);
  const facts = patient ? patientFacts(patient) : { age: undefined, registration: undefined, missing: undefined };
  return { waited, ...facts, pastTarget: values.status === "Waiting to be seen" && values.level !== null && waited > triageLevel(values.level).seenWithin };
}

/** The seeded records, as the app's data starts. */
export const HOSPITAL_SEED: { patients: ActionRecord<PatientValues>[]; visits: ActionRecord<VisitValues>[] } = {
  patients: PATIENTS.map(({ id, ...values }) => ({ id, values })),
  visits: VISITS.map(({ id, vitals, ...visit }) => ({
    id,
    values: { ...visit, patientName: patientById(visit.patient)!.name, heartRate: vitals?.heartRate ?? null, systolic: vitals?.systolic ?? null, diastolic: vitals?.diastolic ?? null, temperature: vitals?.temperature ?? null, respRate: vitals?.respRate ?? null, oxygen: vitals?.oxygen ?? null, pain: vitals?.pain ?? null },
  })),
};

const LEVEL_NAMES: Record<string, string> = Object.fromEntries(TRIAGE_LEVELS.map((row) => [String(row.level), `${row.level}, ${row.name}`]));
const time = (value: unknown) => {
  const [hours, minutes] = String(value).split(":").map(Number);
  return `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${hours < 12 ? "am" : "pm"}`;
};
/** A time of day as the desk reads it: "7:18 pm". */
export const clockTime = (value: string) => time(value);

const patients = defineEntity<PatientValues>("patients", {
  page: (id) => `${HOSPITAL_PATH}/patients?beside=${encodeURIComponent(`patients:${id}`)}`,
  one: "patient",
  many: "patients",
  name: (row) => row.name,
  nextId: (ids) => `H03${String(ids.length + 1).padStart(5, "0")}`,
  fields: {
    name: "Name",
    born: { label: "Date of birth", format: "date" },
    sex: "Sex",
    healthNumber: "Health number",
    version: "Version code",
    cardStatus: { label: "Health card", options: CARD_STATUS },
    cardAnswer: { label: "Card answer", hidden: true },
    phone: "Phone",
    address: "Address",
    familyDoctor: "Family doctor",
    contactName: "Emergency contact",
    contactPhone: "Contact's phone",
    allergies: "Allergies",
    language: "Language",
    pastVisits: { label: "Earlier visits", format: "number", derived: true },
    age: { label: "Age", format: "number", derived: true },
    registration: { label: "Registration", derived: true },
    missing: { label: "Still missing", derived: true },
  },
});

const visits = defineEntity<VisitValues>("visits", {
  page: (id) => `${HOSPITAL_PATH}/arrivals?beside=${encodeURIComponent(`visits:${id}`)}`,
  one: "visit",
  many: "visits",
  name: (row) => row.patientName,
  nextId: (ids) => visitId(FIRST_VISIT + ids.length),
  fields: {
    patient: { label: "Patient id", hidden: true },
    patientName: "Patient",
    arrived: { label: "Arrived", format: time },
    mode: "Arrived by",
    complaint: "Complaint",
    level: { label: "Triage level", options: LEVEL_NAMES },
    triagedAt: { label: "Triaged", format: time },
    heartRate: { label: "Heart rate", format: (value) => `${String(value)} a minute` },
    systolic: { label: "Blood pressure, upper", format: "number" },
    diastolic: { label: "Blood pressure, lower", format: "number" },
    temperature: { label: "Temperature", format: (value) => `${String(value)} °C` },
    respRate: { label: "Breathing rate", format: (value) => `${String(value)} a minute` },
    oxygen: { label: "Oxygen", format: (value) => `${String(value)}%` },
    pain: { label: "Pain", format: (value) => `${String(value)} of 10` },
    area: "Area",
    status: "Status",
    armband: "Armband on",
    leftAt: { label: "Left", format: time },
    waited: { label: "Waited", format: "minutes", derived: true },
    age: { label: "Age", format: "number", derived: true },
    registration: { label: "Registration", derived: true },
    missing: { label: "Still missing", derived: true },
    pastTarget: { label: "Waiting past the level's time", derived: true },
  },
});

const digitsOf = (text: string) => text.replace(/[\s-]/g, "");
const LINE = { kind: "text", maxLength: 80, singleLine: true, optional: true } as const;
const COMPLAINT = { kind: "choice", label: "Complaint", description: "What brought them in, in the patient's own terms, from the department's list.", options: COMPLAINTS.map((value) => ({ value, label: value })) } as const;
const LEVEL = { kind: "choice", label: "Triage level", description: "The level the nurse gives, 1 the most urgent. It is the nurse's judgment: never choose one for them.", options: TRIAGE_LEVELS.map((row) => ({ value: String(row.level), label: `${row.level}, ${row.name}` })) } as const;
const VITALS = {
  heartRate: { kind: "number", label: "Heart rate", description: "Beats a minute.", min: 20, max: 250 },
  systolic: { kind: "number", label: "Blood pressure, upper", description: "The upper figure, in mmHg.", min: 50, max: 280 },
  diastolic: { kind: "number", label: "Blood pressure, lower", description: "The lower figure, in mmHg.", min: 20, max: 180 },
  temperature: { kind: "number", label: "Temperature", description: "In degrees Celsius.", min: 30, max: 43 },
  respRate: { kind: "number", label: "Breathing rate", description: "Breaths a minute.", min: 4, max: 70 },
  oxygen: { kind: "number", label: "Oxygen", description: "Oxygen saturation, as a percentage.", min: 50, max: 100 },
  pain: { kind: "number", label: "Pain", description: "The patient's own score, 0 to 10.", min: 0, max: 10 },
} as const;
const optional = <Spec extends Record<string, object>>(spec: Spec) => Object.fromEntries(Object.entries(spec).map(([key, value]) => [key, { ...value, optional: true }])) as { [Key in keyof Spec]: Spec[Key] & { optional: true } };
const given = <Values extends Record<string, unknown>>(params: Values) => Object.fromEntries(Object.entries(params).filter(([, value]) => value !== undefined && value !== null && value !== "")) as Partial<Values>;
const gone = (visit: VisitValues) => (visit.status === "Left without being seen" ? "left without being seen" : null);

export const checkIn = defineFeature({
  id: "check-in",
  label: "Check-in",
  icon: "how_to_reg",
  path: `${HOSPITAL_PATH}/check-in`,
  about: `The registration desk of the emergency department at ${HOSPITAL_NAME}, a fictional Toronto hospital. Today is ${HOSPITAL_TODAY} and the department's clock reads ${HOSPITAL_NOW}. A visit is one person's time in the department tonight; a patient is the person, on file across visits. A registration is complete once the card is checked and the patient has a phone, an address, an emergency contact and a family doctor on file; what it lacks is a visit's and a patient's "Still missing". Someone with no Ontario card is still checked in.`,
  records: [patients, visits],
  prompts: [
    { say: "Check in Olivia Bergström, headache", action: "check-in", params: { patient: "H0248105", complaint: "Headache", mode: "Walk-in" } },
    { say: "Check Tomasz Kowalczyk’s card", action: "check-card", records: ["H0090725"] },
    { say: "Print Jayden Thompson’s armband", action: "print-armband", records: [visitId(FIRST_VISIT + 10)] },
  ],
  actions: [
    visits.action({
      id: "check-in",
      label: "Check in a patient",
      description: "Starts a visit for someone who has just arrived: who they are, what brought them in and how they came. They join the queue for triage at once. The patient must be on file; register them first with register-patient when they are new.",
      done: "checked in",
      wording: { title: () => "Check in a patient", done: (name) => `${name} checked in` },
      icon: "how_to_reg",
      effect: "They join the queue for triage now. The rest of the registration can follow.",
      impact: "medium",
      params: {
        patient: { kind: "record", entity: "patients", label: "Patient", description: "Who has arrived, one of the patients on file." },
        complaint: COMPLAINT,
        mode: { kind: "choice", label: "Arrived by", description: "How they came in.", options: [{ value: "Walk-in", label: "Walk-in" }, { value: "Ambulance", label: "Ambulance" }] },
      },
      defaults: () => ({ mode: "Walk-in" }),
      reads: ["patients", "visits"],
      check: ({ params, all }) => (all<VisitValues>("visits").some((visit) => visit.values.patient === params.patient && visit.values.status !== "Left without being seen") ? "They are already checked in tonight." : null),
      create: ({ patient, complaint, mode }, { all }) => ({
        patient,
        patientName: all<PatientValues>("patients").find((row) => row.id === patient)!.values.name,
        arrived: HOSPITAL_NOW,
        mode,
        complaint,
        level: null, triagedAt: null, heartRate: null, systolic: null, diastolic: null, temperature: null, respRate: null, oxygen: null, pain: null,
        area: "Waiting room",
        status: "Waiting for triage",
        armband: false,
        leftAt: null,
      }),
    }),
    patients.action({
      id: "register-patient",
      label: "Register a new patient",
      description: "Puts someone on file who has never been to this hospital: their name, date of birth and sex, and their Ontario health number and version code when they have a card. Use it before check-in for a new patient. Someone who cannot be identified is registered under a description, such as \"Unknown female, about 30\".",
      done: "registered",
      wording: { title: () => "Register a new patient", done: (name) => `${name} registered` },
      icon: "person_add",
      impact: "medium",
      params: {
        name: { kind: "text", label: "Name", description: "Their full name as their card writes it, or a description when they cannot be identified.", maxLength: 60, singleLine: true },
        born: { kind: "date", label: "Date of birth", description: "Their date of birth. An estimate, on January 1, for someone who cannot be identified.", min: "1900-01-01", max: HOSPITAL_TODAY },
        sex: { kind: "choice", label: "Sex", description: "As their card gives it.", options: [{ value: "Female", label: "Female" }, { value: "Male", label: "Male" }, { value: "Another", label: "Another" }] },
        healthNumber: { kind: "text", label: "Health number", description: "The ten digits on an Ontario health card. Leave out for someone with no card.", maxLength: 14, singleLine: true, optional: true, check: (text: string) => (/^\d{10}$/.test(digitsOf(text)) ? null : "needs its ten digits") },
        version: { kind: "text", label: "Version code", description: "The two letters after the number on the card.", maxLength: 2, singleLine: true, optional: true, check: (text: string) => (/^[A-Za-z]{2}$/.test(text) ? null : "is two letters") },
      },
      reads: ["patients"],
      check: ({ params, all }) => (params.healthNumber && all<PatientValues>("patients").some((row) => row.values.healthNumber === digitsOf(params.healthNumber!)) ? "A patient with that health number is already on file. Check them in rather than registering them again." : null),
      create: ({ name, born, sex, healthNumber, version }) => {
        const digits = healthNumber ? digitsOf(healthNumber) : null;
        return {
          name, born, sex,
          healthNumber: digits,
          version: digits && version ? version.toUpperCase() : null,
          cardStatus: digits ? "not-checked" : "none",
          /* A new card answers by its own check digit: a number that does not add up is not a health number. */
          cardAnswer: digits ? (healthNumberHolds(digits) ? "valid" : "invalid") : "none",
          phone: null, address: null, familyDoctor: null, contactName: null, contactPhone: null, allergies: null, language: "English", pastVisits: 0,
        };
      },
    }),
    patients.action({
      id: "update-details",
      label: "Update details",
      description: "Fills in or corrects what is on file for a patient: phone, address, family doctor, emergency contact and their phone, and allergies. This is how a registration is completed. Anything left out stays as it is.",
      done: "details updated",
      icon: "edit_note",
      impact: "low",
      single: true,
      params: {
        phone: { ...LINE, label: "Phone", description: "The number to reach them at.", maxLength: 20 },
        address: { ...LINE, label: "Address", description: "Where they live: street, unit and city." },
        familyDoctor: { ...LINE, label: "Family doctor", description: "Their family doctor or clinic, or \"None\" when they have none.", maxLength: 60 },
        contactName: { ...LINE, label: "Emergency contact", description: "Who to call, and what they are to the patient.", maxLength: 60 },
        contactPhone: { ...LINE, label: "Contact's phone", description: "The emergency contact's number.", maxLength: 20 },
        allergies: { ...LINE, label: "Allergies", description: "What they are allergic to, or \"None known\"." },
      },
      check: ({ params }) => (Object.keys(given(params)).length ? null : "Say what to change: a phone, an address, a family doctor, an emergency contact or allergies."),
      apply: (_patient, params) => given(params),
    }),
    patients.action({
      id: "check-card",
      label: "Check health card",
      description: "Checks a patient's Ontario health number and version code and records the answer: valid, expired but still covered, a version code out of date, or not a health number.",
      done: "card checked",
      icon: "badge",
      effect: "In this demo the check is answered from sample data. No card is sent anywhere.",
      impact: "low",
      skip: (patient) => (!patient.healthNumber ? "has no health card on file" : patient.cardStatus !== "not-checked" ? "already checked" : null),
      apply: (patient) => ({ cardStatus: patient.cardAnswer }),
    }),
    patients.action({
      id: "correct-card",
      label: "Correct health card",
      description: "Replaces the health number or version code on file, when the one given was mistyped or the patient has a newer card. The card then needs checking again.",
      done: "card corrected",
      icon: "credit_card_gear",
      impact: "medium",
      single: true,
      params: {
        healthNumber: { kind: "text", label: "Health number", description: "The ten digits on the card.", maxLength: 14, singleLine: true, optional: true, check: (text: string) => (/^\d{10}$/.test(digitsOf(text)) ? null : "needs its ten digits") },
        version: { kind: "text", label: "Version code", description: "The two letters after the number.", maxLength: 2, singleLine: true, optional: true, check: (text: string) => (/^[A-Za-z]{2}$/.test(text) ? null : "is two letters") },
      },
      check: ({ params }) => (params.healthNumber || params.version ? null : "Give the health number, the version code, or both."),
      apply: (patient, { healthNumber, version }) => {
        const digits = healthNumber ? digitsOf(healthNumber) : patient.healthNumber;
        return {
          ...(healthNumber ? { healthNumber: digits } : {}),
          ...(version ? { version: version.toUpperCase() } : {}),
          cardStatus: "not-checked" as const,
          /* The newer card is the one the ministry knows: it answers by its check digit. */
          cardAnswer: digits && healthNumberHolds(digits) ? ("valid" as const) : ("invalid" as const),
        };
      },
    }),
    visits.action({
      id: "print-armband",
      label: "Print armband",
      description: "Prints a patient's armband and label sheet and marks the armband as on. Nothing is printed in this demo.",
      done: "armband printed",
      icon: "print",
      impact: "low",
      skip: (visit) => gone(visit) ?? (visit.armband ? "already has an armband" : null),
      apply: () => ({ armband: true }),
    }),
  ],
});

export const triage = defineFeature({
  id: "triage",
  label: "Triage",
  icon: "monitor_heart",
  path: `${HOSPITAL_PATH}/triage`,
  about: `The triage nurse's queue. A nurse takes the vital signs and gives each visit a level from 1 (resuscitation, seen at once) to 5 (non-urgent): ${TRIAGE_LEVELS.map((row) => `${row.level} ${row.name}, seen within ${row.seenWithin} minutes`).join("; ")}. The level is the nurse's judgment alone. You record the level and the vital signs a nurse gives you; you never suggest a level, a diagnosis or a treatment, and you say so when asked for one. "Waited" is minutes since arrival, and a visit is past its time when it has waited longer than its level allows.`,
  prompts: [
    { say: "Who has waited longest for triage?" },
    { say: "Move Fatima Al-Rashid to rapid assessment", action: "move-patient", records: [visitId(FIRST_VISIT + 7)], params: { area: "Rapid assessment" } },
  ],
  actions: [
    visits.action({
      id: "triage",
      label: "Triage",
      description: "Records a nurse's triage of a visit: the vital signs they took and the level they gave. Use it only with a level the nurse stated; never pick one. Level 1 goes straight to resuscitation.",
      done: "triaged",
      wording: { title: (name) => `Triage ${name}`, done: (name) => `${name} triaged`, record: "Which patient?" },
      icon: "monitor_heart",
      effect: "They move from the triage queue to waiting to be seen, in order of level.",
      impact: "high",
      details: "The level decides who is seen first.",
      single: true,
      params: { ...VITALS, level: LEVEL },
      skip: (visit) => gone(visit) ?? (visit.status !== "Waiting for triage" ? "already triaged: reassess them to change it" : null),
      apply: (_visit, { level, ...vitals }) => ({ ...vitals, level: Number(level), triagedAt: HOSPITAL_NOW, ...(level === "1" ? { area: "Resuscitation" as const, status: "In care" as const } : { status: "Waiting to be seen" as const }) }),
    }),
    visits.action({
      id: "reassess",
      label: "Reassess",
      description: "Records a nurse's reassessment of a visit already triaged: new vital signs, a changed level, or both. Anything left out stays as it is. Use it only with what the nurse stated.",
      done: "reassessed",
      wording: { title: (name) => `Reassess ${name}`, done: (name) => `${name} reassessed`, record: "Which patient?" },
      icon: "ecg_heart",
      impact: "high",
      details: "A changed level changes who is seen first.",
      single: true,
      params: { ...optional(VITALS), level: { ...LEVEL, optional: true } },
      skip: (visit) => gone(visit) ?? (visit.level === null ? "not triaged yet" : null),
      check: ({ params }) => (Object.keys(given(params)).length ? null : "Give the new vital signs, the new level, or both."),
      apply: (_visit, { level, ...vitals }) => ({ ...given(vitals), ...(level ? { level: Number(level) } : {}) }),
    }),
    visits.action({
      id: "move-patient",
      label: "Move patient",
      description: "Moves a triaged patient to an area of the department: the waiting room, fast track, rapid assessment, acute care or resuscitation. Anywhere but the waiting room, they are in care.",
      done: "moved",
      wording: { title: (name) => `Move ${name}`, done: (name) => `${name} moved`, record: "Which patient?" },
      icon: "transfer_within_a_station",
      impact: "medium",
      single: true,
      params: { area: { kind: "choice", label: "Area", description: "Where they go.", options: AREAS.map((value) => ({ value, label: value })) } },
      skip: (visit) => gone(visit) ?? (visit.level === null ? "not triaged yet" : null),
      check: ({ records, params }) => (records[0]?.values.area === params.area ? `They are already in ${params.area.toLowerCase()}.` : null),
      apply: (_visit, { area }) => ({ area, status: area === "Waiting room" ? "Waiting to be seen" : "In care" }),
    }),
    visits.action({
      id: "mark-left",
      label: "Left without being seen",
      description: "Marks that a waiting patient has left the department before a clinician saw them. Their visit stays on file.",
      done: "marked as left",
      wording: { title: (name) => `Mark ${name} as left`, done: (name) => `${name} marked as left`, record: "Which patient?" },
      icon: "directions_walk",
      destructive: true,
      impact: "medium",
      skip: (visit) => gone(visit) ?? (visit.status === "In care" ? "in care, not waiting" : null),
      apply: () => ({ status: "Left without being seen", leftAt: HOSPITAL_NOW }),
    }),
    visits.action({
      id: "change-complaint",
      label: "Change complaint",
      description: "Corrects what a visit is recorded as being for, when the complaint was entered wrongly at the desk.",
      done: "complaint changed",
      icon: "edit",
      impact: "low",
      single: true,
      params: { complaint: COMPLAINT },
      skip: gone,
      apply: (_visit, { complaint }) => ({ complaint }),
    }),
  ],
});

/**
 * Every page of the app beyond each feature's own, so Rift AI can take the
 * person to any of them and the composer names the one they are on
 * (hospital-ai.test.ts holds these to the pages on disk).
 */
export const HOSPITAL_PAGES = [
  { id: "dashboard", label: "Dashboard", icon: "home", path: HOSPITAL_PATH, about: "The department at a glance: how many are in the waiting room, who has waited longest, how many stand at each triage level, where everyone is and what the desk still owes." },
  { id: "arrivals", label: "Arrivals", icon: "emergency", path: `${HOSPITAL_PATH}/arrivals`, about: "Everyone in the department tonight: who waits for triage, who waits to be seen and how long, and who is in care." },
  { id: "patients", label: "Patients", icon: "group", path: `${HOSPITAL_PATH}/patients`, about: "Every patient on file, with their card, their contacts and what their registration lacks." },
  { id: "activity", label: "Activity", icon: "history", path: `${HOSPITAL_PATH}/activity`, about: "Every change made, by whom, with Undo." },
  { id: "settings-theme", label: "Theme", icon: "palette", path: `${HOSPITAL_PATH}/settings`, about: "The app's theme." },
  { id: "settings-background", label: "Background", icon: "wallpaper", path: `${HOSPITAL_PATH}/settings/background`, about: "The app's background." },
  { id: "settings-mode", label: "Mode", icon: "contrast", path: `${HOSPITAL_PATH}/settings/mode`, about: "Light or dark." },
  { id: "settings-layout", label: "Layout", icon: "space_dashboard", path: `${HOSPITAL_PATH}/settings/layout`, about: "Density, shell and page width." },
  { id: "permissions", label: "AI permissions", icon: "shield_person", path: `${HOSPITAL_PATH}/permissions`, about: "What Rift AI and each connected agent may do." },
] as const;

export const hospitalApp = defineApp({
  name: "Rift",
  assistant: "Rift AI",
  permissionsPath: `${HOSPITAL_PATH}/permissions`,
  features: [checkIn, triage],
  pages: HOSPITAL_PAGES,
});

/** Who is signed in: one member of the department's staff, who works the desk and triage both. */
export const SIGNED_IN = { id: "rosa", name: "Rosa Delgado", role: "Registered nurse" } as const;

export { VISIT_STATUSES, type Complaint };
