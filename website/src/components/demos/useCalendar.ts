"use client";

/**
 * How the Rift demo's calendar is set: its view, its day, the layers hidden and
 * the event open, held by the demo's providers so they survive a move to
 * another page, and registered as controls, so Rift AI and an agent set them
 * from any page and the reader is taken there. With no day of its own it is on
 * the open plan's, else on the ledger's today.
 */

import { useMemo } from "react";
import { useAppControl } from "rift-ds/behaviors/AppControls";
import { listItems } from "rift-ds/behaviors/appControlValues";
import { LEDGER_TODAY } from "@/data/order-ledger";
import { CALENDAR_LAYERS, isCalendarLayer, type CalendarLayer } from "@/lib/demos/rift-calendar";
import { catalogueRecord, type FlatEdits } from "@/lib/demos/rift-catalogue";
import { AGENDA_DAYS, CALENDAR_CONTROLS, CALENDAR_END, CALENDAR_VIEWS, PLAN_IDS, isCalendarView, type CalendarView } from "@/lib/demos/rift-plans";

export interface CalendarState {
  view: CalendarView;
  /** The day it is on; none follows the open plan, then today. */
  date: string | null;
  hidden: readonly CalendarLayer[];
  /** The open event: a plan's id, or a worked out one's (`eventId`). */
  open: string | null;
}
export const CALENDAR_START: CalendarState = { view: "month", date: null, hidden: [], open: null };

/** The worked out events, by what each is of. */
export const EVENT_KINDS = ["deliveries", "payouts", "cost", "owed"] as const;
export type EventKind = (typeof EVENT_KINDS)[number];
/** A worked out event's id: its kind and day, and which of the day's costs. */
export const eventId = (kind: EventKind, date: string, at = 0) => `${kind}:${date}${at ? `:${at}` : ""}`;
const EVENT = new RegExp(`^(${EVENT_KINDS.join("|")}):(\\d{4}-\\d{2}-\\d{2})(?::(\\d+))?$`);
export function readEventId(id: string): { kind: EventKind; date: string; at: number } | null {
  const match = EVENT.exec(id);
  return match ? { kind: match[1] as EventKind, date: match[2], at: Number(match[3] ?? 0) } : null;
}

/** The day the calendar is on. */
export function calendarDay({ date, open }: CalendarState, edits: FlatEdits): string {
  if (date) return date;
  if (open && PLAN_IDS.includes(open)) {
    const plan = catalogueRecord(open, edits);
    if (plan?.listed) return String(plan.date);
  }
  return (open && readEventId(open)?.date) || LEDGER_TODAY;
}

const LAYER_IDS = CALENDAR_LAYERS.map(({ id }) => id);
const FIRST_DAY = "2024-11-01";
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Registers the calendar's controls; setting one takes the reader to it. */
export function useCalendarControls(state: CalendarState, set: (change: Partial<CalendarState>) => void, goThere: () => void, edits: FlatEdits) {
  const apply = (change: Partial<CalendarState>) => {
    set(change);
    goThere();
  };
  const shown = useMemo(() => LAYER_IDS.filter((id) => !state.hidden.includes(id)), [state.hidden]);
  useAppControl({ id: CALENDAR_CONTROLS.view, label: "Calendar: view", does: `Shows the calendar as one day, a week, a month, or an agenda of ${AGENDA_DAYS} days.`, values: CALENDAR_VIEWS, value: state.view, set: (view) => (isCalendarView(view) ? apply({ view }) : undefined) });
  useAppControl({
    id: CALENDAR_CONTROLS.date,
    label: "Calendar: date",
    does: `Moves the calendar to a day, YYYY-MM-DD, from ${FIRST_DAY} to ${CALENDAR_END}: that day, the week or month it is in, or the agenda from it on.`,
    values: { kind: "text", maxLength: 10 },
    value: calendarDay(state, edits),
    set: (date) => {
      if (!DATE.test(date) || Number.isNaN(Date.parse(date)) || date < FIRST_DAY || date > CALENDAR_END) return `The calendar runs from ${FIRST_DAY} to ${CALENDAR_END}. Give a day as YYYY-MM-DD.`;
      apply({ date, open: null });
    },
  });
  useAppControl({
    id: CALENDAR_CONTROLS.layers,
    label: "Calendar: layers shown",
    does: "Shows these layers of the calendar and hides the rest; an empty value hides them all.",
    values: { kind: "list", max: LAYER_IDS.length, of: LAYER_IDS },
    value: shown.join(","),
    set: (value) => {
      const wanted = listItems(value).filter(isCalendarLayer);
      apply({ hidden: LAYER_IDS.filter((id) => !wanted.includes(id)) });
    },
  });
  useAppControl({
    id: CALENDAR_CONTROLS.open,
    label: "Calendar: open event",
    does: `Opens an event's details: a plan by its id, or a day's by its kind and date, such as deliveries:2026-11-05 (${EVENT_KINDS.join(", ")}). An empty value closes it.`,
    values: { kind: "text", maxLength: 40 },
    value: state.open ?? "",
    set: (open) => {
      if (!open) return apply({ open: null });
      const plan = PLAN_IDS.includes(open);
      if (plan ? !catalogueRecord(open, edits)?.listed : !readEventId(open)) return "There is no such event on the calendar.";
      const layer: CalendarLayer = plan ? "plans" : readEventId(open)!.kind === "deliveries" ? "deliveries" : "money";
      apply({ open, date: null, hidden: state.hidden.filter((id) => id !== layer) });
    },
  });
}
