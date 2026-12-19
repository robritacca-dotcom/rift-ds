"use client";

/**
 * Fernwork Studio's Activity page: the log of every change (the engine's,
 * lib/demos/engine/activity.ts, worded in lib/demos/studio/records.ts) as a
 * person reads it. It holds only what was done in this visit, so it opens empty,
 * fills as the demo is used, and empties on a reset. A graph of the last year, filters for who, through
 * what, which feature and whether it stands, then a timeline, each
 * day the start of a stem and its changes beside it in plain sentences. A line opens with who made it: the person's initials, the mark of
 * Rift AI, or the agent's own app logo. Opening a line gives its facts, listed as
 * the change's own card in the chat lists them. The log is read only: a change is
 * undone from its toast, its card or by asking.
 *
 * The same log is the `activity` table Rift AI and an agent read, so "what did
 * Claude change?" is answered from the lines a person sees here.
 */

import React from "react";
import { useAppContext } from "@/lib/demos/engine/context";
import { Avatar } from "rift-ds/components/Avatar/Avatar";
import { Badge } from "rift-ds/components/Badge/Badge";
import { Button } from "rift-ds/components/Button/Button";
import { ContributionGraph } from "rift-ds/components/ContributionGraph/ContributionGraph";
import { Dialog } from "rift-ds/components/Dialog/Dialog";
import { EmptyState } from "rift-ds/components/EmptyState/EmptyState";
import { FilterBar } from "rift-ds/components/FilterBar/FilterBar";
import { Heading } from "rift-ds/components/Heading/Heading";
import { Stack } from "rift-ds/components/Stack/Stack";
import { Text } from "rift-ds/components/Text/Text";
import { Timeline } from "rift-ds/components/Timeline/Timeline";
import { formatRelative } from "rift-ds/format";
import { STUDIO_LOCALE, addDays } from "@/data/studio-ledger";
import { useTemplateDensity } from "@/components/templates/TemplateShell/useTemplateLayout";
import { demoById } from "@/data/demos";
import { PERIODS, inPeriod, type Period } from "@/lib/demos/studio/periods";
import { ACTIVITY_STATE_OPTIONS, activityIn, type StudioActivityRow } from "@/lib/demos/studio/tables";
import BrandMark from "@/components/BrandMark/BrandMark";
import { agentMark } from "../AgentLogo";
import { useStudioRecords } from "./records";
import { StudioPageHeader, pageOf } from "./StudioDemo";
import styles from "./StudioDemo.module.css";

const STUDIO = demoById("studio")!;

/** The days the graph covers: 52 weeks. */
const GRAPH_DAYS = 364;
/** The fewest changes a day needs for the graph's brightest square, so one change is not a busy day. */
const BUSY_DAY = 8;

/** Days shown before the reader asks for more. */
const DAYS_AT_FIRST = 4;
const DAYS_MORE = 7;

const dayText = (day: string) => new Intl.DateTimeFormat(STUDIO_LOCALE, { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`));
const fullDate = (day: string) => new Intl.DateTimeFormat(STUDIO_LOCALE, { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`));
const timeText = (at: string) => new Intl.DateTimeFormat(STUDIO_LOCALE, { timeStyle: "short" }).format(new Date(at));
const whenText = (at: string) => new Intl.DateTimeFormat(STUDIO_LOCALE, { dateStyle: "medium", timeStyle: "short" }).format(new Date(at));
/* An entry's day, in UTC as the studio's records are dated. */
const dayOf = (row: StudioActivityRow) => row.at.slice(0, 10);

/** Who made a change, in a line's first seat: the person's initials for one made on the page, Rift AI's mark, or the agent's own app logo. */
function Source({ row }: { row: StudioActivityRow }) {
  if (row.through === "The page") return <Avatar size="sm" name={row.person} />;
  return (
    <span className={styles.activitySource} role="img" aria-label={row.through}>
      {row.through === "Rift AI" ? <BrandMark /> : agentMark(row.through, "idle").logo}
    </span>
  );
}

const options = (rows: StudioActivityRow[], value: (row: StudioActivityRow) => string | string[]) => [...new Set(rows.flatMap(value))].filter(Boolean).sort().map((entry) => ({ value: entry, label: entry }));
/* What a change can come through, always offered whether used yet or not. MCP is any connected agent; each is listed by name too once more than one has made a change. */
const THROUGH = ["The page", "Rift AI", "MCP"];
const isAgent = (row: StudioActivityRow) => row.through !== "The page" && row.through !== "Rift AI";
const throughOf = (row: StudioActivityRow) => (isAgent(row) ? [row.through, "MCP"] : [row.through]);
const areasOf = (row: StudioActivityRow) => row.area.split(", ");

export function StudioActivity() {
  useAppContext("activity-log");
  const size = useTemplateDensity();
  const { ledger, today } = useStudioRecords();
  const all = activityIn(ledger);
  const agents = options(all.filter(isAgent), (row) => row.through);
  const [filters, setFilters] = React.useState<Record<string, string[]>>({});
  const [days, setDays] = React.useState(DAYS_AT_FIRST);
  const [openId, setOpenId] = React.useState<string | null>(null);

  const picked = (key: string, values: string[]) => !filters[key]?.length || values.some((value) => filters[key].includes(value));
  /* The graph keeps its year whatever the date filter says; the list below it follows the filter. */
  const period = filters.date?.[0] as Period | undefined;
  const inYear = all.filter((row) => picked("person", [row.person]) && picked("through", throughOf(row)) && picked("area", areasOf(row)) && picked("state", [row.state]));
  const rows = period ? inYear.filter((row) => inPeriod(dayOf(row), period, today)) : inYear;
  const byDay = new Map<string, StudioActivityRow[]>();
  for (const row of [...rows].sort((a, b) => b.at.localeCompare(a.at))) byDay.set(dayOf(row), [...(byDay.get(dayOf(row)) ?? []), row]);
  const shown = [...byDay].slice(0, days);

  const counts = new Map<string, number>();
  for (const row of inYear) counts.set(dayOf(row), (counts.get(dayOf(row)) ?? 0) + 1);
  const busiest = Math.max(BUSY_DAY, ...counts.values());
  const graph = Array.from({ length: GRAPH_DAYS + 1 }, (_, index) => {
    const date = addDays(today, index - GRAPH_DAYS);
    const count = counts.get(date) ?? 0;
    return { date, count, level: (count ? Math.max(1, Math.ceil((count / busiest) * 4)) : 0) as 0 | 1 | 2 | 3 | 4 };
  });
  const open = openId ? all.find((row) => row.id === openId) : undefined;

  return (
    <>
      <StudioPageHeader title="Activity" description={pageOf("activity").description} />
      <FilterBar
        size={size}
        aria-label="Filter the activity"
        values={filters}
        onValuesChange={setFilters}
        filters={[
          { id: "person", label: "Person", icon: "person", options: STUDIO.roles.map(({ person }) => ({ value: person, label: person })) },
          { id: "through", label: "Through", icon: "smart_toy", options: [...THROUGH.map((value) => ({ value, label: value })), ...(agents.length > 1 ? agents : [])] },
          { id: "area", label: "Feature", icon: "category", options: STUDIO.features.map(({ label }) => ({ value: label, label })) },
          { id: "state", label: "State", icon: "flag", options: ACTIVITY_STATE_OPTIONS.map(({ value, label }) => ({ value, label })) },
          { id: "date", label: "Date", icon: "calendar_today", multiple: false, options: PERIODS.map(({ value, label }) => ({ value, label })) },
        ]}
      />
      <ContributionGraph
        bare
        days={graph}
        locale={STUDIO_LOCALE}
        showMonthLabels
        showLegend
        caption={`${inYear.length.toLocaleString(STUDIO_LOCALE)} ${inYear.length === 1 ? "change" : "changes"} in the last year`}
        cellLabel={(count, date) => `${count} ${count === 1 ? "change" : "changes"}, ${dayText(date.toISOString().slice(0, 10))}`}
      />
      {shown.length ? (
        <Stack gap="500">
          <Timeline
            variant="company"
            aria-label="Changes by day"
            items={shown.map(([day, entries]) => ({
              logo: <span className={styles.activityDay}>{Number(day.slice(8))}</span>,
              name: (
                <Heading level={2} tier="title-body">
                  {day === today ? `Today, ${fullDate(day)}` : day === addDays(today, -1) ? `Yesterday, ${fullDate(day)}` : fullDate(day)}
                </Heading>
              ),
              content: (
                <ul className={styles.activityList}>
                  {entries.map((row) => (
                    <li key={row.id}>
                      <button type="button" className={styles.activityRow} onClick={() => setOpenId(row.id)}>
                        <Source row={row} />
                        <span className={styles.activityWords}>{row.change}</span>
                        {row.state === "undone" ? <Badge variant="neutral" label="Undone" /> : null}
                        <Text as="span" tier="paragraph-sm" tone="neutral">
                          {day === today ? formatRelative(Date.parse(row.at), { style: "short", locale: STUDIO_LOCALE }) : timeText(row.at)}
                        </Text>
                      </button>
                    </li>
                  ))}
                </ul>
              ),
            }))}
          />
          {byDay.size > days ? (
            <div>
              <Button size={size} variant="secondary" tone="neutral" label="Show earlier days" onClick={() => setDays(days + DAYS_MORE)} />
            </div>
          ) : null}
        </Stack>
      ) : !all.length ? (
        <EmptyState icon="history" title="No activity yet" description="Changes you, Rift AI or an agent make show here as they happen." size={size} />
      ) : (
        <EmptyState icon="history" title="No changes match" description="Clear a filter to see more of the log." size={size} action={<Button size={size} variant="secondary" tone="neutral" label="Clear filters" onClick={() => setFilters({})} />} />
      )}
      {open ? (
        <Dialog
          open
          onOpenChange={(next) => !next && setOpenId(null)}
          size="sm"
          title={open.change}
        >
          <dl className={styles.activityFacts}>
            {[
              ...open.facts,
              ["Person", open.person],
              ["Through", isAgent(open) ? `${open.through}, over MCP` : open.through],
              ...(open.allowed ? [["Permission", open.allowed]] : []),
              ["When", whenText(open.at)],
              ...(open.state === "undone" ? [["State", "Undone"]] : []),
            ].map(([label, value], index) => (
              <React.Fragment key={index}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </React.Fragment>
            ))}
          </dl>
        </Dialog>
      ) : null}
    </>
  );
}
