import { describe, expect, it } from "vitest";
import { asksForOne, asksToAdd, changesAnyOne, confidenceIn, leftOpen, questionsLeft, readNewRecord, saysNothing, withoutBlanks } from "./new-record";
import { RECORD_ACTIONS, type RecordActionId } from "./rift-record-actions";
import type { ParamSpec } from "./engine/params";
import { wasSaid } from "./said-name";

const says = (...turns: string[]) => turns.map((content, at) => ({ role: at % 2 ? "assistant" : "user", content }));
/* What the server makes of a request: what is taken, and what is still asked, by param. */
function add(action: RecordActionId, sent: Record<string, unknown>, ...turns: string[]) {
  const messages = says(...turns);
  const spec = RECORD_ACTIONS[action].params as ParamSpec;
  const read = readNewRecord(spec, sent, messages, (name, value) => spec[name].kind !== "text" || wasSaid(value, messages));
  if ("problem" in read) throw new Error(read.problem);
  return { given: read.given, asks: questionsLeft(RECORD_ACTIONS[action].asks, spec, read, messages).map(({ param }) => param), left: read.left.map(({ label }) => label) };
}

describe("no answer is a blank", () => {
  it.each(["dont know", "don't know", "Don’t know", "I don't know", "i dont have one", "idk", "not sure", "Not sure yet.", "n/a", "N/A", "none", "no idea", "no idea, sorry", "skip", "-", "?", "(no answer)", "leave it blank", "unknown"])("%s", (text) => expect(saysNothing(text)).toBe(true));
  it.each(["None Such Records", "Skip Miller", "Blank Space", "Dont Know Cafe", "No Idea Studios", "Notsure Ltd", "Nadia", "Na", "bob", "Net 15", "0"])("%s is a value", (text) => expect(saysNothing(text)).toBe(false));

  it("leaves an option worded that way alone, and a name the reader gave outright", () => {
    const spec = { ...RECORD_ACTIONS["add-report"].params, name: { kind: "text", label: "Name", description: "Its name." } } as ParamSpec;
    expect(withoutBlanks(spec, { compare: "none", name: "dont know" })).toEqual({ params: { compare: "none" }, blank: ["name"] });
    expect(withoutBlanks(spec, { name: "Skip" }, says("add a customer called Skip")).blank).toEqual([]);
  });
});

describe("a new customer", () => {
  const HAND_TYPED = "create a new customer bob smith, email is bobsmith@mail.example 222 222 1111 hes a great csutomer long pay horizon";
  const CLEAR = { name: "bob smith", email: "bobsmith@mail.example", phone: "222 222 1111" };

  it("asks everything of a bare request, and the rest of a bare name", () => {
    expect(add("add-customer", {}, "add a customer").asks).toEqual(["name", "contact", "email", "phone", "terms"]);
    expect(add("add-customer", { name: "Bob's Burgers" }, "Add a customer called Bob's Burgers").asks).toEqual(["contact", "email", "phone", "terms"]);
  });

  it("keeps the little they gave and asks the rest", () =>
    expect(add("add-customer", { name: "Bob", terms: "Net 45" }, "add Bob, forty five days to pay")).toMatchObject({ given: { terms: "Net 45" }, asks: ["contact", "email", "phone"] }));

  it("asks nothing once most of it is given", () => {
    expect(add("add-customer", CLEAR, "add bob smith, bobsmith@mail.example 222 222 1111")).toEqual({ given: CLEAR, asks: [], left: [] });
    expect(add("add-customer", { name: "Bob", contact: "Bo", terms: "Net 45" }, "add Bob, ask for Bo, forty five days to pay").asks).toEqual([]);
  });

  /* Whatever the model makes of the hint: the reader's words, a figure of its own, or nothing. */
  it.each([{ terms: "long pay horizon" }, { terms: "Net 90" }, { terms: "Net 60" }, {}])("keeps what is clear and asks only about the hint, sent %j", (terms) =>
    expect(add("add-customer", { ...CLEAR, ...terms }, HAND_TYPED)).toEqual({ given: CLEAR, asks: ["terms"], left: [] }),
  );

  /* On 2026-12-25 "give him 90 days" got the same question back three times in ten. */
  it.each([{ terms: "Net 60" }, { terms: "long pay horizon" }, { terms: "Net 90" }, {}])("takes terms typed in answer to their question, sent %j", (terms) => {
    const asked = "One thing to check. Payment terms: how long they have to pay?";
    for (const [typed, net] of [["give him 90 days", "Net 90"], ["90", "Net 90"], ["two months", "Net 60"], ["net 45 pls", "Net 45"]])
      expect(add("add-customer", { ...CLEAR, ...terms }, HAND_TYPED, asked, typed), typed).toEqual({ given: { ...CLEAR, terms: net }, asks: [], left: [] });
    /* Two lengths, or a length about something else, settles nothing. */
    expect(add("add-customer", { ...CLEAR, terms: "long" }, HAND_TYPED, asked, "60 or 90 days").given).toEqual(CLEAR);
    expect(add("add-customer", CLEAR, "add bob smith, bobsmith@mail.example 222 222 1111, he starts in 90 days").given).toEqual(CLEAR);
  });

  it("suggests no usual terms to someone who described others", () => {
    const messages = says(HAND_TYPED);
    const read = readNewRecord(RECORD_ACTIONS["add-customer"].params as ParamSpec, CLEAR, messages, () => true);
    if ("problem" in read) throw new Error(read.problem);
    expect(questionsLeft(RECORD_ACTIONS["add-customer"].asks, RECORD_ACTIONS["add-customer"].params as ParamSpec, read, messages)[0].usual).toBeUndefined();
  });

  it("asks again about nothing that was answered, skipped or unknown", () => {
    const answers = "Customer name? bob\nContact? dont know\nEmail? dont know\nPhone? dont know\nPayment terms: how long they have to pay? Net 15";
    const asked = ["add a customer", "A few details first.", answers] as const;
    for (const sent of [{ contact: "dont know", email: "dont know", phone: "dont know" }, { email: "bob@bob.example" }, {}])
      expect(add("add-customer", { name: "bob", terms: "Net 15", ...sent }, ...asked)).toMatchObject({ given: { name: "bob", terms: "Net 15" }, asks: [] });
    expect(add("add-customer", { ...CLEAR, terms: "long pay horizon" }, HAND_TYPED, "One thing.", "Payment terms: how long they have to pay? dont know").asks).toEqual([]);
  });

  it("asks for the name again when that is what they don't know, since nothing can be added without it", () =>
    expect(add("add-customer", { name: "dont know" }, "add a customer", "A few details first.", "Customer name? dont know\nContact? Ada").asks).toEqual(["name"]));

  it("asks about an answer that can't be used, and only that", () =>
    expect(add("add-customer", { name: "bob", email: "bob at home" }, "add a customer", "A few details first.", "Customer name? bob\nEmail? bob at home\nPhone? (no answer)").asks).toEqual(["email"]));

  it("doesn't ask for what they said they don't have, or take a name for a wish to skip", () => {
    expect(add("add-customer", { name: "Bob" }, "add Bob, dont know his email").asks).toEqual(["contact", "phone", "terms"]);
    expect(add("add-customer", { name: "Skip Miller" }, "add customer Skip Miller").asks).toHaveLength(4);
  });

  it("drops what nobody said and what has no place, and never the rest with it", () =>
    expect(add("add-customer", { ...CLEAR, contact: "Rob Smith", note: "great customer" }, "add bob smith bobsmith@mail.example 222 222 1111")).toEqual({ given: CLEAR, asks: [], left: ["Contact", "note"] }));
});

describe("a new product", () => {
  it("runs the same scale", () => {
    expect(add("add-product", {}, "new product").asks).toHaveLength(6);
    expect(add("add-product", { name: "mug" }, "add a product called mug").asks).toHaveLength(5);
    expect(add("add-product", { name: "mug", price: "18", cost: "6" }, "add mug at 18 bucks, costs us 6").asks).toEqual([]);
    expect(add("add-product", { name: "mug", cost: "4", category: "Camping", price: "cheap" }, "add mug, Camping, costs us 4, price somewhere cheap").asks).toEqual(["price"]);
    expect(add("add-product", { name: "mug", category: "no idea", cost: "dont know" }, "add a product", "A few details first.", "Product name? mug\nCategory? no idea\nCost? dont know")).toMatchObject({ given: { name: "mug" }, asks: [] });
  });
});

describe("a service being connected", () => {
  const { asks, params } = RECORD_ACTIONS["add-account"];
  const spec = params as ParamSpec;
  const asked = (sent: Record<string, unknown>, words: string) => {
    const read = readNewRecord(spec, sent, says(words), () => true);
    if ("problem" in read) throw new Error(read.problem);
    return questionsLeft(asks, spec, read, says(words), { named: true });
  };
  it("needs only its name, and asks what they were vague about by the form's own label", () => {
    expect(asked({}, "connect paypal")).toEqual([]);
    expect(asked({ spendLimit: "500" }, "connect wise with a low budget of $500")).toEqual([]);
    for (const sent of [{}, { spendLimit: "low" }]) expect(asked(sent, "connect wise business and keep the monthly budget low")).toMatchObject([{ ask: "Monthly budget?", options: [], other: true, optional: true }]);
  });
  it("asks which account when they are undecided", () => {
    const { asks: own, params: takes } = RECORD_ACTIONS["add-storefront"];
    const read = readNewRecord(takes as ParamSpec, {}, says("add etsy, not sure which account it should pay into"), () => true);
    if ("problem" in read) throw new Error(read.problem);
    expect(questionsLeft(own, takes as ParamSpec, read, says("add etsy, not sure which account it should pay into"), { named: true }).map(({ param }) => param)).toEqual(["into"]);
  });
});

/* The three levels come from an action's own questions, so every action has them with nothing written for it. */
describe.each(Object.entries(RECORD_ACTIONS).filter(([, { asks }]) => asks.some(({ param }) => param)))("how sure a request to %s is", (_, { asks }) => {
  const params = asks.flatMap(({ param }) => param ?? []);
  const all = Object.fromEntries(params.map((name) => [name, "x"]));
  it("is high with everything given, less so with something vague, and lower still with nothing", () => {
    expect(confidenceIn(asks, { given: all, unclear: [] })).toBe("high");
    expect(confidenceIn(asks, { given: all, unclear: [{ name: params[0] }] })).toBe("medium");
    if (asks.some(({ param, optional }) => param && !optional)) expect(confidenceIn(asks, { given: {}, unclear: [] })).toBe("low");
  });
});

describe("what a request leaves open", () => {
  it("knows one order from several", () => {
    for (const words of ["mark wayne industries ltds order fulfilled", "cancel their order"]) expect(asksForOne(says(words), "order")).toBe(true);
    for (const words of ["cancel their orders", "refund every order from Wayne", "cancel both", "cancel order ORD-1 and ORD-2"]) expect(asksForOne(says(words), "order")).toBe(false);
  });
  it("knows a change to any one of a kind from a change to one that was named", () => {
    expect(["edit an account", "change a budget", "move a plan", "rename a saved report", "i need to update a customer"].map((words) => changesAnyOne(says(words)))).toEqual(["account", "account", "plan", "report", "customer"]);
    for (const words of ["edit the brex card", "move the standing desk promotion", "change the budget on brex"]) expect(changesAnyOne(says(words))).toBeNull();
  });
  it("knows a request to add one", () => {
    for (const words of ["add a product", "new product pls", "create a new product"]) expect(asksToAdd(says(words), "product")).toBe(true);
    for (const words of ["who is our newest customer", "what is a new product worth?"]) expect(asksToAdd(says(words), "product")).toBe(false);
  });
});

describe("half an email address, and a question left", () => {
  const read = (words: string) => {
    const { asks, takes } = { asks: RECORD_ACTIONS["add-customer"].asks, takes: RECORD_ACTIONS["add-customer"].params as ParamSpec };
    const made = readNewRecord(takes, { name: "Dave Lopez", phone: "555 010 2233" }, says(words), () => true);
    if ("problem" in made) throw new Error(made.problem);
    return { unclear: made.unclear.map(({ name }) => name), asks };
  };
  it("asks about an address said and not written, even when the model left it out", () => {
    for (const words of ["new customer dave lopez, dave at mail, 555 010 2233, net 30", "dave lopez, dave@, 555 010 2233", "dave lopez dave at lopez dot example 555 010 2233"]) expect(read(words).unclear).toEqual(["email"]);
    expect(read("new customer Dave Lopez at Acme, 555 010 2233").unclear).toEqual([]);
  });
  it("never puts back a question they left, and may put back one they answered badly", () => {
    const answered = says("What should it look at? Orders\nWhat should it be called? (no answer)\nWhich region? dont know");
    expect(["What should it be called?", "which region?", "What should it look at?"].map((asked) => leftOpen(answered, asked))).toEqual([true, true, false]);
  });
});
