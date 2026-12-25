import { describe, expect, it } from "vitest";
import { readerGaveName, saidMessages, termsWereSaid, wasSaid } from "./said-name";

const TITLE = "Net sales by region";
const says = (...turns: string[]) => turns.map((content, at) => ({ role: at % 2 ? "assistant" : "user", content }));

describe("whether the reader named a report", () => {
  it.each([
    ["only asked to save it", TITLE, says("save this")],
    ["its title said when it was built", TITLE, says("Build net sales by region for this year and save it")],
    ["built, then saved", TITLE, says("Build a report of net sales by region", "Here it is.", "save it")],
    ["a name the model made up", "Regional sales 2026", says("save this report as well")],
    ["another one was named earlier", TITLE, says("Save it as Board pack", "Saved.", "now save this one")],
  ])("is not given: %s", (_, name, messages) => expect(readerGaveName(name, TITLE, messages)).toBe(false));

  it.each([
    ["save as", "Board pack", says("Save it as Board pack")],
    ["its own title on purpose", TITLE, says("save it as net sales by region")],
    ["put right as it is read", "Board pack", says("save this, call it bord pack")],
    ["in quotes", "Dave's secret numbers", says('Save this: "Dave\'s secret numbers"')],
    ["with no word for naming", "Ventas del consejo", says("Guárdalo como Ventas del Consejo")],
    ["earlier", "Board pack", says("Build sales by region and call it Board pack", "Here it is.", "yes, save it")],
    ["the suggestion picked when asked", TITLE, says("save this", "What should it be called?", TITLE)],
    ["left to the assistant when asked", TITLE, says("save this", "What should I call it?", "you choose")],
    ["an answer that carries its question", TITLE, says("save this", "A quick question.", `What should it be called? ${TITLE}`)],
  ])("is given: %s", (_, name, messages) => expect(readerGaveName(name, TITLE, messages)).toBe(true));

  it("knows a contact somebody typed from one nobody did", () => {
    const said = says("new customer Bob's Burgers, ask for ada lin, Ada@Bobs.example, (212) 555-0123");
    for (const text of ["Bob's Burgers", "Ada Lin", "ada@bobs.example", "212 555 0123"]) expect(wasSaid(text, said)).toBe(true);
    for (const text of ["Bob Belcher", "bob@bobs.example", "212 555 0199"]) expect(wasSaid(text, said)).toBe(false);
  });

  it("reads only messages a page sends", () => {
    expect(saidMessages([{ role: "user", content: "hi" }, { role: "user" }, null, "x"])).toEqual([{ role: "user", content: "hi" }]);
    expect(saidMessages("nope")).toEqual([]);
  });
});

describe("payment terms, however the reader counts them", () => {
  it.each([
    ["Net 14", "2 weeks"],
    ["Net 14", "give them two weeks"],
    ["Net 60", "2 months to pay"],
    ["Net 75", "75 days"],
    ["Due on receipt", "due on receipt please"],
    ["Net 45", "they get forty five days"],
    ["Due on receipt", "she pays up front"],
  ])("%s was said by %j", (terms, words) => expect(termsWereSaid(terms, says(words))).toBe(true));

  it.each([
    ["Net 30", "whatever is normal"],
    ["Net 90", "long pay horizon"],
    ["Net 14", "3 weeks"],
    ["Due on receipt", "net 30"],
  ])("%s was not said by %j", (terms, words) => expect(termsWereSaid(terms, says(words))).toBe(false));
});
