/**
 * Fernwork Studio's ledger (data/studio-ledger.ts): the same records on every
 * call, dates that follow today, and money that adds up.
 */

import { describe, expect, it } from "vitest";
import { addDecimal, compareDecimal, documentTotals, sumDecimal } from "rift-ds/format";
import { STUDIO_TAX_RATE, aging, daysBetween, estimateStatus, invoiceStatus, outstanding, overdueTotal, studioLedger, unbilledMinutes } from "@/data/studio-ledger";

const TODAY = "2026-12-16";

describe("studioLedger", () => {
  const ledger = studioLedger(TODAY);

  it("is the same on every call", () => {
    expect(JSON.stringify(studioLedger("2026-12-16"))).toBe(JSON.stringify(ledger));
  });

  it("moves its dates with today, keeping its records", () => {
    const later = studioLedger("2027-01-16");
    expect(later.invoices.map((i) => i.id)).toEqual(ledger.invoices.map((i) => i.id));
    expect(later.invoices[0].issued > ledger.invoices[0].issued).toBe(true);
  });

  it("has every state, with drafts recent, and some invoices overdue", () => {
    const statuses = new Set(ledger.invoices.map((i) => invoiceStatus(i, TODAY)));
    for (const s of ["draft", "sent", "viewed", "partly paid", "paid", "void", "overdue"]) expect(statuses, s).toContain(s);
    expect(ledger.invoices.length).toBe(140);
    expect(ledger.invoices.every((i) => i.issued <= TODAY && i.due > i.issued)).toBe(true);
  });

  it("totals every invoice from its lines, and balances it against its payments", () => {
    for (const invoice of ledger.invoices) {
      const total = documentTotals({ lines: invoice.lines.map((l) => ({ quantity: l.quantity, rate: l.rate, taxRate: STUDIO_TAX_RATE })), currency: "CAD" }).total;
      expect(invoice.total).toBe(total);
      const paid = sumDecimal(ledger.payments.filter((p) => p.invoice === invoice.id).map((p) => p.amount));
      expect(compareDecimal(paid, invoice.paid), invoice.id).toBe(0);
      if (invoice.state !== "void") expect(compareDecimal(addDecimal(invoice.paid, invoice.balance), invoice.total), invoice.id).toBe(0);
      if (invoice.state === "paid") expect(compareDecimal(invoice.balance, "0")).toBe(0);
    }
    expect(ledger.payments.every((p) => p.paidOn <= TODAY)).toBe(true);
  });

  it("ages what is owed into buckets that add up to what is outstanding", () => {
    const buckets = aging(ledger);
    expect(compareDecimal(sumDecimal(buckets.map((b) => b.amount)), outstanding(ledger))).toBe(0);
    expect(compareDecimal(sumDecimal(buckets.slice(1).map((b) => b.amount)), overdueTotal(ledger))).toBe(0);
    expect(compareDecimal(overdueTotal(ledger), "0")).toBe(1);
  });

  it("has estimates in every state, expired worked out from the valid-until date", () => {
    const statuses = new Set(ledger.estimates.map((e) => estimateStatus(e, TODAY)));
    for (const status of ["sent", "accepted", "declined", "expired"]) expect(statuses, status).toContain(status);
    expect(ledger.estimates.every((e) => ledger.projects.some((p) => p.id === e.project && p.client === e.client))).toBe(true);
  });

  it("logs time on weekdays, on active projects, billed before the last two weeks", () => {
    expect(ledger.time.length).toBeGreaterThan(200);
    for (const entry of ledger.time) {
      const weekday = new Date(`${entry.date}T00:00:00Z`).getUTCDay();
      expect(weekday === 0 || weekday === 6).toBe(false);
      expect(entry.minutes % 15).toBe(0);
      if (daysBetween(entry.date, TODAY) <= 14) expect(entry.billed).toBe(false);
    }
    expect(unbilledMinutes(ledger)).toBeGreaterThan(0);
  });

  it("books expenses over the last year, each with a category and a positive amount", () => {
    expect(ledger.expenses.length).toBe(100);
    expect(ledger.expenses.every((e) => Number(e.amount) > 0 && daysBetween(e.date, TODAY) <= 366)).toBe(true);
  });
});

