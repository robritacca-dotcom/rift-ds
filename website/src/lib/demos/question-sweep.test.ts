/**
 * Every question an assistant can put on a card, in every demo, with no model
 * called: each action the apps declare is proposed with nothing said, then for
 * one record of its kind, and every answer its questions offer is held to what
 * the action itself takes. An offered answer the action would refuse (a day
 * next week for a date of birth) fails here, for whichever action and input
 * it turns up on, so a new action or a new kind of input is held from its
 * first row with nothing written here.
 */
import { describe, expect, test } from "vitest";
import { validateParams, type ParamKind } from "rift-ds/app";
import { appTools, createMemoryStore, type AppPerson, type AppServer } from "rift-ds/app/server";
import { createFamilyServer } from "./family/server";
import { createHospitalServer } from "./hospital/server";
import { createShopServer, shopPerson } from "./shop/server";

const SHOP_OWNER = shopPerson("sweep");
const VANESSA: AppPerson = { id: "vanessa", name: "Vanessa Bennett", team: "bennett" };
const ROSA: AppPerson = { id: "rosa", name: "Rosa Delgado", team: "harbourview" };

const DEMOS: [string, AppServer, AppPerson][] = [
  ["Shop", createShopServer({ store: createMemoryStore(), person: SHOP_OWNER }), SHOP_OWNER],
  ["Family", createFamilyServer({ history: false, person: () => VANESSA }), VANESSA],
  ["Hospital", createHospitalServer({ person: () => ROSA }), ROSA],
];

/* The kinds whose offered answers are values of the input itself: a record's are ids and a flag's are yes and no, each held where it is built. */
const HELD = new Set<ParamKind["kind"]>(["date", "time", "amount", "number", "minutes", "choice"]);

describe.each(DEMOS)("the questions %s can ask", (_name, server, person) => {
  const propose = appTools(server, "assistant").find((tool) => tool.name === "propose_change")!;
  const asked = async (action: string, records: string[]) => (await propose.run({ action, records, params: {} }, { person })).questions?.questions ?? [];

  test.each(server.app.actions.map((action) => [action.id, action] as const))("%s offers only answers it takes", async (id, action) => {
    const first = (await server.read(person, action.entity))[0];
    const questions = [...(await asked(id, [])), ...(first ? await asked(id, [first.id]) : [])];
    for (const question of questions) {
      const kind = action.params?.[question.id];
      if (!kind || !HELD.has(kind.kind)) continue;
      /* One field is one answer: nothing to pick with no options, and never one option alone. */
      if (!question.options.length) expect(question.other, `${id}: ${question.prompt} has nothing to answer with`).toBe(true);
      for (const option of question.options) {
        const value = kind.kind === "number" || kind.kind === "minutes" ? Number(option.value) : option.value;
        const checked = validateParams({ [question.id]: kind }, { [question.id]: value }, first?.values ?? {});
        expect(checked.ok ? null : checked.problems.join(" "), `${id}: "${question.prompt}" offers "${option.label}"`).toBeNull();
      }
    }
  });
});

describe("a date question", () => {
  test("for a day that cannot lie ahead offers no days, and is a field to write in", async () => {
    const [, server, person] = DEMOS[2];
    const propose = appTools(server, "assistant").find((tool) => tool.name === "propose_change")!;
    const { questions } = await propose.run({ action: "register-patient", records: [], params: { name: "Lia" } }, { person });
    const born = questions?.questions.find((question) => question.id === "born");
    expect(born).toMatchObject({ prompt: "Date of birth", options: [], other: true });
  });

  const hospital = () => {
    const [, server, person] = DEMOS[2];
    const propose = appTools(server, "assistant").find((tool) => tool.name === "propose_change")!;
    return { server, person, ask: async (args: Record<string, unknown>) => propose.run(args, { person }) };
  };

  test("is seeded by what the assistant worked out, shown picked and never set", async () => {
    const { ask } = hospital();
    /* "Lia, 6 years old": the year an age gives, for the desk to keep or correct. */
    const { questions, preview } = await ask({ action: "register-patient", records: [], params: { name: "Lia" }, suggested: { born: "2021-01-01" } });
    expect(preview).toBeUndefined();
    const born = questions?.questions.find((question) => question.id === "born");
    expect(born).toMatchObject({ options: [{ value: "2021-01-01", label: "Jan 1, 2021" }], other: true, defaultValue: "2021-01-01" });
  });

  test("is not seeded by a suggestion the action would refuse", async () => {
    const { ask } = hospital();
    const { questions } = await ask({ action: "register-patient", records: [], params: { name: "Lia" }, suggested: { born: "2031-01-01", sex: "Unknown" } });
    expect(questions?.questions.find((question) => question.id === "born")).toMatchObject({ options: [], other: true });
    expect(questions?.questions.find((question) => question.id === "sex")?.defaultValue).toBeUndefined();
  });
});

describe("a suggestion the person plainly stated", () => {
  test("is an answer given, never asked back: a record named, a word of their own message", async () => {
    const [, server, person] = DEMOS[2];
    const propose = appTools(server, "assistant").find((tool) => tool.name === "propose_change")!;
    const patient = (await server.read(person, "patients")).find((row) => !row.values.tonight)!;
    const { preview, questions } = await propose.run({ action: "check-in", records: [], params: { mode: "Walk-in" }, suggested: { patient: patient.id, complaint: "Headache" } }, { person, said: [`Check in ${String(patient.values.name)}, she has a headache, walked in`] });
    expect(questions).toBeUndefined();
    expect(preview?.status).toBe("confirmed");
  });
});

describe("a record named for a new record", () => {
  test("is the input the new one is about, by name or by id, and is never asked for", async () => {
    const [, server, person] = DEMOS[2];
    const propose = appTools(server, "assistant").find((tool) => tool.name === "propose_change")!;
    const [first, second] = (await server.read(person, "patients")).filter((row) => !row.values.tonight);
    for (const [patient, named] of [[first, String(first.values.name)], [second, second.id]] as const) {
      const { preview, questions } = await propose.run({ action: "check-in", records: [named], params: { complaint: "Headache", mode: "Walk-in" } }, { person });
      expect(questions).toBeUndefined();
      expect(preview?.status).toBe("confirmed");
      expect((await server.read(person, "visits")).some((row) => row.values.patient === patient.id && row.values.complaint === "Headache")).toBe(true);
    }
  });
});

describe("questions the person skipped", () => {
  test("are not put on a card again: what the change cannot do without is said once, in words", async () => {
    const [, server, person] = DEMOS[2];
    const propose = appTools(server, "assistant").find((tool) => tool.name === "propose_change")!;
    const first = await propose.run({ action: "triage", records: ["V-0155"], params: {} }, { person, said: ["Next for triage is Tomasz"] });
    expect(first.questions?.questions.length).toBeGreaterThan(1);
    const skipped = first.questions!.questions.map((question) => `${question.prompt} (no answer)`).join("\n");
    const again = await propose.run({ action: "triage", records: ["V-0155"], params: {} }, { person, said: ["Next for triage is Tomasz", skipped] });
    expect(again.questions).toBeUndefined();
    expect(again.preview).toBeUndefined();
    expect(JSON.parse(again.text).skipped).toContain("Heart rate");
  });
});

describe("what the assistant thought up", () => {
  const [, family, vanessa] = DEMOS[1];
  const propose = appTools(family, "assistant").find((tool) => tool.name === "propose_change")!;

  test("a name the person never gave is offered on its question, never set", async () => {
    const said = ["Make a report of what we spent eating out over the last 12 months"];
    const { preview, questions } = await propose.run({ action: "create-report", records: [], params: { name: "Eating out, last 12 months", shows: "spending", period: "last-12-months", category: "Eating out" } }, { person: vanessa, said });
    expect(preview).toBeUndefined();
    expect(questions?.questions.find((question) => question.id === "name")).toMatchObject({ options: [{ value: "Eating out, last 12 months" }], defaultValue: "Eating out, last 12 months", other: true });
  });

  test("the only record of its kind is never asked for", async () => {
    const { preview, questions } = await propose.run({ action: "update-home-value", records: [], params: { value: "810000.00" } }, { person: vanessa, said: ["Use $810,000 as the value of our house"] });
    expect(questions).toBeUndefined();
    expect(preview?.ids).toEqual(["home"]);
  });

  test("a record asked for shows the ones the person's words point at first", async () => {
    const { questions } = await propose.run({ action: "pay-bill", records: ["family"], params: {} }, { person: vanessa, said: ["Pay the Enbridge Gas bill form the Family Account"] });
    expect(questions?.questions.find((question) => question.id === "bill")?.options[0].label).toBe("Enbridge Gas");
  });
});

describe("a record named for a new record that finds its own place", () => {
  test("is what the new one is about, never a place that is full", async () => {
    const [, shop, owner] = DEMOS[0];
    const propose = appTools(shop, "assistant").find((tool) => tool.name === "propose_change")!;
    const { preview, text } = await propose.run({ action: "add-plan", records: ["work-boots"], params: { kind: "restock", date: "2026-11-20" } }, { person: owner, said: ["Plan a restock of work boots for November 20"] });
    expect(preview?.status, text).toBe("confirmed");
    expect(preview?.title).toMatch(/Restock Work boots/);
  });
});

describe("a record of another kind, named where the records go", () => {
  test("is the input it belongs to, and the record acted on is still found in the person's words", async () => {
    const [, family, vanessa] = DEMOS[1];
    const propose = appTools(family, "assistant").find((tool) => tool.name === "propose_change")!;
    const { preview, text } = await propose.run({ action: "pay-bill", records: ["Enbridge Gas"], params: {} }, { person: vanessa, said: ["Pay the Enbridge Gas bill form the Family Account"] });
    expect(preview?.status, text).toBe("open");
    expect(preview?.ids).toEqual(["family"]);
  });
});

describe("a date the person must state", () => {
  test("worked out and passed as if given, is offered on its question and never set", async () => {
    const [, server, person] = DEMOS[2];
    const propose = appTools(server, "assistant").find((tool) => tool.name === "propose_change")!;
    const worked = await propose.run({ action: "register-patient", records: [], params: { name: "Lia", born: "2021-01-01" } }, { person, said: ["check in a new patient, lia, 6 years old"] });
    expect(worked.questions?.questions.find((question) => question.id === "born")).toMatchObject({ defaultValue: "2021-01-01" });
    /* Said outright, it is an answer given. */
    const stated = await propose.run({ action: "register-patient", records: [], params: { name: "Lia Moreau", born: "2021-03-03", sex: "Female" } }, { person, said: ["Register Lia Moreau, female, born March 3 2021"] });
    expect(stated.questions?.questions.some((question) => question.id === "born")).toBe(false);
  });
});

describe("what the person said they have none of", () => {
  test("is left blank with what is part of it, and nothing is asked", async () => {
    const [, server, person] = DEMOS[2];
    const propose = appTools(server, "assistant").find((tool) => tool.name === "propose_change")!;
    const said = ["Register a new patient, Omar Haddad, male, born May 2 1990, he has no health card"];
    const { preview, questions, text } = await propose.run({ action: "register-patient", records: [], params: { name: "Omar Haddad", sex: "Male", born: "1990-05-02" } }, { person, said });
    expect(questions, text).toBeUndefined();
    expect(preview?.status).toBe("confirmed");
    /* Said of nothing, the rest of the form is still asked once. */
    const plain = await propose.run({ action: "register-patient", records: [], params: { name: "Nadia Haddad", sex: "Female", born: "1992-05-02" } }, { person, said: ["Register a new patient, Nadia Haddad, female, born May 2 1992"] });
    expect(plain.questions?.questions.map((question) => question.id)).toEqual(["healthNumber", "version"]);
  });
});

describe("a lone question", () => {
  test("names the change it is for", async () => {
    const [, server, person] = DEMOS[2];
    const propose = appTools(server, "assistant").find((tool) => tool.name === "propose_change")!;
    const { questions } = await propose.run({ action: "check-in", records: [], params: { patient: "H0259478", mode: "EMS" } }, { person, said: ["Kwame Mensah is back by ambulance, chest pain again"] });
    expect(questions?.questions.map((question) => question.id)).toEqual(["complaint"]);
    expect(questions?.intro).toMatch(/^(So far I have .*\. )?Check in a patient: one thing first\.$/);
  });
});

describe("several changes with an answer the list does not name", () => {
  test("say that it is new", async () => {
    /* A department of its own: the patient is checked in here for the first time. */
    const [server, person] = [createHospitalServer({ person: () => ROSA }), ROSA];
    const several = appTools(server, "assistant").find((tool) => tool.name === "propose_changes")!;
    const { text } = await several.run({ changes: [{ action: "check-in", params: { patient: "H0248105", complaint: "Burn", mode: "Walk-in" } }, { action: "check-card", records: ["H0090725"] }] }, { person });
    expect(JSON.parse(text).not_on_the_list, text).toEqual(["Complaint: Burn"]);
  });
});

describe("said as one, aimed at several", () => {
  test("asks which of those, and is made for several only when the person says so", async () => {
    const family = createFamilyServer({ history: false, person: () => VANESSA });
    const propose = appTools(family, "assistant").find((tool) => tool.name === "propose_change")!;
    const both = { action: "lock-card", records: ["mia-chequing", "mia-savings"], params: {} };
    const one = await propose.run(both, { person: VANESSA, said: ["Mia lost her card, lock it"] });
    expect(one.preview).toBeUndefined();
    expect(one.questions?.questions[0].options.map((option) => option.value)).toEqual(["mia-chequing", "mia-savings"]);
    const several = await propose.run(both, { person: VANESSA, said: ["Lock both of Mia's cards"] });
    expect(several.preview?.ids).toEqual(["mia-chequing", "mia-savings"]);
  });
});

describe("a record the person's words do not single out", () => {
  test("is asked for among the ones it could be, and taken once their words name it", async () => {
    const family = createFamilyServer({ history: false, person: () => VANESSA });
    const propose = appTools(family, "assistant").find((tool) => tool.name === "propose_change")!;
    const guessed = await propose.run({ action: "move-money", records: ["family"], params: { to: "mia-chequing", amount: "50.00" } }, { person: VANESSA, said: ["Move 50 dollars from the family account to Mia"] });
    expect(guessed.preview).toBeUndefined();
    const to = guessed.questions?.questions.find((question) => question.id === "to");
    expect(to?.options.map((option) => option.value)).toEqual(expect.arrayContaining(["mia-chequing", "mia-savings"]));
    const named = await propose.run({ action: "move-money", records: ["family"], params: { to: "mia-savings", amount: "50.00" } }, { person: VANESSA, said: ["Move some money to Mia", "50 dollars, from the family account, into her savings"] });
    expect(named.preview?.status, named.text).toBe("open");
    /* With nothing else said either, the one question set asks for the account among Mia's and for the amount, and nothing is said back as if it were given. */
    const vague = await propose.run({ action: "move-money", records: [], params: { to: "mia-chequing" } }, { person: VANESSA, said: ["Move some money to Mia"] });
    expect(vague.questions?.intro ?? "").not.toMatch(/Youth Account/);
    expect(vague.questions?.questions.find((question) => question.id === "to")?.options.map((option) => option.value)).toEqual(expect.arrayContaining(["mia-chequing", "mia-savings"]));
  });

  test("a record named by what it is, and not by its name, is the one meant", async () => {
    const family = createFamilyServer({ history: false, person: () => VANESSA });
    const propose = appTools(family, "assistant").find((tool) => tool.name === "propose_change")!;
    const { questions, preview, text } = await propose.run({ action: "schedule-transfer", records: [], params: { from: "family", to: "mia-chequing", amount: "5.00", cadence: "Weekly", start: "2026-12-18", name: "Friday fiver" } }, { person: VANESSA, said: ["Every Friday send Mia five bucks from the family account to her chequing, starting this Friday"] });
    expect(questions?.questions.some((question) => question.id === "to") ?? false, text).toBe(false);
    expect(preview?.status).toBe("confirmed");
  });

  test("several changes read the record each acts on from the person's words", async () => {
    const family = createFamilyServer({ history: false, person: () => VANESSA });
    const several = appTools(family, "assistant").find((tool) => tool.name === "propose_changes")!;
    const { preview, questions, text } = await several.run({ changes: [{ action: "send-money", params: { rail: "e-transfer", to: "priya-nair", amount: "45.00" } }, { action: "add-recipient", params: { name: "Sam Okafor", contact: "sam.okafor@example.com" } }] }, { person: VANESSA, said: ["Send Priya Nair $45 by e-transfer from the Family Account. Also: Save Sam Okafor as a recipient, sam.okafor@example.com"] });
    expect(questions, text).toBeUndefined();
    expect(preview?.status).toBe("open");
  });
});

describe("a record handed over another way", () => {
  test("under a name the action does not take, or as a search on a step that makes a new record, is still the record meant", async () => {
    const shop = createShopServer({ store: createMemoryStore(), person: SHOP_OWNER });
    const tools = appTools(shop, "assistant");
    const stray = await tools.find((tool) => tool.name === "propose_change")!.run({ action: "add-storefront", params: { storefront: "Etsy" } }, { person: SHOP_OWNER, said: ["Connect Etsy as a sotrefront"] });
    expect(stray.preview?.title, stray.text).toBe("Connect storefront: Etsy");
    const sought = await tools.find((tool) => tool.name === "propose_changes")!.run({ changes: [{ action: "add-plan", search: "Work boots", params: { kind: "restock", date: "2026-11-20" } }, { action: "edit-plan", records: ["plan-1"], params: { date: "2026-11-12" } }] }, { person: SHOP_OWNER, said: ["Plan a restock of work boots for November 20. Also: Move the task chair promotion to November 12"] });
    expect(sought.preview?.status, sought.text).toBe("confirmed");
    expect(sought.text).toMatch(/Restock Work boots/);
  });
});

describe("questions skipped on any card", () => {
  test("are not put up again", async () => {
    const family = createFamilyServer({ history: false, person: () => VANESSA });
    const propose = appTools(family, "assistant").find((tool) => tool.name === "propose_change")!;
    const first = await propose.run({ action: "buy-investment", records: ["family"], params: { amount: "500.00" } }, { person: VANESSA, said: ["Put $500 into an investment from the family account"] });
    const prompts = first.questions!.questions.map((question) => `${question.prompt} (no answer)`).join("\n");
    const again = await propose.run({ action: "buy-investment", records: ["family"], params: { amount: "500.00" } }, { person: VANESSA, said: ["Put $500 into an investment from the family account", prompts] });
    expect(again.questions).toBeUndefined();
    expect(JSON.parse(again.text).skipped).toEqual(["Investment"]);
  });
});

describe("a choice whose list is only a start", () => {
  test("takes what the list does not name as written, and gives it no level of its own", async () => {
    const [, server, person] = DEMOS[2];
    const propose = appTools(server, "assistant").find((tool) => tool.name === "propose_change")!;
    const patient = (await server.read(person, "patients")).find((row) => !row.values.tonight)!;
    const { preview, text } = await propose.run({ action: "check-in", records: [], params: { patient: patient.id, complaint: "Burn", mode: "Walk-in" } }, { person });
    expect(preview?.status).toBe("confirmed");
    expect(JSON.parse(text).not_on_the_list, text).toEqual(["Complaint: Burn"]);
    const visit = (await server.read(person, "visits")).find((row) => row.values.patient === patient.id && row.values.complaint === "Burn");
    expect(visit?.values).toMatchObject({ complaint: "Burn", level: null, status: "Waiting for triage" });
    /* A listed complaint said loosely is still the list's own, never a second one like it. */
    const loose = await propose.run({ action: "change-complaint", records: [visit!.id], params: { to: "headache" } }, { person });
    expect(JSON.parse(loose.text).not_on_the_list).toBeUndefined();
  });
});
