"use client";

/**
 * Move money: the one place every way of moving it starts from, with what
 * repeats (Scheduled) and who is paid (Recipients) beside it in the rail.
 * Each way is the app's own action, from a Rift account picked in its form:
 * a transfer between the family's accounts, a payment to a saved recipient, a
 * wire, a bill paid ahead of its date, and a transfer set to repeat. Under
 * them, what has moved lately, with where it left and where it went.
 */

import { useMemo } from "react";
import { AppActionButton, useAppRecords } from "rift-ds/app/client";
import { Banner } from "rift-ds/components/Banner/Banner";
import { Grid } from "rift-ds/components/Grid/Grid";
import { Heading } from "rift-ds/components/Heading/Heading";
import { PageHeader } from "rift-ds/components/PageHeader/PageHeader";
import { Panel } from "rift-ds/components/Panel/Panel";
import { Stack } from "rift-ds/components/Stack/Stack";
import { Text } from "rift-ds/components/Text/Text";
import { FigureCard, FigureRow } from "@/components/demos/FigureCards";
import { CardHead } from "@/components/demos/visuals";
import { useTemplateDensity } from "@/components/templates/TemplateShell/useTemplateLayout";
import { FAMILY_TODAY } from "@/data/family-ledger";
import type { AccountValues, RecipientValues, ScheduleValues, TransactionValues } from "@/lib/demos/family/features";
import { riftCash } from "./choices";
import { TransactionsTable } from "./FamilyHome";
import { monthlyOf } from "./FamilyScheduled";
import { cad, cadRound, shortDate, sum, toCents } from "./money";

/* Each way of moving money, in the order a family reaches for them. `from` is the label of the field that picks the Rift account it leaves. */
const WAYS = [
  { action: "send-money", label: "Send", icon: "send", title: "Send to someone", says: "An Interac e-Transfer or PayPal payment to a saved recipient. Arrives within 30 minutes." },
  { action: "move-money", label: "Transfer", icon: "swap_horiz", title: "Transfer between accounts", says: "From a Rift account to any of the family's accounts, at once inside Rift." },
  { action: "pay-bill", label: "Pay a bill", icon: "receipt", title: "Pay a bill", says: "One of the family's bills, paid today from a Rift account, ahead of its date." },
  { action: "send-wire", label: "Wire", icon: "public", title: "Send a wire", says: "To a bank account anywhere, up to $50,000, for a $15 fee." },
] as const;
const MOVED = ["Transfer", "e-Transfer", "PayPal", "Wire", "Bill payment"];

export function FamilyMove() {
  const size = useTemplateDensity();
  const { records: accounts, error } = useAppRecords<AccountValues>("accounts");
  const { records: transactions } = useAppRecords<TransactionValues>("transactions");
  const { records: schedules } = useAppRecords<ScheduleValues>("schedules");
  const { records: recipients } = useAppRecords<RecipientValues>("recipients");
  const loading = !accounts || !transactions || !schedules || !recipients;
  const from = useMemo(() => riftCash(accounts), [accounts]);
  const month = FAMILY_TODAY.slice(0, 7);
  /* What has left an account by one of these ways, newest first. */
  const moved = useMemo(() => [...(transactions ?? [])].filter((row) => MOVED.includes(row.values.method) && toCents(row.values.amount) < 0).sort((x, y) => y.values.date.localeCompare(x.values.date) || y.id.localeCompare(x.id)), [transactions]);
  const thisMonth = moved.filter((row) => row.values.date.startsWith(month));
  const active = (schedules ?? []).filter((row) => row.values.status === "active");
  const next = [...active].sort((x, y) => x.values.next.localeCompare(y.values.next))[0];
  return (
    <>
      <PageHeader title="Move money" breadcrumbFromBar actions={<AppActionButton action="schedule-transfer" label="Schedule transfer" iconLeft="event_repeat" size={size} variant="secondary" tone="neutral" />} />
      {error ? <Banner variant="error" title={error} /> : null}
      <FigureRow label="Key figures">
        <FigureCard label="Moved this month" caption={`${thisMonth.length} transfers and payments`} value={cadRound(-sum(thisMonth.map((row) => toCents(row.values.amount))))} loading={loading} />
        <FigureCard label="Available to send" caption="In the Rift accounts money is sent from" value={cadRound(sum((accounts ?? []).filter((account) => from.some((option) => option.value === account.id)).map((account) => toCents(account.values.balance))))} loading={loading} />
        <FigureCard label="Scheduled a month" caption={next ? `Next: ${next.values.name}, ${shortDate(next.values.next)}` : "Nothing is scheduled"} value={cadRound(sum(active.map((row) => monthlyOf(row.values))))} loading={loading} />
        <FigureCard label="Recipients" caption="Saved to send money to" value={String(recipients?.length ?? 0)} loading={loading} />
      </FigureRow>
      <Grid columns={4} minColumnWidth="14rem">
        {WAYS.map((way, index) => (
          <Panel key={way.action} bordered role="region" aria-label={way.title}>
            {/* Each card's button sits at its foot, so the four line up whatever their text runs to. */}
            <Stack gap="400" justify="between" grow>
              <Stack gap="100">
                <Heading level={2} tier="title-body">
                  {way.title}
                </Heading>
                <Text tier="paragraph-sm" tone="neutral">
                  {way.says}
                </Text>
              </Stack>
              <div>{from.length ? <AppActionButton action={way.action} records={[from[0].value]} recordChoice={{ label: "From", options: from }} label={way.label} iconLeft={way.icon} size={size} variant={index === 0 ? "primary" : "secondary"} tone={index === 0 ? "default" : "neutral"} /> : null}</div>
            </Stack>
          </Panel>
        ))}
      </Grid>
      {/* A regular table on the page, as Transactions draws its own: a list this long is the page's content, not a card on it. */}
      <Stack gap="300" role="region" aria-label="Moved lately">
        <CardHead title="Moved lately" note={moved[0] ? `The last ${Math.min(12, moved.length)}, newest first. Latest: ${cad(String(-Number(moved[0].values.amount)))}` : ""} />
        <TransactionsTable rows={moved.slice(0, 12)} size={size} loading={loading} />
      </Stack>
    </>
  );
}
