/**
 * Fernwork Studio's ledger: the second demo's fictional records (plans/studio-demo.md),
 * a small design and development studio that bills by the hour and by fixed fee.
 * Every name, place and figure here is invented. Generated the same way on every
 * call from a fixed seed, and read-only, like the Rift demo's order ledger; a
 * visit's changes are a log replayed over it (lib/demos/engine/records.ts).
 *
 * Dates are relative to the `today` it is given (YYYY-MM-DD, UTC), so invoices
 * fall due and go overdue as real ones do: the server passes its today to the
 * page, so both read the same ledger. Money is a decimal string in CAD, with
 * 13% HST on every line, totalled by rift-ds/format's `documentTotals`.
 *
 * Client-safe: no server or browser API.
 */

import { documentTotals, sumDecimal, subtractDecimal, compareDecimal } from "rift-ds/format";

export const STUDIO_CURRENCY = "CAD";
export const STUDIO_LOCALE = "en-CA";
/** The one sales tax, as a percent. */
export const STUDIO_TAX_RATE = "13";

export interface StudioClient {
  id: string;
  name: string;
  contact: string;
  email: string;
  city: string;
  /** Days from issue to due. */
  terms: 15 | 30 | 45;
}

export interface StudioService {
  id: string;
  name: string;
  /** "hour" or a fixed fee. */
  unit: "hour" | "fixed";
  rate: string;
}

export interface StudioProject {
  id: string;
  client: string;
  name: string;
  status: "active" | "complete";
}

export interface StudioLine {
  id: string;
  service: string;
  description: string;
  quantity: string;
  rate: string;
}

/** Where an invoice stands. `overdue` is never stored: it is worked out from the due date (invoiceStatus). */
export type StudioInvoiceState = "draft" | "sent" | "viewed" | "partly paid" | "paid" | "void";
export type StudioInvoiceStatus = StudioInvoiceState | "overdue";

export interface StudioInvoice {
  id: string;
  client: string;
  project: string;
  issued: string;
  due: string;
  state: StudioInvoiceState;
  lines: StudioLine[];
  total: string;
  paid: string;
  balance: string;
}

export interface StudioPayment {
  id: string;
  invoice: string;
  client: string;
  amount: string;
  paidOn: string;
  method: "transfer" | "card" | "cheque";
}

export interface StudioLedger {
  today: string;
  clients: StudioClient[];
  services: StudioService[];
  projects: StudioProject[];
  invoices: StudioInvoice[];
  payments: StudioPayment[];
}

export const STUDIO_SERVICES: StudioService[] = [
  { id: "design", name: "Design", unit: "hour", rate: "120" },
  { id: "development", name: "Development", unit: "hour", rate: "140" },
  { id: "research", name: "Research", unit: "hour", rate: "110" },
  { id: "workshop", name: "Workshop", unit: "fixed", rate: "850" },
  { id: "hosting", name: "Hosting", unit: "fixed", rate: "45" },
];

export const STUDIO_CLIENTS: StudioClient[] = [
  { id: "CL-01", name: "Harbour & Pine", contact: "Mira Okafor", email: "mira@harbourpine.example", city: "Port Lisle", terms: 30 },
  { id: "CL-02", name: "Lumen Bakery Co.", contact: "Theo Marchetti", email: "theo@lumenbakery.example", city: "Halden", terms: 15 },
  { id: "CL-03", name: "Northvale Rowing Club", contact: "Ines Albright", email: "ines@northvalerowing.example", city: "Northvale", terms: 30 },
  { id: "CL-04", name: "Tinder Lane Books", contact: "Ravi Sandhu", email: "ravi@tinderlane.example", city: "Halden", terms: 30 },
  { id: "CL-05", name: "Saltmarsh Coffee", contact: "June Haverford", email: "june@saltmarsh.example", city: "Kestrel Bay", terms: 15 },
  { id: "CL-06", name: "Bramble Learning", contact: "Omar Feld", email: "omar@bramblelearning.example", city: "Ashcombe", terms: 45 },
  { id: "CL-07", name: "Quillfern Press", contact: "Dana Whitlock", email: "dana@quillfern.example", city: "Port Lisle", terms: 30 },
  { id: "CL-08", name: "Riverstone Physio", contact: "Lea Novak", email: "lea@riverstonephysio.example", city: "Ashcombe", terms: 30 },
  { id: "CL-09", name: "Atlas Trailworks", contact: "Sam Kowalczyk", email: "sam@atlastrail.example", city: "Northvale", terms: 45 },
  { id: "CL-10", name: "Wren & Willow Florals", contact: "Priya Raman", email: "priya@wrenwillow.example", city: "Kestrel Bay", terms: 15 },
  { id: "CL-11", name: "Cobalt Harbour Clinic", contact: "Felix Durand", email: "felix@cobaltclinic.example", city: "Port Lisle", terms: 30 },
  { id: "CL-12", name: "Meadowlark Theatre", contact: "Hana Ito", email: "hana@meadowlark.example", city: "Halden", terms: 30 },
  { id: "CL-13", name: "Fieldnote Cartography", contact: "Bea Lindqvist", email: "bea@fieldnote.example", city: "Ashcombe", terms: 45 },
  { id: "CL-14", name: "Copperkettle Brewing", contact: "Marco Ruiz", email: "marco@copperkettle.example", city: "Kestrel Bay", terms: 15 },
];

const PROJECT_NAMES = [
  "Website refresh",
  "Booking flow",
  "Brand identity",
  "Member portal",
  "Online shop",
  "Course platform",
  "Campaign site",
  "Design system",
  "Mobile app",
  "Annual report",
];

/* ------------------------------------------------------------ dates */

const DAY_MS = 24 * 60 * 60 * 1000;
const toTime = (date: string) => Date.parse(`${date}T00:00:00Z`);
const fromTime = (time: number) => new Date(time).toISOString().slice(0, 10);
/** A YYYY-MM-DD date moved by a number of days. */
export const addDays = (date: string, days: number) => fromTime(toTime(date) + days * DAY_MS);
/** Whole days from `a` to `b`. */
export const daysBetween = (a: string, b: string) => Math.round((toTime(b) - toTime(a)) / DAY_MS);
/** Today in UTC, as the server reads it. */
export const utcToday = () => new Date().toISOString().slice(0, 10);

/* ------------------------------------------------------------ the seed */

/** A small seeded generator (mulberry32), so every call builds the same ledger. */
function random(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pad = (n: number, width = 4) => String(n).padStart(width, "0");

/** An invoice's status as a reader sees it: a sent, viewed or partly paid invoice past its due date is overdue. */
export function invoiceStatus(invoice: Pick<StudioInvoice, "state" | "due">, today: string): StudioInvoiceStatus {
  if ((invoice.state === "sent" || invoice.state === "viewed" || invoice.state === "partly paid") && invoice.due < today) return "overdue";
  return invoice.state;
}

/** Days past due, or 0 for an invoice not yet due or closed. */
export const daysOverdue = (invoice: Pick<StudioInvoice, "state" | "due">, today: string) =>
  invoiceStatus(invoice, today) === "overdue" ? daysBetween(invoice.due, today) : 0;

const cache = new Map<string, StudioLedger>();

/**
 * Fernwork Studio's records as of `today`. About 140 invoices over eighteen
 * months: the older ones mostly paid (a few late), some overdue and partly
 * paid, the recent ones sent or viewed, a handful of drafts and two voided.
 */
export function studioLedger(today: string): StudioLedger {
  const cached = cache.get(today);
  if (cached) return cached;
  const next = random(20261216);
  const pick = <T,>(list: readonly T[]) => list[Math.floor(next() * list.length)];

  const projects: StudioProject[] = [];
  STUDIO_CLIENTS.forEach((client, index) => {
    const count = 1 + Math.floor(next() * 2);
    for (let i = 0; i < count; i++) {
      projects.push({
        id: `PR-${pad(projects.length + 1, 2)}`,
        client: client.id,
        name: PROJECT_NAMES[(index + i * 3) % PROJECT_NAMES.length],
        status: i === 0 && index % 3 !== 0 ? "active" : "complete",
      });
    }
  });

  const invoices: StudioInvoice[] = [];
  const payments: StudioPayment[] = [];
  const COUNT = 140;
  for (let n = 0; n < COUNT; n++) {
    /* Spread over eighteen months, the newest last; ids follow the issue order. */
    const age = Math.round(((COUNT - 1 - n) / (COUNT - 1)) * 540 + next() * 4);
    const issued = addDays(today, -age);
    const project = pick(projects);
    const client = STUDIO_CLIENTS.find((row) => row.id === project.client)!;
    const due = addDays(issued, client.terms);

    const lines: StudioLine[] = [];
    const lineCount = 1 + Math.floor(next() * 3);
    for (let l = 0; l < lineCount; l++) {
      const service = l === 0 ? pick(STUDIO_SERVICES.slice(0, 3)) : pick(STUDIO_SERVICES);
      const quantity = service.unit === "hour" ? String(Math.round((4 + next() * 36) * 2) / 2) : service.id === "hosting" ? String(1 + Math.floor(next() * 3)) : "1";
      lines.push({
        id: `L${l + 1}`,
        service: service.id,
        description: service.unit === "hour" ? `${service.name}, ${project.name.toLowerCase()}` : service.id === "hosting" ? `Hosting, ${quantity === "1" ? "one month" : `${quantity} months`}` : `${service.name}, half day`,
        quantity,
        rate: service.rate,
      });
    }
    const total = documentTotals({ lines: lines.map((line) => ({ quantity: line.quantity, rate: line.rate, taxRate: STUDIO_TAX_RATE })), currency: STUDIO_CURRENCY }).total;

    /* Its state from its age: old ones settled, a few late or part paid, recent ones out. */
    const roll = next();
    let state: StudioInvoiceState;
    if (age <= 8 && roll < 0.5) state = "draft";
    else if (n === 37 || n === 101) state = "void";
    else if (age > 120) state = roll < 0.985 ? "paid" : "partly paid";
    else if (age > 75) state = roll < 0.8 ? "paid" : roll < 0.9 ? "partly paid" : "viewed";
    else if (age > 20) state = roll < 0.5 ? "paid" : roll < 0.65 ? "partly paid" : roll < 0.85 ? "viewed" : "sent";
    else state = roll < 0.15 ? "paid" : roll < 0.6 ? "viewed" : "sent";

    const id = `INV-${pad(n + 1)}`;
    let paid = "0.00";
    if (state === "paid" || state === "partly paid") {
      const amount = state === "paid" ? total : documentTotals({ lines: [{ quantity: "1", rate: total }], discount: { percent: String(40 + Math.floor(next() * 30)) }, currency: STUDIO_CURRENCY }).total;
      /* Paid between the issue date and a little past due, never after today. */
      const lateness = Math.round(next() * (client.terms + 20)) - 5;
      const paidOn = addDays(issued, Math.max(1, Math.min(lateness, daysBetween(issued, today))));
      payments.push({ id: `PAY-${pad(payments.length + 1)}`, invoice: id, client: client.id, amount, paidOn, method: pick(["transfer", "transfer", "card", "cheque"] as const) });
      paid = amount;
    }
    invoices.push({
      id,
      client: client.id,
      project: project.id,
      issued,
      due,
      state,
      lines,
      total,
      paid,
      balance: state === "void" ? "0.00" : subtractDecimal(total, paid),
    });
  }

  const ledger: StudioLedger = { today, clients: STUDIO_CLIENTS, services: STUDIO_SERVICES, projects, invoices, payments };
  cache.set(today, ledger);
  return ledger;
}

/* ------------------------------------------------------------ figures */

/** The money still owed on open invoices (sent, viewed, partly paid, overdue). */
export const outstanding = (ledger: StudioLedger) =>
  sumDecimal(ledger.invoices.filter((invoice) => ["sent", "viewed", "partly paid"].includes(invoice.state)).map((invoice) => invoice.balance));

/** The money owed on overdue invoices. */
export const overdueTotal = (ledger: StudioLedger) =>
  sumDecimal(ledger.invoices.filter((invoice) => invoiceStatus(invoice, ledger.today) === "overdue").map((invoice) => invoice.balance));

/** What arrived in the last `days` days. */
export const paidWithin = (ledger: StudioLedger, days: number) =>
  sumDecimal(ledger.payments.filter((payment) => daysBetween(payment.paidOn, ledger.today) < days).map((payment) => payment.amount));

/** The aging buckets, as an accountant reads them: what is owed, by how late. */
export const AGING_BUCKETS = ["Current", "1–30 days", "31–60 days", "61–90 days", "90+ days"] as const;

export function aging(ledger: StudioLedger): { bucket: (typeof AGING_BUCKETS)[number]; amount: string; count: number }[] {
  const totals = AGING_BUCKETS.map((bucket) => ({ bucket, amounts: [] as string[] }));
  for (const invoice of ledger.invoices) {
    if (!["sent", "viewed", "partly paid"].includes(invoice.state) || compareDecimal(invoice.balance, "0") <= 0) continue;
    const late = daysOverdue(invoice, ledger.today);
    const index = late === 0 ? 0 : late <= 30 ? 1 : late <= 60 ? 2 : late <= 90 ? 3 : 4;
    totals[index].amounts.push(invoice.balance);
  }
  return totals.map(({ bucket, amounts }) => ({ bucket, amount: sumDecimal(amounts), count: amounts.length }));
}
