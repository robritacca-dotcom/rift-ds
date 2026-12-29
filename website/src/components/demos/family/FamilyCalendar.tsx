"use client";

/**
 * The family's money on a calendar: paydays, bills, the mortgage and the car
 * loan, each credit card's payment date, scheduled transfers, and the tax
 * papers still to come. What has happened is read from the records (a pay, a
 * bill's payment, a loan payment); what is to come is each record's next date
 * carried forward by its own cycle, so nothing here is typed. The chips under
 * the grid show and hide a kind, and a press on an event opens its record
 * beside the page.
 */

import { useContext, useMemo, useState } from "react";
import { useAppRecords } from "rift-ds/app/client";
import { useAppControl } from "rift-ds/behaviors/AppControls";
import { Banner } from "rift-ds/components/Banner/Banner";
import { EventCalendar, type EventCalendarColor, type EventCalendarEvent } from "rift-ds/components/EventCalendar/EventCalendar";
import { PageHeader } from "rift-ds/components/PageHeader/PageHeader";
import { FigureCard, FigureRow } from "@/components/demos/FigureCards";
import { OpenRecordContext } from "@/components/demos/RecordLink";
import { FAMILY_TODAY } from "@/data/family-ledger";
import { FAMILY_PATH, type AccountValues, type BillValues, type DocumentValues, type MortgagePaymentValues, type ScheduleValues, type TransactionValues, CARD_DUE_DAY } from "@/lib/demos/family/features";
import { besidePath } from "./beside";
import { cad, cadRound, shortDate, sum, toCents } from "./money";

/* Each kind of date, its colour on the grid and its chip under it. */
const KINDS = [
  { id: "pay", color: "mint", label: "Paydays" },
  { id: "bill", color: "coral", label: "Bills" },
  { id: "loan", color: "violet", label: "Mortgage and loan" },
  { id: "card", color: "amber", label: "Card payments due" },
  { id: "transfer", color: "cobalt", label: "Scheduled transfers" },
  { id: "paper", color: "neutral", label: "Tax papers" },
] as const satisfies readonly { id: string; color: EventCalendarColor; label: string }[];
type KindId = (typeof KINDS)[number]["id"];
const colorOf = (kind: KindId) => KINDS.find((row) => row.id === kind)!.color;

/* The calendar runs from the ledger's first month to three months past today. */
const FROM = "2026-09-01";
const TO = "2027-03-31";
const DAY = 86_400_000;
const addDays = (date: string, days: number) => new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY).toISOString().slice(0, 10);
const addMonths = (date: string, months: number) => {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1 + months, Math.min(day, 28))).toISOString().slice(0, 10);
};
/* A date carried forward by its cycle until the calendar ends. */
const carried = (first: string, step: (date: string) => string) => {
  const dates: string[] = [];
  for (let date = first; date <= TO; date = step(date)) dates.push(date);
  return dates;
};
/* A credit card's payment is due on the 24th, three weeks after its statement on the 3rd. */

type Dated = EventCalendarEvent & { kind: KindId; cents: number; opens: string | null };

export function FamilyCalendar() {
  const openRecord = useContext(OpenRecordContext);
  const { records: accounts, error } = useAppRecords<AccountValues>("accounts");
  const { records: transactions } = useAppRecords<TransactionValues>("transactions");
  const { records: bills } = useAppRecords<BillValues>("bills");
  const { records: mortgage } = useAppRecords<MortgagePaymentValues>("mortgage-payments");
  const { records: car } = useAppRecords<MortgagePaymentValues>("car-loan-payments");
  const { records: schedules } = useAppRecords<ScheduleValues>("schedules");
  const { records: documents } = useAppRecords<DocumentValues>("documents");
  const loading = !accounts || !transactions || !bills || !mortgage || !car || !schedules || !documents;
  const [hidden, setHidden] = useState<EventCalendarColor[]>([]);
  /* Registered, so Rift AI and an agent narrow the calendar as the chips do: one kind alone, or every kind. */
  useAppControl({ id: "calendar.kind", label: "Calendar: kind of date", does: "Narrows the money calendar to one kind of date (paydays, bills, mortgage and loan, card payments due, scheduled transfers, tax papers), or shows every kind.", values: ["all", ...KINDS.map((row) => row.id)], value: hidden.length === KINDS.length - 1 ? (KINDS.find((row) => !hidden.includes(row.color))?.id ?? "all") : "all", valueLabel: (value) => KINDS.find((row) => row.id === value)?.label ?? "Everything", set: (next) => setHidden(next === "all" ? [] : KINDS.filter((row) => row.id !== next).map((row) => row.color)) });

  const events = useMemo<Dated[]>(() => {
    if (loading) return [];
    const out: Dated[] = [];
    const add = (kind: KindId, id: string, date: string, title: string, cents: number, opens: string | null) => date >= FROM && date <= TO && out.push({ id, date, title, color: colorOf(kind), kind, cents, opens });
    /* Paydays: each pay the transactions show, then every second Friday on from the last. */
    const pays = transactions.filter((row) => row.values.method === "Payroll");
    for (const row of pays) add("pay", row.id, row.values.date, `${row.values.payee.replace(/ payroll$/, "")} pay ${cad(row.values.amount)}`, toCents(row.values.amount), `${FAMILY_PATH}/accounts/${row.values.account}`);
    for (const account of new Set(pays.map((row) => row.values.account))) {
      const last = pays.filter((row) => row.values.account === account).sort((x, y) => x.values.date.localeCompare(y.values.date)).at(-1)!;
      for (const date of carried(addDays(last.values.date, 14), (day) => addDays(day, 14))) add("pay", `pay-${account}-${date}`, date, `${last.values.payee.replace(/ payroll$/, "")} pay ${cad(last.values.amount)}`, toCents(last.values.amount), `${FAMILY_PATH}/accounts/${account}`);
    }
    /* Bills: every payment made, then each one's next due date and the cycles after. The mortgage and the car loan are drawn from their schedules instead. */
    for (const bill of bills) {
      if (["mortgage", "car-loan"].includes(bill.id)) continue;
      for (const row of transactions.filter((entry) => entry.values.bill === bill.id)) add("bill", row.id, row.values.date, `${bill.values.payee} ${cad(String(-Number(row.values.amount)))}`, -toCents(row.values.amount), besidePath("bills", bill.id));
      if (bill.values.status !== "active") continue;
      for (const date of carried(bill.values.nextDue, (day) => (bill.values.cadence === "Yearly" ? addMonths(day, 12) : addMonths(day, 1)))) add("bill", `bill-${bill.id}-${date}`, date, `${bill.values.payee} ${cad(bill.values.amount)}`, toCents(bill.values.amount), besidePath("bills", bill.id));
    }
    /* The mortgage and the car loan, payment by payment, from their own schedules. */
    for (const row of mortgage) add("loan", `mortgage-${row.id}`, row.values.date, `Mortgage ${cad(row.values.payment)}`, toCents(row.values.payment), besidePath("payments", row.id));
    for (const row of car) add("loan", `car-${row.id}`, row.values.date, `Car loan ${cad(row.values.payment)}`, toCents(row.values.payment), `${FAMILY_PATH}/accounts/car-loan`);
    /* Each credit card's payment date, month by month: what is owed today is due on the next one. */
    for (const card of accounts.filter((account) => account.values.kind === "credit card")) {
      const first = `${FROM.slice(0, 8)}${CARD_DUE_DAY}`;
      const nextDue = carried(first, (day) => addMonths(day, 1)).find((date) => date >= FAMILY_TODAY);
      for (const date of carried(first, (day) => addMonths(day, 1))) add("card", `card-${card.id}-${date}`, date, date === nextDue ? `${card.values.name} due ${cad(String(-Number(card.values.balance)))}` : `${card.values.name} payment due`, date === nextDue ? -toCents(card.values.balance) : 0, `${FAMILY_PATH}/accounts/${card.id}`);
    }
    /* Scheduled transfers: each one's next date and the cycles after, while it is running. */
    for (const plan of schedules) {
      if (plan.values.status !== "active") continue;
      const step = (day: string) => (plan.values.cadence === "Monthly" ? addMonths(day, 1) : addDays(day, plan.values.cadence === "Weekly" ? 7 : 14));
      /* One sent once is on its one date. */
      for (const date of plan.values.cadence === "Once" ? [plan.values.next].filter((day) => day <= TO) : carried(plan.values.next, step)) add("transfer", `plan-${plan.id}-${date}`, date, `${plan.values.name} ${cad(plan.values.amount)}`, toCents(plan.values.amount), besidePath("schedules", plan.id));
    }
    /* Tax papers: the day each arrived, or the day it is due by. */
    for (const paper of documents.filter((row) => row.values.kind !== "Statement")) add("paper", `paper-${paper.id}`, paper.values.issued, `${paper.values.name}, ${paper.values.issuer}${paper.values.status === "expected" ? " (due)" : ""}`, 0, besidePath("documents", paper.id));
    return out;
  }, [loading, accounts, transactions, bills, mortgage, car, schedules, documents]);

  /* The next seven days, for the figures: what comes in, what goes out, and the next thing due. */
  const weekOn = addDays(FAMILY_TODAY, 7);
  const week = events.filter((event) => event.date > FAMILY_TODAY && event.date <= weekOn);
  const coming = (kinds: readonly KindId[]) => week.filter((event) => kinds.includes(event.kind));
  const next = [...events].filter((event) => event.date > FAMILY_TODAY && event.kind !== "pay").sort((x, y) => x.date.localeCompare(y.date))[0];
  return (
    <>
      <PageHeader title="Calendar" breadcrumbFromBar />
      {error ? <Banner variant="error" title={error} /> : null}
      <FigureRow label="Key figures">
        <FigureCard label="Coming in, 7 days" caption={`${coming(["pay"]).length === 1 ? "1 payday" : `${coming(["pay"]).length} paydays`} by ${shortDate(weekOn)}`} value={cadRound(sum(coming(["pay"]).map((event) => event.cents)))} loading={loading} />
        <FigureCard label="Going out, 7 days" caption={`${coming(["bill", "loan", "card"]).length} bills, loan and card payments`} value={cadRound(sum(coming(["bill", "loan", "card"]).map((event) => event.cents)))} loading={loading} />
        <FigureCard label="Next due" caption={next?.title ?? ""} value={next ? shortDate(next.date) : ""} loading={loading} />
        <FigureCard label="Dates this month" caption="Paydays, bills, payments and transfers" value={String(events.filter((event) => event.date.startsWith(FAMILY_TODAY.slice(0, 7))).length)} loading={loading} />
      </FigureRow>
      <EventCalendar /* reach: control calendar.kind */
        events={events}
        today={FAMILY_TODAY}
        defaultMonth={FAMILY_TODAY.slice(0, 7)}
        maxEventsPerDay={3}
        legend={KINDS.map(({ color, label }) => ({ color, label }))}
        legendToggles
        legendLabel="Kinds of date"
        hiddenColors={hidden}
        onHiddenColorsChange={setHidden}
        /* A press on a date's event opens its record beside the page: the bill, the payment, the account, the schedule, the paper. */
        onEventClick={(event) => {
          const opens = events.find((entry) => entry.id === event.id)?.opens;
          if (opens) openRecord(opens);
        }}
      />
    </>
  );
}
