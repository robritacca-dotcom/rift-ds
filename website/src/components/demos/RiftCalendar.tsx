"use client";

/**
 * The Rift demo's Calendar: the library's Scheduler over what the business has
 * coming (lib/demos/rift-calendar.ts). Deliveries and money are worked out from
 * the orders and the accounts, a day's to an event, and stay where they are;
 * the plans are records a person adds, edits, drags and deletes here through
 * the same actions Rift AI and an agent use. An event opens its details with
 * the way to what is behind it: the day's orders, the payouts, the account or
 * the plan's customer or product.
 */

import { useEffect, useMemo, useRef } from "react";
import { Button } from "rift-ds/components/Button/Button";
import { ScheduleEventPanel } from "rift-ds/components/ScheduleEventPanel/ScheduleEventPanel";
import { Scheduler } from "rift-ds/components/Scheduler/Scheduler";
import { dayString, type ResolvedEvent, type ScheduleEvent, type Stamp } from "rift-ds/schedule";
import { useOrderEdits } from "@/components/templates/MerchantSales/orderEdits";
import { useTemplateDensity } from "@/components/templates/TemplateShell/useTemplateLayout";
import { LEDGER_TODAY } from "@/data/order-ledger";
import { useAppContext } from "@/lib/demos/engine/context";
import { nextView } from "@/lib/demos/engine/table-change";
import { CALENDAR_LAYERS, calendarOf, isCalendarLayer, plansOn, someNamed, wholeDollars, type CalendarDay } from "@/lib/demos/rift-calendar";
import { catalogueRecord, editsOf, fieldText, nameNow, planSubject } from "@/lib/demos/rift-catalogue";
import { AGENDA_DAYS, CALENDAR_VIEWS, PLAN_IDS, calendarShown, dayAfter, isCalendarView, planWords } from "@/lib/demos/rift-plans";
import { riftRecordPath } from "@/lib/demos/rift-records";
import { RECORD_ACTIONS } from "@/lib/demos/rift-record-actions";
import { Arrives, useArrived } from "./arrival";
import { useRecordActions } from "./RecordActions";
import { DemoPageHeader, pageOf, useDemo } from "./RiftDemo";
import { useEditedRows } from "./StatBand";
import { calendarDay, eventId, readEventId } from "./useCalendar";

const LOCALE = "en-US";
const CALENDARS = CALENDAR_LAYERS.map(({ id, label, color }) => ({ id, label, color }));
/* A busy day has its deliveries, its payouts, a payment due, a cost and a plan. */
const LANES = 5;
/** Now, on the ledger's own today. */
const NOW = `${LEDGER_TODAY}T09:00`;

const short = (amount: number) => amount.toLocaleString(LOCALE, { style: "currency", currency: "USD", notation: "compact", maximumSignificantDigits: 3 });
const count = (n: number, one: string, many: string) => `${n.toLocaleString(LOCALE)} ${n === 1 ? one : many}`;
const EXPECTED = "Expected, worked out from what it usually comes to.";

/* A day's worked out events. Each title leads with its figure, which a narrow day then never cuts. */
function eventsOf({ date, deliveries, payouts, costs, owed }: CalendarDay): ScheduleEvent[] {
  const event = (id: string, calendarId: string, title: string, description: string, tentative = false): ScheduleEvent => ({ id, title, start: date, end: date, allDay: true, calendarId, description, tentative, locked: true });
  return [
    ...(deliveries
      ? [event(eventId("deliveries", date), "deliveries", `${deliveries.due} due${deliveries.late ? `, ${deliveries.late} late` : ""}`, `${count(deliveries.due, "delivery", "deliveries")} promised for this day, worth ${wholeDollars(deliveries.value)}. ${deliveries.open ? `${deliveries.open.toLocaleString(LOCALE)} not delivered yet.` : "All delivered."}${deliveries.late ? ` ${deliveries.late.toLocaleString(LOCALE)} ran late.` : ""}`)]
      : []),
    ...(payouts ? [event(eventId("payouts", date), "money", `${short(payouts.amount)} payouts`, `${wholeDollars(payouts.amount)} from your storefronts: ${someNamed(payouts.each)}.`, payouts.expected)] : []),
    ...costs.map(({ name, category, amount, expected }, at) => event(eventId("cost", date, at), "money", `${short(amount)} ${category.toLowerCase()}`, `${wholeDollars(amount)} to ${name}.${expected ? ` ${EXPECTED}` : ""}`, expected)),
    ...(owed ? [event(eventId("owed", date), "money", `${short(owed.amount)} owed`, `${count(owed.payments, "payment", "payments")} customers have still to make, ${wholeDollars(owed.amount)} in all, due this day under their terms: ${someNamed(owed.each)}.`)] : []),
  ];
}

export function RiftDemoCalendar() {
  return (
    <>
      <DemoPageHeader title="Calendar" />
      <Calendar />
    </>
  );
}

function Calendar() {
  useAppContext("calendar");
  const size = useTemplateDensity();
  const arrived = useArrived();
  const rows = useEditedRows();
  const { edits } = useOrderEdits();
  const { calendar, setCalendar } = useDemo();
  const { start, make, dialog } = useRecordActions();
  const events = useMemo<ScheduleEvent[]>(
    () =>
      arrived
        ? [
            ...[...calendarOf(rows).values()].flatMap(eventsOf),
            ...plansOn(rows).map(({ id, kind, about, date, days }) => ({ id, title: planWords(kind, about ? nameNow(about, editsOf(rows)) : ""), start: date, end: dayAfter(date, days - 1), allDay: true, calendarId: "plans" })),
          ]
        : [],
    [arrived, rows],
  );
  const date = calendarDay(calendar, edits);
  /* A plan just added or moved, by the form, Rift AI or an agent, is brought into view when its day is not on screen. */
  const plans = useMemo(() => (arrived ? plansOn(rows) : null), [arrived, rows]);
  const seen = useRef<Map<string, string> | null>(null);
  useEffect(() => {
    if (!plans) return;
    const changed = seen.current && plans.find((plan) => seen.current!.get(plan.id) !== plan.date);
    seen.current = new Map(plans.map((plan) => [plan.id, plan.date]));
    const { from, to } = calendarShown(calendar.view, date);
    if (changed && (changed.date < from || changed.date > to)) setCalendar({ date: changed.date });
  }, [plans, calendar.view, date, setCalendar]);
  const add = RECORD_ACTIONS["add-plan"];
  /* A plan moved, or drawn out over more days; the end it is given is the midnight after its last. */
  const move = (id: string, from: Stamp, to: Stamp) => {
    const [first, last] = [dayString(from), dayString(to)];
    make("edit-plan", [id], { date: first, days: Math.round((Date.parse(last) - Date.parse(first)) / 86_400_000) });
  };
  return (
    <>
      <Arrives>
        {/* Its frame is the placeholder: the days hold their height, and what is on them fills in. */}
        {(loading) => (
          <Scheduler /* reach: control calendar.view, control calendar.date, control calendar.layers, control calendar.open, action edit-plan */
            aria-busy={loading || undefined}
            size={size}
            locale={LOCALE}
            now={NOW}
            events={events}
            calendars={CALENDARS}
            views={[...CALENDAR_VIEWS]}
            view={calendar.view}
            onViewChange={(view) => isCalendarView(view) && setCalendar({ view })}
            date={date}
            onDateChange={(to) => setCalendar({ date: to })}
            hiddenCalendarIds={[...calendar.hidden]}
            onHiddenCalendarIdsChange={(ids) => setCalendar({ hidden: ids.filter(isCalendarLayer) })}
            legend
            legendLabel="Layers"
            openEventId={calendar.open}
            /* Held on the day in view, so closing a plan opened from elsewhere leaves the calendar where it was. */
            onOpenEventIdChange={(open) => setCalendar({ open, date })}
            renderEventPanel={(event) => <EventPanel event={event} onAct={start} />}
            onEventChange={move}
            onEventDelete={(id) => start("delete-plan", [id])}
            agendaDays={AGENDA_DAYS}
            /* Everything on it is a whole day's, so a week and a day have no hours to draw. */
            timeGridProps={{ hours: false, tentativeLabel: "Expected" }}
            monthProps={{ maxLanes: LANES, tentativeLabel: "Expected" }}
            agendaProps={{ tentativeLabel: "Expected" }}
            toolbarActions={<Button /* reach: action add-plan */ size={size} variant="primary" iconLeft={add.icon} label="New plan" /* On the day in view, or today for one gone by. */ onClick={() => start("add-plan", [], { date: date < LEDGER_TODAY ? LEDGER_TODAY : date })} />}
          />
        )}
      </Arrives>
      {dialog}
    </>
  );
}

/** An event's details, and the way to what is behind it. */
function EventPanel({ event, onAct }: { event: ResolvedEvent; onAct: ReturnType<typeof useRecordActions>["start"] }) {
  const size = useTemplateDensity();
  const { openPage, setCalendar } = useDemo();
  const { edits } = useOrderEdits();
  const rows = useEditedRows();
  const id = event.event.id;
  const close = () => setCalendar({ open: null });
  const plan = PLAN_IDS.includes(id) ? plansOn(rows).find((one) => one.id === id) : undefined;
  const worked = readEventId(id);
  const day = worked && calendarOf(rows).get(worked.date);
  const showOrders = (filters: { column: string; operator: string; value: unknown }[]) =>
    openPage(pageOf("orders").path, (table) => table.applyView(nextView(table.view, { search: "", filters: filters as never, sorts: null, visibleColumns: null, pinnedColumns: null, grouping: [], density: null })));
  const subject = plan && planSubject(plan.about);
  const go = (label: string, onClick: () => void) => (
    <Button /* reach: control record.panel, tool set_table, tool open_page */
      size={size}
      variant="secondary"
      tone="neutral"
      label={label}
      iconRight="arrow_forward"
      onClick={() => {
        close();
        onClick();
      }}
    />
  );
  const onward = plan
    ? subject && go(`Open ${nameNow(plan.about, edits)}`, () => openPage(riftRecordPath(subject, plan.about)))
    : worked?.kind === "deliveries"
      ? go("See the orders", () => showOrders([{ column: "promisedOn", operator: "between", value: [worked.date, worked.date] }, { column: "status", operator: "isNoneOf", value: ["Cancelled"] }]))
      : worked?.kind === "owed"
        ? go("See the orders", () => showOrders([{ column: "orderId", operator: "isAnyOf", value: day?.owed?.orders ?? [] }]))
        : worked?.kind === "payouts"
          ? go("See payouts", () => openPage(pageOf("payouts").path))
          : go("See accounts", () => openPage(pageOf("accounts").path));
  const about = plan && `${fieldText("plans", "kind", plan.kind)}${plan.days > 1 ? ` for ${fieldText("plans", "days", plan.days)}` : ""}. ${subject === "customers" ? (catalogueRecord(plan.about, edits)?.accountOwner ? `Looked after by ${String(catalogueRecord(plan.about, edits)!.accountOwner)}.` : "") : subject === "products" && catalogueRecord(plan.about, edits)?.price != null ? `${fieldText("products", "price", catalogueRecord(plan.about, edits)?.price)} list price.` : ""}`;
  return (
    <ScheduleEventPanel
      event={about ? { ...event, event: { ...event.event, description: about } } : event}
      calendars={CALENDARS}
      locale={LOCALE}
      tentativeLabel="Expected"
      editLabel={RECORD_ACTIONS["edit-plan"].label}
      deleteLabel={RECORD_ACTIONS["delete-plan"].label}
      onEdit={plan ? () => { close(); onAct("edit-plan", [id]); } : undefined}
      onDelete={plan ? () => { close(); onAct("delete-plan", [id]); } : undefined}
      onClose={close}
      footer={onward}
    />
  );
}
