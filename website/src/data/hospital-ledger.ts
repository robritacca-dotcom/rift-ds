/**
 * The hospital demo's ledger: one evening at the emergency department of
 * Harbourview General, a hospital that does not exist. Every person, health
 * number, phone number and address here is invented, and every figure the
 * demo shows (who is waiting, for how long, what a registration still lacks)
 * is worked out from these rows.
 *
 * The demo's clock stands still at HOSPITAL_NOW, so a wait is always that
 * time less the arrival, on the page, in a reply and in a test alike.
 */

export const HOSPITAL_NAME = "Harbourview General";
export const HOSPITAL_TODAY = "2027-01-12";
/** The time on the department's clock, as HH:MM. */
export const HOSPITAL_NOW = "19:40";

/** Minutes since midnight for a time of day. */
export const minutesOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
/** How long ago a time of day was, in minutes, by the department's clock. */
export const minutesSince = (time: string, now = HOSPITAL_NOW) => Math.max(0, minutesOf(now) - minutesOf(time));
/** A person's age on the demo's day. */
export function ageOn(born: string, today = HOSPITAL_TODAY): number {
  const years = Number(today.slice(0, 4)) - Number(born.slice(0, 4));
  return today.slice(5) < born.slice(5) ? years - 1 : years;
}

/** The check digit an Ontario health number ends in (mod 10, doubling every second digit from the left). */
export function healthCheckDigit(nine: string): number {
  const total = [...nine].reduce((sum, char, index) => {
    const digit = Number(char) * (index % 2 === 0 ? 2 : 1);
    return sum + (digit > 9 ? digit - 9 : digit);
  }, 0);
  return (10 - (total % 10)) % 10;
}
/** Whether ten digits are a well-formed health number. */
export const healthNumberHolds = (digits: string) => /^\d{10}$/.test(digits) && healthCheckDigit(digits.slice(0, 9)) === Number(digits[9]);
/* Every number here starts 9000, a range kept for the demo, and ends in its own check digit. */
const card = (serial: number) => {
  const nine = `9000${String(serial).padStart(5, "0")}`;
  return `${nine}${healthCheckDigit(nine)}`;
};

/** What a health card check answers. */
export type CardStatus = "valid" | "expired" | "wrong-version" | "invalid" | "not-checked" | "none";
/** What each answer reads as at the desk, with the check's own response code. */
export const CARD_STATUS: Record<CardStatus, string> = {
  valid: "Passed (50)",
  expired: "Passed, card expired (53)",
  "wrong-version": "Incorrect version code (65)",
  invalid: "Incorrect health number (10)",
  "not-checked": "Not checked",
  none: "No card",
};

/** The coded presenting complaints the department picks from, each with the least urgent level it can be triaged at. */
export const COMPLAINT_LIST = [
  { name: "Penetrating trauma (torso)", lowest: 1 },
  { name: "Major trauma (blunt)", lowest: 2 },
  { name: "Chest pain (cardiac features)", lowest: 2 },
  { name: "Chest pain (non-cardiac features)", lowest: 5 },
  { name: "Palpitations / irregular heart beat", lowest: 4 },
  { name: "Syncope / pre-syncope", lowest: 4 },
  { name: "Shortness of breath", lowest: 4 },
  { name: "Cough / congestion", lowest: 5 },
  { name: "Allergic reaction", lowest: 5 },
  { name: "Abdominal pain", lowest: 5 },
  { name: "Vomiting and / or nausea", lowest: 5 },
  { name: "Flank pain", lowest: 5 },
  { name: "UTI complaints", lowest: 5 },
  { name: "Anxiety / situational crisis", lowest: 4 },
  { name: "Depression / suicidal / deliberate self-harm", lowest: 4 },
  { name: "Altered level of consciousness", lowest: 3 },
  { name: "Extremity weakness / symptoms of CVA", lowest: 3 },
  { name: "Headache", lowest: 5 },
  { name: "Vertigo", lowest: 4 },
  { name: "Back pain", lowest: 5 },
  { name: "Lower extremity injury", lowest: 5 },
  { name: "Upper extremity injury", lowest: 5 },
  { name: "Laceration / puncture", lowest: 5 },
  { name: "Head injury", lowest: 4 },
  { name: "Overdose ingestion", lowest: 3 },
  { name: "Fever", lowest: 4 },
  { name: "General weakness", lowest: 4 },
  { name: "Sore throat", lowest: 5 },
  { name: "Eye pain", lowest: 5 },
] as const;
export const COMPLAINTS = COMPLAINT_LIST.map((row) => row.name);
/** The level a complaint carries by itself, before any vital sign is taken: what a look at the door can say. A gunshot wound to the chest is a 1 whatever else is true; a sore throat is a 5 until the vital signs say otherwise. */
export const presumptiveLevel = (complaint: string): number => COMPLAINT_LIST.find((row) => row.name === complaint)?.lowest ?? 5;
export type Complaint = (typeof COMPLAINT_LIST)[number]["name"];

/** The five triage levels, most urgent first, and how soon each should be seen. A patient still waiting is reassessed at the same interval; level 1 is watched without a break. */
export const TRIAGE_LEVELS = [
  { level: 1, name: "Resuscitation", seenWithin: 0 },
  { level: 2, name: "Emergent", seenWithin: 15 },
  { level: 3, name: "Urgent", seenWithin: 30 },
  { level: 4, name: "Less urgent", seenWithin: 60 },
  { level: 5, name: "Non-urgent", seenWithin: 120 },
] as const;
export const triageLevel = (level: number) => TRIAGE_LEVELS.find((row) => row.level === level)!;

export const AREAS = ["Waiting room", "Fast track", "Rapid assessment", "Acute care", "Resuscitation"] as const;
export type Area = (typeof AREAS)[number];
export const VISIT_STATUSES = ["Waiting for triage", "Waiting to be seen", "In care", "Discharged", "Left without being seen"] as const;
export type VisitStatus = (typeof VISIT_STATUSES)[number];
/** Whether a visit is over: seen and sent home, or gone before a clinician saw them. Either way they are no longer in the department. */
export const hasGone = (status: unknown): boolean => status === "Discharged" || status === "Left without being seen";

export interface Patient {
  id: string;
  name: string;
  born: string;
  sex: "Female" | "Male" | "Another";
  /** Ten digits, or null for someone with no Ontario card. */
  healthNumber: string | null;
  version: string | null;
  cardStatus: CardStatus;
  /** What a check of the card would answer: the ministry's side of the demo. */
  cardAnswer: CardStatus;
  phone: string | null;
  address: string | null;
  familyDoctor: string | null;
  contactName: string | null;
  contactPhone: string | null;
  allergies: string | null;
  language: string;
  /** Earlier visits to this department. */
  pastVisits: number;
}

type Seed = [id: string, name: string, born: string, sex: Patient["sex"], serial: number | null, version: string | null, cardStatus: CardStatus, cardAnswer: CardStatus, phone: string | null, address: string | null, doctor: string | null, contact: string | null, contactPhone: string | null, allergies: string | null, language: string, past: number];

const PATIENT_ROWS: Seed[] = [
  ["H0041287", "Amara Okonkwo", "1958-03-14", "Female", 41287, "KR", "valid", "valid", "416-555-0114", "212 Carlaw Ave, Toronto", "Dr. L. Petrakis", "Chidi Okonkwo (son)", "416-555-0115", "Penicillin", "English", 6],
  ["H0052913", "Daniel Ferreira", "1991-08-02", "Male", 52913, "BT", "valid", "valid", "647-555-0128", "88 Dovercourt Rd, Toronto", "Dr. S. Nakamura", "Inês Ferreira (mother)", "647-555-0129", null, "English", 1],
  ["H0060442", "Mei-Ling Zhao", "1973-11-25", "Female", 60442, "DW", "not-checked", "wrong-version", "416-555-0137", "1407-25 Lower Simcoe St, Toronto", null, null, null, "Sulfa drugs", "Mandarin", 2],
  ["H0071856", "Gurpreet Sandhu", "1949-01-30", "Male", 71856, "NM", "valid", "valid", "905-555-0142", "17 Brimley Rd S, Scarborough", "Dr. A. Bhullar", "Harleen Sandhu (daughter)", "905-555-0143", null, "Punjabi", 11],
  ["H0083310", "Chloé Tremblay", "2003-06-19", "Female", null, null, "none", "none", "514-555-0151", null, null, "Marc Tremblay (father)", "514-555-0152", null, "French", 0],
  ["H0090725", "Tomasz Kowalczyk", "1966-12-07", "Male", 90725, "HP", "not-checked", "expired", "416-555-0166", "341 Roncesvalles Ave, Toronto", "Dr. E. Wojcik", null, null, "Latex", "Polish", 3],
  ["H0102238", "Fatima Al-Rashid", "1985-04-11", "Female", 2238, "CL", "valid", "valid", "647-555-0173", "509-70 Thorncliffe Park Dr, Toronto", "Dr. M. Haddad", "Omar Al-Rashid (husband)", "647-555-0174", null, "Arabic", 4],
  ["H0114097", "Marcus Bailey", "1979-09-23", "Male", 14097, "RX", "valid", "valid", "416-555-0189", "60 Weston Rd, Toronto", null, "Denise Bailey (wife)", "416-555-0190", "Codeine", "English", 2],
  ["H0125561", "Sofia Marchetti", "2019-02-08", "Female", 25561, "JA", "valid", "valid", "416-555-0196", "132 Grace St, Toronto", "Dr. R. Colangelo", "Giulia Marchetti (mother)", "416-555-0196", "Peanuts", "English", 3],
  ["H0136804", "Winston Clarke", "1941-07-16", "Male", 36804, "EG", "valid", "valid", "416-555-0203", "24 Eglinton Ave W, Unit 6, Toronto", "Dr. P. Ramlal", "Yvonne Clarke (wife)", "416-555-0204", "Aspirin", "English", 14],
  ["H0147129", "Hana Kobayashi", "1996-10-05", "Female", 47129, "TS", "not-checked", "valid", "647-555-0211", null, null, null, null, null, "English", 0],
  ["H0158376", "Rahim Chowdhury", "1988-05-27", "Male", 58376, "LF", "valid", "valid", "647-555-0224", "2600 Danforth Ave, Unit 3, Toronto", "Dr. T. Islam", "Nusrat Chowdhury (wife)", "647-555-0225", null, "Bengali", 1],
  ["H0169640", "Eleanor Whitcombe", "1936-02-21", "Female", 69640, "PV", "valid", "valid", "416-555-0238", "Cedarbrook Lodge, 520 Markham Rd, Scarborough", "Dr. K. Osei", "Paul Whitcombe (son)", "416-555-0239", "Penicillin, shellfish", "English", 22],
  ["H0170915", "Jayden Thompson", "2009-12-02", "Male", 70915, "MC", "valid", "valid", "416-555-0245", "75 Blake St, Toronto", "Dr. S. Nakamura", "Renee Thompson (mother)", "416-555-0245", null, "English", 5],
  ["H0182203", "Isabela Santos", "1994-03-30", "Female", null, null, "none", "none", "437-555-0252", "1011 Dufferin St, Toronto", null, null, null, null, "Portuguese", 0],
  ["H0193588", "Dmitri Volkov", "1970-08-14", "Male", 93588, "AQ", "valid", "valid", "416-555-0267", "3000 Bathurst St, Unit 812, Toronto", "Dr. I. Feldman", "Anna Volkova (wife)", "416-555-0268", null, "Russian", 7],
  ["H0204761", "Nia Campbell", "2001-01-09", "Female", 4761, "GD", "valid", "valid", "647-555-0273", "15 Tobermory Dr, North York", null, "Sharon Campbell (mother)", "647-555-0274", "Ibuprofen", "English", 2],
  ["H0215034", "Arjun Mehta", "1982-07-04", "Male", 15034, "WH", "valid", "valid", "416-555-0281", "99 Harbour Sq, Unit 2204, Toronto", "Dr. V. Iyer", "Priya Mehta (wife)", "416-555-0282", null, "English", 0],
  ["H0226399", "Unknown male, about 60", "1967-01-01", "Male", null, null, "none", "none", null, null, null, null, null, null, "Unknown", 0],
  ["H0237742", "Grace Nguyen", "1962-11-18", "Female", 37742, "SK", "valid", "valid", "416-555-0296", "680 Gerrard St E, Toronto", "Dr. H. Tran", "Linh Nguyen (daughter)", "416-555-0297", null, "Vietnamese", 9],
  /* On file from earlier visits, and not in the department tonight. */
  ["H0248105", "Olivia Bergström", "1990-05-12", "Female", 48105, "FN", "valid", "valid", "416-555-0304", "410 Queens Quay W, Unit 905, Toronto", "Dr. L. Petrakis", "Erik Bergström (husband)", "416-555-0305", null, "English", 1],
  ["H0259478", "Kwame Mensah", "1977-09-01", "Male", 59478, "BY", "valid", "valid", "647-555-0312", "38 Jane St, Toronto", "Dr. K. Osei", "Abena Mensah (wife)", "647-555-0313", "Morphine", "English", 3],
  ["H0260831", "Leila Hosseini", "1955-12-29", "Female", 60831, "DE", "valid", "expired", "416-555-0327", "5 Northtown Way, Unit 1502, North York", "Dr. M. Haddad", "Dariush Hosseini (son)", "416-555-0328", null, "Farsi", 8],
  ["H0272196", "Samuel Whitehorse", "1999-04-17", "Male", 72196, "RP", "valid", "valid", "437-555-0334", "222 Jarvis St, Unit 410, Toronto", null, "Mary Whitehorse (aunt)", "437-555-0335", null, "English", 2],
];

export const PATIENTS: Patient[] = PATIENT_ROWS.map(([id, name, born, sex, serial, version, cardStatus, cardAnswer, phone, address, familyDoctor, contactName, contactPhone, allergies, language, pastVisits]) => ({
  id, name, born, sex, healthNumber: serial === null ? null : card(serial), version, cardStatus, cardAnswer, phone, address, familyDoctor, contactName, contactPhone, allergies, language, pastVisits,
}));
export const patientById = (id: string) => PATIENTS.find((patient) => patient.id === id);

export interface Vitals {
  heartRate: number;
  systolic: number;
  diastolic: number;
  temperature: number;
  respRate: number;
  oxygen: number;
  pain: number;
  /** Where the pain is: in the head, chest, abdomen or deep in the body, or in a limb or the skin. */
  painSite: "Central" | "Peripheral";
  painKind: "Acute" | "Chronic";
  /** The Glasgow Coma Scale total, 3 to 15. */
  gcs: number;
}

export const OVERRIDE_REASONS = ["Patient appears sicker", "Past medical history", "Patient presentation history", "Patient or caregiver distress"] as const;
export type OverrideReason = (typeof OVERRIDE_REASONS)[number];

/**
 * The level the department's rules give a visit, from its complaint and vital signs: the most urgent level any one
 * of them asks for. It is decision support, worked out the same way every time, and the nurse may give another
 * level with a reason. The thresholds are a simplified set for this demo, not a clinical tool.
 */
export function calculatedLevel(complaint: string, vitals: Vitals): number {
  const { heartRate, systolic, diastolic, temperature, respRate, oxygen, pain, painSite, painKind, gcs } = vitals;
  const central = painSite === "Central";
  const acute = painKind === "Acute";
  const fever = temperature >= 38.5 || temperature < 36;
  const asks = [
    COMPLAINT_LIST.find((row) => row.name === complaint)?.lowest ?? 5,
    oxygen < 90 ? 1 : oxygen < 92 ? 2 : oxygen <= 94 ? 3 : 5,
    gcs <= 9 ? 1 : gcs <= 13 ? 2 : 5,
    systolic < 80 ? 1 : systolic < 90 || heartRate > 130 || heartRate < 40 ? 2 : heartRate > 110 || heartRate < 50 || systolic < 100 ? 3 : 5,
    fever ? (heartRate > 90 && respRate > 20 ? 2 : 4) : 5,
    pain >= 8 ? (central && acute ? 2 : central || acute ? 3 : 4) : pain >= 4 ? (central && acute ? 3 : 4) : central && acute ? 4 : 5,
    systolic >= 220 || diastolic >= 130 ? 3 : systolic >= 200 || diastolic >= 110 ? 4 : 5,
  ];
  return Math.min(...asks);
}

export const ARRIVAL_MODES = ["Walk-in", "EMS", "Police", "Air"] as const;
export type ArrivalMode = (typeof ARRIVAL_MODES)[number];

export interface Visit {
  id: string;
  patient: string;
  arrived: string;
  mode: ArrivalMode;
  complaint: Complaint;
  /** Null until a nurse has triaged. */
  level: number | null;
  /** What the rules gave at triage, and why the nurse gave another level, when they did. */
  calculated: number | null;
  overrideReason: OverrideReason | null;
  triagedAt: string | null;
  /** When a nurse last looked again while they waited. */
  reassessedAt: string | null;
  vitals: Vitals | null;
  area: Area;
  status: VisitStatus;
  armband: boolean;
  /** When someone left before being seen. */
  leftAt: string | null;
}

const v = (heartRate: number, systolic: number, diastolic: number, temperature: number, respRate: number, oxygen: number, pain: number, painSite: Vitals["painSite"] = "Peripheral", painKind: Vitals["painKind"] = "Acute", gcs = 15): Vitals => ({ heartRate, systolic, diastolic, temperature, respRate, oxygen, pain, painSite, painKind, gcs });

type VisitSeed = [patient: string, arrived: string, mode: Visit["mode"], complaint: Complaint, triagedAt: string | null, vitals: Vitals | null, area: Area, status: VisitStatus, armband: boolean, more?: { leftAt?: string; reassessedAt?: string; override?: [level: number, reason: OverrideReason] }];

/* The evening so far, in order of arrival. A level is never typed here: it is what the rules give the complaint and vital signs, or the nurse's override of it. */
const VISIT_ROWS: VisitSeed[] = [
  ["H0136804", "15:12", "EMS", "Chest pain (cardiac features)", "15:16", v(112, 168, 96, 36.9, 22, 94, 7, "Central"), "Acute care", "In care", true],
  ["H0169640", "15:48", "EMS", "Lower extremity injury", "15:55", v(88, 142, 78, 36.6, 18, 96, 8), "Acute care", "In care", true],
  ["H0071856", "16:05", "Walk-in", "Shortness of breath", "16:09", v(104, 150, 88, 37.2, 26, 91, 3, "Central"), "Acute care", "In care", true],
  ["H0125561", "16:31", "Walk-in", "Allergic reaction", "16:34", v(128, 96, 58, 37.0, 28, 95, 2), "Rapid assessment", "In care", true, { override: [2, "Patient appears sicker"] }],
  ["H0237742", "16:44", "Walk-in", "Abdominal pain", "16:58", v(92, 128, 80, 37.8, 18, 98, 6, "Central"), "Rapid assessment", "In care", true],
  ["H0114097", "17:02", "Walk-in", "Back pain", "17:20", v(78, 134, 84, 36.7, 16, 99, 5, "Peripheral", "Chronic"), "Waiting room", "Waiting to be seen", true, { reassessedAt: "18:25" }],
  ["H0052913", "17:15", "Walk-in", "Lower extremity injury", "17:31", v(72, 122, 76, 36.5, 14, 99, 4), "Fast track", "In care", true],
  ["H0102238", "17:26", "Walk-in", "Headache", "17:40", v(84, 158, 94, 36.8, 16, 98, 6, "Central"), "Waiting room", "Waiting to be seen", true, { reassessedAt: "19:28" }],
  ["H0204761", "17:39", "Walk-in", "Sore throat", "17:52", v(80, 116, 72, 37.4, 16, 99, 2), "Waiting room", "Left without being seen", false, { leftAt: "19:05" }],
  ["H0193588", "17:54", "Walk-in", "Syncope / pre-syncope", "18:10", v(48, 104, 62, 36.4, 14, 97, 0), "Waiting room", "Waiting to be seen", true, { reassessedAt: "19:14" }],
  ["H0170915", "18:08", "Walk-in", "Laceration / puncture", "18:22", v(90, 118, 70, 36.6, 16, 99, 3), "Waiting room", "Waiting to be seen", false, { reassessedAt: "19:22" }],
  ["H0060442", "18:20", "Walk-in", "UTI complaints", "18:41", v(86, 124, 78, 38.6, 16, 98, 4, "Central"), "Waiting room", "Waiting to be seen", false],
  ["H0226399", "18:33", "EMS", "Extremity weakness / symptoms of CVA", "18:33", v(96, 188, 104, 36.5, 20, 93, 0, "Central", "Acute", 9), "Resuscitation", "In care", true],
  ["H0158376", "18:47", "Walk-in", "Vomiting and / or nausea", "19:06", v(98, 112, 68, 37.6, 18, 98, 3, "Central"), "Waiting room", "Waiting to be seen", true],
  ["H0090725", "19:01", "Walk-in", "Chest pain (cardiac features)", null, null, "Waiting room", "Waiting for triage", false],
  ["H0083310", "19:09", "Walk-in", "Abdominal pain", null, null, "Waiting room", "Waiting for triage", false],
  ["H0041287", "19:18", "Walk-in", "Fever", null, null, "Waiting room", "Waiting for triage", false],
  ["H0147129", "19:24", "Walk-in", "Eye pain", null, null, "Waiting room", "Waiting for triage", false],
  ["H0182203", "19:31", "Police", "Anxiety / situational crisis", null, null, "Waiting room", "Waiting for triage", false],
  ["H0215034", "19:36", "Walk-in", "Lower extremity injury", null, null, "Waiting room", "Waiting for triage", false],
];

export const visitId = (number: number) => `V-${String(number).padStart(4, "0")}`;
/** The day's first visit number: the count picks up from the morning and afternoon, which this ledger does not hold. */
export const FIRST_VISIT = 141;

export const VISITS: Visit[] = VISIT_ROWS.map(([patient, arrived, mode, complaint, triagedAt, vitals, area, status, armband, more], index) => {
  const calculated = vitals ? calculatedLevel(complaint, vitals) : null;
  return {
    id: visitId(FIRST_VISIT + index), patient, arrived, mode, complaint, calculated,
    level: more?.override?.[0] ?? calculated,
    overrideReason: more?.override?.[1] ?? null,
    triagedAt, reassessedAt: more?.reassessedAt ?? null, vitals, area, status, armband, leftAt: more?.leftAt ?? null,
  };
});

/** How long until a waiting patient is due another look, in minutes, by their level: negative once it is overdue, null for one not waiting or watched without a break. */
export function reassessIn(visit: Pick<Visit, "level" | "status" | "triagedAt" | "reassessedAt">, now = HOSPITAL_NOW): number | null {
  if (visit.status !== "Waiting to be seen" || visit.level === null || visit.level === 1 || !visit.triagedAt) return null;
  return triageLevel(visit.level).seenWithin - (minutesOf(now) - minutesOf(visit.reassessedAt ?? visit.triagedAt));
}

/** What a registration still lacks, by the words the desk uses. Empty when it is complete. */
export function missingFrom(patient: Pick<Patient, "healthNumber" | "cardStatus" | "phone" | "address" | "contactName" | "familyDoctor">): string[] {
  return [
    ...(patient.healthNumber && patient.cardStatus === "not-checked" ? ["Card check"] : []),
    ...(patient.healthNumber && (patient.cardStatus === "wrong-version" || patient.cardStatus === "invalid") ? ["Card problem"] : []),
    ...(patient.phone ? [] : ["Phone"]),
    ...(patient.address ? [] : ["Address"]),
    ...(patient.contactName ? [] : ["Emergency contact"]),
    ...(patient.familyDoctor ? [] : ["Family doctor"]),
  ];
}

/** How long a visit has waited, in minutes: to now while it waits, to when it was seen to or left otherwise. */
export function waitOf(visit: Pick<Visit, "arrived" | "status" | "leftAt">): number {
  return hasGone(visit.status) && visit.leftAt ? minutesSince(visit.arrived, visit.leftAt) : minutesSince(visit.arrived);
}

/** A health number as a desk screen shows it: the last three digits only, then the version. */
export const maskedCard = (healthNumber: string | null, version: string | null) => (healthNumber ? `•••• ••• ${healthNumber.slice(7)}${version ? ` ${version}` : ""}` : "");
