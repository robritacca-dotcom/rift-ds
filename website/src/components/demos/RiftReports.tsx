"use client";

/**
 * A report of the Rift demo: its figures, a chart and a table that adds up,
 * worked out from the orders as the visit's edits leave them each time it is
 * drawn (lib/demos/rift-reports.ts), under the dates, comparison and storefront
 * it is set to. Every setting is one of the report's own fields
 * (report-settings.ts), so the filters here, the Customise form, Rift AI's
 * build_report and an agent all set the same thing. What is changed stays for
 * the visit; Save keeps it as a report of its own, by the same action and with
 * the same Undo as any other change. A line opens the orders it counts.
 *
 * The list of reports is the shell's side panel, beside the rail (RiftDemo.tsx).
 */

import { useId, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAppControl } from "rift-ds/behaviors/AppControls";
import { BarChart } from "rift-ds/components/Chart/BarChart";
import { LineChart } from "rift-ds/components/Chart/LineChart";
import { StackedBarChart } from "rift-ds/components/Chart/StackedBarChart";
import { Button } from "rift-ds/components/Button/Button";
import { Dialog } from "rift-ds/components/Dialog/Dialog";
import { EmptyState } from "rift-ds/components/EmptyState/EmptyState";
import { Panel } from "rift-ds/components/Panel/Panel";
import { Stack } from "rift-ds/components/Stack/Stack";
import { Table, type TableRow } from "rift-ds/components/Table/Table";
import { TableToolbar } from "rift-ds/components/TableToolbar/TableToolbar";
import { Text } from "rift-ds/components/Text/Text";
import { useToast } from "rift-ds/components/Toast/Toast";
import { useOrderEdits } from "@/components/templates/MerchantSales/orderEdits";
import { useOrderAction } from "@/components/templates/MerchantSales/useOrderAction";
import { downloadFile } from "@/lib/download-file";
import { RIFT_ACTIONS } from "@/lib/order-actions";
import { useTemplateDensity, useTemplateTableSize } from "@/components/templates/TemplateShell/useTemplateLayout";
import { useAppContext } from "@/lib/demos/engine/context";
import { recordIdNamed, reportNameProblem, savingAs, slugOf, suggestedReportName } from "@/lib/demos/rift-catalogue";
import { CUSTOM, REPORTS_PATH, REPORT_FIELDS, REPORT_FIELD_IDS, REPORT_FILTERS, REPORT_SHAPE, DRAFT, NO_ROOM, REPORT_DEFAULTS, UNSAVED_NAME, isAsOfToday, isSavedId, reportAbout, reportName, reportPath, reportSettings, sameSetting, settingLabel, type ReportField, type ReportSettings } from "@/lib/demos/report-settings";
import { cellText, figureMove, figureText, reportCsv, runReport, type ReportChart, type ReportFigure, type ReportResult } from "@/lib/demos/rift-reports";
import { axisDollars } from "@/lib/demos/rollups";
import type { ParamSpec } from "@/lib/demos/engine/params";
import { Arrives, arrivalBlock } from "./arrival";
import { FigureCard, FigureRow } from "./FigureCards";
import { Marked, withMark } from "./BusinessMark";
import { ParamForm } from "./ParamForm";
import { reportIndexFigures } from "@/lib/demos/report-index";
import { DemoTableView, ThreeFigures } from "./RollupPages";
import { useChatWidget } from "rift-ds/chat";
import { ReportNameForm } from "./ReportNameForm";
import { DemoPageHeader, useDemo } from "./RiftDemo";
import { NarrowedLink } from "./RiftVisuals";
import { useEditedRows } from "./StatBand";
import { useReport } from "./useReports";
import { CardHead } from "./visuals";
import styles from "./RiftReports.module.css";

const LOCALE = "en-US";
const CHART_HEIGHT = 260;
/** Room for a line's name on one line, beside however many months there are. */
const NAME_WIDTH = "11rem";
/** The places a report holds while it is worked out. */
const HELD_FIGURES = 4;
const HELD_LINES = 8;
/** The settings that have a filter of their own over the report; the rest are in its form. */
const FILTERS_SHOWN = ["dates", "compare", "storefront"] as const satisfies readonly ReportField[];

/** One of the settings in the report's bar, registered as a control so Rift AI and an agent set it as a person does, folded away or not. It draws nothing: the bar draws the dropdown. */
function ReportControl({ field, value, onChange }: { field: (typeof FILTERS_SHOWN)[number]; value: string | string[]; onChange: (value: string) => void }) {
  const { label, options, description } = REPORT_FIELDS[field];
  const choices = options.map((option) => option.value as string);
  const several = Array.isArray(value);
  useAppControl({ id: `report.${field}`, label: `Report: ${label.toLowerCase()}`, does: description, values: several ? { kind: "list", max: choices.length, of: choices } : choices, value: String(value), valueLabel: (next) => settingLabel(field, several ? next.split(",") : next), set: onChange });
  return null;
}

function ReportStat({ figure, against, captioned, loading }: { figure?: ReportFigure; against: string; /** Whether the report's cards carry a line under their figure, known before the figures are. */ captioned: boolean; loading: boolean }) {
  const move = figure ? figureMove(figure) : null;
  return <FigureCard label={figure?.label} value={figure ? figureText(figure) : ""} caption={captioned ? (figure?.caption ?? (move ? `Against ${against}` : undefined)) : null} loading={loading} delta={move?.text} trend={move ? (move.up ? "up" : "down") : undefined} better={!move || figure!.good === "neither" ? null : (move.up ? "up" : "down") === figure!.good} />;
}

function ReportDrawing({ chart, loading }: { chart: ReportChart | null; loading: boolean }) {
  if (!chart && !loading) return null;
  const write = (value: number) => cellText(value, chart?.format ?? "money");
  const shared = { bare: true, loading, height: CHART_HEIGHT, xKey: "label", data: chart?.data ?? [], yAxisFormatter: chart?.format === "money" ? axisDollars : write, valueFormatter: write, locale: LOCALE, drawingLabel: chart?.title };
  const series = (chart?.series ?? []).map(({ key, label }) => ({ dataKey: key, label }));
  return (
    <Panel bordered>
      <CardHead title={chart?.title ?? " "} note="" />
      {chart?.kind === "line" ? <LineChart {...shared} series={series} /> : series.length > 1 ? <StackedBarChart {...shared} series={series} stacked={false} /> : <BarChart {...shared} yKey={series[0]?.dataKey ?? "now"} dataLabel={series[0]?.label} />}
    </Panel>
  );
}

function ReportTable({ result, loading, size }: { result: ReportResult; loading: boolean; size: "default" | "compact" }) {
  const { openPage } = useDemo();
  const rows = result.rows.map((row): TableRow => ({
    id: row.id,
    variant: row.kind === "heading" || row.kind === "subtotal" ? "heading" : row.kind === "total" ? "total" : "default",
    cells: {
      name: (
        <span className={row.under ? `${styles.name} ${styles.under}` : styles.name}>
          {row.filters ? (
            <Marked name={row.label}>
              <NarrowedLink page="orders" change={{ filters: row.filters }} openPage={openPage}>
                {row.label}
              </NarrowedLink>
            </Marked>
          ) : (
            row.label
          )}
        </span>
      ),
      ...Object.fromEntries(result.columns.map(({ key, format }) => [key, cellText(row.values[key], row.format ?? format)])),
    },
  }));
  return (
    <Table
      size={size}
      frameless
      rowLinks
      pinFirstColumn
      /* The months over it and the total under it stay on screen, as the demo's other tables hold theirs. */
      stickyToPage
      loading={loading}
      caption={result.title}
      captionHidden
      columns={[{ key: "name", header: result.first, rowHeader: true, width: NAME_WIDTH }, ...result.columns.map(({ key, label }) => ({ key, header: label, align: "end" as const, noWrap: true }))]}
      rows={loading ? Array.from({ length: HELD_LINES }, (_, at) => ({ id: String(at), cells: {} })) : rows}
    />
  );
}

/** The form's fields for a report set this way: only what it takes. Its name is asked for when it is saved (NameForm). */
function specFor(settings: ReportSettings): ParamSpec {
  const left: readonly ReportField[] = ["naming", ...(settings.report === CUSTOM ? [] : REPORT_SHAPE), ...(isAsOfToday(settings.report) ? (["dates", "compare"] as const) : [])];
  return Object.fromEntries(REPORT_FIELD_IDS.filter((field) => !left.includes(field)).map((field) => [field, REPORT_FIELDS[field]]));
}

/** Everything a report can be set to, as one form: the way a new one is built, and any is changed. */
function ReportForm({ start, isNew, onApply, onClose }: { start: ReportSettings; isNew: boolean; onApply: (settings: ReportSettings) => void; onClose: () => void }) {
  const size = useTemplateDensity();
  const [given, setGiven] = useState<Record<string, unknown>>({ ...start });
  const settings = reportSettings(given);
  return (
    <Dialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={isNew ? "New report" : "Customise report"}
      description={`${reportName(settings)}. ${reportAbout(settings)}`}
      footer={
        <>
          <Button variant="secondary" tone="neutral" size={size} label="Cancel" onClick={onClose} />
          <Button /* reach: tool build_report */ variant="primary" size={size} label="Show report" onClick={() => onApply(settings)} />
        </>
      }
    >
      <ParamForm
        columns={2}
        spec={specFor(settings)}
        values={settings as unknown as Record<string, unknown>}
        /* A report picked by name opens as it always does, under the filters already set. */
        onValuesChange={(next) => setGiven(next.report === settings.report ? next : { report: next.report, ...Object.fromEntries(REPORT_FILTERS.map((field) => [field, settings[field]])) })}
        decorate={withMark}
        locale={LOCALE}
        size={size}
      />
    </Dialog>
  );
}

/** The mark at the start tells a spreadsheet the file is UTF-8. */
const download = (name: string, text: string) => downloadFile(`﻿${text}`, `${name}.csv`, "text/csv");

/** What Create with AI says for the reader. */
const ASK_FOR_REPORT = "Build me a report";

/** /demo/reports: every report in one table, under how many there are, and the way to a new one. */
export function RiftDemoReports() {
  const router = useRouter();
  const { setReportView, showChange } = useDemo();
  const [building, setBuilding] = useState(false);
  const { setOpen, send, streaming } = useChatWidget();
  /* The reader's own words, sent as if typed: Rift AI answers with its questions about what the report should show. */
  const askForOne = () => {
    setOpen(true);
    void send(ASK_FOR_REPORT);
  };
  const { act, dialog } = useOrderAction(showChange);
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null);
  const close = () => setBuilding(false);
  return (
    <>
      <DemoPageHeader title="Reports" />
      <ThreeFigures part="report-kpis" label="Reports" read={reportIndexFigures} />
      <DemoTableView
        id="reports"
        own={{
          primary: { /* reach: tool build_report */ id: "new-report", label: UNSAVED_NAME, icon: "add", onSelect: () => setBuilding(true), menu: [{ /* reach: control chat.message */ id: "new-report-ai", label: "Create with AI", icon: "auto_awesome", disabled: streaming, onSelect: askForOne }] },
          row: ({ id: name, values }) => {
            const id = String(values.id);
            const remove = RIFT_ACTIONS["delete-report"];
            const open = { /* reach: tool open_page */ id: "open", label: "Open report", icon: "open_in_new", onSelect: () => router.push(reportPath(id)) };
            return isSavedId(id)
              ? [
                  open,
                  { /* reach: action edit-report */ id: "rename", label: "Rename", icon: "edit", onSelect: () => setRenaming({ id, name }) },
                  { /* reach: action delete-report */ id: remove.id, label: remove.label, icon: remove.icon, destructive: true, onSelect: () => act("delete-report", [id]) },
                ]
              : [open];
          },
        }}
      />
      {building ? (
        <ReportForm
          start={REPORT_DEFAULTS[CUSTOM]}
          isNew
          onApply={(settings) => {
            const to = settings.report === CUSTOM ? DRAFT : settings.report;
            setReportView(to, { settings });
            router.push(reportPath(to));
            close();
          }}
          onClose={close}
        />
      ) : null}
      {renaming ? (
        <ReportNameForm
          title="Rename report"
          verb="Rename"
          start={renaming.name}
          own={renaming.id}
          onName={(typed) => {
            setRenaming(null);
            if (typed !== renaming.name) act("edit-report", [renaming.id], { name: typed });
          }}
          onClose={() => setRenaming(null)}
        />
      ) : null}
      {dialog}
    </>
  );
}

/** A report's page, by the id in its address. */
export function RiftReport({ id }: { id: string }) {
  useAppContext("report");
  const size = useTemplateDensity();
  const [tableSize, setTableSize] = useTemplateTableSize();
  const note = useId();
  const router = useRouter();
  const { toast } = useToast();
  const { reportViews, setReportView, showChange } = useDemo();
  const { edits } = useOrderEdits();
  const { act, dialog } = useOrderAction(showChange);
  const { settings, opens, changed, missing, called, name, twin } = useReport(id, reportViews);
  const [customising, setCustomising] = useState(false);
  const [naming, setNaming] = useState<"save" | "rename" | null>(null);
  const rows = useEditedRows();
  const waiting = rows.length === 0;
  const result = useMemo(() => runReport(rows, settings), [rows, settings]);
  const exportCsv = () => download(slugOf(name) || slugOf(result.title), reportCsv(result));
  useAppControl(waiting || missing || result.empty ? null : { id: "report.export", label: "Report: export CSV", does: "Downloads the report on screen as a CSV file, to the reader's own device.", values: ["press"], value: "", set: exportCsv });
  const set = (next: ReportSettings) => setReportView(id, { settings: next, called });
  const saved = isSavedId(id);

  const save = (as: string) => {
    const free = recordIdNamed("reports", UNSAVED_NAME, edits);
    if (!free) {
      toast({ variant: "info", description: NO_ROOM });
      return;
    }
    act("add-report", [free], savingAs(settings, as, edits));
    setReportView(id, null);
    router.push(reportPath(free));
  };
  /* One named already, when Rift AI asked what to call it, is saved under that name; any other is asked for one. */
  const askName = () => (called && !reportNameProblem(called, edits) ? save(called) : recordIdNamed("reports", UNSAVED_NAME, edits) ? setNaming("save") : toast({ variant: "info", description: NO_ROOM }));
  const update = () => {
    act("edit-report", [id], Object.fromEntries(REPORT_FIELD_IDS.filter((field) => !sameSetting(settings[field], opens[field])).map((field) => [field, settings[field]])));
    setReportView(id, null);
  };

  if (missing)
    return (
      <>
        <DemoPageHeader title="Report not saved" />
        <EmptyState icon="description" title="This report is not saved any more" description="It was deleted, or its save was undone. Undo from Activity brings it back." size={size} action={<Button size={size} variant="secondary" tone="neutral" label="See the other reports" href={REPORTS_PATH} linkComponent={Link} />} />
        {dialog}
      </>
    );

  const fresh = id === DRAFT;
  const shown = FILTERS_SHOWN.filter((field) => field === "storefront" || !isAsOfToday(settings.report));
  const setField = (field: ReportField, value: string | string[]) => set(reportSettings({ ...settings, [field]: value }));
  const against = settings.compare === "year" ? "the year before" : "the dates before";
  const figures = waiting ? Array.from({ length: HELD_FIGURES }, () => undefined) : result.figures;
  const cards = figures.map((figure, at) => (
    <Arrives key={figure?.label ?? at} order={at}>
      {(loading) => <ReportStat figure={figure} against={against} captioned={isAsOfToday(settings.report) || settings.compare !== "none"} loading={loading} />}
    </Arrives>
  ));
  return (
    <>
      <DemoPageHeader title={name} />
      <Stack as="section" gap="500" aria-label={result.title} {...arrivalBlock}>
        {shown.map((field) => (
          <ReportControl key={field} field={field} value={settings[field]} onChange={(value) => setField(field, value)} />
        ))}
        <TableToolbar /* reach: control appearance.density, control report.open */
          /* density: its own switch sets the table's, as on every table here */
          size={tableSize}
          onSizeChange={setTableSize}
          searchable={false}
          filterable={false}
          labels={{ toolbar: "Report controls", resetPickers: "Clear changes" }}
          pickers={shown.map((field) => ({
            id: field,
            label: REPORT_FIELDS[field].label,
            options: REPORT_FIELDS[field].options.map((option) => withMark({ ...option })),
            changed: !sameSetting(settings[field], opens[field]),
            ...(field === "storefront" ? { multiple: true, values: settings[field], onValuesChange: (values: string[]) => setField(field, values) } : { value: settings[field], onValueChange: (value: string) => setField(field, value) }),
          }))}
          onPickersReset={changed ? () => setReportView(id, null) : undefined}
          secondaryActions={[
            ...(twin ? [{ /* reach: tool open_page */ id: "open", label: "Open saved report", icon: "bookmark", onSelect: () => router.push(reportPath(twin.id)) }] : []),
            ...(saved && changed && !twin ? [{ /* reach: action add-report */ id: "save-new", label: "Save as new", icon: "bookmark_add", onSelect: askName }] : []),
            { /* reach: tool build_report */ id: "customise", label: "Customise", icon: "tune", onSelect: () => setCustomising(true) },
            { /* reach: control report.export */ id: "export", label: "Export CSV", icon: "download", disabled: waiting || result.empty, onSelect: exportCsv },
          ]}
          primaryAction={
            saved && changed
              ? { /* reach: action edit-report */ id: "save", label: "Save changes", icon: "save", onSelect: update }
              : !saved && !twin && (changed || fresh)
                ? { /* reach: action add-report */ id: "save", label: "Save report", icon: "bookmark_add", onSelect: askName }
                : undefined
          }
          moreActions={saved ? [{ /* reach: action edit-report */ id: "rename", label: "Rename", icon: "edit", onSelect: () => setNaming("rename") }, { /* reach: action delete-report */ id: "delete", label: RIFT_ACTIONS["delete-report"].label, icon: RIFT_ACTIONS["delete-report"].icon, destructive: true, onSelect: () => act("delete-report", [id]) }] : []}
        />
        {!waiting && result.empty ? (
          <EmptyState icon="search_off" title="No orders match" description="Nothing was sold with these settings. Try other dates, or take a filter off." size={size} />
        ) : (
          <>
            <FigureRow>{cards}</FigureRow>
            {settings.chart === "shown" ? <Arrives order={4}>{(loading) => <ReportDrawing chart={result.chart} loading={loading} />}</Arrives> : null}
            <Arrives order={5}>{(loading) => <ReportTable result={result} loading={loading} size={tableSize} />}</Arrives>
          </>
        )}
        {result.notes.length ? (
          <Stack gap="100" id={note}>
            {result.notes.map((line) => (
              <Text key={line} tier="paragraph-sm" tone="neutral">
                {line}
              </Text>
            ))}
          </Stack>
        ) : null}
      </Stack>
      {customising ? (
        <ReportForm
          start={settings}
          isNew={false}
          onApply={(next) => {
            /* One of the reports that come with the demo keeps its own address. */
            if (next.report !== CUSTOM && next.report !== id && !saved) {
              setReportView(next.report, { settings: next, called });
              router.push(reportPath(next.report));
            } else if (next.report === CUSTOM && !fresh && !saved) {
              setReportView(DRAFT, { settings: next, called });
              router.push(reportPath(DRAFT));
            } else set(next);
            setCustomising(false);
          }}
          onClose={() => setCustomising(false)}
        />
      ) : null}
      {naming ? (
        <ReportNameForm
          title={naming === "save" ? "Save report" : "Rename report"}
          verb={naming === "save" ? "Save" : "Rename"}
          start={naming === "rename" ? name : (called ?? suggestedReportName(settings, edits))}
          own={naming === "rename" ? id : undefined}
          onName={(typed) => {
            setNaming(null);
            if (naming === "save") save(typed);
            else if (typed !== name) act("edit-report", [id], { name: typed });
          }}
          onClose={() => setNaming(null)}
        />
      ) : null}
      {dialog}
    </>
  );
}
