"use client";

/**
 * The family demo's Dashboard, drawn as the Shop's is: Rift AI's greeting and
 * composer over the prism in place of a page header (HomeAssistant's own
 * stylesheet and scene), then a section of figure cards and two charts, then
 * the accounts and the latest transactions. Every figure is worked out from
 * the records the app serves (figures.ts); the home's value is the family's
 * own estimate, from the ledger.
 */

import { useMemo, useState } from "react";
import { AppActionButton, useAppRecords } from "rift-ds/app/client";
import { Button } from "rift-ds/components/Button/Button";
import { AreaChart } from "rift-ds/components/Chart/AreaChart";
import { Grid } from "rift-ds/components/Grid/Grid";
import { Heading } from "rift-ds/components/Heading/Heading";
import { Meter } from "rift-ds/components/Meter/Meter";
import { Panel } from "rift-ds/components/Panel/Panel";
import { Stack } from "rift-ds/components/Stack/Stack";
import { Stat } from "rift-ds/components/Stat/Stat";
import { Table } from "rift-ds/components/Table/Table";
import { Text } from "rift-ds/components/Text/Text";
import { AssistantHome } from "@/components/demos/AssistantHome";
import { FigureRow } from "@/components/demos/FigureCards";
import { RecordLink as Link } from "@/components/demos/RecordLink";
import { Under } from "@/components/demos/Under";
import { usePhone } from "@/components/demos/usePhone";
import { useTemplateDensity } from "@/components/templates/TemplateShell/useTemplateLayout";
import { FAMILY_TODAY, MEMBERS } from "@/data/family-ledger";
import { SIGNED_IN, FAMILY_PATH, type AccountValues, type HomeValues, type MonthValues, type TransactionValues } from "@/lib/demos/family/features";
import { startersFor } from "./starters";
import { useFamilyMentions } from "./familyMentions";
import { AccountMarked, PaidBy } from "./AccountMark";
import { BankMark, bankNamed } from "./BankMark";
import { riftCash } from "./choices";
import { ConnectAccount } from "./FamilyConnect";
import { memberGrowth, spendingBy, totalsOf, type TransactionRecord } from "./figures";
import { Amount } from "./Amount";
import styles from "./family.module.css";
import { cad, cadRound, cadShort, longDate, shortDate, toCents } from "./money";

const CASH_KINDS = ["chequing", "savings"];
const INVESTED_KINDS = ["RRSP", "TFSA", "RESP"];

/* The dashboard's own starters, the same three its chat panel lists. */
const HOME_STARTERS = startersFor(FAMILY_PATH).starters;

export function FamilyHome() {
  const size = useTemplateDensity();
  const mentions = useFamilyMentions();
  const { records: accounts } = useAppRecords<AccountValues>("accounts");
  const { records: rows } = useAppRecords<TransactionValues>("transactions");
  const { records: homes } = useAppRecords<HomeValues>("home");
  const { records: months } = useAppRecords<MonthValues>("months");
  const homeValue = toCents(homes?.[0]?.values.value ?? "0");
  const loading = !accounts || !rows || !homes || !months;
  /* Connect account opens the whole flow here: pick the bank, sign in, pick the account, confirm. */
  const [connecting, setConnecting] = useState(false);
  /* Where money can leave from, for the From field of each action here: a Rift chequing or savings account this person controls. Money is only ever sent from Rift. */
  const sendFrom = useMemo(() => riftCash(accounts), [accounts]);
  const { cash, invested, owed, net } = totalsOf(accounts ?? []);
  /* Each person's money over the two years the months cover, one line a member. */
  const growth = useMemo(() => memberGrowth(accounts ?? [], months ?? [], MEMBERS).map((row) => ({ ...row, label: monthLabel(row.month) })), [accounts, months]);
  /* What this month has spent so far, by category, largest first. */
  const spent = useMemo(() => spendingBy(rows ?? [], [FAMILY_TODAY.slice(0, 7)]), [rows]);
  const thisMonth = longDate(FAMILY_TODAY).split(" ")[0];
  const spentTotal = spent.reduce((total, row) => total + row.value, 0) || 1;
  const ordered = [...(accounts ?? [])].sort((a, b) => a.values.order - b.values.order);
  const recent = [...(rows ?? [])].sort((a, b) => b.values.date.localeCompare(a.values.date) || b.id.localeCompare(a.id)).slice(0, 25);
  /* Under each figure, a fact its label does not give: how far it has come, or how many accounts it is spread over. */
  const count = (kinds: readonly string[]) => (accounts ?? []).filter((account) => kinds.includes(account.values.kind)).length;
  const first = [...(months ?? [])].sort((a, b) => a.values.month.localeCompare(b.values.month))[0];
  const gained = first ? net + homeValue - toCents(first.values.netWorth) : 0;
  const worthNote = first ? `${gained < 0 ? "Down" : "Up"} ${cadShort(Math.abs(gained))} since ${monthLabel(first.values.month)}` : `As of ${longDate(FAMILY_TODAY)}`;
  const button = { size, variant: "secondary", tone: "neutral" } as const;
  /* At a phone's width the bar's outlined buttons fold to their icons, each named by its tooltip, so the row stays one line beside the heading; Send, the one done most, keeps its word. */
  const phone = usePhone();

  return (
    <>
      <AssistantHome title="Dashboard" tagline={`Good morning, ${SIGNED_IN.name.split(" ")[0]}`} description="What do you want to know about the family's money?" starters={HOME_STARTERS} mentions={mentions} scene="sky" />
      <ConnectAccount open={connecting} onOpenChange={setConnecting} connected={accounts ?? []} />
      <Stack as="section" gap="500" aria-labelledby="home-money">
        <Stack direction="row" justify="between" align="center" gap="300" wrap>
          <Heading level={2} tier="heading-3" id="home-money">
            Money
          </Heading>
          {/* The section's bar: what the family does most, each an action of the app, with Send, the one done most, last. The outlined buttons are glass, since the scene runs behind them. */}
          <Stack direction="row" align="center" gap="200" wrap>
            <AppActionButton action="move-money" records={["family"]} recordChoice={{ label: "From", options: sendFrom }} label="Transfer" iconLeft="swap_horiz" iconOnly={phone} {...button} glass />
            <AppActionButton action="send-wire" records={["family"]} recordChoice={{ label: "From", options: sendFrom }} label="Wire" iconLeft="public" iconOnly={phone} {...button} glass />
            <Button /* reach: action connect-account */ size={size} variant="secondary" tone="neutral" label="Connect account" iconLeft="add_link" iconOnly={phone} onClick={() => setConnecting(true)} glass />
            <AppActionButton action="send-money" records={["family"]} recordChoice={{ label: "From", options: sendFrom }} label="Send" iconLeft="send" size={size} />
          </Stack>
        </Stack>
        {/* Four across, then two and two, then one: never three with one left over. */}
        <FigureRow>
          <Panel bordered glass>
            <Stat loading={loading} icon="savings" caption={worthNote} captionPlacement="label" value={cadShort(net + homeValue)} label="Net worth" deltaPlacement="stacked" />
          </Panel>
          <Panel bordered glass>
            <Stat loading={loading} icon="payments" caption={`In ${count(CASH_KINDS)} chequing and savings accounts`} captionPlacement="label" value={cadRound(cash)} label="Cash" deltaPlacement="stacked" />
          </Panel>
          <Panel bordered glass>
            <Stat loading={loading} icon="trending_up" caption={`Across ${count(INVESTED_KINDS)} RRSPs, TFSAs and RESPs`} captionPlacement="label" value={cadShort(invested)} label="Invested" deltaPlacement="stacked" />
          </Panel>
          <Panel bordered glass>
            <Stat loading={loading} icon="credit_card" caption={`A mortgage, a car loan and ${count(["credit card"])} cards`} captionPlacement="label" value={cadShort(owed)} label="Owed" deltaPlacement="stacked" />
          </Panel>
        </FigureRow>
        {/* The accounts beside how the family's money has grown, a line a person: each takes half the row. */}
        <Grid columns={2} minColumnWidth="22rem">
          <Panel bordered glass role="region" aria-labelledby="home-accounts">
            <Stack gap="400">
              <Stack direction="row" justify="between" align="center" gap="300" wrap>
                <Heading level={2} tier="title-body" id="home-accounts">
                  Accounts
                </Heading>
                <Button /* reach: tool open_page */ size={size} variant="secondary" tone="neutral" label={`All ${accounts?.length ?? ""} accounts`.replace("  ", " ")} iconRight="arrow_forward" href={`${FAMILY_PATH}/accounts`} linkComponent={Link} />
              </Stack>
              <div className={styles.homeCardBody}>
                <Table
                  caption="Accounts"
                  captionHidden
                  stickyHeader
                  frameless
                  size={size}
                  loading={loading}
                  rowLinks
                  columns={[{ key: "name", header: "Account", rowHeader: true }, { key: "balance", header: "Balance", align: "end" }]}
                  rows={ordered.map((account) => ({
                    id: account.id,
                    cells: {
                      name: (
                        <span className={styles.marked}>
                          <BankMark id={bankNamed(account.values.institution)} />
                          <Link href={`${FAMILY_PATH}/accounts/${account.id}`}>{account.values.name}</Link>
                        </span>
                      ),
                      balance: <Amount cents={toCents(account.values.balance)} />,
                    },
                  }))}
                />
              </div>
            </Stack>
          </Panel>
          <Panel bordered glass role="region" aria-labelledby="home-growth">
            <Stack gap="400">
              <Stack direction="row" justify="between" align="center" gap="300" wrap>
                <Heading level={2} tier="title-body" id="home-growth">
                  Growth over time
                </Heading>
                <Button /* reach: tool open_page */ size={size} variant="secondary" tone="neutral" label="Reports" iconRight="arrow_forward" href={`${FAMILY_PATH}/reports`} linkComponent={Link} />
              </Stack>
              <AreaChart bare height={320} loading={loading} data={growth} xKey="label" series={MEMBERS.map((member) => ({ dataKey: member.id, label: member.name.split(" ")[0] }))} drawingLabel="Each person's cash and investments, by month" valueFormatter={(value) => cad(value.toFixed(2))} yAxisFormatter={(value) => `$${Math.round(value / 1000)}K`} />
            </Stack>
          </Panel>
        </Grid>
        {/* The same gap as the rows above: one section, one rhythm. */}
        <Grid columns={2} minColumnWidth="22rem">
          <Panel bordered role="region" aria-labelledby="home-recent">
            <Stack gap="400">
              <Stack direction="row" justify="between" align="center" gap="300" wrap>
                <Heading level={2} tier="title-body" id="home-recent">
                  Recent transactions
                </Heading>
                <Button /* reach: tool open_page */ size={size} variant="secondary" tone="neutral" label="All transactions" iconRight="arrow_forward" href={`${FAMILY_PATH}/accounts/transactions`} linkComponent={Link} />
              </Stack>
              <div className={styles.homeCardBody}>
                <TransactionsTable rows={recent} size={size} loading={loading} short scroll />
              </div>
            </Stack>
          </Panel>
          <Panel bordered role="region" aria-labelledby="home-expenses">
            <Stack gap="400">
              <Stack direction="row" justify="between" align="center" gap="300" wrap>
                <Heading level={2} tier="title-body" id="home-expenses">
                  Expenses
                </Heading>
                <Button /* reach: tool open_page */ size={size} variant="secondary" tone="neutral" label="All expenses" iconRight="arrow_forward" href={`${FAMILY_PATH}/accounts/expenses`} linkComponent={Link} />
              </Stack>
              <div className={styles.homeCardBody}>
                <Table
                  caption={`Expenses in ${thisMonth}, by category`}
                  captionHidden
                  stickyHeader
                  frameless
                  size={size}
                  loading={loading}
                  columns={[{ key: "category", header: `Spent in ${thisMonth}`, rowHeader: true }, { key: "bar", header: "Share" }, { key: "amount", header: "Amount", align: "end" }]}
                  rows={[
                    /* The Expenses page's By category table in small: each category against the largest, then what it came to. */
                ...spent.map((row) => ({ id: row.label, cells: { category: row.label, bar: <Meter size={size} aria-label={`${row.label}, share of spending`} value={row.value} max={Math.max(spent[0]?.value ?? 1, 1)} valueText={`${Math.round((row.value / spentTotal) * 100)}%`} />, amount: cad(row.value.toFixed(2)) } })),
                { id: "all", variant: "total" as const, cells: { category: "All spending", bar: "", amount: cad(spentTotal.toFixed(2)) } },
                  ]}
                />
              </div>
            </Stack>
          </Panel>
        </Grid>
      </Stack>
    </>
  );
}

/* "2026-03" as an axis reads it: "Mar 26". */
const monthLabel = (month: string) => new Date(`${month}-15T12:00:00Z`).toLocaleDateString("en-CA", { month: "short", year: "2-digit", timeZone: "UTC" });

/** Transactions as rows: when, who (under the mark of the bank the account is held at, with the account named beneath), what it was filed under, and the amount. `short` keeps the three columns a narrow place has room for; `account` off is for an account's own page, where every row is that account's. */
export function TransactionsTable({ rows, size, loading, account = true, short = false, scroll = false }: { rows: readonly TransactionRecord[]; size: "default" | "compact"; loading?: boolean; account?: boolean; short?: boolean; /** The table scrolls in the box it is put in, its header held. */ scroll?: boolean }) {
  return (
    <Table
      caption="Transactions"
      captionHidden
      stickyHeader={scroll}
      frameless
      size={size}
      loading={loading}
      columns={[
        /* A date stays on one line, in every transactions table. */
        ...(short ? [] : [{ key: "date", header: "Date", noWrap: true }]),
        { key: "payee", header: "To or from", rowHeader: true },
        ...(short ? [] : [{ key: "category", header: "Category" }]),
        ...(short ? [] : [{ key: "method", header: "Method" }]),
        /* In the short table the date is a quiet note beside the amount, so who was paid leads the row. */
        ...(short ? [{ key: "date", header: "Date", align: "end" as const, noWrap: true }] : []),
        { key: "amount", header: "Amount", align: "end" as const },
      ]}
      rows={rows.map((row) => ({ id: row.id, cells: { date: short ? <Text as="span" tier="paragraph-sm" tone="neutral">{shortDate(row.values.date)}</Text> : shortDate(row.values.date), payee: account ? (
            <AccountMarked account={row.values.account}>
              <Under line={row.values.accountName}>{row.values.payee}</Under>
            </AccountMarked>
          ) : (
            row.values.payee
          ),
          category: row.values.category, method: <PaidBy account={row.values.account} method={row.values.method} />, amount: <Amount cents={toCents(row.values.amount)} /> } }))}
    />
  );
}
