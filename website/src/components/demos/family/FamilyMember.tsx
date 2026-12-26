"use client";

/**
 * One member of the family, as a small dashboard of their own: what they have
 * in all, their job and what it pays, their accounts, what they spend on and
 * their latest transactions. Everything is worked out from the app's records.
 * "Theirs" is what they own alone or with someone, and what is held for them;
 * their spending and their pay are read from the accounts that are theirs alone,
 * since a joint account's purchases are the household's.
 */

import { useContext, useMemo, useState } from "react";
import { useAppRecords } from "rift-ds/app/client";
import { useAppControl } from "rift-ds/behaviors/AppControls";
import { Button } from "rift-ds/components/Button/Button";
import { BarChart } from "rift-ds/components/Chart/BarChart";
import { Dropdown } from "rift-ds/components/Dropdown/Dropdown";
import { EmptyState } from "rift-ds/components/EmptyState/EmptyState";
import { Grid } from "rift-ds/components/Grid/Grid";
import { Heading } from "rift-ds/components/Heading/Heading";
import { PageHeader } from "rift-ds/components/PageHeader/PageHeader";
import { Panel } from "rift-ds/components/Panel/Panel";
import { Text } from "rift-ds/components/Text/Text";
import { Stack } from "rift-ds/components/Stack/Stack";
import { Table } from "rift-ds/components/Table/Table";
import { FigureCard, FigureRow } from "@/components/demos/FigureCards";
import { OpenRecordContext, RecordLink as Link } from "@/components/demos/RecordLink";
import dates from "@/components/demos/StatsDates.module.css";
import { Under } from "@/components/demos/Under";
import { useTemplateDensity } from "@/components/templates/TemplateShell/useTemplateLayout";
import { FAMILY_TODAY, type MemberId } from "@/data/family-ledger";
import { FAMILY_PATH, type AccountValues, type MemberValues, type TransactionValues } from "@/lib/demos/family/features";
import { BankMark, bankNamed } from "./BankMark";
import { AvatarPicker } from "./AvatarPicker";
import { besidePath } from "./beside";
import { MemberAvatar } from "./MemberAvatar";
import { TransactionsTable } from "./FamilyHome";
import { PERIODS, accountsOf, monthlyFlow, monthsOf, spendingBy, totalsOf, type PeriodId } from "./figures";
import { cad, cadRound, fromCents, longDate, sum, toCents } from "./money";
import { Amount } from "./Amount";
import styles from "./family.module.css";

const dollars = (value: number) => cad(value.toFixed(2));

export function FamilyMember({ id }: { id: string }) {
  const size = useTemplateDensity();
  const openRecord = useContext(OpenRecordContext);
  const [picking, setPicking] = useState(false);
  const { records: people } = useAppRecords<MemberValues>("members");
  const { records: accounts } = useAppRecords<AccountValues>("accounts");
  const { records: transactions } = useAppRecords<TransactionValues>("transactions");
  const [period, setPeriod] = useState<PeriodId>("3-months");
  useAppControl({ id: "person.dates", label: "Family member: dates", does: "Which dates a family member's page covers for what they spent.", values: PERIODS.map(({ id: value }) => value), value: period, valueLabel: (value) => PERIODS.find((row) => row.id === value)?.label ?? value, set: (next) => setPeriod(next as PeriodId) });
  const loading = !people || !accounts || !transactions;
  const person = people?.find((row) => row.id === id)?.values;
  const theirs = useMemo(() => [...accountsOf(accounts ?? [], id as MemberId)].sort((a, b) => a.values.order - b.values.order), [accounts, id]);
  /* The accounts that are this person's alone: what they are paid into and spend from. */
  const own = useMemo(() => new Set(theirs.filter((account) => account.values.ownerIds.length === 1 && account.values.ownerIds[0] === id).map((account) => account.id)), [theirs, id]);
  const rows = useMemo(() => (transactions ?? []).filter((row) => own.has(row.values.account)), [transactions, own]);
  const months = useMemo(() => monthsOf(period, monthlyFlow(transactions ?? []).map((row) => row.month)), [period, transactions]);
  const spent = spendingBy(rows, months);
  const recent = [...rows].sort((a, b) => b.values.date.localeCompare(a.values.date) || b.id.localeCompare(a.id)).slice(0, 10);
  if (!loading && !person) return <EmptyState size={size} icon="person" title="Nobody in the family goes by that name" />;
  const first = person?.name.split(" ")[0] ?? "";
  /* What is this person's of each account: all of what is theirs alone or held for them, an equal share of what is joint, and none of what they hold for a child. */
  const shared = theirs.map((account) => {
    const { beneficiary, ownerIds, balance } = account.values;
    const share = beneficiary ? (beneficiary === id ? 1 : 0) : 1 / ownerIds.length;
    return { ...account, values: { ...account.values, balance: fromCents(Math.round(toCents(balance) * share)) } };
  });
  const { cash, invested, owed, net } = totalsOf(shared);
  const covers = PERIODS.find((row) => row.id === period)!.label.toLowerCase();
  const child = person?.role === "child";
  return (
    <>
      <PageHeader
        title={
          <span className={styles.titled}>
            <MemberAvatar name={person?.name ?? ""} size="md" />
            {person?.name ?? ""}
          </span>
        }
        breadcrumbFromBar
        actions={
          <Stack direction="row" gap="200" wrap>
            <Button /* reach: action set-avatar */ size={size} variant="secondary" tone="neutral" iconLeft="face" onClick={() => setPicking(true)}>
              Avatar
            </Button>
            <Button /* reach: control record.panel */ size={size} variant="secondary" tone="neutral" iconLeft={child ? "savings" : "work"} onClick={() => openRecord(besidePath("work", id))}>
              {child ? "Money coming in" : "Work"}
            </Button>
            <Dropdown /* reach: control person.dates */ aria-label={`${first}'s dates`} className={dates.dates} size={size} options={PERIODS.map(({ id: value, label }) => ({ value, label }))} value={period} onValueChange={(next) => setPeriod(next as PeriodId)} />
          </Stack>
        }
      />
      {person ? <AvatarPicker id={id} name={person.name} current={person.avatar} open={picking} onOpenChange={setPicking} /> : null}
      <FigureRow label="Key figures">
        <FigureCard label="In all" caption={child ? `${first}’s accounts and what is held for them, ${longDate(FAMILY_TODAY)}` : `${first}’s own, and half of what is joint, ${longDate(FAMILY_TODAY)}`} value={cadRound(net)} loading={loading} />
        <FigureCard label="Cash" caption="Chequing and savings" value={cadRound(cash)} loading={loading} />
        <FigureCard label="Invested" caption={child ? "Held for their education" : "RRSP and TFSA"} value={cadRound(invested)} loading={loading} />
        {child ? <FigureCard label="Spent" caption={`From ${first}’s own account, ${covers}`} value={cadRound(Math.round(sum(spent.map(({ value }) => value)) * 100))} loading={loading} /> : <FigureCard label="Owed" caption="Their own card, and half of each joint debt" value={cadRound(owed)} loading={loading} />}
      </FigureRow>
      {/* Their work sits beside the page, a press away (beside.tsx); the page is their money. */}
      <Panel bordered role="region" aria-label="What the money goes on">
        <TileHead title={`What ${first} spends on`} note={own.size ? `From ${first}’s own accounts, ${covers}` : "Nothing is spent from an account of their own"} href={`${FAMILY_PATH}/accounts/expenses?member=${id}`} label="Expenses" />
        <BarChart bare orientation="horizontal" height={260} loading={loading} data={spent} dataLabel="Spent" drawingLabel={`What ${first} spends on`} valueFormatter={dollars} yAxisFormatter={(value) => `$${Math.round(value).toLocaleString("en-CA")}`} />
      </Panel>
      <Grid columns={2} minColumnWidth="22rem">
        <Panel bordered role="region" aria-label="Accounts">
          <TileHead title="Accounts" note={`${theirs.length} that are ${first}’s or held for ${child ? "them" : first}`} href={`${FAMILY_PATH}/accounts?member=${id}`} label="Accounts" />
          <Table
            caption={`${first}'s accounts`}
            captionHidden
            frameless
            rowLinks
            size={size}
            loading={loading}
            columns={[{ key: "name", header: "Account", rowHeader: true }, { key: "balance", header: "Balance", align: "end" }]}
            rows={theirs.map((account) => ({
              id: account.id,
              cells: {
                name: (
                  <span className={styles.marked}>
                    <BankMark id={bankNamed(account.values.institution)} />
                    <Under line={`${account.values.institution}${account.values.ownerIds.length > 1 ? ", joint" : account.values.beneficiary ? ", held by their parents" : ""}`}>
                      <Link href={`${FAMILY_PATH}/accounts/${account.id}`}>{account.values.name}</Link>
                    </Under>
                  </span>
                ),
                balance: <Amount cents={toCents(account.values.balance)} />,
              },
            }))}
          />
        </Panel>
        <Panel bordered role="region" aria-label="Latest transactions">
          <TileHead title="Latest transactions" note={own.size ? `On ${first}’s own accounts` : "None of their own"} href={`${FAMILY_PATH}/accounts/transactions?member=${id}`} label="Transactions" />
          {!loading && recent.length === 0 ? <EmptyState size={size} icon="receipt_long" title="No transactions of their own" /> : <TransactionsTable rows={recent} size={size} loading={loading} short />}
        </Panel>
      </Grid>
    </>
  );
}

/* A tile's header that leads on to the section the tile is a glimpse of: what it shows and its note at the start, the way to all of it at the end. */
function TileHead({ title, note, href, label }: { title: string; note: string; href: string; label: string }) {
  const size = useTemplateDensity();
  return (
    <div className={styles.cardBar}>
      <Stack gap="050">
        <Heading level={3} tier="title-body">
          {title}
        </Heading>
        <Text tier="paragraph-sm" tone="neutral">
          {note}
        </Text>
      </Stack>
      <Button /* reach: tool open_page */ size={size} variant="secondary" tone="neutral" label={label} iconRight="arrow_forward" href={href} />
    </div>
  );
}
