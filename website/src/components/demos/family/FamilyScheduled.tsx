"use client";

/**
 * Transfers set for a date ahead: an allowance each Friday, an amount put into
 * savings each month, one payment dated for next week. Each row names where the money leaves and where it lands, how
 * much, how often and when it is next sent. A schedule is set up, changed,
 * paused, resumed and cancelled here, each as the app's own action, so Rift AI
 * and an agent do the same. A row opens the schedule beside the page.
 */

import { useMemo, useState } from "react";
import { AppActionButton, useAppAction, useAppConnection, useAppRecords } from "rift-ds/app/client";
import { Badge } from "rift-ds/components/Badge/Badge";
import { Banner } from "rift-ds/components/Banner/Banner";
import { DataTable, type DataTableColumn, type DataTableRow } from "rift-ds/components/DataTable/DataTable";
import { PageHeader } from "rift-ds/components/PageHeader/PageHeader";
import { TableToolbar } from "rift-ds/components/TableToolbar/TableToolbar";
import { FigureCard, FigureRow } from "@/components/demos/FigureCards";
import { Under } from "@/components/demos/Under";
import { useTemplateDensity, useTemplateTableSize } from "@/components/templates/TemplateShell/useTemplateLayout";
import type { ScheduleValues } from "@/lib/demos/family/features";
import { AccountMarked } from "./AccountMark";
import { makeChange } from "./act";
import { besidePath } from "./beside";
import { cad, cadRound, shortDate, sum, toCents } from "./money";

/** What a schedule sends in a month, in cents: a weekly one about four and a third times, and one sent once is no month's habit. */
export const monthlyOf = (schedule: Pick<ScheduleValues, "amount" | "cadence">) => Math.round(toCents(schedule.amount) * (schedule.cadence === "Once" ? 0 : schedule.cadence === "Weekly" ? 52 / 12 : schedule.cadence === "Every two weeks" ? 26 / 12 : 1));
const STATUS = { active: { label: "Active", variant: "positive" }, paused: { label: "Paused", variant: "warning" }, cancelled: { label: "Cancelled", variant: "neutral" } } as const;

const COLUMNS: DataTableColumn[] = [
  { key: "name", header: "Transfer", rowHeader: true, sortable: true, width: "13rem", minWidth: 190, pin: "start", locked: true, cellText: "truncate", render: (row) => <Under line={String(row.values.cadence)}>{String(row.values.name)}</Under> },
  { key: "fromName", header: "From", minWidth: 190, cellText: "truncate", render: (row) => <AccountMarked account={String(row.values.from)}>{String(row.values.fromName)}</AccountMarked> },
  { key: "toName", header: "To", minWidth: 190, cellText: "truncate", /* A recipient outside the family has no account to mark: they are named, with how the money reaches them. */
    render: (row) => (row.values.to ? <AccountMarked account={String(row.values.to)}>{String(row.values.toName)}</AccountMarked> : <Under line="Recipient, by e-Transfer">{String(row.values.toName)}</Under>) },
  { key: "amount", header: "Amount", align: "end", width: "9rem", minWidth: 136, sortable: true, render: (row) => cad(String(row.values.amountText)) },
  { key: "next", header: "Next", width: "7.5rem", minWidth: 116, sortable: true, cellText: "nowrap", render: (row) => (row.values.status === "active" ? shortDate(String(row.values.next)) : "") },
  { key: "status", header: "Status", width: "7rem", minWidth: 104, render: (row) => <Badge {...STATUS[row.values.status as keyof typeof STATUS]} /> },
];

export function FamilyScheduled() {
  const size = useTemplateDensity();
  const [tableSize, setTableSize] = useTemplateTableSize();
  const connection = useAppConnection();
  const { records, error } = useAppRecords<ScheduleValues>("schedules");
  const [problem, setProblem] = useState<string | null>(null);
  const loading = !records;
  /* A cancelled schedule is gone from the list: it is never sent again, and its transfers stay in Transactions. */
  const live = useMemo(() => (records ?? []).filter((row) => row.values.status !== "cancelled"), [records]);
  const rows = useMemo<DataTableRow[]>(() => live.map(({ id, values }) => ({ id, values: { ...values, amount: Number(values.amount), amountText: values.amount } })).sort((x, y) => String(x.values.next).localeCompare(String(y.values.next))), [live]);
  const active = live.filter((row) => row.values.status === "active");
  const soonest = [...active].sort((x, y) => x.values.next.localeCompare(y.values.next))[0];
  const edit = useAppAction("change-schedule", { label: "Change a scheduled transfer" });
  const change = (action: string, id: string) => makeChange(connection, action, [id], {}).then(() => setProblem(null), (failure: unknown) => setProblem(failure instanceof Error ? failure.message : "That could not be changed."));
  return (
    <>
      <PageHeader title="Scheduled" breadcrumbFromBar actions={<AppActionButton action="schedule-transfer" label="Schedule transfer" iconLeft="event_repeat" size={size} variant="primary" />} />
      {error || problem ? <Banner variant="error" title={error ?? problem ?? ""} /> : null}
      <FigureRow label="Key figures">
        <FigureCard label="Scheduled" caption="Transfers that repeat" value={String(active.length)} loading={loading} />
        <FigureCard label="Moved a month" caption="By the transfers that repeat" value={cadRound(sum(active.map((row) => monthlyOf(row.values))))} loading={loading} />
        <FigureCard label="Next" caption={soonest ? `${soonest.values.name}, ${cad(soonest.values.amount)}` : "Nothing is scheduled"} value={soonest ? shortDate(soonest.values.next) : ""} loading={loading} />
        <FigureCard label="Paused" caption="Held until they are resumed" value={String(live.length - active.length)} loading={loading} />
      </FigureRow>
      <DataTable
        frameless
        columns={COLUMNS}
        rows={rows}
        loading={loading}
        caption="Scheduled transfers"
        /* A schedule opens beside the page: where it goes, what it has sent, and its actions. */
        rowHref={(row) => besidePath("schedules", row.id)}
        columnMenu
        resizableColumns
        phoneLayout="stack"
        size={tableSize}
        onSizeChange={setTableSize}
        rowActions={(row) => [
          ...(row.values.status !== "cancelled" ? [{ /* reach: action change-schedule */ id: "change", label: "Change", icon: "edit_calendar", onSelect: () => edit.run({ records: [row.id] }) }] : []),
          row.values.status === "active"
            ? { /* reach: action pause-schedule */ id: "pause", label: "Pause", icon: "pause_circle", onSelect: () => void change("pause-schedule", row.id) }
            : { /* reach: action resume-schedule */ id: "resume", label: "Resume", icon: "play_circle", onSelect: () => void change("resume-schedule", row.id) },
          { /* reach: action cancel-schedule */ id: "cancel", label: "Cancel", icon: "event_busy", destructive: true, onSelect: () => void change("cancel-schedule", row.id) },
        ]}
        toolbar={<TableToolbar /* density: follows its DataTable */ labels={{ search: "Search scheduled transfers" }} />}
      />
      {edit.dialog}
    </>
  );
}
