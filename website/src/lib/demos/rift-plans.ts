/**
 * What a person can put on the Rift demo's calendar themselves: a promotion or
 * a restock of a product, a follow-up with a customer, or something of their own
 * ("Trade show"), on a day. A plan is a
 * record like any other (rift-catalogue.ts), kept as a saved report is: a pool
 * of places, one taken when a plan is added. Its name is written from what it
 * is, who or what it is about, and when. Pure, and it imports
 * nothing of the catalogue.
 */

import { LEDGER_TODAY } from "@/data/order-ledger";

export const PLAN_KINDS = [
  { value: "follow-up", label: "Follow-up", on: "customers", said: "Follow-up with" },
  { value: "promotion", label: "Promotion", on: "products", said: "Promotion on" },
  { value: "restock", label: "Restock", on: "products", said: "Restock" },
] as const;
export type PlanKind = (typeof PLAN_KINDS)[number]["value"];
/** What a plan of a kind is about and how it is said: one of the three, or what a person called theirs ("Trade show"), which is about nobody unless they say. */
export const planKind = (kind: unknown): { value: string; label: string; on: "customers" | "products" | null; said: string } => {
  const words = typeof kind === "string" ? kind.trim() : "";
  return PLAN_KINDS.find(({ value }) => value === words) ?? (words ? { value: words, label: words, on: null, said: `${words}:` } : PLAN_KINDS[0]);
};

/** The last day the calendar looks ahead to, and so the last a plan can start on. */
export const CALENDAR_END = "2027-01-31";
/** The longest a plan can run, in days. */
export const LONGEST_PLAN = 31;

export const NEW_PLAN = "New plan";
export const MOST_PLANS = 24;
export const PLAN_IDS: readonly string[] = Array.from({ length: MOST_PLANS }, (_, at) => `plan-${at + 1}`);
export const NO_PLAN_ROOM = `The calendar holds ${MOST_PLANS} plans, and it is full. Delete one first.`;

/** A day as a plan's name says it: "Nov 5", with its year once that is another one. */
export const dayWords = (date: unknown) =>
  new Date(`${String(date)}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC", ...(String(date).slice(0, 4) === LEDGER_TODAY.slice(0, 4) ? {} : { year: "numeric" }) });

/** The day some days after another. */
export const dayAfter = (date: string, days: number) => new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);

/** What a plan is, without its day: "Follow-up with Acme Supply Ltd". */
export const planWords = (kind: unknown, about: string) => (about ? `${planKind(kind).said} ${about}` : planKind(kind).label);
/** What a plan is called: "Follow-up with Acme Supply Ltd, Nov 5". */
export const planName = (kind: unknown, about: string, date: unknown) => `${planWords(kind, about)}, ${dayWords(date)}`;

/** The plans the calendar starts with, by the id of the record each is about. */
export const PLAN_SEEDS: readonly { kind: PlanKind; about: string; date: string; days: number }[] = [
  { kind: "promotion", about: "task-chair", date: "2026-10-12", days: 5 },
  { kind: "follow-up", about: "wayne-industries-ltd", date: "2026-10-21", days: 1 },
  { kind: "restock", about: "work-boots", date: "2026-10-30", days: 1 },
  { kind: "follow-up", about: "wonka-supply-co", date: "2026-11-04", days: 1 },
  { kind: "promotion", about: "standing-desk", date: "2026-11-09", days: 5 },
  { kind: "restock", about: "copy-paper-case", date: "2026-11-12", days: 1 },
  { kind: "follow-up", about: "acme-supply-ltd", date: "2026-11-18", days: 1 },
  { kind: "promotion", about: "noise-cancelling-headset", date: "2026-11-27", days: 4 },
];

/* ------------------------------------------------------------ the calendar's page */

/** The controls the page registers, for Rift AI and an agent. */
export const CALENDAR_CONTROLS = { view: "calendar.view", date: "calendar.date", layers: "calendar.layers", open: "calendar.open" } as const;
export const CALENDAR_VIEWS = ["day", "week", "month", "agenda"] as const;
export type CalendarView = (typeof CALENDAR_VIEWS)[number];
export const isCalendarView = (view: unknown): view is CalendarView => CALENDAR_VIEWS.includes(view as CalendarView);
/** How many days the agenda lists. */
export const AGENDA_DAYS = 14;
/** The dates a view shows, from the day it is on. */
export function calendarShown(view: string | undefined, date: string): { from: string; to: string } {
  if (view === "day") return { from: date, to: date };
  if (view === "week") {
    const sunday = dayAfter(date, -new Date(`${date}T00:00:00Z`).getUTCDay());
    return { from: sunday, to: dayAfter(sunday, 6) };
  }
  if (view === "agenda") return { from: date, to: dayAfter(date, AGENDA_DAYS - 1) };
  const from = `${date.slice(0, 7)}-01`;
  return { from, to: dayAfter(`${dayAfter(from, 32).slice(0, 7)}-01`, -1) };
}

export const CALENDAR_PATH = "/demo/calendar";
/** A plan's address: the calendar, with the plan open on its day. */
export const planPath = (id: string) => `${CALENDAR_PATH}#${id}`;
/** The plan an address opens, or null. */
export const planAt = (path: string) => (path.startsWith(`${CALENDAR_PATH}#`) && PLAN_IDS.includes(path.slice(CALENDAR_PATH.length + 1)) ? path.slice(CALENDAR_PATH.length + 1) : null);
