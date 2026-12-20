"use client";

/**
 * What each Fernwork Studio page opens with: its own data, drawn in the form
 * that suits it, so no two pages start alike. Home is a board of cards; a list
 * page has a row of them above its table, except Clients, whose table already
 * ranks who owes what and so opens with its totals as plain stats (StudioDemo.tsx). Every number comes from
 * lib/demos/studio/figures.ts, which Rift AI and an agent read too, over the
 * ledger with the visit's changes laid on it, so a change made anywhere moves
 * the charts as it moves the table. A row reports itself as the registry part
 * it is, and a card worked out from a feature its reader may not see is left
 * out, the rest taking its room.
 */
import React from "react";
import { StudioLink as Link } from "./StudioLink";
import { AreaChart } from "rift-ds/components/Chart/AreaChart";
import { BarChart } from "rift-ds/components/Chart/BarChart";
import { ComboChart } from "rift-ds/components/Chart/ComboChart";
import { PieChart } from "rift-ds/components/Chart/PieChart";
import { StackedBarChart } from "rift-ds/components/Chart/StackedBarChart";
import { Gauge } from "rift-ds/components/Gauge/Gauge";
import { Heading } from "rift-ds/components/Heading/Heading";
import { LegendTile } from "rift-ds/components/LegendTile/LegendTile";
import { Meter } from "rift-ds/components/Meter/Meter";
import { Panel } from "rift-ds/components/Panel/Panel";
import { Stat } from "rift-ds/components/Stat/Stat";
import { Text } from "rift-ds/components/Text/Text";
import { WidgetRow } from "rift-ds/components/Widget/Widget";
import { formatMoney, sumDecimal } from "rift-ds/format";
import { useTemplateDensity } from "@/components/templates/TemplateShell/useTemplateLayout";
import { EXPENSE_CATEGORIES, STUDIO_CURRENCY, STUDIO_LOCALE, STUDIO_SERVICES, aging, outstanding, paidWithin, unbilledMinutes, type StudioLedger } from "@/data/studio-ledger";
import { useAppContext } from "@/lib/demos/engine/context";
import { canRead } from "@/lib/demos/engine/permissions";
import {
  billedByMonth,
  cashByMonth,
  daysToPay,
  estimatePipeline,
  hoursByPerson,
  hoursByProject,
  hoursByWeek,
  openByStatus,
  owedSplit,
  paidByMethod,
  quotedByMonth,
  spending,
  spentByMonth,
  timeByService,
  readyToBill,
} from "@/lib/demos/studio/figures";
import { ClientMark } from "./ClientMark";
import { useStudioRecords } from "./records";
import styles from "./StudioVisuals.module.css";

/** A row's charts are one height, so their cards line up and the table stays near the top. */
const ROW_HEIGHT = 180;
const HOME_HEIGHT = 240;

const money = (value: string | number) => formatMoney(String(value), { currency: STUDIO_CURRENCY, locale: STUDIO_LOCALE });
const axisMoney = (value: number) => formatMoney(String(value), { currency: STUDIO_CURRENCY, locale: STUDIO_LOCALE, notation: "compact" });
const count = (n: number) => n.toLocaleString(STUDIO_LOCALE);
const hours = (n: number) => `${(Math.round(n * 10) / 10).toLocaleString(STUDIO_LOCALE)} h`;
const shortDay = new Intl.DateTimeFormat(STUDIO_LOCALE, { month: "short", day: "numeric", timeZone: "UTC" });
const dayText = (date: string) => shortDay.format(new Date(`${date}T00:00:00Z`));
const series = (n: number) => `var(--color-chart-series-${n})`;

/** A card in a row: how much of it the card takes, and the features its numbers need. */
interface Card {
  id: string;
  /** Takes twice the room of an ordinary card. */
  wide?: boolean;
  needs?: readonly string[];
  node: React.ReactNode;
}

/** A row of cards, folding to one a line as it narrows. */
function Row({ label, cards }: { label: string; cards: Card[] }) {
  const { access } = useStudioRecords();
  const seen = cards.filter((card) => (card.needs ?? []).every((feature) => canRead(access, feature)));
  if (!seen.length) return null;
  return (
    <section className={styles.row} aria-label={label}>
      {seen.map((card) => (
        <div key={card.id} className={card.wide ? styles.wide : styles.narrow}>
          {card.node}
        </div>
      ))}
    </section>
  );
}

/** A list page's row, reported as the registry part it is. */
function PartRow({ part, ...row }: { part: string; label: string; cards: Card[] }) {
  useAppContext(part);
  return <Row {...row} />;
}

/** A card that is a registry part of its own. */
function Part({ id, children }: { id: string; children: React.ReactNode }) {
  useAppContext(id);
  return children;
}

/** One total as a bar cut into its shares, each named with its own figure under it, so a share is never told by its colour alone. */
function SplitBar({ label, parts }: { label: string; parts: { label: string; value: number; text: string; swatch: string }[] }) {
  const density = useTemplateDensity();
  return (
    <div className={styles.split}>
      <Meter size={density} aria-label={label} parts={parts.map((part) => ({ label: part.label, value: part.value, valueText: part.text, color: part.swatch }))} locale={STUDIO_LOCALE} />
      <div className={styles.splitLegend}>
        {parts.map((part) => (
          <LegendTile key={part.label} label={part.label} value={part.text} swatch={part.swatch} />
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ Home */

function CashCard({ ledger }: { ledger: StudioLedger }) {
  const { access } = useStudioRecords();
  const spends = canRead(access, "expenses");
  return (
    <Part id="cash-chart">
      <Panel bordered surface="glass">
        <AreaChart
          bare
        title={spends ? "Money in and out" : "Money in"}
        subtitle="Last 12 months"
        data={cashByMonth(ledger).map((row) => ({ month: row.month, received: Number(row.received), spent: Number(row.spent) }))}
        xKey="month"
        series={[{ dataKey: "received", label: "Received", color: series(1) }, ...(spends ? [{ dataKey: "spent", label: "Spent", color: series(4) }] : [])]}
        height={HOME_HEIGHT}
        locale={STUDIO_LOCALE}
        yAxisFormatter={axisMoney}
      />
      </Panel>
    </Part>
  );
}

function OwedCard({ ledger }: { ledger: StudioLedger }) {
  const { access } = useStudioRecords();
  const { total, overdue, notDue, drafts } = owedSplit(ledger);
  return (
    <Part id="studio-kpis">
      <Panel bordered surface="glass" className={styles.card}>
        <Stat captionPlacement="label" icon="account_balance_wallet" caption="On open invoices" value={money(total)} label="Outstanding" />
        <SplitBar
          label="Outstanding"
          parts={[
            { label: "Not due yet", value: Number(notDue), text: money(notDue), swatch: series(1) },
            { label: "Overdue", value: Number(overdue), text: money(overdue), swatch: series(4) },
          ]}
        />
        <Text tier="paragraph-sm" tone="neutral">
          {canRead(access, "payments") ? `${money(paidWithin(ledger, 30))} came in over the last 30 days. ` : ""}
          {drafts === 1 ? "1 draft waits to be sent." : `${count(drafts)} drafts wait to be sent.`}
        </Text>
      </Panel>
    </Part>
  );
}

function AgingCard({ ledger }: { ledger: StudioLedger }) {
  return (
    <Part id="aging-chart">
      <Panel bordered surface="glass">
        <BarChart
          bare
        title="What clients owe, by how late"
        subtitle="Open invoices, as of today"
        data={aging(ledger).map(({ bucket, amount }) => ({ bucket, amount: Number(amount) }))}
        xKey="bucket"
        yKey="amount"
        dataLabel="Owed"
        height={HOME_HEIGHT}
        locale={STUDIO_LOCALE}
        yAxisFormatter={axisMoney}
      />
      </Panel>
    </Part>
  );
}

function WorkCard({ ledger }: { ledger: StudioLedger }) {
  return (
    <Part id="work-chart">
      <Panel bordered surface="glass">
        <PieChart
          bare
        title="Where the hours go"
        subtitle="By kind of work, last 4 weeks"
        data={timeByService(ledger).map((row) => ({ name: row.name, value: row.hours, color: series(STUDIO_SERVICES.findIndex((service) => service.id === row.id) + 1) }))}
        innerRadius="58%"
        outerRadius="85%"
        height={ROW_HEIGHT}
        locale={STUDIO_LOCALE}
      />
      </Panel>
    </Part>
  );
}

function WonCard({ ledger }: { ledger: StudioLedger }) {
  const { winRate, out } = estimatePipeline(ledger);
  return (
    <Part id="win-rate">
      <Panel bordered surface="glass">
        <Gauge
          bare  title="Estimates won" subtitle={`${money(out.value)} out now`} value={winRate} formatValue={(value) => `${value}%`} label="Of those decided" size={HOME_HEIGHT - 40} tone="positive" />
      </Panel>
    </Part>
  );
}

const READY_SHOWN = 6;

/** Finished work no invoice carries yet, at the studio's rates: the money still to ask for, beside the overdue money already asked for. */
function ReadyCard({ ledger }: { ledger: StudioLedger }) {
  const density = useTemplateDensity();
  const { total, projects } = readyToBill(ledger);
  const most = Math.max(1, ...projects.map((project) => Number(project.value)));
  return (
    <Part id="ready-card">
      <Panel bordered surface="glass">
        <Stat captionPlacement="label" icon="hourglass_top" caption={`${hours(unbilledMinutes(ledger) / 60)} not on an invoice yet`} value={money(total)} label="Ready to bill" />
        <div className={styles.meters}>
          {projects.slice(0, READY_SHOWN).map((project) => (
            <Meter key={project.id} size={density} label={`${project.name}, ${project.client}`} value={Number(project.value)} max={most} showValue valueText={money(project.value)} locale={STUDIO_LOCALE} />
          ))}
        </div>
      </Panel>
    </Part>
  );
}

/** Home's board: the money over the year and what is owed now, then the overdue invoices beside the work ready to bill, then how late the rest is, where the time goes and how estimates do. */
export function HomeBoard({ ledger, overdue }: { ledger: StudioLedger; /** The overdue invoices' own card, which holds the page's table and its action. */ overdue: React.ReactNode }) {
  return (
    <div className={styles.board}>
      <Row
        label="The studio's money"
        cards={[
          { id: "cash", wide: true, needs: ["payments"], node: <CashCard ledger={ledger} /> },
          { id: "owed", needs: ["invoices"], node: <OwedCard ledger={ledger} /> },
        ]}
      />
      <Row
        label="Overdue and ready to bill"
        cards={[
          { id: "overdue", wide: true, needs: ["invoices"], node: overdue },
          { id: "ready", needs: ["time"], node: <ReadyCard ledger={ledger} /> },
        ]}
      />
      <Row
        label="Lateness, the team's time and estimates"
        cards={[
          { id: "aging", wide: true, needs: ["invoices"], node: <AgingCard ledger={ledger} /> },
          { id: "work", needs: ["time"], node: <WorkCard ledger={ledger} /> },
          { id: "won", needs: ["estimates"], node: <WonCard ledger={ledger} /> },
        ]}
      />
    </div>
  );
}

/* ------------------------------------------------------------ the list pages */

const PROJECTS_SHOWN = 6;

/** Projects: the active projects ranked by their hours, each bar cut into billed and not. */
export function ProjectsRow({ ledger, pathOf }: { ledger: StudioLedger; pathOf: (project: string) => string }) {
  const density = useTemplateDensity();
  const projects = hoursByProject(ledger);
  const top = projects.slice(0, PROJECTS_SHOWN);
  const most = Math.max(1, ...top.map((project) => project.billed + project.unbilled));
  const unbilled = unbilledMinutes(ledger) / 60;
  const logged = projects.reduce((total, project) => total + project.billed + project.unbilled, 0);
  return (
    <PartRow
      part="project-kpis"
      label="Hours by project"
      cards={[
        {
          id: "hours",
          wide: true,
          needs: ["time"],
          node: (
            <Panel bordered>
              <div className={styles.rankedHead}>
                <Heading level={2} tier="title-body">
                  Busiest projects
                </Heading>
                <div className={styles.keys} aria-hidden="true">
                  <span className={styles.key}>
                    <span className={styles.dot} style={{ backgroundColor: series(1) }} />
                    Billed
                  </span>
                  <span className={styles.key}>
                    <span className={styles.dot} style={{ backgroundColor: series(3) }} />
                    Unbilled
                  </span>
                </div>
              </div>
              <ol className={styles.ranked}>
                {top.map((project) => (
                  <li key={project.id} className={styles.rankedRow}>
                    <span className={styles.rankedName}>
                      <Link href={pathOf(project.id)}>{project.name}</Link>
                      <span className={styles.rankedClient}>{project.client}</span>
                    </span>
                    <Meter
                      size={density}
                      className={styles.rankedBar}
                      aria-label={project.name}
                      max={most}
                      locale={STUDIO_LOCALE}
                      parts={[
                        { label: "billed", value: project.billed, valueText: hours(project.billed), color: series(1) },
                        { label: "unbilled", value: project.unbilled, valueText: hours(project.unbilled), color: series(3) },
                      ]}
                    />
                    <span className={styles.rankedValue}>{hours(project.billed + project.unbilled)}</span>
                  </li>
                ))}
              </ol>
            </Panel>
          ),
        },
        {
          id: "unbilled",
          needs: ["time"],
          node: (
            <Panel bordered className={styles.card}>
              <Stat captionPlacement="label" icon="hourglass_top" caption="Last 12 weeks" value={hours(unbilled)} label="Waiting to be billed" />
              <Meter size={density} label="Share already billed" value={Math.max(0, logged - unbilled)} max={Math.max(1, logged)} showValue variant="positive" locale={STUDIO_LOCALE} />
              <Text tier="paragraph-sm" tone="neutral">
                {`${count(projects.length)} of ${count(ledger.projects.length)} projects are active.`}
              </Text>
            </Panel>
          ),
        },
      ]}
    />
  );
}

/** Timesheet: twelve weeks of hours, billed and not, beside who logged the picked week's. */
export function TimesheetRow({ ledger, days, period }: { ledger: StudioLedger; days: readonly string[]; /** The week, in words. */ period: string }) {
  const density = useTemplateDensity();
  const people = hoursByPerson(ledger, days);
  const total = people.reduce((sum, row) => sum + row.hours, 0);
  return (
    <PartRow
      part="timesheet-kpis"
      label="The team's time"
      cards={[
        {
          id: "week",
          node: (
            <Panel bordered className={styles.card}>
              <Stat captionPlacement="label" icon="timer" caption={period} value={hours(total)} label="Logged" />
              <div className={styles.meters}>
                {people.map((row) => (
                  <Meter key={row.person} size={density} label={row.person} value={row.hours} max={Math.max(1, total)} showValue valueText={hours(row.hours)} locale={STUDIO_LOCALE} />
                ))}
              </div>
            </Panel>
          ),
        },
        {
          id: "weeks",
          wide: true,
          node: (
            <StackedBarChart
              title="Hours by week"
              subtitle={`Last 12 weeks, ${hours(unbilledMinutes(ledger) / 60)} not billed yet`}
              data={hoursByWeek(ledger)}
              xKey="week"
              series={[
                { dataKey: "billed", label: "Billed", color: series(1) },
                { dataKey: "unbilled", label: "Unbilled", color: series(3) },
              ]}
              height={ROW_HEIGHT + 40}
              locale={STUDIO_LOCALE}
              yAxisFormatter={hours}
            />
          ),
        },
      ]}
    />
  );
}

const WAITING_SHOWN = 4;

/** Estimates: what was quoted each month and how it turned out, beside the ones waiting on an answer. */
export function EstimatesRow({ ledger, pathOf }: { ledger: StudioLedger; pathOf: (estimate: string) => string }) {
  const { accepted, decided, waiting, out } = estimatePipeline(ledger);
  const names = new Map(ledger.clients.map((client) => [client.id, client.name]));
  return (
    <PartRow
      part="estimate-kpis"
      label="How estimates do"
      cards={[
        {
          id: "months",
          wide: true,
          node: (
            <StackedBarChart
              title="Quoted by month"
              subtitle={`Last 12 months. ${count(accepted)} of the ${count(decided)} decided so far were accepted.`}
              data={quotedByMonth(ledger).map((row) => ({ month: row.month, accepted: Number(row.accepted), waiting: Number(row.waiting), lost: Number(row.lost) }))}
              xKey="month"
              series={[
                { dataKey: "accepted", label: "Accepted", color: series(2) },
                { dataKey: "waiting", label: "Waiting", color: series(1) },
                { dataKey: "lost", label: "Declined or expired", color: series(4) },
              ]}
              height={ROW_HEIGHT + 20}
              locale={STUDIO_LOCALE}
              yAxisFormatter={axisMoney}
            />
          ),
        },
        {
          id: "waiting",
          node: (
            <Panel bordered className={styles.card}>
              <Stat captionPlacement="label" icon="outgoing_mail" caption={out.count === 1 ? "On 1 estimate" : `On ${count(out.count)} estimates`} value={money(out.value)} label="Waiting on an answer" />
              {waiting.length ? (
                <div>
                  {waiting.slice(0, WAITING_SHOWN).map((estimate) => {
                    const client = names.get(estimate.client) ?? "";
                    return <WidgetRow key={estimate.id} href={pathOf(estimate.id)} linkComponent={Link} leading={<ClientMark name={client} />} title={client} description={`${estimate.id}, valid until ${dayText(estimate.validUntil)}`} meta={money(estimate.total)} chevron={false} />;
                  })}
                </div>
              ) : null}
            </Panel>
          ),
        },
      ]}
    />
  );
}

/** Invoices: what is owed by where it stands, beside what was billed and received each month. */
export function InvoicesRow({ ledger }: { ledger: StudioLedger }) {
  const open = openByStatus(ledger);
  return (
    <PartRow
      part="invoice-kpis"
      label="Where the invoices stand"
      cards={[
        {
          id: "open",
          node: (
            <Panel bordered className={styles.card}>
              <Stat captionPlacement="label" icon="receipt_long" caption={`${count(open.reduce((n, row) => n + row.count, 0))} open`} value={money(outstanding(ledger))} label="Still to come in" />
              <SplitBar label="Still to come in" parts={open.map((row, i) => ({ label: row.label, value: Number(row.amount), text: money(row.amount), swatch: series(i + 1) }))} />
            </Panel>
          ),
        },
        {
          id: "months",
          wide: true,
          needs: ["payments"],
          node: (
            <Part id="billing-chart">
              <ComboChart
                title="Billed and received"
                subtitle="By month, last 12 months"
                data={billedByMonth(ledger).map((row) => ({ month: row.month, billed: Number(row.billed), received: Number(row.received) }))}
                xKey="month"
                barKey="billed"
                barLabel="Billed"
                lineKey="received"
                lineLabel="Received"
                /* Both are money, so they share one axis. */
                secondaryAxis={false}
                height={ROW_HEIGHT + 40}
                locale={STUDIO_LOCALE}
                yAxisFormatter={axisMoney}
              />
            </Part>
          ),
        },
      ]}
    />
  );
}

/** Payments: what came in lately, how long clients take, and how they pay. */
export function PaymentsRow({ ledger }: { ledger: StudioLedger }) {
  const { buckets, average } = daysToPay(ledger);
  const methods = paidByMethod(ledger);
  return (
    <PartRow
      part="payment-kpis"
      label="How payments arrive"
      cards={[
        {
          id: "days",
          wide: true,
          needs: ["invoices"],
          node: <BarChart title={`Paid in ${count(average)} days, on average`} subtitle="Invoices by days from issued to paid" data={buckets} xKey="days" yKey="invoices" dataLabel="Invoices" barColor={series(2)} height={ROW_HEIGHT + 20} locale={STUDIO_LOCALE} />,
        },
        {
          id: "methods",
          node: <PieChart title={`${money(sumDecimal(methods.map((row) => row.amount)))} received`} subtitle={`Last 12 months, by method. ${money(paidWithin(ledger, 30))} of it in the last 30 days.`} data={methods.map((row) => ({ name: row.label, value: Number(row.amount) }))} innerRadius="55%" outerRadius="85%" height={ROW_HEIGHT} locale={STUDIO_LOCALE} />,
        },
      ]}
    />
  );
}

/** Expenses: each month's spending cut by category, and how many receipts are on file. */
export function ExpensesRow({ ledger }: { ledger: StudioLedger }) {
  const density = useTemplateDensity();
  const { month, year, total, receipts } = spending(ledger);
  const missing = total - receipts;
  return (
    <PartRow
      part="expense-kpis"
      label="Where the money goes"
      cards={[
        {
          id: "receipts",
          node: (
            <Panel bordered className={styles.card}>
              <Stat captionPlacement="label" icon="shopping_cart" caption="Last 30 days" value={money(month)} label="Spent" />
              <Meter size={density} label="Receipts on file" value={receipts} max={Math.max(1, total)} showValue valueText={`${count(receipts)} of ${count(total)}`} variant={missing ? "warning" : "positive"} locale={STUDIO_LOCALE} />
              <Text tier="paragraph-sm" tone="neutral">
                {missing === 0 ? "Every expense has its receipt." : missing === 1 ? "1 receipt to find and file." : `${count(missing)} receipts to find and file.`}
              </Text>
            </Panel>
          ),
        },
        {
          id: "months",
          wide: true,
          node: (
            <StackedBarChart
              title={`${money(year)} spent`}
              subtitle="By category, last 12 months"
              data={spentByMonth(ledger).map((row) => ({ month: row.month, ...Object.fromEntries(EXPENSE_CATEGORIES.map((category) => [category, Number(row[category])])) }))}
              xKey="month"
              series={EXPENSE_CATEGORIES.map((category, i) => ({ dataKey: category, label: category, color: series(i + 1) }))}
              height={ROW_HEIGHT + 40}
              locale={STUDIO_LOCALE}
              yAxisFormatter={axisMoney}
            />
          ),
        },
      ]}
    />
  );
}
