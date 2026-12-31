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
  AREAS, ARRIVAL_MODES, CARD_STATUS, COMPLAINTS, FIRST_VISIT, HOSPITAL_NAME, HOSPITAL_NOW, HOSPITAL_TODAY, OVERRIDE_REASONS, PATIENTS, TRIAGE_LEVELS, VISITS, VISIT_STATUSES,
  ageOn, calculatedLevel, hasGone, presumptiveLevel, healthNumberHolds, maskedCard, missingFrom, patientById, reassessIn, triageLevel, visitId, waitOf, type Area, type ArrivalMode, type CardStatus, type Complaint, type OverrideReason, type Vitals, type VisitStatus,
} from "@/data/hospital-ledger";

export const HOSPITAL_PATH = "/demo/hospital";
/** What the codes an agent joins a department by start with, as in HSP-KX7Q2A (bridge.ts hands them out). */
export const HOSPITAL_CODE_PREFIX = "HSP";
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
  /** The health number as a desk screen shows it: its last three digits and the version code. */
  card?: string;
  /** Where they stand tonight, from their visit; none when they are not here. */
  tonight?: string | null;
};

export type VisitValues = {
  /** The level was given by auto triage, from the complaint alone, and no nurse has confirmed it yet. */
  provisional?: boolean;
  patient: string;
  patientName: string;
  arrived: string;
  mode: ArrivalMode;
  complaint: string;
  level: number | null;
  /** What the department's rules gave at triage, and why the nurse gave another level, when they did. */
  calculated: number | null;
  overrideReason: OverrideReason | null;
  triagedAt: string | null;
  reassessedAt: string | null;
  heartRate: number | null;
  systolic: number | null;
  diastolic: number | null;
  temperature: number | null;
  respRate: number | null;
  oxygen: number | null;
  pain: number | null;
  painSite: Vitals["painSite"] | null;
  painKind: Vitals["painKind"] | null;
  gcs: number | null;
  area: Area;
  status: VisitStatus;
  armband: boolean;
  leftAt: string | null;
  /** Worked out as the visit is read, never kept. */
  waited?: number;
  /** Minutes until a waiting patient is due another look; negative once overdue. */
  reassessDue?: number | null;
  /** How the visit ended, for one who left: before a nurse triaged them, or after. */
  disposition?: string | null;
  age?: number;
  sex?: string;
  allergies?: string | null;
  registration?: "Complete" | "Incomplete";
  missing?: string;
  pastTarget?: boolean;
};

/** What a patient says of themself that is worked out: read with them by the page, Rift AI and an agent alike, and dropped before a write. */
export const DERIVED_PATIENT_FIELDS = ["age", "registration", "missing", "card", "tonight"] as const;
export const DERIVED_VISIT_FIELDS = ["patientName", "waited", "age", "sex", "allergies", "registration", "missing", "pastTarget", "reassessDue", "disposition"] as const;

export function patientFacts(values: PatientValues): Pick<PatientValues, "age" | "registration" | "missing" | "card"> {
  const missing = missingFrom(values);
  return { age: ageOn(values.born), registration: missing.length ? "Incomplete" : "Complete", missing: missing.join(", "), card: maskedCard(values.healthNumber, values.version) || "No Ontario card" };
}

export function visitFacts(values: VisitValues, patient: PatientValues | undefined): Pick<VisitValues, "patientName" | "waited" | "age" | "sex" | "allergies" | "registration" | "missing" | "pastTarget" | "reassessDue" | "disposition"> {
  const waited = waitOf(values);
  /* What every table shows beside the name, and the Triage table's allergies: the patient's own, read with the visit. */
  const facts = patient ? { ...patientFacts(patient), sex: patient.sex, allergies: patient.allergies } : { age: undefined, registration: undefined, missing: undefined };
  const disposition = values.status === "Discharged" ? "Seen and discharged" : values.status !== "Left without being seen" ? null : values.level === null ? "Left before triage" : "Left after triage";
  /* A wait is how long someone has waited: once they are in care it has ended, and no page or answer counts it on. The name is the patient's own, so a visit follows it when who they are is put right. */
  return { patientName: patient?.name ?? values.patientName, waited: values.status === "In care" || values.status === "Discharged" ? undefined : waited, ...facts, reassessDue: reassessIn(values), disposition, pastTarget: values.status === "Waiting to be seen" && values.level !== null && waited > triageLevel(values.level).seenWithin };
}

/** The seeded records, as the app's data starts. */
export const HOSPITAL_SEED: { patients: ActionRecord<PatientValues>[]; visits: ActionRecord<VisitValues>[]; department: ActionRecord<{ name: string; autoTriage: boolean }>[] } = {
  department: [{ id: "tonight", values: { name: "Auto triage", autoTriage: false } }],
  patients: PATIENTS.map(({ id, ...values }) => ({ id, values })),
  visits: VISITS.map(({ id, vitals, ...visit }) => ({
    id,
    values: { ...visit, patientName: patientById(visit.patient)!.name, heartRate: vitals?.heartRate ?? null, systolic: vitals?.systolic ?? null, diastolic: vitals?.diastolic ?? null, temperature: vitals?.temperature ?? null, respRate: vitals?.respRate ?? null, oxygen: vitals?.oxygen ?? null, pain: vitals?.pain ?? null, painSite: vitals?.painSite ?? null, painKind: vitals?.painKind ?? null, gcs: vitals?.gcs ?? null },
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
  page: (id) => `${HOSPITAL_PATH}/patients/${encodeURIComponent(id)}`,
  /* What a registration says of itself (an age, what it still lacks, the card by its last digits): worked out as it is read, never kept. */
  derive: {
    fields: DERIVED_PATIENT_FIELDS,
    from: async (records, all) => {
      /* Where each patient stands tonight, from their visit: what the Patients page shows as "Here tonight". */
      const tonight = new Map((await all("visits")).map((visit) => [String(visit.values.patient), String(visit.values.status)]));
      return Object.fromEntries(records.map((record) => [record.id, { ...patientFacts(record.values), tonight: tonight.get(record.id) ?? null }]));
    },
  },
  one: "patient",
  many: "patients",
  name: (row) => row.name,
  nextId: (ids) => `H03${String(ids.length + 1).padStart(5, "0")}`,
  fields: {
    name: "Name",
    born: { label: "Date of birth", format: "date" },
    sex: "Sex",
    /* Kept off every card and out of what the assistant reads: a health number shows by its last three digits only (`card`). */
    healthNumber: { label: "Health number", hidden: true },
    card: { label: "Health card number", derived: true },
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
    tonight: { label: "Here tonight", derived: true },
    age: { label: "Age", format: "number", derived: true },
    registration: { label: "Registration", derived: true },
    missing: { label: "Still missing", derived: true },
  },
});

const visits = defineEntity<VisitValues>("visits", {
  page: (id) => `${HOSPITAL_PATH}/visits/${encodeURIComponent(id)}`,
  /* How long a visit has waited, when it is due another look, and the patient's own facts beside it: worked out from the visit and its patient as it is read. */
  derive: {
    fields: DERIVED_VISIT_FIELDS,
    from: async (records, all) => {
      const byId = new Map((await all("patients")).map((record) => [record.id, record.values as unknown as PatientValues]));
      return Object.fromEntries(records.map((record) => [record.id, visitFacts(record.values, byId.get(record.values.patient))]));
    },
  },
  one: "visit",
  many: "visits",
  name: (row) => row.patientName,
  nextId: (ids) => visitId(FIRST_VISIT + ids.length),
  fields: {
    patient: { label: "Patient id", hidden: true },
    patientName: "Patient",
    arrived: { label: "Arrived", format: time },
    mode: { label: "Mode of arrival", options: Object.fromEntries(ARRIVAL_MODES.map((value) => [value, value])) },
    complaint: "Complaint",
    level: { label: "Triage level", options: LEVEL_NAMES },
    provisional: { label: "Provisional", format: (value) => (value ? "Yes, until a nurse confirms" : "No") },
    calculated: { label: "Calculated level", options: LEVEL_NAMES, derived: true },
    overrideReason: "Override reason",
    triagedAt: { label: "Triaged", format: time },
    reassessedAt: { label: "Reassessed", format: time },
    heartRate: { label: "Heart rate", format: (value) => `${String(value)} a minute` },
    systolic: { label: "Blood pressure, upper", format: "number" },
    diastolic: { label: "Blood pressure, lower", format: "number" },
    temperature: { label: "Temperature", format: (value) => `${String(value)} °C` },
    respRate: { label: "Breathing rate", format: (value) => `${String(value)} a minute` },
    oxygen: { label: "Oxygen", format: (value) => `${String(value)}%` },
    pain: { label: "Pain", format: (value) => `${String(value)} of 10` },
    painSite: "Pain is",
    painKind: "Pain began",
    gcs: { label: "Glasgow Coma Scale", format: "number" },
    area: { label: "Area", options: Object.fromEntries(AREAS.map((value) => [value, value])) },
    status: { label: "Status", options: Object.fromEntries(VISIT_STATUSES.map((value) => [value, value])) },
    armband: "Armband on",
    leftAt: { label: "Left", format: time },
    waited: { label: "Waited", format: "minutes", derived: true },
    age: { label: "Age", format: "number", derived: true },
    sex: { label: "Sex", derived: true },
    allergies: { label: "Allergies", derived: true },
    registration: { label: "Registration", derived: true },
    missing: { label: "Still missing", derived: true },
    pastTarget: { label: "Waiting past the level's time", derived: true },
    reassessDue: { label: "Reassessment due in", format: "minutes", derived: true },
    disposition: { label: "Disposition", derived: true },
  },
});

const digitsOf = (text: string) => text.replace(/[\s-]/g, "");
const LINE = { kind: "text", maxLength: 80, singleLine: true, optional: true } as const;
/* The list is where the desk starts, not all there is: what brought someone in that it does not name (a burn) is written in a few plain words, and joins the visit as written. Such a complaint carries no level of its own. */
const COMPLAINT = { kind: "choice", label: "Complaint", description: "What brought them in, in the patient's own terms: one from the department's list, or two or three plain words of your own when nothing on the list fits what was said (\"Burn\" for someone burnt). Never stretch a listed complaint to fit.", options: COMPLAINTS.map((value) => ({ value, label: value })), other: { maxLength: 40, check: (text: string) => (/^[\p{L}][\p{L} ,/()'-]*$/u.test(text) ? null : "is a few plain words") } } as const;
const LEVEL = { kind: "choice", label: "Triage level", description: "Leave out to take the level the department's rules calculate from the complaint and vital signs. Give one only when the nurse states a level; one that differs from the calculated level needs an override reason. Never choose one for them.", optional: true, fresh: true, ask: false, options: TRIAGE_LEVELS.map((row) => ({ value: String(row.level), label: `${row.level}, ${row.name}` })) } as const;
const VITALS = {
  heartRate: { kind: "number", label: "Heart rate", description: "Beats a minute.", min: 20, max: 250 },
  systolic: { kind: "number", label: "Blood pressure, upper", description: "The upper figure, in mmHg.", min: 50, max: 280 },
  diastolic: { kind: "number", label: "Blood pressure, lower", description: "The lower figure, in mmHg.", min: 20, max: 180 },
  temperature: { kind: "number", label: "Temperature", description: "In degrees Celsius.", min: 30, max: 43 },
  respRate: { kind: "number", label: "Breathing rate", description: "Breaths a minute.", min: 4, max: 70 },
  oxygen: { kind: "number", label: "Oxygen", description: "Oxygen saturation, as a percentage.", min: 50, max: 100 },
  pain: { kind: "number", label: "Pain", description: "The patient's own score, 0 to 10.", min: 0, max: 10 },
  painSite: { kind: "choice", label: "Pain is", description: "Central: in the head, chest, abdomen or deep in the body. Peripheral: in a limb or the skin.", options: [{ value: "Central", label: "Central" }, { value: "Peripheral", label: "Peripheral" }] },
  painKind: { kind: "choice", label: "Pain began", description: "Acute: new. Chronic: the patient's usual, long-standing pain.", options: [{ value: "Acute", label: "Acute" }, { value: "Chronic", label: "Chronic" }] },
  gcs: { kind: "number", label: "Glasgow Coma Scale", description: "The total, 3 to 15. 15 is alert and oriented.", min: 3, max: 15 },
} as const;
const OVERRIDE = { kind: "choice", label: "Override reason", description: "Why the nurse gives a level other than the calculated one. Only with a level the nurse stated.", optional: true, fresh: true, ask: false, options: OVERRIDE_REASONS.map((value) => ({ value, label: value })) } as const;
const VITAL_KEYS = Object.keys(VITALS) as (keyof Vitals)[];
/* What a nurse measures. A visit given its level at the door has none of them yet. */
const MEASURED = ["heartRate", "systolic", "diastolic", "temperature", "respRate", "oxygen", "pain"] as const;
const taken = (vitals: Vitals) => MEASURED.filter((key) => (vitals as unknown as Record<string, unknown>)[key] !== null && (vitals as unknown as Record<string, unknown>)[key] !== undefined).length;
/* The level a triage or a reassessment lands on: the rules' own, or the nurse's with a reason. What stands in the way names what to ask the nurse for (the reason, the vital signs still missing), so it is asked on a card and never refused. With no vital signs taken there is nothing to calculate from, so the level is the one the nurse stated and stands by itself. */
function settle(complaint: string, vitals: Vitals, level: string | null | undefined, reason: string | null | undefined): { calculated: number | null; level: number; overrideReason: OverrideReason | null; problem: { problem: string; ask?: (keyof Vitals | "overrideReason")[] } | null } {
  const measured = taken(vitals);
  if (measured < MEASURED.length) {
    const stated = level ? Number(level) : 0;
    const missing = MEASURED.filter((key) => (vitals as unknown as Record<string, unknown>)[key] === null || (vitals as unknown as Record<string, unknown>)[key] === undefined);
    const problem = measured ? { problem: "Their vital signs are not all on file yet: the rest are asked for.", ask: [...missing] } : !level ? { problem: "Give the vital signs the nurse took, or the level the nurse states." } : reason ? { problem: "An override reason goes with a calculated level, and nothing is calculated until the vital signs are taken." } : null;
    return { calculated: null, level: stated, overrideReason: null, problem };
  }
  const calculated = calculatedLevel(complaint, vitals);
  const given = level ? Number(level) : calculated;
  const differs = given !== calculated;
  return { calculated, level: given, overrideReason: differs ? ((reason as OverrideReason | undefined) ?? null) : null, problem: differs && !reason ? { problem: `The calculated level is ${LEVEL_NAMES[String(calculated)]}. Level ${given} is the nurse's own, so their reason is asked for.`, ask: ["overrideReason" as const] } : !differs && reason ? { problem: `An override reason goes with a level other than the calculated one, which is ${LEVEL_NAMES[String(calculated)]}.` } : null };
}
/* What a reassessment holds a visit to when the nurse states no level: one they overrode before stands, with its reason, until they say otherwise; anything else is the rules' to calculate from the vital signs as they now are. */
const standing = (visit: VisitValues, level: string | null | undefined, reason: string | null | undefined, measuredAnew: boolean) => {
  if (level) return { level, reason: reason ?? undefined };
  const keep = !measuredAnew || visit.overrideReason !== null;
  return { level: keep && visit.level !== null ? String(visit.level) : undefined, reason: reason ?? (keep ? (visit.overrideReason ?? undefined) : undefined) };
};
const STATED_LEVEL = { kind: "choice", label: "Triage level", description: "The level the nurse states, in their own words. Never choose one for them.", options: TRIAGE_LEVELS.map((row) => ({ value: String(row.level), label: `${row.level}, ${row.name}` })) } as const;
const vitalsOf = (values: Partial<Record<keyof Vitals, unknown>>) => Object.fromEntries(VITAL_KEYS.map((key) => [key, values[key]])) as unknown as Vitals;
const optional = <Spec extends Record<string, object>>(spec: Spec) => Object.fromEntries(Object.entries(spec).map(([key, value]) => [key, { ...value, optional: true }])) as { [Key in keyof Spec]: Spec[Key] & { optional: true } };
const given = <Values extends Record<string, unknown>>(params: Values) => Object.fromEntries(Object.entries(params).filter(([, value]) => value !== undefined && value !== null && value !== "")) as Partial<Values>;
const gone = (visit: VisitValues) => (visit.status === "Left without being seen" ? "left without being seen" : visit.status === "Discharged" ? "seen and discharged" : null);

/* The department's own settings: one record, so a setting is changed by an action, logged and undone like anything else, and is the same for the page, Rift AI and an agent. */
export type DepartmentValues = { name: string; autoTriage: boolean };
const department = defineEntity<DepartmentValues>("department", {
  one: "department setting",
  many: "department settings",
  name: (row) => row.name,
  fields: { autoTriage: { label: "Auto triage", format: (value) => (value ? "On" : "Off") } },
});
export const DEPARTMENT_ID = "tonight";

/* Where a visit starts. With auto triage on, the complaint alone gives a level at the door, marked provisional until a nurse triages them, and they go ahead in that order: level 1 straight to resuscitation, anyone else to wait to be seen. Without it, they wait for triage. */
const sentAhead = (complaint: string) => {
  /* A complaint the list does not name says nothing of a level: they wait for a nurse, as with auto triage off. */
  if (!COMPLAINTS.some((name) => name === complaint)) return { level: null, provisional: false, triagedAt: null, area: "Waiting room" as const, status: "Waiting for triage" as const };
  const level = presumptiveLevel(complaint);
  return { level, provisional: true, triagedAt: HOSPITAL_NOW, ...(level === 1 ? { area: "Resuscitation" as const, status: "In care" as const } : { area: "Waiting room" as const, status: "Waiting to be seen" as const }) };
};
const newVisit = (complaint: string, auto: boolean) => (auto ? sentAhead(complaint) : { level: null, provisional: false, triagedAt: null, area: "Waiting room" as const, status: "Waiting for triage" as const });

export const checkIn = defineFeature({
  id: "check-in",
  label: "Check-in",
  icon: "how_to_reg",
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
        mode: { kind: "choice", label: "Mode of arrival", description: "How they came in: on their own, by ambulance (EMS), with police, or by air.", options: ARRIVAL_MODES.map((value) => ({ value, label: value })) },
      },
      defaults: () => ({ mode: "Walk-in" }),
      reads: ["patients", "visits", "department"],
      check: ({ params, all }) => (all<VisitValues>("visits").some((visit) => visit.values.patient === params.patient && !hasGone(visit.values.status)) ? "They are already checked in tonight." : null),
      create: ({ patient, complaint, mode }, { all }) => ({
        ...newVisit(complaint, Boolean(all<DepartmentValues>("department")[0]?.values.autoTriage)),
        patient,
        patientName: all<PatientValues>("patients").find((row) => row.id === patient)!.values.name,
        arrived: HOSPITAL_NOW,
        mode,
        complaint,
        calculated: null, overrideReason: null, reassessedAt: null, heartRate: null, systolic: null, diastolic: null, temperature: null, respRate: null, oxygen: null, pain: null, painSite: null, painKind: null, gcs: null,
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
        born: { kind: "date", label: "Date of birth", description: `Their date of birth, when it was said as a date. When only an age was said, leave it out here and put January 1 of the year that age gives (${HOSPITAL_TODAY.slice(0, 4)} less the age) in \`suggested\`, so the desk sees the year filled in and corrects the day. An estimate, on January 1, for someone who cannot be identified.`, min: "1900-01-01", max: HOSPITAL_TODAY, said: true },
        sex: { kind: "choice", label: "Sex", description: "As their card gives it.", options: [{ value: "Female", label: "Female" }, { value: "Male", label: "Male" }, { value: "Another", label: "Another" }] },
        healthNumber: { kind: "text", label: "Health number", description: "The ten digits on an Ontario health card. Leave out for someone with no card.", maxLength: 14, singleLine: true, optional: true, check: (text: string) => (/^\d{10}$/.test(digitsOf(text)) ? null : "needs its ten digits") },
        version: { kind: "text", label: "Version code", description: "The two letters after the number on the card.", maxLength: 2, singleLine: true, optional: true, partOf: "healthNumber", check: (text: string) => (/^[A-Za-z]{2}$/.test(text) ? null : "is two letters") },
      },
      reads: ["patients"],
      check: ({ params, all }) => {
        const onFile = all<PatientValues>("patients");
        if (params.healthNumber && onFile.some((row) => row.values.healthNumber === digitsOf(params.healthNumber!))) return "A patient with that health number is already on file. Check them in rather than registering them again.";
        /* The same name and date of birth is the same person, unless the desk says otherwise by registering them with their card. */
        const same = onFile.find((row) => row.values.name.trim().toLowerCase() === String(params.name).trim().toLowerCase() && row.values.born === params.born);
        return same ? `${same.values.name}, born on that date, is already on file. Check them in rather than registering them again.` : null;
      },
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
      description: "Fills in or corrects what is on file for a patient: phone, address, family doctor, emergency contact and their phone, allergies and the language they speak, and who they are (name, date of birth, sex) once someone registered as unidentified is identified or a detail was entered wrongly. This is how a registration is completed. Anything left out stays as it is.",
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
        language: { ...LINE, label: "Language", description: "The language they speak at the desk.", maxLength: 40, ask: false },
        name: { ...LINE, label: "Name", description: "Their full name, when it was unknown or entered wrongly.", maxLength: 60, ask: false },
        born: { kind: "date", label: "Date of birth", description: "Their date of birth, when it was estimated or entered wrongly.", min: "1900-01-01", max: HOSPITAL_TODAY, optional: true, ask: false },
        sex: { kind: "choice", label: "Sex", description: "As their card gives it, when it was entered wrongly.", optional: true, ask: false, options: [{ value: "Female", label: "Female" }, { value: "Male", label: "Male" }, { value: "Another", label: "Another" }] },
      },
      check: ({ params }) => (Object.keys(given(params)).length ? null : "Say what to change: a phone, an address, a family doctor, an emergency contact, allergies, a language, or who they are."),
      apply: (_patient, params) => given(params) as Partial<PatientValues>,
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

/** Why nobody at the desk records a discharge. */
export const DISCHARGE_LOCKED = "A discharge is signed off by the nurse or doctor who saw the patient, so it is not recorded from the desk. Someone who left before being seen is marked as left.";

export const triage = defineFeature({
  records: [department],
  id: "triage",
  label: "Triage",
  icon: "monitor_heart",
  about: `The triage nurse's queue. A nurse takes the vital signs, and the department's rules calculate a level from the complaint and those vital signs, from 1 (resuscitation, seen at once) to 5 (non-urgent): ${TRIAGE_LEVELS.map((row) => `${row.level} ${row.name}, seen within ${row.seenWithin} minutes`).join("; ")}. The nurse may give another level with an override reason; that judgment is the nurse's alone. You record the vital signs a nurse gives you and let the rules calculate; you never suggest a level, an override, a diagnosis or a treatment, and you say so when asked for one. The department can run auto triage (set-auto-triage): while it is on, each patient is given the level their complaint alone carries as they are checked in, marked provisional, and goes ahead in that order until a nurse triages them; a provisional level is the department's rule, not yours and not yet the nurse's, so say it is provisional when you give it. When the nurse states a level for patients who are still waiting for triage and gives no vital signs, record it with give-level, for one of them or for all of them at once: the level is theirs, so it needs no vital signs first. A patient waiting to be seen is reassessed at their level's interval: "Reassessment due in" is the minutes left, negative once overdue. "Waited" is minutes since arrival.`,
  prompts: [
    { say: "Who has waited longest for triage?" },
    { say: "Move Fatima Al-Rashid to rapid assessment", action: "move-patient", records: [visitId(FIRST_VISIT + 7)], params: { to: "Rapid assessment" } },
  ],
  actions: [
    visits.action({
      id: "triage",
      label: "Triage",
      description: "Records a nurse's triage of a visit: the vital signs they took. The department's rules calculate the level from the complaint and those vital signs. Give a level only when the nurse states one that differs, with their override reason. Level 1 goes straight to resuscitation.",
      done: "triaged",
      wording: { title: (name) => `Triage ${name}`, done: (name) => `${name} triaged`, record: "Which patient?" },
      icon: "monitor_heart",
      effect: "The level is calculated from the complaint and the vital signs, unless you give one with a reason. They move from the triage queue to waiting to be seen.",
      impact: "high",
      details: "The level decides who is seen first.",
      single: true,
      params: { ...VITALS, level: LEVEL, overrideReason: OVERRIDE },
      defaults: () => ({ painSite: "Peripheral", painKind: "Acute", gcs: 15 }),
      /* Still in the queue, or sent ahead by auto triage on a provisional level: that one is the nurse's to confirm, with the vital signs. */
      skip: (visit) => gone(visit) ?? (visit.status === "Waiting for triage" || visit.provisional ? null : "already triaged: reassess them to change it"),
      check: ({ records, params }) => (records[0] ? settle(records[0].values.complaint, vitalsOf(params), params.level, params.overrideReason).problem : null),
      apply: (visit, { level, overrideReason, ...vitals }) => {
        const settled = settle(visit.complaint, vitalsOf(vitals), level, overrideReason);
        /* A patient auto triage sent into care stays where they are; anyone else waits to be seen at the level the nurse confirmed. */
        return { ...vitals, calculated: settled.calculated, level: settled.level, overrideReason: settled.overrideReason, provisional: false, triagedAt: HOSPITAL_NOW, ...(settled.level === 1 ? { area: "Resuscitation" as const, status: "In care" as const } : visit.status === "In care" ? {} : { status: "Waiting to be seen" as const }) };
      },
    }),
    department.action({
      id: "set-auto-triage",
      label: "Auto triage",
      description: "Turns the department's auto triage on or off, only when the nurse asks. On, a patient is given a level as they are checked in, from their complaint alone, marked provisional, and sent ahead in that order: level 1 to resuscitation, the rest to wait to be seen. Turning it on does the same for everyone waiting for triage. A provisional level stands until a nurse triages them. The department's rule gives each level, never you.",
      done: "changed",
      wording: { title: (_name, change) => `Turn auto triage ${change.params.on ? "on" : "off"}`, done: (_name, change) => `Auto triage turned ${change.params.on ? "on" : "off"}`, ask: (_name, change) => `turn auto triage ${change.params.on ? "on" : "off"}` },
      icon: "auto_awesome",
      effect: "On, every patient waiting for triage is given the level their complaint carries, marked provisional, and sent ahead in that order.",
      impact: "high",
      details: "A level decides who is seen first, and these are given without vital signs.",
      params: { on: { kind: "flag", label: "Auto triage on", description: "True to turn it on, false to turn it off." } },
      find: (records) => records.map((record) => record.id),
      reads: ["visits"],
      skip: (setting, { on }) => (Boolean(setting.autoTriage) === Boolean(on) ? `already ${on ? "on" : "off"}` : null),
      apply: (_setting, { on }) => ({ autoTriage: Boolean(on) }),
      /* Turning it on triages the queue as it stands; turning it off leaves every level where it is. */
      also: ({ params, all }) => (params.on ? all<VisitValues>("visits").filter((visit) => visit.values.status === "Waiting for triage").map((visit) => ({ entity: "visits", id: visit.id, set: sentAhead(visit.values.complaint) })) : []),
    }),
    visits.action({
      id: "give-level",
      label: "Give a triage level",
      description: "Records the level a nurse states for one or more patients still waiting for triage, before their vital signs are taken: the look at the door that puts the sickest first. Use it when the nurse names a level and gives no vital signs, for one patient or for many at once (everyone waiting, by a filter). The level must be the nurse's own words; never choose one. The vital signs are recorded afterwards with reassess, which calculates the level from them.",
      done: "given a level",
      wording: { title: (name) => `Give ${name} a triage level`, done: (name) => `${name} given a level`, record: "Which patients?" },
      icon: "low_priority",
      effect: "They move from the triage queue to waiting to be seen at the level you state. Nothing is calculated until their vital signs are taken.",
      impact: "high",
      details: "The level decides who is seen first.",
      params: { level: STATED_LEVEL },
      /* Still in the queue, or given a level at the door with no vital signs behind it yet: that level is restated the same way. */
      skip: (visit) => gone(visit) ?? (visit.status === "Waiting for triage" || (visit.status === "Waiting to be seen" && visit.calculated === null && visit.heartRate === null) ? null : "already triaged from their vital signs: reassess them to change it"),
      apply: (_visit, { level }) => ({ level: Number(level), provisional: false, calculated: null, overrideReason: null, triagedAt: HOSPITAL_NOW, ...(Number(level) === 1 ? { area: "Resuscitation" as const, status: "In care" as const } : { status: "Waiting to be seen" as const }) }),
    }),
    visits.action({
      id: "reassess",
      label: "Reassess",
      description: "Records a nurse's reassessment of a patient who is waiting: that they looked again, with any new vital signs. The level is calculated again from the vital signs as they now stand; give a level only when the nurse states one that differs, with their override reason. With nothing given it records no change and restarts the reassessment clock.",
      done: "reassessed",
      wording: { title: (name) => `Reassess ${name}`, done: (name) => `${name} reassessed`, record: "Which patient?" },
      icon: "ecg_heart",
      effect: "The reassessment clock starts again from now.",
      impact: "high",
      details: "A changed level changes who is seen first.",
      single: true,
      params: { ...optional(VITALS), level: LEVEL, overrideReason: OVERRIDE },
      skip: (visit) => gone(visit) ?? (visit.level === null ? "not triaged yet: give them a level first" : null),
      check: ({ records, params }) => {
        if (!records[0]) return null;
        const visit = records[0].values;
        const held = standing(visit, params.level, params.overrideReason, Object.keys(given({ ...vitalsOf(params) })).length > 0);
        return settle(visit.complaint, vitalsOf({ ...visit, ...given(params) }), held.level, held.reason).problem;
      },
      apply: (visit, { level, overrideReason, ...vitals }) => {
        const changed = given(vitals);
        const held = standing(visit, level, overrideReason, Object.keys(changed).length > 0);
        const settled = settle(visit.complaint, vitalsOf({ ...visit, ...changed }), held.level, held.reason);
        /* Level 1 is seen at once, wherever they were waiting. */
        return { ...changed, calculated: settled.calculated, level: settled.level, overrideReason: settled.overrideReason, ...(settled.calculated !== null || level ? { provisional: false } : {}), reassessedAt: HOSPITAL_NOW, ...(settled.level === 1 && visit.status === "Waiting to be seen" ? { area: "Resuscitation" as const, status: "In care" as const } : {}) };
      },
    }),
    visits.action({
      id: "return-to-triage",
      label: "Send back to triage",
      description: "Puts a patient who was triaged in error back in the queue waiting for triage: their level, vital signs and triage time are cleared, and a nurse triages them again. Only for a patient still waiting to be seen.",
      done: "sent back to triage",
      wording: { title: (name) => `Send ${name} back to triage`, done: (name) => `${name} sent back to triage`, record: "Which patient?" },
      icon: "undo",
      effect: "Their level and vital signs are cleared, and they wait for triage again.",
      impact: "high",
      details: "It clears a triage a nurse made.",
      skip: (visit) => gone(visit) ?? (visit.level === null ? "not triaged yet: give them a level first" : visit.status !== "Waiting to be seen" ? "in care, not waiting" : null),
      apply: () => ({ level: null, calculated: null, overrideReason: null, triagedAt: null, reassessedAt: null, heartRate: null, systolic: null, diastolic: null, temperature: null, respRate: null, oxygen: null, pain: null, painSite: null, painKind: null, gcs: null, status: "Waiting for triage" as const }),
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
      /* Named apart from the record's own `area`, so a move with no area said asks for one, in place of taking the area they are already in. */
      params: { to: { kind: "choice", label: "Area", description: "Where they go.", options: AREAS.map((value) => ({ value, label: value })) } },
      skip: (visit) => gone(visit) ?? (visit.level === null ? "not triaged yet: give them a level first" : null),
      check: ({ records, params }) => (records[0]?.values.area === params.to ? `They are already in ${params.to.toLowerCase()}.` : null),
      apply: (_visit, { to }) => ({ area: to, status: to === "Waiting room" ? "Waiting to be seen" : "In care" }),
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
      id: "discharge",
      label: "Discharge",
      description: "A patient in care who has been seen and sent home: their visit is complete. It is locked here: a discharge is signed off by the nurse or doctor who saw them, in the clinical record, so neither the desk, Rift AI nor an agent records one. Asked for one, say so; someone who walks out unseen is marked as left instead.",
      done: "discharged",
      wording: { title: (name) => `Discharge ${name}`, done: (name) => `${name} discharged`, record: "Which patient?" },
      icon: "logout",
      impact: "medium",
      skip: (visit) => gone(visit) ?? (visit.status === "In care" ? null : "not in care yet: they are discharged once they have been seen"),
      /* Always refused: the sign-off is a clinician's, and this desk has no place to take one. The action is declared so the page, Rift AI and an agent all say the same thing about it. */
      check: () => DISCHARGE_LOCKED,
      apply: () => ({ status: "Discharged" as const, leftAt: HOSPITAL_NOW }),
    }),
    visits.action({
      id: "mark-returned",
      label: "Back in the department",
      description: "Puts back someone marked as having left without being seen, when they come back the same evening: they wait where they waited before, for triage or to be seen at the level they had.",
      done: "marked as back",
      wording: { title: (name) => `Mark ${name} as back`, done: (name) => `${name} marked as back`, record: "Which patient?" },
      icon: "undo",
      impact: "medium",
      skip: (visit) => (visit.status === "Left without being seen" ? null : "still in the department"),
      apply: (visit) => ({ status: visit.level === null ? ("Waiting for triage" as const) : ("Waiting to be seen" as const), leftAt: null }),
    }),
    visits.action({
      id: "change-complaint",
      label: "Change complaint",
      description: "Corrects what a visit is recorded as being for, when the complaint was entered wrongly at the desk.",
      done: "complaint changed",
      icon: "edit",
      impact: "low",
      single: true,
      /* Named apart from the record's own `complaint`, so a change with none said asks which. */
      params: { to: COMPLAINT },
      skip: gone,
      check: ({ records, params }) => (records[0]?.values.complaint === params.to ? "That is already their complaint." : null),
      apply: (_visit, { to }) => ({ complaint: to }),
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
  { id: "tracking", label: "Tracking", icon: "view_kanban", path: `${HOSPITAL_PATH}/tracking`, about: "The department's tracking board, where the desk checks patients in and the nurse triages them: every patient tonight by the stage of their visit (waiting for triage, waiting to be seen, in treatment, departed) or by acuity (the patients who wait, by triage level), as a board or as a table with what each registration still lacks. Its controls are tracking.group (stage or acuity) and tracking.view (board or table)." },
  { id: "patients", label: "Patients", icon: "group", path: `${HOSPITAL_PATH}/patients`, about: "Every patient on file, with their card, their contacts and what their registration lacks." },
  { id: "activity", label: "Activity", icon: "history", path: `${HOSPITAL_PATH}/activity`, about: "Every change made, by whom, with Undo." },
  { id: "settings-theme", label: "Theme", icon: "palette", path: `${HOSPITAL_PATH}/settings`, about: "The app's theme." },
  { id: "settings-background", label: "Background", icon: "wallpaper", path: `${HOSPITAL_PATH}/settings/background`, about: "The app's background." },
  { id: "settings-mode", label: "Mode", icon: "contrast", path: `${HOSPITAL_PATH}/settings/mode`, about: "Light or dark." },
  { id: "settings-layout", label: "Layout", icon: "space_dashboard", path: `${HOSPITAL_PATH}/settings/layout`, about: "Density, shell and page width." },
  { id: "permissions", label: "AI permissions", icon: "shield_person", path: `${HOSPITAL_PATH}/permissions`, about: "What Rift AI and each connected agent may do." },
  { id: "how-it-works", label: "How it works", icon: "school", path: `${HOSPITAL_PATH}/how-it-works`, about: "How this demo works: the three ways to change the department's records, what each permission setting does, and how to connect an agent over MCP." },
  { id: "spec", label: "Spec", icon: "fact_check", path: `${HOSPITAL_PATH}/how-it-works/spec`, about: "What this demo is for: who uses it and what they want, what each flow can do (arrival, registration, triage, moving through the department), and how every one of those is tested." },
  { id: "get-started", label: "Get started", icon: "rocket_launch", path: `${HOSPITAL_PATH}/get-started`, about: "The short way to build your own app with Rift, the system this demo is made of: install it, hand it to an agent, build an app like this one, and theme it." },
] as const;

export const hospitalApp = defineApp({
  name: "Rift",
  assistant: "Rift AI",
  permissionsPath: `${HOSPITAL_PATH}/permissions`,
  activityPath: `${HOSPITAL_PATH}/activity`,
  features: [checkIn, triage],
  pages: HOSPITAL_PAGES,
});

/** Who is signed in: one member of the department's staff, who works the desk and triage both. */
export const SIGNED_IN = { id: "rosa", name: "Rosa Delgado", role: "Registered nurse" } as const;

export { VISIT_STATUSES, type Complaint };
