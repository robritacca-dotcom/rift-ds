/**
 * The charts' figures agree with the ledger they are drawn from, and a chart is
 * put into words only for a reader who may read every feature it is worked out
 * from.
 */

import { describe, expect, it } from "vitest";
import { formatMoney, sumDecimal } from "rift-ds/format";
import { demoById } from "@/data/demos";
import { STUDIO_PLACES, STUDIO_PROSPECTS, daysOverdue, studioLedger, utcToday } from "@/data/studio-ledger";
import { STUDIO_READING_PARTS, billedByMonth, cashByMonth, clientPlaces, clientTotals, daysToPay, estimatePipeline, hoursByPerson, hoursByWeek, openByStatus, overdueInvoices, owedByClient, owedSplit, quotedByMonth, readyToBill, studioPartReading } from "./figures";
import { STUDIO_TABLES, currentPeriod } from "./tables";

const ledger = studioLedger(utcToday());
const studio = demoById("studio")!;
const total = (values: readonly (string | number)[]) => Number(sumDecimal(values.map(String)));

describe("the figures", () => {
  it("say the same total owed on Home, Clients and Invoices", () => {
    const split = owedSplit(ledger);
    const owed = Number(split.total);
    expect(owed).toBeGreaterThan(0);
    expect(total([split.overdue, split.notDue])).toBeCloseTo(owed, 2);
    expect(total(owedByClient(ledger).map((row) => row.owed))).toBeCloseTo(owed, 2);
    expect(total(openByStatus(ledger).map((row) => row.amount))).toBeCloseTo(owed, 2);
  });

  it("say the same totals on Clients as its table adds up to", () => {
    const rows = STUDIO_TABLES.clients.rows(ledger);
    const sum = (key: string) => total(rows.map((row) => Number(row.values[key])));
    const totals = clientTotals(ledger);
    expect(totals.clients).toBe(rows.length);
    for (const key of ["billed", "outstanding", "overdue"] as const) expect(sum(key), key).toBeCloseTo(Number(totals[key]), 2);
  });

  it("put every client on the map, and any that may be added, with the money its table says", () => {
    const places = clientPlaces(ledger);
    expect(places.map((client) => client.id)).toEqual(ledger.clients.map((client) => client.id));
    for (const { city } of STUDIO_PROSPECTS) expect(STUDIO_PLACES[city], city).toBeDefined();
    const totals = clientTotals(ledger);
    expect(total(places.map((client) => client.billed))).toBeCloseTo(Number(totals.billed), 2);
    expect(total(places.map((client) => client.overdue))).toBeCloseTo(Number(totals.overdue), 2);
  });

  it("say the same total ready to bill as its projects add up to", () => {
    const { total: ready, projects } = readyToBill(ledger);
    expect(Number(ready)).toBeGreaterThan(0);
    expect(total(projects.map((project) => project.value))).toBeCloseTo(Number(ready), 2);
  });

  it("cover twelve months, with the same money received on both charts", () => {
    const cash = cashByMonth(ledger);
    const billed = billedByMonth(ledger);
    expect(cash).toHaveLength(12);
    expect(billed).toHaveLength(12);
    expect(cash.map((row) => row.received)).toEqual(billed.map((row) => row.received));
  });

  it("list the estimates waiting as what is out, and win some of those decided", () => {
    const { accepted, decided, winRate, waiting, out } = estimatePipeline(ledger);
    expect(accepted).toBeLessThanOrEqual(decided);
    expect(winRate).toBeLessThanOrEqual(100);
    expect(total(waiting.map((row) => row.total))).toBeCloseTo(Number(out.value), 2);
    expect(total(quotedByMonth(ledger).map((row) => row.waiting))).toBeCloseTo(Number(out.value), 2);
  });

  it("give a pay period the same hours by person as its two weeks by billed and not", () => {
    const weeks = hoursByWeek(ledger);
    expect(weeks).toHaveLength(12);
    const period = total(hoursByPerson(ledger, currentPeriod(ledger.today)).map((row) => row.hours));
    /* Each figure is rounded to a tenth of an hour on its own. */
    expect(Math.abs(period - total(weeks.slice(-2).flatMap((week) => [week.billed, week.unbilled])))).toBeLessThan(0.5);
  });

  it("count each paid invoice once by how long it took", () => {
    const { buckets, average } = daysToPay(ledger);
    expect(buckets.reduce((sum, bucket) => sum + bucket.invoices, 0)).toBeGreaterThan(0);
    expect(average).toBeGreaterThan(0);
  });

  it("list overdue invoices only, the longest late first", () => {
    const rows = overdueInvoices(ledger);
    expect(rows.length).toBeGreaterThan(0);
    const late = rows.map((row) => daysOverdue(row, ledger.today));
    expect(late).toEqual(late.toSorted((a, b) => b - a));
    expect(late.every((days) => days > 0)).toBe(true);
  });
});

describe("the readings", () => {
  const parts = studio.parts.map((part) => part.id);

  it("belong to parts the registry lists, on features it has", () => {
    for (const [id, features] of Object.entries(STUDIO_READING_PARTS)) {
      expect(parts, id).toContain(id);
      for (const feature of features) expect(studio.features.map((row) => row.id), id).toContain(feature);
    }
  });

  it("exist for every chart and band a page shows", () => {
    const shown = studio.pages.flatMap((page) => page.shows ?? []).filter((id) => /-(chart|kpis|list|rate)$/.test(id));
    expect(shown.length).toBeGreaterThan(0);
    for (const id of shown) expect(STUDIO_READING_PARTS[id], id).toBeDefined();
  });

  it("say something for a reader of everything, and nothing when any one of their features is refused", () => {
    for (const [id, features] of Object.entries(STUDIO_READING_PARTS)) {
      expect(studioPartReading(id, ledger, () => true), id).toBeTruthy();
      for (const refused of features) expect(studioPartReading(id, ledger, (feature) => feature !== refused), `${id} without ${refused}`).toBeUndefined();
    }
  });

  it("quote the ledger's own figure", () => {
    expect(studioPartReading("studio-kpis", ledger, () => true)).toContain(formatMoney(owedSplit(ledger).total, { currency: "CAD", locale: "en-CA" }));
  });
});
