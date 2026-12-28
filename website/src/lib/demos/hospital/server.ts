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
import { createAppServer, type AppPerson } from "rift-ds/app/server";
import type { ActionRecord } from "rift-ds/app";
import { HOSPITAL_NOW, HOSPITAL_TODAY } from "@/data/hospital-ledger";
import { demosEnabled } from "@/lib/demos/guardrails";
import { DERIVED_PATIENT_FIELDS, DERIVED_VISIT_FIELDS, HOSPITAL_SEED, SIGNED_IN, hospitalApp, patientFacts, visitFacts, type PatientValues, type VisitValues } from "./features";
import { hospitalStore, overlayData } from "./store";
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
export function createHospitalServer({ keep, person }: { keep?: string; person?: (request: Request) => AppPerson | null } = {}) {
  const store = hospitalStore(keep);
  const data = overlayData(hospitalApp, SEED, store);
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
