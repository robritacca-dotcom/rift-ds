/**
 * The hospital demo's server half: the one path every change takes, whoever
 * asks (the page, Rift AI or an agent over MCP). Its records start from the
 * seeded evening, and what a visit or a patient says that is worked out (how
 * long it has waited, what its registration lacks) is added as it is read,
 * from the same rules the page uses, and never kept.
 *
 * Every visitor has a department of their own (visitor.ts), kept for a day
 * after its last use (store.ts). It is on with the demos' own switch and
 * behind their guardrails.
 */
import { createAppServer, createOverlayData, type AppPerson } from "rift-ds/app/server";
import type { ActionRecord } from "rift-ds/app";
import { HOSPITAL_NOW, HOSPITAL_TODAY } from "@/data/hospital-ledger";
import { demosEnabled } from "@/lib/demos/guardrails";
import { DERIVED_PATIENT_FIELDS, DERIVED_VISIT_FIELDS, HOSPITAL_SEED, SIGNED_IN, hospitalApp, patientFacts, visitFacts, type PatientValues, type VisitValues } from "./features";
import { DAY, hospitalStore, withHistory } from "./store";
import { visitorOf } from "./visitor";

const KEEP = "hospital-demo";
const TEAM = "harbourview";
const SEED = HOSPITAL_SEED as unknown as Record<string, ActionRecord[]>;
const DERIVED: readonly string[] = [...DERIVED_PATIENT_FIELDS, ...DERIVED_VISIT_FIELDS];

/*
 * The app's clock stands at the department's own time (the ledger's), so a wait is the same figure on every server
 * and in every test. The seconds are the real ones, so two changes a moment apart are still dated in order.
 * Toronto is five hours behind UTC on the ledger's day, which is in winter.
 */
const BASE = Date.parse(`${HOSPITAL_TODAY}T${HOSPITAL_NOW}:00-05:00`);
const hospitalNow = () => BASE + (Date.now() % 60_000);

const unkept = (values: Record<string, unknown>) => Object.fromEntries(Object.entries(values).filter(([key]) => !DERIVED.includes(key)));

/*
 * The department's last two weeks, so Activity opens with a history: what the desk and triage did on earlier shifts,
 * by Rosa, two colleagues, Rift AI and a connected agent. Sample lines about patients on file from earlier visits,
 * each older than the day an Undo lasts, so none offers one. They are read after whatever the visitor has done
 * themself, and never written.
 */
const HISTORY: readonly { action: string; title: string; facts: { label: string; value: string }[] }[] = [
  { action: "check-in", title: "Olivia Bergström checked in", facts: [{ label: "Complaint", value: "Abdominal pain" }, { label: "Mode of arrival", value: "Walk-in" }] },
  { action: "triage", title: "Olivia Bergström triaged", facts: [{ label: "Calculated level", value: "3, Urgent" }, { label: "Triage level", value: "3, Urgent" }] },
  { action: "check-card", title: "Leila Hosseini card checked", facts: [{ label: "Health card", value: "Not checked → Passed, card expired (53)" }] },
  { action: "update-details", title: "Samuel Whitehorse details updated", facts: [{ label: "Emergency contact", value: "None → Mary Whitehorse (aunt)" }, { label: "Contact's phone", value: "None → 437-555-0335" }] },
  { action: "check-in", title: "Kwame Mensah checked in", facts: [{ label: "Complaint", value: "Chest pain (cardiac features)" }, { label: "Mode of arrival", value: "EMS" }] },
  { action: "triage", title: "Kwame Mensah triaged", facts: [{ label: "Calculated level", value: "2, Emergent" }, { label: "Triage level", value: "2, Emergent" }] },
  { action: "move-patient", title: "Kwame Mensah moved", facts: [{ label: "Area", value: "Waiting room → Acute care" }, { label: "Status", value: "Waiting to be seen → In care" }] },
  { action: "print-armband", title: "Samuel Whitehorse armband printed", facts: [{ label: "Armband on", value: "No → Yes" }] },
  { action: "reassess", title: "Leila Hosseini reassessed", facts: [{ label: "Pain", value: "4 of 10 → 7 of 10" }, { label: "Calculated level", value: "4, Less urgent → 3, Urgent" }, { label: "Triage level", value: "4, Less urgent → 3, Urgent" }] },
  { action: "triage", title: "Samuel Whitehorse triaged", facts: [{ label: "Calculated level", value: "4, Less urgent" }, { label: "Triage level", value: "3, Urgent" }, { label: "Override reason", value: "Past medical history" }] },
  { action: "correct-card", title: "Olivia Bergström card corrected", facts: [{ label: "Version code", value: "FM → FN" }, { label: "Health card", value: "Incorrect version code (65) → Not checked" }] },
  { action: "mark-left", title: "Samuel Whitehorse marked as left", facts: [{ label: "Status", value: "Waiting to be seen → Left without being seen" }] },
  { action: "change-complaint", title: "Kwame Mensah complaint changed", facts: [{ label: "Complaint", value: "Shortness of breath → Chest pain (cardiac features)" }] },
  { action: "reassess", title: "Olivia Bergström reassessed", facts: [{ label: "Reassessed", value: "9:15 pm → 9:48 pm" }] },
];
const WHO: readonly { person: string; source: "page" | "assistant" | "agent"; client?: string; permission?: "once" | "always" }[] = [
  { person: "Rosa Delgado", source: "page" },
  { person: "Rosa Delgado", source: "assistant", client: "Rift AI", permission: "once" },
  { person: "Marcus Oyelaran", source: "page" },
  { person: "Rosa Delgado", source: "assistant", client: "Rift AI", permission: "always" },
  { person: "Anjali Verma", source: "page" },
  { person: "Rosa Delgado", source: "agent", client: "Claude", permission: "once" },
];
/* The desk work Rift AI and an agent do at once; a triage or a reassessment is always the nurse's own, or allowed once. */
const ASKS_FIRST = new Set(["triage", "give-level", "reassess", "return-to-triage"]);

/** The department's history as log lines, newest first: a fixed pattern, not chance, so every start draws the same one. */
function historyLines(team: string): Record<string, unknown>[] {
  const HOUR = 3_600_000;
  const start = hospitalNow();
  const lines: Record<string, unknown>[] = [];
  /* From yesterday evening back two weeks, a few changes a shift. */
  for (let index = 0, hours = 26; hours < 24 * 14; index += 1, hours += 2 + ((index * 5) % 9)) {
    const { action, title, facts } = HISTORY[(index * 3) % HISTORY.length];
    const asked = WHO[(index * 5) % WHO.length];
    const who = ASKS_FIRST.has(action) && asked.permission === "always" ? { ...asked, permission: "once" as const } : asked;
    lines.push({ id: `history-${index}`, action, title, at: new Date(start - hours * HOUR - ((index * 37) % 50) * 60_000).toISOString(), facts, team, changes: [], params: {}, category: ASKS_FIRST.has(action) || action === "move-patient" || action === "mark-left" || action === "change-complaint" ? "Triage" : "Check-in", ...who });
  }
  return lines;
}

/** On with the demos' own switch (DEMOS_ENABLED, lib/demos/guardrails.ts), and off by itself with HOSPITAL_DEMO=off. */
export const HOSPITAL_ON = demosEnabled() && process.env.HOSPITAL_DEMO !== "off";

/** The member of staff signed in, in one visitor's department: the id carries whose, so everything the app keeps by person or by team is that visitor's alone. */
const SEPARATOR = "~";
export const personOf = (visitor: string): AppPerson => ({ id: `${SIGNED_IN.id}${SEPARATOR}${visitor}`, name: SIGNED_IN.name, team: `${TEAM}${SEPARATOR}${visitor}` });

/**
 * One department's server. The demo's own keeps its memory across the dev
 * server's reloads (`keep`); a test asks for one of its own, which starts
 * from the seed and shares nothing.
 */
export function createHospitalServer({ keep, history = Boolean(keep), person }: { keep?: string; /** Whether Activity opens on the department's sample history; off for a test, which counts its own lines. */ history?: boolean; person?: (request: Request) => AppPerson | null } = {}) {
  const kept = hospitalStore(keep);
  const store = history ? withHistory(kept, (key) => historyLines(key.slice("log:".length))) : kept;
  /* The department's records: the seeded evening, apart from the framework, with what this visitor changed kept as a patch for a day. */
  const data = createOverlayData(hospitalApp, kept, { seed: SEED, ttlSeconds: DAY });
  return createAppServer({
    app: hospitalApp,
    undoFor: 86_400_000,
    now: hospitalNow,
    locale: "en-CA",
    timeZone: "America/Toronto",
    data: {
      read: async (entity, who) => {
        const patients = (await data.read("patients", who)) as unknown as ActionRecord<PatientValues>[];
        if (entity === "patients") return patients.map((record) => ({ ...record, values: { ...record.values, ...patientFacts(record.values) } })) as unknown as ActionRecord[];
        const rows = await data.read(entity, who);
        if (entity !== "visits") return rows;
        const byId = new Map(patients.map((record) => [record.id, record.values]));
        return (rows as unknown as ActionRecord<VisitValues>[]).map((record) => ({ ...record, values: { ...record.values, ...visitFacts(record.values, byId.get(record.values.patient)) } })) as unknown as ActionRecord[];
      },
      /* What is worked out on the way in is never kept. */
      write: (changes, context) => data.write(changes.map((change) => (change.kind === "edit" ? { ...change, before: unkept(change.before), after: unkept(change.after) } : change.kind === "create" ? { ...change, values: unkept(change.values) } : change)), context),
    },
    store,
    /* Whose department: the visitor their cookie names. A request with none is nobody's; the app's own route gives every visitor one (visitor.ts). */
    person:
      person ??
      ((request: Request): AppPerson | null => {
        const visitor = HOSPITAL_ON ? visitorOf(request) : null;
        return visitor ? personOf(visitor) : null;
      }),
  });
}

export const hospitalServer = createHospitalServer({ keep: KEEP });
