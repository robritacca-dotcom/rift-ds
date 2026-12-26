"use client";

/**
 * The family demo's accounts, drawn as the Shop draws a list of records: four
 * key figures, then the table under its toolbar, each row opening its account
 * beside the page. A member's name in the rail narrows both to their accounts;
 * with none, everything is here, grouped by whose it is.
 *
 * An account is described once (`useAccountParts`), and its panel and its own
 * page both draw that. Every button is an action of the app
 * (lib/demos/family/features.ts), so Rift AI and an agent over MCP can make the
 * same change.
 */

import { useMemo, useState } from "react";
import { AppActionButton, useAppConnection, useAppRecords, useAppAction } from "rift-ds/app/client";
import { useAppControl } from "rift-ds/behaviors/AppControls";
import { Button } from "rift-ds/components/Button/Button";
import { Banner } from "rift-ds/components/Banner/Banner";
import { DataTable, type DataTableColumn, type DataTableRow } from "rift-ds/components/DataTable/DataTable";
import { EmptyState } from "rift-ds/components/EmptyState/EmptyState";
import { Meter } from "rift-ds/components/Meter/Meter";
import { PaymentCard } from "rift-ds/components/PaymentCard/PaymentCard";
import { Tabs } from "rift-ds/components/Tabs/Tabs";
import { IconButton } from "rift-ds/components/IconButton/IconButton";
import { PageHeader } from "rift-ds/components/PageHeader/PageHeader";
import { Skeleton } from "rift-ds/components/Skeleton/Skeleton";
import { Stack } from "rift-ds/components/Stack/Stack";
import { Table } from "rift-ds/components/Table/Table";
import { TableToolbar } from "rift-ds/components/TableToolbar/TableToolbar";
import { Under } from "@/components/demos/Under";
import { FigureCard, FigureRow } from "@/components/demos/FigureCards";
import { RecordColumns, recordFacts, type RecordParts } from "@/components/demos/recordPanel";
import { useTemplateDensity, useTemplateTableSize } from "@/components/templates/TemplateShell/useTemplateLayout";
import { FAMILY_TODAY, memberById, type MemberId } from "@/data/family-ledger";
import { FAMILY_PATH, type AccountValues, type DocumentValues, type HoldingValues, type TransactionValues } from "@/lib/demos/family/features";
import { INVEST_ACCOUNT, SIGNED_IN } from "@/lib/demos/family/features";
import { accountRows, describedColumns, peopleOf } from "@/lib/demos/family/tables";
import { makeChange } from "./act";
import { useRoomForOuterControl } from "@/components/demos/useRoomForOuterControl";
import { RecordLink as Link } from "@/components/demos/RecordLink";
import { besidePath, minimizedPath } from "./beside";
import { riftCash } from "./choices";
import { MemberAvatar } from "./MemberAvatar";
import { describeTable } from "./describe";
import { BankMark, bankNamed } from "./BankMark";
import { ConnectAccount } from "./FamilyConnect";
import { useMemberFilter } from "./MemberFilter";
import { TransactionsTable } from "./FamilyHome";
import { CASH, accountsOf, totalsOf, type AccountRecord } from "./figures";
import { shortDate, cad, cadRound, fromCents, fullDate, longDate, toCents } from "./money";
import { Amount } from "./Amount";
import styles from "./family.module.css";

type Size = "default" | "compact";
type Held = "all" | "connected" | "rift";
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
/* A cell of people, as avatars; the names are the cell's text for a screen reader and the search. */
const people = (names: string) =>
  names ? (
    /* Each member as they chose to be drawn (MemberAvatar), overlapped as an avatar group is: AvatarGroup draws its own initials from its children, so it cannot show a pixel character or a picture. */
    <span className={styles.faces}>
      {names.split(", ").map((name) => (
        <MemberAvatar key={name} name={name} />
      ))}
    </span>
  ) : null;

const COLUMNS: DataTableColumn[] = [
  {
    key: "name",
    header: "Account",
    rowHeader: true,
    width: "20rem",
    minWidth: 280,
    maxWidth: 340,
    pin: "start",
    locked: true,
    cellText: "nowrap",
    render: (row) => (
      <span className={styles.marked}>
        <BankMark id={bankNamed(String(row.values.institution))} />
        <Under line={`${String(row.values.institution)}${row.values.last4 ? ` ••${String(row.values.last4)}` : ""}`}>{String(row.values.name)}</Under>
      </span>
    ),
  },
  { key: "kind", header: "Type", width: "8rem", minWidth: 96 },
  { key: "admins", header: "Admins", width: "9rem", minWidth: 136, render: (row) => people(String(row.values.admins)) },
  { key: "viewers", header: "Viewers", width: "9rem", minWidth: 136, render: (row) => people(String(row.values.viewers)) },
  { key: "balance", header: "Balance", align: "end", width: "9rem", minWidth: 120, render: (row) => <Amount cents={toCents(String(row.values.balanceText))} /> },
];

/* The page's columns with the table's types laid on them, and its Describe (lib/demos/family/tables.ts). */
const TABLE_COLUMNS = describedColumns("accounts", COLUMNS);
const DESCRIBE = describeTable("accounts");

export function FamilyAccounts() {
  const density = useTemplateDensity();
  const [size, setSize] = useTemplateTableSize();
  const roomy = useRoomForOuterControl();
  const [connecting, setConnecting] = useState(false);
  const { member, first, picker } = useMemberFilter("accounts");
  const { records, error } = useAppRecords<AccountValues>("accounts");
  const connection = useAppConnection();
  /* What a row's menu opens that asks for something: the action's own form, preview and change. */
  const rename = useAppAction("rename-account", { label: "Rename account" });
  const limits = useAppAction("set-account-limits", { label: "Account limits" });
  const [problem, setProblem] = useState<string | null>(null);
  /* A change with nothing to fill in is made straight from the row's menu, as the app's own action. */
  const change = (action: string, id: string, params: Record<string, unknown>) => makeChange(connection, action, [id], params).then(() => setProblem(null), (failure: unknown) => setProblem(failure instanceof Error ? failure.message : "That could not be changed."));
  const places = records?.length ?? 0;
  /* Where the accounts are held: all of them, those connected from other banks, or those held at Rift itself. */
  const [held, setHeld] = useState<Held>("all");
  useAppControl({ id: "accounts.held", label: "Accounts: where held", does: "Narrows Accounts to every account, those connected from other banks, or those held at Rift.", values: ["all", "connected", "rift"], value: held, set: (next) => setHeld(next as Held) });
  const theirs = useMemo(() => accountsOf(records ?? [], (member?.id ?? null) as MemberId | null), [records, member]);
  const atRift = (account: AccountRecord) => account.values.institution === "Rift";
  const heldHere = useMemo(() => (held === "all" ? theirs : theirs.filter((account) => atRift(account) === (held === "rift"))), [theirs, held]);
  /* The quick filter in the table's bar: one or more kinds of account, or all of them. The kinds offered are the ones the family holds. */
  const [types, setTypes] = useState<string[]>(["all"]);
  const kinds = useMemo(() => [...new Set(theirs.map((account) => account.values.kind))], [theirs]);
  useAppControl({ id: "accounts.type", label: "Accounts: type", does: "Narrows Accounts to one kind of account (chequing, savings, credit card and so on), or shows every kind.", values: ["all", ...kinds], value: types.length === 1 ? types[0] : "all", set: (next) => setTypes([next]) });
  const shown = useMemo(() => (types.includes("all") ? heldHere : heldHere.filter((account) => types.includes(account.values.kind))), [heldHere, types]);
  const { cash, invested, owed, net } = totalsOf(shown);
  const rows = useMemo<DataTableRow[]>(() => accountRows(shown), [shown]);
  const loading = !records && !error;
  const order = useMemo(() => rows.map((row) => row.id), [rows]);
  /* A row dragged by its grip is the app's own Move account: the one row that changed place goes to the place its new neighbour says, in the whole family's list. */
  const reorder = (next: string[]) => {
    const moved = next.find((id, index) => next.filter((other) => other !== id).join() === order.filter((other) => other !== id).join() && order[index] !== id);
    if (!moved) return;
    const placeOf = (id: string) => Number(rows.find((row) => row.id === id)?.values.order);
    const [before, after] = [next[next.indexOf(moved) - 1], next[next.indexOf(moved) + 1]];
    const position = before ? placeOf(before) + (placeOf(moved) > placeOf(before) ? 1 : 0) : after ? placeOf(after) - (placeOf(moved) > placeOf(after) ? 0 : 1) : placeOf(moved);
    if (position !== placeOf(moved)) void change("reorder-account", moved, { position });
  };
  return (
    <>
      <PageHeader
        title="All accounts"
        breadcrumbFromBar
        actions={
          <Stack direction="row" gap="200" wrap>
            {picker}
            <AppActionButton action="open-account" label="Open account" iconLeft="add_circle" size={density} variant="secondary" tone="neutral" />
          </Stack>
        }
      />
      {error || problem ? <Banner variant="error" title={error ?? problem ?? ""} /> : null}
      <Tabs /* reach: control accounts.held */
        aria-label="Where the accounts are held"
        fullWidthLine
        size={density}
        value={held}
        onValueChange={(next) => setHeld(next as Held)}
        tabs={[
          { value: "all", label: "All", count: theirs.length },
          { value: "connected", label: "Connected", count: theirs.filter((account) => !atRift(account)).length },
          { value: "rift", label: "Rift", count: theirs.filter(atRift).length },
        ]}
      />
      <FigureRow label="Key figures">
        <FigureCard label="Net" caption={`Owned less owed, ${longDate(FAMILY_TODAY)}`} value={cadRound(net)} loading={loading} />
        <FigureCard label="Cash" caption="Chequing and savings" value={cadRound(cash)} loading={loading} />
        <FigureCard label="Invested" caption="RRSP, TFSA and RESP" value={cadRound(invested)} loading={loading} />
        <FigureCard label="Owed" caption="Mortgage, loan and cards" value={cadRound(owed)} loading={loading} />
      </FigureRow>
      <DataTable
        frameless
        columns={TABLE_COLUMNS}
        rows={rows}
        loading={loading}
        caption={member ? `${first}’s accounts` : "All accounts"}
        /* A row opens its account beside the page (FamilyFrame's panel). */
        rowHref={(row) => `${FAMILY_PATH}/accounts/${row.id}`}
        defaultPageSize={25}
        multiSort
        columnMenu
        resizableColumns
        reorderableColumns
        /* reach: action reorder-account */
        reorderableRows
        /* The grip hangs outside the table's start edge where the page has room, as the Shop hangs its checkboxes, so the rows line up with the page. */
        outerControl={roomy}
        rowOrder={order}
        onRowOrderChange={reorder}
        phoneLayout="stack"
        size={size}
        onSizeChange={setSize}
        /* What a row offers: its nickname, for an account this person controls, and its place in the family's list. */
        rowActions={(row) => {
          const place = Number(row.values.order);
          return [
            ...(row.values.access === "control" ? [{ /* reach: action rename-account */ id: "rename", label: "Rename", icon: "edit", onSelect: () => rename.run({ records: [row.id] }) }] : []),
            ...(row.values.access === "control" && records?.find((account) => account.id === row.id)?.values.sendLimit ? [{ /* reach: action set-account-limits */ id: "limits", label: "Limits", icon: "speed", onSelect: () => limits.run({ records: [row.id] }) }] : []),
            ...(place > 1 ? [{ /* reach: action reorder-account */ id: "up", label: "Move up", icon: "arrow_upward", onSelect: () => void change("reorder-account", row.id, { position: place - 1 }) }, { /* reach: action reorder-account */ id: "top", label: "Move to top", icon: "vertical_align_top", onSelect: () => void change("reorder-account", row.id, { position: 1 }) }] : []),
            ...(place < places ? [{ /* reach: action reorder-account */ id: "down", label: "Move down", icon: "arrow_downward", onSelect: () => void change("reorder-account", row.id, { position: place + 1 }) }] : []),
          ];
        }}
        toolbar={<TableToolbar /* density: follows its DataTable */ command={DESCRIBE.command} labels={{ search: "Search accounts", commandPlaceholder: DESCRIBE.commandPlaceholder }} pickers={[{ /* reach: control accounts.type */ id: "type", label: "Account type", multiple: true, options: [{ value: "all", label: "All types", exclusive: true }, ...kinds.map((kind) => ({ value: kind, label: kind === "credit card" ? "Credit cards" : /^(rrsp|tfsa|resp)$/i.test(kind) ? kind.toUpperCase() : kind.charAt(0).toUpperCase() + kind.slice(1) }))], values: types, onValuesChange: (next) => setTypes(next.length ? next : ["all"]), changed: !types.includes("all") }]} primaryAction={{ /* reach: action connect-account */ id: "connect", label: "Connect account", icon: "add_link", onSelect: () => setConnecting(true) }} />}
      />
      {rename.dialog}
      {limits.dialog}
      <ConnectAccount open={connecting} onOpenChange={setConnecting} connected={records ?? []} />
    </>
  );
}

/* Each connected bank's own site, where an account held there is managed. */
const BANK_SITES: Record<string, string> = {
  "RBC Royal Bank": "https://www.rbcroyalbank.com",
  "TD Canada Trust": "https://www.td.com/ca/en/personal-banking",
  Wealthsimple: "https://www.wealthsimple.com",
  Tangerine: "https://www.tangerine.ca",
  Scotiabank: "https://www.scotiabank.com",
  BMO: "https://www.bmo.com",
  CIBC: "https://www.cibc.com",
  "National Bank": "https://www.nbc.ca",
  Desjardins: "https://www.desjardins.com",
  "EQ Bank": "https://www.eqbank.ca",
};

/**
 * What can be done with an account, the first `shown` as buttons in order of use. A Rift account has every control: money is sent, moved, wired and
 * paid to a bill from it, and its card is locked and limited. An account connected from another bank is read here and managed there (owner,
 * 2026-12-26): it can only receive money from a Rift account, and it links to its own bank.
 */
export function AccountActions({ id, shown = 12, size: given }: { id: string; shown?: number; size?: Size }) {
  const density = useTemplateDensity();
  const size = given ?? density;
  const { records } = useAppRecords<AccountValues>("accounts");
  const values = records?.find((record) => record.id === id)?.values;
  /* Where money paid into this account comes from: another Rift chequing or savings account this person controls. */
  const payFrom = riftCash(records, id);
  if (!values) return null;
  const atRift = values.institution === "Rift";
  const mine = values.access === "control";
  const pays = atRift && mine && CASH.includes(values.kind);
  const card = atRift && mine && values.cardLocked !== null;
  /* Money in is Move money with this account as where it goes: a card or a loan is paid, anything else is added to. */
  const into = !payFrom.length ? null : values.kind === "credit card" ? { label: "Pay card", icon: "payments" } : CASH.includes(values.kind) ? { label: "Add money", icon: "add" } : null;
  /* Rift's own controls, beyond moving money: its limit, who has access, a card where it has none, and buying into the investing account. */
  const rift = atRift && mine;
  const offered: { action: string; label: string; icon: string; into?: boolean }[] = [
    ...(pays ? [{ action: "send-money", label: "Send", icon: "send" }, { action: "move-money", label: "Transfer", icon: "swap_horiz" }] : []),
    ...(into ? [{ action: "move-money", ...into, into: true }] : []),
    ...(pays ? [{ action: "pay-bill", label: "Pay a bill", icon: "receipt" }] : []),
    ...(card ? [values.cardLocked ? { action: "unlock-card", label: "Unlock card", icon: "lock_open" } : { action: "lock-card", label: "Lock card", icon: "lock" }, { action: "set-card-limits", label: "Change limits", icon: "tune" }] : []),
    ...(pays ? [{ action: "send-wire", label: "Wire", icon: "public" }] : []),
    ...(rift && id === INVEST_ACCOUNT && payFrom.length ? [{ action: "buy-investment", label: "Buy", icon: "trending_up", into: true }] : []),
    ...(pays ? [{ action: "set-account-limits", label: "Limits", icon: "speed" }] : []),
    ...(rift ? [{ action: "set-account-access", label: "Access", icon: "group" }] : []),
    ...(rift && CASH.includes(values.kind) && values.cardLocked === null ? [{ action: "add-card", label: "Add a card", icon: "add_card" }] : []),
    ...(rift && CASH.includes(values.kind) && Number(values.balance) === 0 ? [{ action: "close-account", label: "Close account", icon: "delete" }] : []),
  ].slice(0, shown);
  const site = atRift ? null : BANK_SITES[values.institution];
  if (!offered.length && !site) return null;
  return (
    <Stack direction="row" gap="200" wrap>
      {offered.map(({ action, label, icon, into: paidIn }, index) =>
        paidIn ? (
          <AppActionButton key={label} action={action} records={[payFrom[0].value]} recordChoice={{ label: "From", options: payFrom }} startWith={action === "move-money" ? { to: id } : undefined} label={label} iconLeft={icon} size={size} variant={index === 0 ? "primary" : "secondary"} tone={index === 0 ? "default" : "neutral"} />
        ) : (
          <AppActionButton key={label} action={action} records={[id]} label={label} iconLeft={icon} size={size} variant={index === 0 ? "primary" : "secondary"} tone={index === 0 ? "default" : "neutral"} />
        ),
      )}
      {site ? <Button /* person only: a way out to the bank's own site, where the assistant has no part */ size={size} variant="secondary" tone="neutral" label={`Open at ${values.institution}`} iconRight="open_in_new" href={site} target="_blank" rel="noreferrer" /> : null}
    </Stack>
  );
}

/** One account, described once: its panel draws these parts under tabs and its page in two columns. Null while it is read, or when it is not this person's to see. */
export function useAccountParts(id: string | null, size: Size, panel = false): RecordParts | null {
  const { records } = useAppRecords<AccountValues>("accounts");
  const { records: rows } = useAppRecords<TransactionValues>("transactions");
  const { records: documents } = useAppRecords<DocumentValues>("documents");
  const { records: holdings } = useAppRecords<HoldingValues>("holdings");
  return useMemo(() => {
    const values = id ? records?.find((record) => record.id === id)?.values : undefined;
    if (!id || !values) return null;
    const papers = [...(documents ?? [])].filter((paper) => paper.values.account === id).sort((x, y) => y.values.issued.localeCompare(x.values.issued));
    const held = (holdings ?? []).filter((row) => row.values.account === id).reduce((total, row) => total + toCents(row.values.value), 0);
    const own = [...(rows ?? [])].filter((row) => row.values.account === id).sort((a, b) => b.values.date.localeCompare(a.values.date) || b.id.localeCompare(a.id));
    const owes = toCents(values.balance) < 0;
    const charges = own.filter((row) => row.values.method === "Card" && toCents(row.values.amount) < 0);
    const spent = (from: string) => -charges.filter((row) => row.values.date.startsWith(from)).reduce((total, row) => total + toCents(row.values.amount), 0);
    const [today, month] = [spent(FAMILY_TODAY), spent(FAMILY_TODAY.slice(0, 7))];
    const card = values.cardLocked !== null;
    const tab = (name: string) => (panel ? { tab: name } : {});
    return {
      title: values.name,
      description: `${capital(values.kind)} at ${values.institution}${values.last4 ? `, ending in ${values.last4}` : ""}`,
      banner:
        values.access === "view"
          ? { variant: "info", title: `This is ${values.owners}’s own account`, description: "You can see it because you share a household. Only its owner can move money or change it." }
          : values.cardLocked
            ? { variant: "warning", title: "The card is locked", description: "Every purchase is refused until a parent unlocks it." }
            : null,
      sections: [
        /* Every chequing, savings and credit card account has a card, and shows it: a debit card on the first two (owner, 2026-12-26). */
        ...(values.last4 && ["chequing", "savings", "credit card"].includes(values.kind)
          ? [
              {
                id: "card",
                ...tab("Details"),
                aside: true,
                /* The card stands centred on a tile of its own, in the panel and on the page alike. */
                body: <div className={styles.cardTile}><PaymentCard size={panel ? "compact" : "default"} brand={values.institution} holderName={memberById(values.ownerIds[0])!.name} last4={values.last4 ?? "0000"} label={values.kind === "credit card" ? "Credit" : "Debit"} frozen={Boolean(values.cardLocked)} frozenLabel="Locked" /></div>,
              },
            ]
          : []),
        {
          id: "details",
          title: "Details",
          ...tab("Details"),
          aside: true,
          /* On the page, the account's facts and its owners each stand on a card, apart from the transactions beside them. */
          boxed: !panel,
          body: recordFacts(
            size,
            [
              { term: owes ? "Owed" : "Balance", details: cad(owes ? fromCents(-toCents(values.balance)) : values.balance) },
              { term: "Held at", details: values.institution },
              { term: "Type", details: capital(values.kind) },
              ...(values.beneficiary ? [{ term: "Held for", details: memberById(values.beneficiary)!.name }] : []),
              /* An investment account's balance is what it holds plus the cash in it not invested yet: both are said, so the page adds up. */
              ...(["RRSP", "TFSA", "RESP"].includes(values.kind) ? [{ term: "Invested", details: cad(fromCents(held)) }, { term: "Cash, not invested", details: cad(fromCents(toCents(values.balance) - held)) }] : []),
              ...(values.creditLimit ? [{ term: "Credit limit", details: cad(values.creditLimit) }] : []),
              ...(values.sendLimit ? [{ term: "Most in one payment", details: cad(values.sendLimit) }] : []),
              ...(values.depositDetails ? [{ term: "Direct deposit", details: values.depositDetails }, { term: "Interac autodeposit", details: "On, to the owners' email addresses" }] : []),
              ...(values.paymentDue ? [{ term: "Payment due", details: `${fullDate(values.paymentDue)}, at least ${cad(values.minimumPayment ?? "0.00")}` }] : []),
              ...(values.renews ? [{ term: "Term renews", details: fullDate(values.renews) }] : []),
              ...(values.rate ? [{ term: "Rate", details: `${values.rate}%` }] : []),
            ],
            false,
            panel ? "facts" : undefined,
          ),
        },
        {
          /* Who has the account, in one place: an admin controls it, a viewer sees it. One admin is enough; the person signed in is marked. */
          id: "access",
          title: "Access",
          ...tab("Details"),
          aside: true,
          boxed: !panel,
          body: (
            <Stack gap="400">
              {[{ label: "Admins", note: "Can move money and change the account", who: peopleOf(values).admins }, { label: "Viewers", note: "Can see it and change nothing", who: peopleOf(values).viewers }]
                .filter((group) => group.who.length)
                .map((group) => (
                  <Stack key={group.label} gap="200">
                    <Under line={group.note}>{group.label}</Under>
                    <div className={styles.owners}>
                      {group.who.map((member) => (
                        <span key={member.id} className={styles.owner}>
                          <MemberAvatar name={member.name} />
                          {member.name}
                          {member.id === SIGNED_IN.id ? " (you)" : ""}
                        </span>
                      ))}
                    </div>
                  </Stack>
                ))}
              {/* A Rift account's access is the family's to change, here; an account at another bank is read only, and changed there. */}
              {values.institution === "Rift" && values.access === "control" ? (
                <div>
                  <AppActionButton action="set-account-access" records={[id]} label="Change access" iconLeft="group" size={size} variant="secondary" tone="neutral" />
                </div>
              ) : null}
            </Stack>
          ),
        },
        ...(card
          ? [
              {
                id: "limits",
                title: "Spending limits",
                ...tab("Limits"),
                aside: true,
                body: (
                  <Stack gap="400">
                    <Meter size={size} label="Spent today" showValue value={today} max={Math.max(toCents(values.cardDailyLimit!), 1)} valueText={`${cad(fromCents(today))} of ${cad(values.cardDailyLimit!)}`} />
                    <Meter size={size} label="Spent this month" showValue value={month} max={Math.max(toCents(values.cardMonthlyLimit!), 1)} variant={month > toCents(values.cardMonthlyLimit!) * 0.8 ? "warning" : "info"} valueText={`${cad(fromCents(month))} of ${cad(values.cardMonthlyLimit!)}`} />
                  </Stack>
                ),
              },
            ]
          : []),
        ...(papers.length
          ? [
              {
                /* The account's own statements, newest first: each opens beside the page, where it downloads. */
                id: "documents",
                title: "Documents",
                ...tab("Documents"),
                aside: true,
                boxed: !panel,
                body: (
                  <Table
                    caption={`${values.name}: documents`}
                    captionHidden
                    frameless
                    size={size}
                    columns={[{ key: "name", header: "Document", rowHeader: true }, { key: "issued", header: "Issued", align: "end", noWrap: true }]}
                    rows={papers.map((paper) => ({ id: paper.id, cells: { name: <Link href={besidePath("documents", paper.id)}>{paper.values.name}</Link>, issued: shortDate(paper.values.issued) } }))}
                  />
                ),
              },
            ]
          : []),
        {
          id: "transactions",
          title: "Transactions",
          ...tab("Transactions"),
          body: rows && own.length === 0 ? <EmptyState size={size} icon="receipt_long" title="No transactions since September" /> : <TransactionsTable rows={panel ? own.slice(0, 20) : own} size={size} loading={!rows} account={false} short={panel} />,
        },
      ],
    };
  }, [id, records, rows, documents, holdings, size, panel]);
}

/** An account's own page: the same record its panel shows, in two columns. */
export function FamilyAccount({ id }: { id: string }) {
  const size = useTemplateDensity();
  const { records, error } = useAppRecords<AccountValues>("accounts");
  const parts = useAccountParts(id, size);
  if (error) return <Banner variant="error" title={error} />;
  if (!records) return <Skeleton variant="rectangular" height="320px" />;
  if (!parts) return <EmptyState size={size} icon="account_balance" title="That account is not here" description="It may belong to someone else in the family, or it was removed." />;
  return (
    <>
      {/* The title has the header to itself; an account's actions are many, so they run in a row of their own beneath it and wrap there. */}
      <PageHeader
        title={parts.title}
        breadcrumbFromBar
        actions={<IconButton /* reach: control record.panel */ size={size} variant="tertiary" tone="neutral" icon="close_fullscreen" label="Show beside the list" href={minimizedPath(`${FAMILY_PATH}/accounts`, "accounts", id)} />}
      />
      <AccountActions id={id} />
      <RecordColumns parts={parts} size={size} empty="Nothing has moved in or out of it since September." />
    </>
  );
}
