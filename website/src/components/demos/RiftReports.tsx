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
import { Dropdown } from "rift-ds/components/Dropdown/Dropdown";
import { DropdownMenu } from "rift-ds/components/DropdownMenu/DropdownMenu";
import { IconButton } from "rift-ds/components/IconButton/IconButton";
import { EmptyState } from "rift-ds/components/EmptyState/EmptyState";
import { Panel } from "rift-ds/components/Panel/Panel";
import { Stack } from "rift-ds/components/Stack/Stack";
import { Table, type TableRow } from "rift-ds/components/Table/Table";
import { Text } from "rift-ds/components/Text/Text";
import { useToast } from "rift-ds/components/Toast/Toast";
import { useOrderEdits } from "@/components/templates/MerchantSales/orderEdits";
import { useOrderAction } from "@/components/templates/MerchantSales/useOrderAction";
import { RIFT_ACTIONS } from "@/lib/order-actions";
import { useTemplateDensity } from "@/components/templates/TemplateShell/useTemplateLayout";
import { useAppContext } from "@/lib/demos/engine/context";
import { recordIdNamed, reportNameProblem, savingAs, slugOf, suggestedReportName } from "@/lib/demos/rift-catalogue";
import { CUSTOM, REPORTS_PATH, REPORT_FIELDS, REPORT_FIELD_IDS, REPORT_SHAPE, DRAFT, NO_ROOM, UNSAVED_NAME, isAsOfToday, isSavedId, reportAbout, reportName, reportPath, reportSettings, settingLabel, type ReportField, type ReportSettings } from "@/lib/demos/report-settings";
import { cellText, figureMove, reportCsv, runReport, type ReportChart, type ReportFigure, type ReportResult } from "@/lib/demos/rift-reports";
import { axisDollars } from "@/lib/demos/rollups";
import type { ParamSpec } from "@/lib/demos/engine/params";
import { Arrives, arrivalBlock } from "./arrival";
import { FigureCard, FigureRow } from "./FigureCards";
import { Marked, withMark } from "./BusinessMark";
import { ParamForm } from "./ParamForm";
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

/** One of a report's settings as a filter over it, registered as a control so Rift AI and an agent set it as a person does. */
function ReportFilter({ field, value, onChange }: { field: (typeof FILTERS_SHOWN)[number]; value: string; onChange: (value: string) => void }) {
  const density = useTemplateDensity();
  const { label, options, description } = REPORT_FIELDS[field];
  useAppControl({ id: `report.${field}`, label: `Report: ${label.toLowerCase()}`, does: description, values: options.map((option) => option.value), value, valueLabel: (next) => settingLabel(field, next), set: onChange });
  return <Dropdown aria-label={label} className={styles.filter} size={density} options={options.map((option) => withMark({ ...option }))} value={value} onValueChange={onChange} />;
}

function ReportStat({ figure, against, loading }: { figure?: ReportFigure; against: string; loading: boolean }) {
  const move = figure ? figureMove(figure) : null;
  return <FigureCard label={figure?.label} value={figure ? cellText(figure.value, figure.format) : ""} caption={figure?.caption ?? (move ? `Against ${against}` : undefined)} loading={loading} delta={move?.text} trend={move ? (move.up ? "up" : "down") : undefined} better={!move || figure!.good === "neither" ? null : (move.up ? "up" : "down") === figure!.good} />;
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

function ReportTable({ result, loading }: { result: ReportResult; loading: boolean }) {
  const density = useTemplateDensity();
  const { openPage } = useDemo();
  const rows = result.rows.map((row): TableRow => ({
    id: row.id,
    variant: row.kind === "heading" || row.kind === "subtotal" ? "heading" : row.kind === "total" ? "total" : "default",
    cells: {
      name: (
        <span className={row.under ? styles.under : undefined}>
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
      size={density}
      bordered
      rowLinks
      pinFirstColumn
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
          <Button variant="primary" size={size} label="Show report" onClick={() => onApply(settings)} />
        </>
      }
    >
      <ParamForm
        columns={2}
        spec={specFor(settings)}
        values={settings as unknown as Record<string, unknown>}
        /* A report picked by name opens as it always does, under the filters already set. */
        onValuesChange={(next) => setGiven(next.report === settings.report ? next : { report: next.report, storefront: settings.storefront, category: settings.category, region: settings.region, segment: settings.segment })}
        decorate={withMark}
        locale={LOCALE}
        size={size}
      />
    </Dialog>
  );
}

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([`﻿${text}`], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${name}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

/** A report's page, by the id in its address. */
export function RiftReport({ id }: { id: string }) {
  useAppContext("report");
  const size = useTemplateDensity();
  const note = useId();
  const router = useRouter();
  const { toast } = useToast();
  const { reportViews, setReportView, building, setBuilding, showChange } = useDemo();
  const { edits } = useOrderEdits();
  const { act, dialog } = useOrderAction(showChange);
  const { settings, opens, changed, missing, called, name, twin } = useReport(id, reportViews);
  const [customising, setCustomising] = useState(false);
  const [naming, setNaming] = useState<"save" | "rename" | null>(null);
  const rows = useEditedRows();
  const waiting = rows.length === 0;
  const result = useMemo(() => runReport(rows, settings), [rows, settings]);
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
    act("edit-report", [id], Object.fromEntries(REPORT_FIELD_IDS.filter((field) => settings[field] !== opens[field]).map((field) => [field, settings[field]])));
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
  const against = settings.compare === "year" ? "the year before" : "the dates before";
  const figures = waiting ? Array.from({ length: HELD_FIGURES }, () => undefined) : result.figures;
  const cards = figures.map((figure, at) => (
    <Arrives key={figure?.label ?? at} order={at}>
      {(loading) => <ReportStat figure={figure} against={against} loading={loading} />}
    </Arrives>
  ));
  return (
    <>
      <DemoPageHeader
        title={name}
        description={result.about}
        actions={
          <>
            {twin ? (
              <Button size={size} variant="secondary" tone="neutral" iconLeft="bookmark" label="Open saved report" href={reportPath(twin.id)} linkComponent={Link} />
            ) : changed || fresh ? (
              <Button size={size} variant={saved ? "secondary" : "primary"} tone={saved ? "neutral" : "default"} iconLeft="bookmark_add" label={saved ? "Save as new" : "Save report"} onClick={askName} />
            ) : null}
            {saved && changed ? <Button size={size} variant="primary" iconLeft="save" label="Save changes" onClick={update} /> : null}
            <Button size={size} variant="secondary" tone="neutral" iconLeft="tune" label="Customise" onClick={() => setCustomising(true)} />
            <Button size={size} variant="secondary" tone="neutral" iconLeft="download" label="Export CSV" disabled={waiting || result.empty} onClick={() => download(slugOf(name) || slugOf(result.title), reportCsv(result))} />
            {saved ? <DropdownMenu trigger={<IconButton icon="more_horiz" variant="secondary" tone="neutral" size={size} label="More actions" />} size={size} items={[{ label: "Rename", icon: "edit", onClick: () => setNaming("rename") }, { label: RIFT_ACTIONS["delete-report"].label, icon: RIFT_ACTIONS["delete-report"].icon, destructive: true, onClick: () => act("delete-report", [id]) }]} /> : null}
          </>
        }
      />
      <Stack as="section" gap="500" aria-label={result.title} {...arrivalBlock}>
        <Stack direction="row" align="center" gap="200" wrap>
          {FILTERS_SHOWN.filter((field) => field === "storefront" || !isAsOfToday(settings.report)).map((field) => (
            <ReportFilter key={field} field={field} value={settings[field]} onChange={(value) => set(reportSettings({ ...settings, [field]: value }))} />
          ))}
          {changed ? <Button size={size} variant="tertiary" tone="neutral" iconLeft="undo" label="Clear changes" onClick={() => setReportView(id, null)} /> : null}
          <Text tier="paragraph-sm" tone="neutral">
            {result.covers}
          </Text>
        </Stack>
        {!waiting && result.empty ? (
          <EmptyState icon="search_off" title="No orders match" description="Nothing was sold with these settings. Try other dates, or take a filter off." size={size} />
        ) : (
          <>
            {/* A statement writes its figures in full, so a card keeps room for nine digits. */}
            <FigureRow minPairWidth="36rem" minCardWidth="17rem">{cards}</FigureRow>
            {settings.chart === "shown" ? <Arrives order={4}>{(loading) => <ReportDrawing chart={result.chart} loading={loading} />}</Arrives> : null}
            <Arrives order={5}>{(loading) => <ReportTable result={result} loading={loading} />}</Arrives>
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
      {customising || (fresh && building) ? (
        <ReportForm
          start={settings}
          isNew={fresh && building}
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
            setBuilding(false);
          }}
          onClose={() => {
            setCustomising(false);
            setBuilding(false);
          }}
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
