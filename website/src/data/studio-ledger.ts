/**
 * Fernwork Studio's ledger: the second demo's fictional records (plans/studio-demo.md),
 * a small design and development studio that bills by the hour and by fixed fee.
 * Every business, person and figure here is invented; the cities are real
 * ones around the world, so Home can put each client on the map. Generated the same way on every
 * call from a fixed seed, and read-only, like the Rift demo's order ledger; a
 * visit's changes are a log replayed over it (lib/demos/engine/records.ts).
 *
 * Dates are relative to the `today` it is given (YYYY-MM-DD, UTC), so invoices
 * fall due and go overdue as real ones do: the server passes its today to the
 * page, so both read the same ledger. Money is a decimal string in CAD, with
 * 13% tax on every line, totalled by rift-ds/format's `documentTotals`.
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

/**
 * The stages a project moves through, in order, each with the status colour it
 * wears: the board's columns, the table's statuses and what move-project picks
 * from. Every stage but the last is work under way.
 */
export const PROJECT_STAGES = [
  { value: "planned", label: "Planned", status: "neutral" },
  { value: "planning", label: "Planning", status: "info" },
  { value: "designing", label: "Designing", status: "info" },
  { value: "building", label: "Building", status: "info" },
  { value: "in progress", label: "In progress", status: "info" },
  { value: "in review", label: "In review", status: "warning" },
  { value: "complete", label: "Complete", status: "positive" },
] as const;
export type StudioStage = (typeof PROJECT_STAGES)[number]["value"];

export interface StudioProject {
  id: string;
  client: string;
  name: string;
  status: StudioStage;
}

/** Whether a project is under way: at any stage but complete. */
export const isActiveProject = (project: Pick<StudioProject, "status">) => project.status !== "complete";
export const stageOf = (value: unknown) => PROJECT_STAGES.find((stage) => stage.value === value) ?? PROJECT_STAGES[0];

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
  /** The covering note it was sent with, by its template id (lib/demos/studio/actions.ts), once a visit has sent it. */
  note?: string;
  /** The latest reminder: the day it went and its tone's template id, once a visit has sent one. */
  remindedOn?: string;
  reminder?: string;
  /** Why it was voided, by its reason's id, once a visit has voided it. */
  voidReason?: string;
  /** The estimate it was drafted from, for an invoice a visit made by accepting one. */
  estimate?: string;
}

export interface StudioPayment {
  id: string;
  invoice: string;
  client: string;
  amount: string;
  paidOn: string;
  method: "transfer" | "card" | "cheque";
}

/** Where an estimate stands. `expired` is never stored: a sent estimate past its valid-until date has expired (estimateStatus). */
export type StudioEstimateState = "draft" | "sent" | "accepted" | "declined";
export type StudioEstimateStatus = StudioEstimateState | "expired";

export interface StudioEstimate {
  id: string;
  client: string;
  project: string;
  issued: string;
  validUntil: string;
  state: StudioEstimateState;
  lines: StudioLine[];
  total: string;
  /** The day its client accepted it, once a visit has marked it accepted. */
  acceptedOn?: string;
}

/** The studio's three people, who log the time. */
export const STUDIO_PEOPLE = ["Ana Ferreira", "Kofi Mensah", "Sasha Lindgren"] as const;

export interface StudioTimeEntry {
  id: string;
  person: (typeof STUDIO_PEOPLE)[number];
  project: string;
  client: string;
  service: string;
  date: string;
  /** When the shift started, on the 24-hour clock (HH:MM). */
  start: string;
  /** How long it ran: its end is its start plus these. */
  minutes: number;
  billed: boolean;
}

/** HH:MM on the 24-hour clock as minutes after midnight. */
export const minutesOfDay = (clock: string) => {
  const [hours, minutes] = clock.split(":").map(Number);
  return hours * 60 + minutes;
};
/** Minutes after midnight as HH:MM on the 24-hour clock. */
export const clockOf = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
/** When a shift ended, as HH:MM. */
export const endOf = (entry: Pick<StudioTimeEntry, "start" | "minutes">) => clockOf(minutesOfDay(entry.start) + entry.minutes);

export const EXPENSE_CATEGORIES = ["Software", "Hardware", "Travel", "Meals", "Office", "Contractors"] as const;

export interface StudioExpense {
  id: string;
  date: string;
  vendor: string;
  category: (typeof EXPENSE_CATEGORIES)[number];
  /** The project it was spent on, when it was spent on one. */
  project: string | null;
  amount: string;
  /** Whether a receipt is on file. */
  receipt: boolean;
}

export interface StudioLedger {
  today: string;
  clients: StudioClient[];
  services: StudioService[];
  projects: StudioProject[];
  invoices: StudioInvoice[];
  payments: StudioPayment[];
  estimates: StudioEstimate[];
  time: StudioTimeEntry[];
  expenses: StudioExpense[];
}

/* The vendors an expense is paid to, by category: generic, invented names. Exported as the closed list an added expense picks from. */
export const VENDORS: Record<(typeof EXPENSE_CATEGORIES)[number], { names: string[]; range: [number, number] }> = {
  Software: { names: ["Design tools licence", "Code hosting", "Font licence", "Stock photo plan", "Prototyping tool"], range: [12, 220] },
  Hardware: { names: ["Monitor", "Laptop", "Drawing tablet", "Keyboard and mouse", "External drive"], range: [80, 2400] },
  Travel: { names: ["Rail fare", "Taxi", "Parking", "Mileage"], range: [9, 180] },
  Meals: { names: ["Client lunch", "Workshop catering", "Team dinner"], range: [24, 320] },
  Office: { names: ["Co-working desk", "Printing", "Postage", "Stationery"], range: [6, 640] },
  Contractors: { names: ["Copywriting", "Illustration", "Accessibility review", "Photography"], range: [300, 3200] },
};

export const STUDIO_SERVICES: StudioService[] = [
  { id: "design", name: "Design", unit: "hour", rate: "120" },
  { id: "development", name: "Development", unit: "hour", rate: "140" },
  { id: "research", name: "Research", unit: "hour", rate: "110" },
  { id: "workshop", name: "Workshop", unit: "fixed", rate: "850" },
  { id: "hosting", name: "Hosting", unit: "fixed", rate: "45" },
];

export const STUDIO_CLIENTS: StudioClient[] = [
  { id: "CL-01", name: "Harbour & Pine", contact: "Mira Okafor", email: "mira@harbourpine.example", city: "Vancouver", terms: 30 },
  { id: "CL-02", name: "Lumen Bakery Co.", contact: "Theo Marchetti", email: "theo@lumenbakery.example", city: "Milan", terms: 15 },
  { id: "CL-03", name: "Northvale Rowing Club", contact: "Ines Albright", email: "ines@northvalerowing.example", city: "London", terms: 30 },
  { id: "CL-04", name: "Tinder Lane Books", contact: "Ravi Sandhu", email: "ravi@tinderlane.example", city: "Mumbai", terms: 30 },
  { id: "CL-05", name: "Saltmarsh Coffee", contact: "June Haverford", email: "june@saltmarsh.example", city: "Sydney", terms: 15 },
  { id: "CL-06", name: "Bramble Learning", contact: "Omar Feld", email: "omar@bramblelearning.example", city: "Dubai", terms: 45 },
  { id: "CL-07", name: "Quillfern Press", contact: "Dana Whitlock", email: "dana@quillfern.example", city: "New York", terms: 30 },
  { id: "CL-08", name: "Riverstone Physio", contact: "Lea Novak", email: "lea@riverstonephysio.example", city: "Lisbon", terms: 30 },
  { id: "CL-09", name: "Atlas Trailworks", contact: "Sam Kowalczyk", email: "sam@atlastrail.example", city: "Bogotá", terms: 45 },
  { id: "CL-10", name: "Wren & Willow Florals", contact: "Priya Raman", email: "priya@wrenwillow.example", city: "Singapore", terms: 15 },
  { id: "CL-11", name: "Cobalt Harbour Clinic", contact: "Felix Durand", email: "felix@cobaltclinic.example", city: "Dakar", terms: 30 },
  { id: "CL-12", name: "Meadowlark Theatre", contact: "Hana Ito", email: "hana@meadowlark.example", city: "Tokyo", terms: 30 },
  { id: "CL-13", name: "Fieldnote Cartography", contact: "Bea Lindqvist", email: "bea@fieldnote.example", city: "Stockholm", terms: 45 },
  { id: "CL-14", name: "Copperkettle Brewing", contact: "Marco Ruiz", email: "marco@copperkettle.example", city: "Mexico City", terms: 15 },
];

/** Businesses that are not clients yet: the closed list a new client is picked from, so a store never keeps a name someone typed. */
export const STUDIO_PROSPECTS: Omit<StudioClient, "id" | "terms">[] = [
  { name: "Juniper Row Interiors", contact: "Ada Penrose", email: "ada@juniperrow.example", city: "Perth" },
  { name: "Foxglove Veterinary", contact: "Tomas Reyes", email: "tomas@foxglovevet.example", city: "Buenos Aires" },
  { name: "Kettleby Cycles", contact: "Nina Hartwell", email: "nina@kettleby.example", city: "Copenhagen" },
  { name: "Marrow & Thyme", contact: "Elio Santoro", email: "elio@marrowthyme.example", city: "São Paulo" },
  { name: "Paper Lantern Films", contact: "Suki Arden", email: "suki@paperlantern.example", city: "Bangkok" },
  { name: "Stonecrop Gardens", contact: "Wes Callahan", email: "wes@stonecrop.example", city: "San Francisco" },
];

/** Where each client's city is, for Home's map. A city a client is in without a row here is left off the map (figures.test.ts holds every one to having one). */
export const STUDIO_PLACES: Readonly<Record<string, { lat: number; lng: number }>> = {
  Bangkok: { lat: 13.76, lng: 100.5 },
  Bogotá: { lat: 4.71, lng: -74.07 },
  "Buenos Aires": { lat: -34.6, lng: -58.38 },
  Copenhagen: { lat: 55.68, lng: 12.57 },
  Dakar: { lat: 14.72, lng: -17.47 },
  Dubai: { lat: 25.2, lng: 55.27 },
  Lisbon: { lat: 38.72, lng: -9.14 },
  London: { lat: 51.51, lng: -0.13 },
  "Mexico City": { lat: 19.43, lng: -99.13 },
  Milan: { lat: 45.46, lng: 9.19 },
  Mumbai: { lat: 19.08, lng: 72.88 },
  "New York": { lat: 40.71, lng: -74.01 },
  Perth: { lat: -31.95, lng: 115.86 },
  "San Francisco": { lat: 37.77, lng: -122.42 },
  "São Paulo": { lat: -23.55, lng: -46.63 },
  Singapore: { lat: 1.35, lng: 103.82 },
  Stockholm: { lat: 59.33, lng: 18.07 },
  Sydney: { lat: -33.87, lng: 151.21 },
  Tokyo: { lat: 35.68, lng: 139.69 },
  Vancouver: { lat: 49.28, lng: -123.12 },
};

/** What a project is called, and the closed list a new one's name is picked from. */
export const PROJECT_NAMES = [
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

/** The Monday of a day's week. */
export const mondayOf = (date: string) => addDays(date, -((new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7));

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

/* Where the work under way stands, dealt to the active projects in turn. */
const SEED_STAGES = PROJECT_STAGES.slice(1, -1).map((stage) => stage.value);

/* Work agreed and not begun: nothing is logged, billed or spent on it yet. */
const PLANNED: Pick<StudioProject, "client" | "name">[] = [
  { client: "CL-02", name: "Annual report" },
  { client: "CL-03", name: "Mobile app" },
  { client: "CL-05", name: "Campaign site" },
];
const withPlanned = (projects: StudioProject[]): StudioProject[] => [
  ...projects,
  ...PLANNED.map((project, i): StudioProject => ({ id: `PR-${pad(projects.length + i + 1, 2)}`, ...project, status: "planned" })),
];

/* The projects with a history, drawn first from the seed's sequence, so they are the same whatever the day. */
function seedProjects(next: () => number): StudioProject[] {
  const projects: StudioProject[] = [];
  let begun = 0;
  STUDIO_CLIENTS.forEach((client, index) => {
    const count = 1 + Math.floor(next() * 2);
    for (let i = 0; i < count; i++) {
      projects.push({
        id: `PR-${pad(projects.length + 1, 2)}`,
        client: client.id,
        name: PROJECT_NAMES[(index + i * 3) % PROJECT_NAMES.length],
        status: i === 0 && index % 3 !== 0 ? SEED_STAGES[begun++ % SEED_STAGES.length] : "complete",
      });
    }
  });
  return projects;
}

/** The studio's projects, the same on every day: an action reads them without a ledger. */
export const STUDIO_PROJECTS: readonly StudioProject[] = withPlanned(seedProjects(random(20261216)));

/**
 * One line item, its description written from the service and the project
 * (never typed), as the seed, the actions and the editor all make it.
 */
export function studioLine(index: number, serviceId: string, project: Pick<StudioProject, "name">, quantity: string, rate?: string): StudioLine {
  const service = STUDIO_SERVICES.find((row) => row.id === serviceId) ?? STUDIO_SERVICES[0];
  return {
    id: `L${index + 1}`,
    service: service.id,
    description: service.unit === "hour" ? `${service.name}, ${project.name.toLowerCase()}` : service.id === "hosting" ? `Hosting, ${quantity === "1" ? "one month" : `${quantity} months`}` : `${service.name}, half day`,
    quantity,
    rate: rate ?? service.rate,
  };
}

/** A document's total, tax included, from its lines. */
export const studioTotal = (lines: readonly Pick<StudioLine, "quantity" | "rate">[]) =>
  documentTotals({ lines: lines.map((line) => ({ quantity: line.quantity, rate: line.rate, taxRate: STUDIO_TAX_RATE })), currency: STUDIO_CURRENCY }).total;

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

  /* A document's line items, for a project: one to three, the first an hourly service. */
  const linesFor = (project: StudioProject, scale = 1): StudioLine[] => {
    const lines: StudioLine[] = [];
    const lineCount = 1 + Math.floor(next() * 3);
    for (let l = 0; l < lineCount; l++) {
      const service = l === 0 ? pick(STUDIO_SERVICES.slice(0, 3)) : pick(STUDIO_SERVICES);
      const quantity = service.unit === "hour" ? String(Math.round((4 + next() * 36) * scale * 2) / 2) : service.id === "hosting" ? String(1 + Math.floor(next() * 3)) : "1";
      lines.push(studioLine(l, service.id, project, quantity, service.rate));
    }
    return lines;
  };
  const totalOf = studioTotal;

  const projects = seedProjects(next);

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

    const lines = linesFor(project);
    const total = totalOf(lines);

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

  /* Estimates: about thirty, each before work on a project, most accepted, a few declined or left to expire, the latest out or drafted. */
  const estimates: StudioEstimate[] = [];
  const ESTIMATES = 30;
  for (let n = 0; n < ESTIMATES; n++) {
    /* The last five in the past month, so some are still out; the rest spread over the year and a half before. */
    const recent = ESTIMATES - 1 - n;
    const age = recent < 5 ? recent * 6 + 2 + Math.floor(next() * 3) : Math.round((recent / (ESTIMATES - 1)) * 520 + next() * 6) + 2;
    const project = pick(projects);
    const issued = addDays(today, -age);
    const lines = linesFor(project, 1.6);
    const roll = next();
    const state: StudioEstimateState = age <= 6 && roll < 0.5 ? "draft" : age <= 28 ? (roll < 0.75 ? "sent" : "accepted") : age <= 45 ? (roll < 0.55 ? "sent" : roll < 0.85 ? "accepted" : "declined") : roll < 0.72 ? "accepted" : roll < 0.88 ? "declined" : "sent";
    estimates.push({ id: `EST-${pad(n + 1)}`, client: project.client, project: project.id, issued, validUntil: addDays(issued, 30), state, lines, total: totalOf(lines) });
  }

  /* Expenses: about a hundred over the last twelve months, some on a project, most with a receipt on file. Drawn before the time, whose count follows the weekday, so an expense is the same whatever the day. */
  const expenses: StudioExpense[] = [];
  const EXPENSES = 100;
  for (let n = 0; n < EXPENSES; n++) {
    const age = Math.round(((EXPENSES - 1 - n) / (EXPENSES - 1)) * 360 + next() * 3);
    const category = pick(EXPENSE_CATEGORIES);
    const { names, range } = VENDORS[category];
    const amount = (range[0] + next() * (range[1] - range[0])).toFixed(2);
    expenses.push({
      id: `EXP-${pad(n + 1)}`,
      date: addDays(today, -age),
      vendor: pick(names),
      category,
      project: category === "Contractors" || category === "Travel" || (category === "Meals" && next() < 0.5) ? pick(projects).id : null,
      amount,
      receipt: next() < 0.9,
    });
  }

  /* Time: twelve weeks of weekdays, each person on one or two active projects a day; anything logged before the last two weeks is billed. */
  const time: StudioTimeEntry[] = [];
  const active = projects.filter(isActiveProject);
  for (let day = 84; day >= 0; day--) {
    const date = addDays(today, -day);
    const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
    if (weekday === 0 || weekday === 6) continue;
    for (const person of STUDIO_PEOPLE) {
      const entries = 1 + Math.floor(next() * 2);
      /* Each person's day starts at 9:00, one shift after another. */
      let clock = 9 * 60;
      for (let e = 0; e < entries; e++) {
        const project = pick(active);
        time.push({
          id: `T-${pad(time.length + 1, 5)}`,
          person,
          project: project.id,
          client: project.client,
          service: pick(["design", "design", "development", "development", "research"]),
          date,
          start: clockOf(clock),
          minutes: 30 + Math.floor(next() * 16) * 15,
          billed: day > 14 && next() < 0.97,
        });
        clock += time[time.length - 1].minutes;
      }
    }
  }

  const ledger: StudioLedger = { today, clients: STUDIO_CLIENTS, services: STUDIO_SERVICES, projects: withPlanned(projects), invoices, payments, estimates, time, expenses };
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

/** An estimate's status as a reader sees it: a sent estimate past its valid-until date has expired. */
export function estimateStatus(estimate: Pick<StudioEstimate, "state" | "validUntil">, today: string): StudioEstimateStatus {
  return estimate.state === "sent" && estimate.validUntil < today ? "expired" : estimate.state;
}

/** Minutes of time not yet billed. */
export const unbilledMinutes = (ledger: StudioLedger) => ledger.time.filter((entry) => !entry.billed).reduce((total, entry) => total + entry.minutes, 0);
