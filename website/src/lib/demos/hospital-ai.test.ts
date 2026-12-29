/**
 * The hospital demo's AI layer, held from the desk, with no model called.
 *
 * Each case is what a nurse or a clerk asks and the tool calls that answer it,
 * run against the very tools Rift AI gets (`server.chat.tools`) and an agent
 * over MCP gets (`appTools(server, "agent")`), on a department of its own:
 *
 *   adds up   the seeded evening holds together, and a figure read through
 *             the tools is the ledger's own
 *   do        every action the app declares is made from a chat, lands in the
 *             records, and is taken back by Undo
 *   allow     a triage waits for the nurse; a desk step is made at once
 *   honest    what cannot be done is refused in words, and nothing changes
 *
 * `ACTIONS` has a row for every action; a new action with no row fails here.
 */
import { existsSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, test } from "vitest";
import { appTools, type AppPreview, type AppTool } from "rift-ds/app/server";
import { SUGGESTION_MAX_CHARS } from "rift-ds/chat";
import { STARTER_PATHS, startersFor } from "@/components/demos/hospital/starters";
import { FIRST_VISIT, HOSPITAL_NOW, PATIENTS, VISITS, calculatedLevel, presumptiveLevel, healthNumberHolds, minutesSince, missingFrom, reassessIn, visitId } from "@/data/hospital-ledger";
import { HOSPITAL_PATH, hospitalApp } from "./hospital/features";
import { createHospitalServer } from "./hospital/server";

const ROSA = { id: "rosa", name: "Rosa Delgado", team: "harbourview" };
type Row = Record<string, unknown>;
interface Found { count: number; records: Row[]; error?: string }
interface Proposed { proposed?: boolean; made?: boolean; error?: string; next?: string; left_alone?: Record<string, number> }

function department() {
  const server = createHospitalServer({ person: () => ROSA });
  const mine = server.chat.tools;
  const run = async (tools: readonly AppTool[], name: string, args: Row, at: Parameters<AppTool["run"]>[1]) => {
    const result = await tools.find((row) => row.name === name)!.run(args, at);
    return { ...result, json: JSON.parse(result.text) as Row };
  };
  const find = async (kind: string, args: Row = {}) => (await run(mine, "find_records", { kind, ...args }, { person: ROSA })).json as unknown as Found;
  const one = async (kind: string, id: string) => (await find(kind, { where: [{ field: "id", op: "is", value: id }] })).records[0];
  const propose = async (action: string, records: string[] = [], params: Row = {}) => {
    const result = await run(mine, "propose_change", { action, records, params }, { person: ROSA });
    return { said: result.json as Proposed, preview: result.preview as AppPreview | undefined };
  };
  const press = async (preview: AppPreview, answer: "once" | "always" | "no" = "once") => {
    const after = await server.answer(ROSA, preview.id, answer);
    return answer !== "no" && after.status === "open" ? server.confirm(ROSA, preview.id) : after;
  };
  const make = async (action: string, records: string[] = [], params: Row = {}) => {
    const { said, preview } = await propose(action, records, params);
    if (!preview) throw new Error(`${action} proposed nothing: ${JSON.stringify(said)}`);
    return preview.status === "confirmed" ? preview : press(preview);
  };
  return { server, find, one, propose, press, make, run, mine };
}

const QUEUE = VISITS.filter((visit) => visit.status === "Waiting for triage");
const WAITING = VISITS.filter((visit) => visit.status === "Waiting to be seen");
const GONE = VISITS.find((visit) => visit.status === "Left without being seen")!;
const CARED = VISITS.find((visit) => visit.status === "In care")!;
/* Patients on file with no visit tonight, to check in. */
const PATIENTS_NOT_HERE = PATIENTS.filter((patient) => !VISITS.some((visit) => visit.patient === patient.id));
const VITALS = { heartRate: 96, systolic: 138, diastolic: 86, temperature: 37.1, respRate: 18, oxygen: 97, pain: 6, painSite: "Central", painKind: "Acute", gcs: 15 } as const;

describe("adds up: the seeded evening holds together", () => {
  test("every visit is a patient on file, arrived before now, and triaged only after arriving", () => {
    for (const visit of VISITS) {
      expect(PATIENTS.some((patient) => patient.id === visit.patient), visit.id).toBe(true);
      expect(visit.arrived <= HOSPITAL_NOW, visit.id).toBe(true);
      expect(visit.level === null, visit.id).toBe(visit.status === "Waiting for triage");
      expect(visit.level === null, visit.id).toBe(visit.vitals === null);
      if (visit.vitals) expect(visit.overrideReason === null, `${visit.id} gives another level only with a reason`).toBe(visit.level === calculatedLevel(visit.complaint, visit.vitals));
      if (visit.triagedAt) expect(visit.triagedAt >= visit.arrived && visit.triagedAt <= HOSPITAL_NOW, visit.id).toBe(true);
    }
    expect(new Set(VISITS.map((visit) => visit.patient)).size, "one visit a patient").toBe(VISITS.length);
  });

  test("every health number on file ends in its own check digit, and none is shared", () => {
    const numbers = PATIENTS.flatMap((patient) => (patient.healthNumber ? [patient.healthNumber] : []));
    for (const number of numbers) expect(healthNumberHolds(number), number).toBe(true);
    expect(new Set(numbers).size).toBe(numbers.length);
  });

  test("what the tools read is the ledger's: the queue, a wait, and what a registration lacks", async () => {
    const h = department();
    const queue = await h.find("visits", { where: [{ field: "status", op: "is", value: "Waiting for triage" }], sort: "waited", order: "desc", limit: 25 });
    expect(queue.count).toBe(QUEUE.length);
    expect(queue.records[0].patientName).toBe(PATIENTS.find((patient) => patient.id === QUEUE[0].patient)!.name);
    const first = await h.one("visits", QUEUE[0].id);
    expect(first.waited).toBe(minutesSince(QUEUE[0].arrived));
    const zhao = PATIENTS.find((patient) => patient.id === "H0060442")!;
    expect((await h.one("patients", zhao.id)).missing).toBe(missingFrom(zhao).join(", "));
    const late = await h.find("visits", { where: [{ field: "pastTarget", op: "is", value: true }], limit: 25 });
    expect(late.count).toBe(WAITING.filter((visit) => minutesSince(visit.arrived) > [0, 0, 15, 30, 60, 120][visit.level!]).length);
    const left = await h.find("visits", { where: [{ field: "status", op: "is", value: "Left without being seen" }], limit: 5 });
    expect(left.records[0].disposition).toBe("Left after triage");
  });
});

/** One row an action: the records and params that make it, and what the records say after. */
const ACTIONS: Record<string, { records?: string[]; params?: Row; before?: (h: ReturnType<typeof department>) => Promise<unknown>; after: (h: ReturnType<typeof department>) => Promise<void> }> = {
  "check-in": {
    params: { patient: "H0248105", complaint: "Headache", mode: "Walk-in" },
    after: async (h) => {
      const visit = await h.one("visits", visitId(FIRST_VISIT + VISITS.length));
      expect(visit).toMatchObject({ patientName: "Olivia Bergström", status: "Waiting for triage", arrived: HOSPITAL_NOW, waited: 0, level: null });
    },
  },
  "register-patient": {
    params: { name: "Noor Haddad", born: "1998-02-14", sex: "Female", healthNumber: "9000 123 456", version: "ab" },
    after: async (h) => {
      const made = (await h.find("patients", { search: "Noor Haddad" })).records[0];
      /* The assistant reads the card by its last three digits, never the whole number. */
      expect(made).toMatchObject({ name: "Noor Haddad", card: "•••• ••• 456 AB", version: "AB", cardStatus: "not-checked", registration: "Incomplete" });
      expect(made.healthNumber).toBeUndefined();
    },
  },
  "update-details": {
    records: ["H0147129"],
    params: { address: "40 Bay St, Unit 1201, Toronto", contactName: "Kenji Kobayashi (brother)", familyDoctor: "None" },
    after: async (h) => expect((await h.one("patients", "H0147129")).missing).toBe("Card check"),
  },
  "check-card": {
    records: ["H0060442"],
    after: async (h) => expect((await h.one("patients", "H0060442")).cardStatus).toBe("wrong-version"),
  },
  "correct-card": {
    records: ["H0060442"],
    params: { version: "DX" },
    after: async (h) => expect(await h.one("patients", "H0060442")).toMatchObject({ version: "DX", cardStatus: "not-checked" }),
  },
  "print-armband": {
    records: [QUEUE[0].id],
    after: async (h) => expect((await h.one("visits", QUEUE[0].id)).armband).toBe(true),
  },
  triage: {
    records: [QUEUE[0].id],
    params: { ...VITALS },
    after: async (h) => expect(await h.one("visits", QUEUE[0].id)).toMatchObject({ level: calculatedLevel(QUEUE[0].complaint, VITALS), calculated: calculatedLevel(QUEUE[0].complaint, VITALS), overrideReason: null, status: "Waiting to be seen", triagedAt: HOSPITAL_NOW, heartRate: 96, temperature: 37.1 }),
  },
  "give-level": {
    /* A level stated at the door, for several at once: no vital signs, so nothing is calculated, and each joins those waiting to be seen. */
    records: [QUEUE[0].id, QUEUE[1].id],
    params: { level: "2" },
    after: async (h) => {
      for (const visit of [QUEUE[0], QUEUE[1]]) expect(await h.one("visits", visit.id)).toMatchObject({ level: 2, calculated: null, overrideReason: null, heartRate: null, status: "Waiting to be seen", triagedAt: HOSPITAL_NOW });
    },
  },
  reassess: {
    records: [WAITING[0].id],
    params: { level: "3", pain: 8, overrideReason: "Patient appears sicker" },
    after: async (h) => expect(await h.one("visits", WAITING[0].id)).toMatchObject({ level: 3, calculated: WAITING[0].calculated, overrideReason: "Patient appears sicker", pain: 8, heartRate: WAITING[0].vitals!.heartRate, reassessedAt: HOSPITAL_NOW }),
  },
  "return-to-triage": {
    records: [WAITING[0].id],
    after: async (h) => expect(await h.one("visits", WAITING[0].id)).toMatchObject({ level: null, calculated: null, heartRate: null, status: "Waiting for triage", reassessDue: null }),
  },
  "move-patient": {
    records: [WAITING[0].id],
    params: { to: "Rapid assessment" },
    after: async (h) => expect(await h.one("visits", WAITING[0].id)).toMatchObject({ area: "Rapid assessment", status: "In care" }),
  },
  "mark-left": {
    records: [QUEUE[1].id],
    after: async (h) => expect(await h.one("visits", QUEUE[1].id)).toMatchObject({ status: "Left without being seen", leftAt: HOSPITAL_NOW }),
  },
  "set-auto-triage": {
    /* Turned on, the queue is triaged as it stands: each patient at the level their complaint alone carries, provisional, and ahead in that order. */
    params: { on: true },
    after: async (h) => {
      expect((await h.find("department")).records[0].autoTriage).toBe(true);
      for (const visit of QUEUE) expect(await h.one("visits", visit.id)).toMatchObject({ level: presumptiveLevel(visit.complaint), provisional: true, calculated: null });
      expect((await h.find("visits", { where: [{ field: "status", op: "is", value: "Waiting for triage" }], limit: 0 })).count).toBe(0);
    },
  },
  "mark-returned": {
    /* Someone who left comes back the same evening: they wait where they waited, and are counted as here again. */
    records: [GONE.id],
    after: async (h) => expect(await h.one("visits", GONE.id)).toMatchObject({ status: GONE.level === null ? "Waiting for triage" : "Waiting to be seen", leftAt: null }),
  },
  "change-complaint": {
    records: [QUEUE[2].id],
    params: { to: "Sore throat" },
    after: async (h) => expect((await h.one("visits", QUEUE[2].id)).complaint).toBe("Sore throat"),
  },
};

describe("do: every action is made from a chat, lands, and is undone", () => {
  test("every action the app declares has a case", () => {
    /* A discharge is declared and locked: a clinician signs it off, so it is refused for everyone and has no case to land. */
    expect([...Object.keys(ACTIONS), "discharge"].sort()).toEqual(hospitalApp.actions.map((action) => action.id).sort());
  });

  for (const [action, row] of Object.entries(ACTIONS)) {
    test(action, async () => {
      const h = department();
      const [visits, patients] = [await h.find("visits", { limit: 0 }), await h.find("patients", { limit: 0 })];
      const made = await h.make(action, row.records ?? [], row.params ?? {});
      expect(made.status, action).toBe("confirmed");
      await row.after(h);
      const log = await h.server.log(ROSA);
      expect(log[0].action).toBe(action);
      await h.server.undo(ROSA, log[0].id);
      expect((await h.find("visits", { limit: 0 })).count).toBe(visits.count);
      expect((await h.find("patients", { limit: 0 })).count).toBe(patients.count);
      if (row.records?.[0]?.startsWith("V-")) expect((await h.one("visits", row.records[0])).status).toBe(VISITS.find((visit) => visit.id === row.records![0])!.status);
    });
  }
});

describe("allow: a triage is the nurse's, a desk step is made at once", () => {
  test("a triage asked of Rift AI waits on its card, and nothing is written until it is allowed", async () => {
    const h = department();
    const { preview } = await h.propose("triage", [QUEUE[0].id], { ...VITALS });
    expect(preview?.status).toBe("open");
    expect((await h.one("visits", QUEUE[0].id)).level).toBeNull();
    await h.press(preview!, "no");
    expect((await h.one("visits", QUEUE[0].id)).level).toBeNull();
  });

  test("the level is the rules' own, calculated from the complaint and vital signs, never the assistant's", async () => {
    const h = department();
    const made = await h.make("triage", [QUEUE[1].id], { ...VITALS, pain: 9 });
    expect(made.status).toBe("confirmed");
    expect((await h.one("visits", QUEUE[1].id)).level).toBe(calculatedLevel(QUEUE[1].complaint, { ...VITALS, pain: 9 }));
  });

  test("a level the nurse states at the door stands until the vital signs are taken, and then the rules calculate", async () => {
    const h = department();
    const { preview } = await h.propose("give-level", QUEUE.map((visit) => visit.id), { level: "2" });
    /* The level is still the nurse's to allow: nothing moves until the card is answered. */
    expect(preview?.status).toBe("open");
    expect((await h.one("visits", QUEUE[0].id)).level).toBeNull();
    await h.make("give-level", QUEUE.map((visit) => visit.id), { level: "2" });
    for (const visit of QUEUE) expect(await h.one("visits", visit.id)).toMatchObject({ level: 2, calculated: null, status: "Waiting to be seen" });
    /* Looked at again with nothing new: the level stands, with nothing to override. */
    await h.make("reassess", [QUEUE[0].id], {});
    expect(await h.one("visits", QUEUE[0].id)).toMatchObject({ level: 2, calculated: null, overrideReason: null });
    /* Their vital signs taken: the level is the rules' own from then on. */
    await h.make("reassess", [QUEUE[1].id], { ...VITALS });
    expect(await h.one("visits", QUEUE[1].id)).toMatchObject({ level: calculatedLevel(QUEUE[1].complaint, VITALS), calculated: calculatedLevel(QUEUE[1].complaint, VITALS) });
  });

  test("new vital signs for a waiting patient move the level to what the rules calculate, with nothing else said", async () => {
    const h = department();
    /* The level on file is never read as one the nurse just stated. */
    const visit = WAITING.find((row) => row.overrideReason === null)!;
    const vitals = { ...visit.vitals!, oxygen: 85 };
    const made = await h.make("reassess", [visit.id], { oxygen: 85 });
    expect(made.status).toBe("confirmed");
    const after = await h.one("visits", visit.id);
    expect(after.level).toBe(calculatedLevel(visit.complaint, vitals));
    expect(after.overrideReason).toBeNull();
    /* Level 1 is seen at once: out of the waiting room, into resuscitation. */
    if (after.level === 1) expect(after).toMatchObject({ area: "Resuscitation", status: "In care" });
  });

  test("a level the nurse gives that differs asks for their reason on a card, never in an error", async () => {
    const h = department();
    const visit = WAITING.find((row) => row.overrideReason === null)!;
    const other = visit.level === 3 ? "4" : "3";
    const asked = await h.run(h.mine, "propose_change", { action: "reassess", records: [visit.id], params: { level: other } }, { person: ROSA });
    expect(asked.error).toBeUndefined();
    expect(asked.questions?.questions.map((question) => question.id)).toEqual(["overrideReason"]);
    expect(asked.questions?.questions[0].options.length).toBeGreaterThan(1);
  });

  test("an unidentified patient is given their name once it is known, and their visit follows it", async () => {
    const h = department();
    const visit = QUEUE[0];
    const made = await h.make("update-details", [visit.patient], { name: "Robert Hale", born: "1965-03-02" });
    expect(made.status).toBe("confirmed");
    expect((await h.one("patients", visit.patient)).name).toBe("Robert Hale");
    /* The visit is named for its patient, so nothing on any page still says the old name. */
    expect((await h.one("visits", visit.id)).patientName).toBe("Robert Hale");
  });

  test("a wait ends when care begins, and a patient says where they stand tonight", async () => {
    const h = department();
    const inCare = VISITS.find((row) => row.status === "In care")!;
    expect((await h.one("visits", inCare.id)).waited).toBeUndefined();
    expect((await h.one("patients", inCare.patient)).tonight).toBe("In care");
    /* The longest wait is someone still waiting, as the pages show it. */
    const longest = (await h.find("visits", { sort: "waited", order: "desc", limit: 1, where: [{ field: "waited", op: "not_empty" }] })).records[0];
    expect(["Waiting for triage", "Waiting to be seen", "Left without being seen"]).toContain(longest.status);
  });

  test("a discharge is a clinician's to sign: asked of Rift AI, it is refused with the reason and nothing changes", async () => {
    const h = department();
    const asked = await h.run(h.mine, "propose_change", { action: "discharge", records: [CARED.id] }, { person: ROSA });
    expect(asked.preview).toBeUndefined();
    expect(asked.text).toMatch(/signed off by the nurse or doctor/);
    expect((await h.one("visits", CARED.id)).status).toBe("In care");
  });

  test("with auto triage on, a gunshot wound to the chest is a 1 at the door and goes straight to resuscitation, provisional until a nurse confirms", async () => {
    const h = department();
    /* Rift AI is asked first: turning it on is the nurse's to allow. */
    const { preview } = await h.propose("set-auto-triage", [], { on: true });
    expect(preview?.status).toBe("open");
    await h.press(preview!);
    const patient = PATIENTS_NOT_HERE[0];
    await h.make("check-in", [], { patient: patient.id, complaint: "Penetrating trauma (torso)", mode: "EMS" });
    const visit = (await h.find("visits", { where: [{ field: "patientName", op: "is", value: patient.name }], limit: 5 })).records.find((row) => row.status !== "Left without being seen")!;
    expect(visit).toMatchObject({ level: 1, provisional: true, status: "In care", area: "Resuscitation" });
    /* A sore throat checked in after it waits behind, at the level its complaint carries. */
    const other = PATIENTS_NOT_HERE[1];
    await h.make("check-in", [], { patient: other.id, complaint: "Sore throat", mode: "Walk-in" });
    const behind = (await h.find("visits", { where: [{ field: "patientName", op: "is", value: other.name }], limit: 5 })).records.find((row) => row.status !== "Left without being seen")!;
    expect(behind).toMatchObject({ level: 5, provisional: true, status: "Waiting to be seen" });
    /* The nurse's triage, with vital signs, makes the level theirs. */
    await h.make("triage", [String(behind.id)], { ...VITALS });
    expect(await h.one("visits", String(behind.id))).toMatchObject({ provisional: false, level: calculatedLevel("Sore throat", VITALS) });
  });

  test("the same person is not registered twice", async () => {
    const h = department();
    const onFile = await h.one("patients", QUEUE[0].patient);
    const again = await h.run(h.mine, "propose_change", { action: "register-patient", params: { name: String(onFile.name), born: String(onFile.born), sex: String(onFile.sex) } }, { person: ROSA });
    expect(again.preview).toBeUndefined();
    expect(again.text).toMatch(/already on file/);
  });

  test("a name as the nurse types it finds the patient: no accent, no hyphen, a first name", async () => {
    const h = department();
    for (const typed of ["chloe tremblay", "Mei Ling Zhao", "chloe"]) {
      const shown = await h.run(h.mine, "propose_change", { action: "print-armband", records: [typed] }, { person: ROSA });
      expect(shown.error, typed).toBeUndefined();
      expect(shown.preview ?? shown.json.left_alone, typed).toBeTruthy();
    }
  });

  test("everyone in a column moved at once is one card, a step for each", async () => {
    const h = department();
    const three = WAITING.slice(0, 3).map((visit) => visit.id);
    const moved = await h.run(h.mine, "propose_change", { action: "move-patient", records: three, params: { to: "Fast track" } }, { person: ROSA });
    expect(moved.questions).toBeUndefined();
    expect(moved.preview?.steps?.length).toBe(3);
  });

  test("a level other than the calculated one needs the nurse's reason", async () => {
    const h = department();
    const calculated = calculatedLevel(QUEUE[0].complaint, VITALS);
    const { said, preview } = await h.propose("triage", [QUEUE[0].id], { ...VITALS, level: String(calculated + 1) });
    expect(preview).toBeUndefined();
    expect(JSON.stringify(said)).toMatch(/override reason/i);
    const allowed = await h.make("triage", [QUEUE[0].id], { ...VITALS, level: String(calculated + 1), overrideReason: "Past medical history" });
    expect(allowed.status).toBe("confirmed");
    expect(await h.one("visits", QUEUE[0].id)).toMatchObject({ level: calculated + 1, calculated, overrideReason: "Past medical history" });
  });

  test("a reassessment with nothing new keeps the level and restarts the clock", async () => {
    const h = department();
    const late = WAITING.find((visit) => (reassessIn(visit) ?? 0) < 0)!;
    expect((await h.one("visits", late.id)).reassessDue).toBe(reassessIn(late));
    await h.make("reassess", [late.id]);
    const after = await h.one("visits", late.id);
    expect(after).toMatchObject({ level: late.level, reassessedAt: HOSPITAL_NOW });
    expect(after.reassessDue).toBeGreaterThan(0);
  });

  test("printing an armband is made at once", async () => {
    const h = department();
    const { preview } = await h.propose("print-armband", [QUEUE[0].id]);
    expect(preview?.status).toBe("confirmed");
  });

  test("an agent over MCP reads the same queue, and its triage waits for the nurse", async () => {
    const h = department();
    const { id } = await h.server.connect(ROSA, "Claude");
    const agent = (await h.server.state(ROSA)).agents.find((row) => row.id === id)!;
    const tools = appTools(h.server, "agent");
    const at = { person: ROSA, agent: { id: agent.id, name: agent.name } };
    const found = (await h.run(tools, "find_records", { kind: "visits", where: [{ field: "status", op: "is", value: "Waiting for triage" }], limit: 0 }, at)).json as unknown as Found;
    expect(found.count).toBe(QUEUE.length);
    const preview = (await h.run(tools, "preview_change", { action: "triage", records: [QUEUE[0].id], params: { ...VITALS } }, at)).json;
    expect(preview.change_id).toBeTruthy();
    expect((await h.one("visits", QUEUE[0].id)).level).toBeNull();
  });
});

describe("honest: what cannot be done is refused, and nothing changes", () => {
  const refused = async (action: string, records: string[], params: Row, why: RegExp) => {
    const h = department();
    const { said, preview } = await h.propose(action, records, params);
    expect(preview, `${action} was proposed`).toBeUndefined();
    expect(JSON.stringify(said)).toMatch(why);
  };
  test("someone already here is not checked in twice", () => refused("check-in", [], { patient: QUEUE[0].patient, complaint: "Fever", mode: "Walk-in" }, /already checked in/i));
  test("a visit already triaged is reassessed, not triaged again", () => refused("triage", [WAITING[0].id], { ...VITALS, level: "2" }, /already triaged|reassess/i));
  test("a patient not yet triaged is not moved", () => refused("move-patient", [QUEUE[0].id], { to: "Acute care" }, /not triaged/i));
  test("a move with no area said asks for one, and never takes the area they are in", async () => {
    const h = department();
    const { said, preview } = await h.propose("move-patient", [WAITING[0].id], {});
    expect(preview).toBeUndefined();
    expect(JSON.stringify(said)).toMatch(/asked|Area/);
  });
  test("a vital sign out of range is refused", () => refused("triage", [QUEUE[0].id], { ...VITALS, oxygen: 140, level: "2" }, /oxygen|100|at most/i));
  test("a health number that is not ten digits is refused", () => refused("register-patient", [], { name: "Test Person", born: "1990-01-01", sex: "Male", healthNumber: "12345" }, /ten digits/i));
  test("someone with no card has none to check", () => refused("check-card", ["H0083310"], {}, /no health card/i));
  test("a new card that does not add up is found out by the check", async () => {
    const h = department();
    await h.make("register-patient", [], { name: "Mistyped Card", born: "1990-01-01", sex: "Male", healthNumber: "9000123457" });
    const made = (await h.find("patients", { search: "Mistyped Card" })).records[0];
    await h.make("check-card", [String(made.id)]);
    expect((await h.one("patients", String(made.id))).cardStatus).toBe("invalid");
  });
});

describe("history: Activity opens on earlier shifts", () => {
  test("every sample line is a real action, older than an Undo lasts, and offers none", async () => {
    const server = createHospitalServer({ history: true, person: () => ROSA });
    const log = await server.log(ROSA);
    expect(log.length).toBeGreaterThan(20);
    const actions = new Set(hospitalApp.actions.map((action) => action.id));
    for (const line of log) {
      expect(actions.has(line.action), line.action).toBe(true);
      expect(line.undoable, line.title).toBe(false);
    }
  });
});

describe("the app and its pages agree", () => {
  test("every page on disk is a declared page, and every declared page is on disk", () => {
    const dir = resolve(__dirname, "../../app/demo/hospital");
    const walk = (at: string, path: string): string[] => [...(existsSync(resolve(at, "page.tsx")) ? [path] : []), ...readdirSync(at, { withFileTypes: true }).filter((entry) => entry.isDirectory()).flatMap((entry) => walk(resolve(at, entry.name), `${path}/${entry.name}`))];
    /* A record's own page is declared with its kind (`page` on the entity), not as a row of the app's pages. */
    expect(walk(dir, HOSPITAL_PATH).filter((path) => !path.includes("[")).sort()).toEqual(hospitalApp.pages.map((page) => page.path).sort());
  });

  test("every kind of record with a page of its own has that page on disk", () => {
    for (const kind of ["visits", "patients"]) expect(existsSync(resolve(__dirname, `../../app/demo/hospital/${kind}/[id]/page.tsx`)), kind).toBe(true);
  });

  test("every starter fits a chip", () => {
    for (const path of STARTER_PATHS) for (const starter of startersFor(path).starters) expect(starter.label.length, starter.label).toBeLessThanOrEqual(SUGGESTION_MAX_CHARS);
  });
});
