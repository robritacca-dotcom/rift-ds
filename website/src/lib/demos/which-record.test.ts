import { describe, expect, it } from "vitest";
import { listedRecords, type CatalogueKind } from "./rift-catalogue";
import { KIND_WORDS } from "./rift-record-actions";
import { MAX_QUESTION_OPTIONS, SUGGESTION_MAX_CHARS } from "rift-ds/chat";
import { LONGEST_ANSWER, MOST_ANSWERS, fitsAsWell } from "./which-record";

const said = (text: string, before?: string) => [...(before ? [{ role: "user", content: "hi" }, { role: "assistant", content: before }] : []), { role: "user", content: text }];
const all = (kind: CatalogueKind) => listedRecords(kind).map(({ id, values }) => ({ id, name: String(values.name), about: ["kind", "type", "category"].map((key) => values[key] ?? "").join(" ") }));
const fits = (kind: CatalogueKind, chosen: string | string[], words: string, before?: string) => fitsAsWell([chosen].flat(), all(kind), KIND_WORDS[kind].many, said(words, before)).map(({ id }) => id);

describe("a removal that fits several records", () => {
  it("is asked about, whichever one the model picked", () => {
    for (const words of ["take the restock off the calendar", "delete the restock", "remove one of the restocks"]) for (const picked of ["plan-3", "plan-6"]) expect(fits("plans", picked, words).sort()).toEqual(["plan-3", "plan-6"]);
    expect(fits("plans", "plan-2", "delete the follow up")).toEqual(["plan-2", "plan-4", "plan-7"]);
    expect(fits("customers", "wayne-industries-ltd", "delete wayne").length).toBeGreaterThan(1);
    expect(fits("customers", "wayne-industries-ltd", "remove wayne from our customers").length).toBeGreaterThan(1);
    expect(fits("accounts", "brex-card", "disconnect the credit card").sort()).toEqual(["american-express-gold", "brex-card"]);
    for (const picked of ["backup-licence", "design-licence"]) expect(fits("products", picked, "we dont sell one of the licences anymore, remove it").sort()).toEqual(["backup-licence", "design-licence"]);
    expect(fits("products", "filing-cabinet", "get rid of the cabinet").sort()).toEqual(["filing-cabinet", "safety-cabinet"]);
    expect(fits("storefronts", "tiktok-shop", "drop the social storefront").sort()).toEqual(["instagram", "tiktok-shop"]);
    expect(fits("storefronts", "tiktok-shop", "disconnect tiktok or instagram").sort()).toEqual(["instagram", "tiktok-shop"]);
  });
  it("is asked about when one was asked for and every match was picked", () => {
    expect(fits("plans", ["plan-3", "plan-6"], "take the restock off the calendar").sort()).toEqual(["plan-3", "plan-6"]);
  });
  it("is asked about when they named none", () => {
    expect(fits("plans", "plan-3", "delete a plan")).toHaveLength(8);
  });
});

describe("a removal that is clear", () => {
  it("goes ahead when their words fit one record better than the rest", () => {
    for (const words of ["delete the copy paper restock", "take the restock on Nov 12 off", "take the restock on the 12th off", "Restock, Nov 12"]) expect(fits("plans", "plan-6", words)).toEqual([]);
    expect(fits("customers", "wayne-industries-ltd", "delete wayne industries ltd")).toEqual([]);
    expect(fits("products", "work-boots", "Delete Work boots")).toEqual([]);
    expect(fits("accounts", "brex-card", "disconnect the brex card")).toEqual([]);
    expect(fits("storefronts", "ebay", "We're closing the eBay shop, delete it")).toEqual([]);
  });
  it("goes ahead when only one record fits, however it was put", () => {
    expect(fits("products", "task-chair", "we dont sell one of the chairs anymore, remove it")).toEqual([]);
  });
  it("goes ahead when they asked for several", () => {
    for (const words of ["delete both restocks", "delete the restocks", "take all my restocks off"]) expect(fits("plans", ["plan-3", "plan-6"], words)).toEqual([]);
    expect(fits("plans", ["plan-3", "plan-5"], "delete the work boots restock and the standing desk promotion")).toEqual([]);
  });
  it("leaves what the names can't show to the model", () => {
    for (const words of ["delete the earliest restock", "delete that restock", "take the first restock off", "delete the restock next week", "delete it"]) expect(fits("plans", "plan-3", words)).toEqual([]);
    expect(fits("plans", "plan-3", "take the restock off", "Your restock of Work boots is on Oct 30: Restock Work boots, Oct 30.")).toEqual([]);
  });
});

it("offers no more, and nothing longer, than a question card takes", () => {
  expect([MOST_ANSWERS, LONGEST_ANSWER]).toEqual([MAX_QUESTION_OPTIONS, SUGGESTION_MAX_CHARS]);
});
