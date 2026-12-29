"use client";

/**
 * What opens beside a family page. A press on a row of any table opens its
 * record in the docked panel first (owner, 2026-12-26); the panel's own button
 * goes on to a full page where the record has one. An account's address is its
 * page; every other record is named by the list it sits in and `?open=`, so a
 * link to it is still a real address, the list it belongs to.
 *
 * The parts here are the records with no page of their own: a transaction, a
 * bill, one mortgage payment, and a report before it is opened. An account's
 * parts are in FamilyAccounts.tsx and the mortgage's in FamilyDebts.tsx.
 */
import { useMemo } from "react";
import { AppActionButton, useAppRecords } from "rift-ds/app/client";
import { Button } from "rift-ds/components/Button/Button";
import { Stack } from "rift-ds/components/Stack/Stack";
import { Table } from "rift-ds/components/Table/Table";
import { recordFacts, type PanelRecord, type RecordParts } from "@/components/demos/recordPanel";
import { useTemplateDensity } from "@/components/templates/TemplateShell/useTemplateLayout";
import { FAMILY_PATH, type AccountValues, type BillValues, type DocumentValues, type MemberValues, type RecipientValues, type ScheduleValues, type MortgagePaymentValues, type TransactionValues } from "@/lib/demos/family/features";
import { MORTGAGE_PAID } from "@/lib/demos/family/tables";
import { AccountMarked } from "./AccountMark";
import { Amount } from "./Amount";
import { riftCash } from "./choices";
import { cad, fromCents, fullDate, shortDate, sum, toCents } from "./money";
import { FAMILY_REPORTS } from "./reports";

type Size = "default" | "compact";
const ACCOUNTS = `${FAMILY_PATH}/accounts`;
/* The list each kind of record opens beside. */
const LISTS = { transactions: `${ACCOUNTS}/transactions`, bills: `${FAMILY_PATH}/move/bills`, payments: `${ACCOUNTS}/debts/mortgage`, reports: `${FAMILY_PATH}/reports`, work: `${FAMILY_PATH}/people`, recipients: `${FAMILY_PATH}/move/recipients`, schedules: `${FAMILY_PATH}/move/scheduled`, documents: `${FAMILY_PATH}/documents` } as const;
export type BesideKind = keyof typeof LISTS;

/** The address that opens a record beside its list. */
export const besidePath = (kind: BesideKind, id: string) => `${LISTS[kind]}?open=${encodeURIComponent(id)}`;

/** The address that goes back from a record's full page to its list, with the record open beside it: the way a full page is made small again. */
export const minimizedPath = (list: string, page: string, id: string) => `${list}?beside=${encodeURIComponent(`${page}:${id}`)}`;

/** The record an address names: an account by its page, anything else by its list and `?open=`. */
export const recordAt = (href: string): PanelRecord | null => {
  const [path, query] = href.split("?");
  const open = query ? new URLSearchParams(query).get("open") : null;
  if (open) {
    const kind = (Object.keys(LISTS) as BesideKind[]).find((key) => LISTS[key] === path);
    return kind ? { page: kind, id: open } : null;
  }
  const found = path.match(/^\/demo\/family\/accounts\/([^/]+)$/);
  return found && !["transactions", "debts", "expenses"].includes(found[1]) ? { page: "accounts", id: decodeURIComponent(found[1]) } : null;
};

/* An account named with the mark of the bank it is held at. */
const marked = (account: string, name: string) => <AccountMarked account={account}>{name}</AccountMarked>;
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** The parts of a record with no page of its own, or null when the panel holds none of them. */
export function useBesideParts(record: PanelRecord | null, size: Size): RecordParts | null {
  const { records: transactions } = useAppRecords<TransactionValues>("transactions");
  const { records: bills } = useAppRecords<BillValues>("bills");
  const { records: payments } = useAppRecords<MortgagePaymentValues>("mortgage-payments");
  const { records: people } = useAppRecords<MemberValues>("members");
  const { records: recipients } = useAppRecords<RecipientValues>("recipients");
  const { records: documents } = useAppRecords<DocumentValues>("documents");
  const { records: schedules } = useAppRecords<ScheduleValues>("schedules");
  const { records: accounts } = useAppRecords<AccountValues>("accounts");
  return useMemo(() => {
    if (!record) return null;
    /* A short table of payments: when, from where, how much. */
    const paid = (rows: readonly { id: string; values: TransactionValues }[], caption: string) => (
      <Table
        caption={caption}
        captionHidden
        frameless
        size={size}
        columns={[{ key: "date", header: "Date", rowHeader: true, noWrap: true }, { key: "account", header: "Account" }, { key: "amount", header: "Amount", align: "end" }]}
        rows={rows.map((row) => ({ id: row.id, cells: { date: shortDate(row.values.date), account: marked(row.values.account, row.values.accountName), amount: <Amount cents={toCents(row.values.amount)} /> } }))}
      />
    );
    const newest = (rows: readonly { id: string; values: TransactionValues }[]) => [...rows].sort((a, b) => b.values.date.localeCompare(a.values.date));
    if (record.page === "transactions") {
      const row = transactions?.find((entry) => entry.id === record.id);
      if (!row) return null;
      const { values } = row;
      const others = newest((transactions ?? []).filter((entry) => entry.values.payee === values.payee && entry.id !== row.id));
      const bill = values.bill ? bills?.find((entry) => entry.id === values.bill)?.values : undefined;
      return {
        title: values.payee,
        description: `${fullDate(values.date)}, ${values.accountName}`,
        sections: [
          {
            id: "details",
            title: "Details",
            tab: "Details",
            body: recordFacts(size, [
              { term: "Amount", details: <Amount cents={toCents(values.amount)} /> },
              { term: "Date", details: fullDate(values.date) },
              ...(toCents(values.amount) < 0
                ? [{ term: "Paid from", details: marked(values.account, values.accountName) }, { term: "Paid to", details: values.payee }]
                : [{ term: "From", details: values.payee }, { term: "Paid into", details: marked(values.account, values.accountName) }]),
              { term: "Category", details: values.category },
              { term: "Method", details: values.method },
              ...(values.note ? [{ term: "Memo", details: values.note }] : []),
              ...(bill ? [{ term: "Comes back", details: `${bill.cadence}, next on ${fullDate(bill.nextDue)}` }] : []),
            ]),
          },
          ...(others.length ? [{ id: "history", title: `More with ${values.payee}`, tab: "History", body: paid(others.slice(0, 12), `Other transactions with ${values.payee}`) }] : []),
        ],
      };
    }
    if (record.page === "bills") {
      const values = bills?.find((entry) => entry.id === record.id)?.values;
      if (!values) return null;
      const made = newest((transactions ?? []).filter((entry) => entry.values.bill === record.id));
      const yearly = values.cadence === "Yearly" ? toCents(values.amount) : toCents(values.amount) * 12;
      return {
        title: values.payee,
        description: `${values.cadence}, paid from ${values.accountName}`,
        banner: values.status === "cancelled" ? { variant: "neutral", title: "Cancelled", description: "Nothing more is taken for it, and it cannot be paid until it is resumed." } : values.flag ? { variant: "warning", title: capital(values.flag), description: values.note ?? "" } : null,
        sections: [
          {
            id: "details",
            title: "Details",
            tab: "Details",
            body: recordFacts(size, [
              { term: "Amount", details: cad(values.amount) },
              { term: "How often", details: values.cadence },
              { term: "A year's cost", details: cad(fromCents(yearly)) },
              { term: "Next due", details: values.status === "active" ? fullDate(values.nextDue) : "Never, it is cancelled" },
              { term: "Last paid", details: made[0] ? fullDate(made[0].values.date) : "Not since September" },
              { term: "Paid from", details: marked(values.account, values.accountName) },
              { term: "Paid to", details: values.payee },
              { term: "Category", details: values.category },
            ]),
          },
          ...(made.length ? [{ id: "payments", title: "Payments", tab: "Payments", body: paid(made, `Payments to ${values.payee}`) }] : []),
        ],
      };
    }
    if (record.page === "payments") {
      const values = payments?.find((entry) => entry.id === record.id)?.values;
      if (!values) return null;
      const before = (payments ?? []).filter((entry) => entry.values.number <= values.number).map((entry) => entry.values);
      const share = Math.round((toCents(values.interest) / Math.max(1, toCents(values.payment))) * 100);
      return {
        title: `Payment ${values.number}`,
        description: `${fullDate(values.date)}, ${values.status === "paid" ? "paid" : "still to come"}`,
        sections: [
          {
            id: "details",
            title: "This payment",
            body: recordFacts(size, [
              { term: "Paid", details: cad(values.payment) },
              { term: "Paid from", details: marked(MORTGAGE_PAID.account, MORTGAGE_PAID.accountName) },
              { term: "Paid to", details: MORTGAGE_PAID.to },
              { term: "Interest", details: `${cad(values.interest)}, ${share}% of it` },
              { term: "Principal", details: cad(values.principal) },
              ...(toCents(values.extra) ? [{ term: "Lump sum", details: cad(values.extra) }] : []),
              { term: "Owed after", details: cad(values.balance) },
              { term: "Rate", details: `${values.rate}%` },
            ]),
          },
          {
            id: "so-far",
            title: "Up to and with this payment",
            body: recordFacts(size, [
              { term: "Interest", details: cad(fromCents(sum(before.map((row) => toCents(row.interest))))) },
              { term: "Principal", details: cad(fromCents(sum(before.map((row) => toCents(row.principal) + toCents(row.extra))))) },
            ]),
          },
        ],
      };
    }
    if (record.page === "work") {
      /* A member's work, or for a child the money that comes in: what the job pays, and every pay with the account it landed in. */
      const person = people?.find((entry) => entry.id === record.id)?.values;
      if (!person) return null;
      const own = new Set((accounts ?? []).filter(({ values }) => values.ownerIds.length === 1 && values.ownerIds[0] === record.id).map((account) => account.id));
      const theirs = (transactions ?? []).filter((entry) => own.has(entry.values.account));
      const pays = newest(theirs.filter((entry) => entry.values.method === "Payroll"));
      const earned = newest(theirs.filter((entry) => entry.values.category === "Income"));
      const total = (rows: typeof pays) => cad(fromCents(sum(rows.map((row) => toCents(row.values.amount)))));
      const first = person.name.split(" ")[0];
      /* Money in, with who it came from and the account it was paid into. */
      const cameIn = (rows: typeof pays, caption: string) => (
        <Table
          caption={caption}
          captionHidden
          frameless
          size={size}
          columns={[{ key: "date", header: "Date", rowHeader: true, noWrap: true }, { key: "from", header: "From" }, { key: "into", header: "Paid into" }, { key: "amount", header: "Amount", align: "end" }]}
          rows={rows.map((row) => ({ id: row.id, cells: { date: shortDate(row.values.date), from: row.values.payee, into: marked(row.values.account, row.values.accountName), amount: <Amount cents={toCents(row.values.amount)} /> } }))}
        />
      );
      return person.jobTitle
        ? {
            title: `${first}’s work`,
            description: person.employer ?? "",
            sections: [
              {
                id: "job",
                tab: "Job",
                body: recordFacts(size, [
                  { term: "Job", details: `${person.jobTitle}, since ${person.jobSince}` },
                  { term: "Employer", details: person.employer },
                  { term: "Salary", details: `${cad(person.salary!)} a year, before tax` },
                  { term: "Each pay", details: `${cad(person.netPay!)} after tax` },
                  { term: "Paid", details: person.paySchedule },
                  { term: "Last pay", details: pays[0] ? `${shortDate(pays[0].values.date)}, into ${pays[0].values.accountName}` : "" },
                  { term: "Paid since September 1", details: `${total(pays)} in ${pays.length} pays` },
                ]),
              },
              ...(pays.length ? [{ id: "pays", tab: "Pays", body: cameIn(pays, `${first}'s pays`) }] : []),
            ],
          }
        : {
            title: `Money coming in for ${first}`,
            description: "Since September 1",
            sections: [
              { id: "about", body: recordFacts(size, [{ term: "About", details: person.note ?? "" }, ...(earned.length ? [{ term: "Earned since September 1", details: `${total(earned)} in ${earned.length} payments` }] : [])]) },
              ...(earned.length ? [{ id: "earned", title: "Payments", body: cameIn(earned, `Money paid to ${first}`) }] : []),
            ],
          };
    }
    if (record.page === "recipients") {
      const person = recipients?.find((entry) => entry.id === record.id)?.values;
      if (!person) return null;
      const sent = newest((transactions ?? []).filter((entry) => toCents(entry.values.amount) < 0 && entry.values.payee.startsWith(person.name)));
      return {
        title: person.name,
        description: person.relation,
        sections: [
          {
            id: "details",
            title: "Details",
            tab: "Details",
            body: recordFacts(size, [
              { term: "Sent to", details: person.contact },
              { term: "Reached by", details: person.contact.includes("@") ? "Interac e-Transfer or PayPal, to this email" : "Interac e-Transfer, to this phone" },
              { term: "Last paid", details: person.lastPaid ? fullDate(person.lastPaid) : "Not yet" },
              { term: "Sent since September", details: `${cad(fromCents(-sum(sent.map((row) => toCents(row.values.amount)))))} in ${sent.length} payments` },
            ]),
          },
          ...(sent.length ? [{ id: "payments", title: "Payments", tab: "Payments", body: paid(sent, `Payments to ${person.name}`) }] : []),
        ],
      };
    }
    if (record.page === "schedules") {
      const plan = schedules?.find((entry) => entry.id === record.id)?.values;
      if (!plan) return null;
      /* What it has sent: the transfers out of its account that name where it goes, for the same amount. */
      const sent = newest((transactions ?? []).filter((entry) => entry.values.account === plan.from && entry.values.payee === `To ${plan.toName}` && toCents(entry.values.amount) === -toCents(plan.amount)));
      return {
        title: plan.name,
        description: `${cad(plan.amount)} ${plan.cadence.toLowerCase()}, from ${plan.fromName} to ${plan.toName}`,
        banner: plan.status === "paused" ? { variant: "warning", title: "Paused", description: "Nothing is sent until it is resumed." } : plan.status === "cancelled" ? { variant: "neutral", title: "Cancelled", description: "It is not sent again." } : null,
        sections: [
          {
            id: "details",
            title: "Details",
            tab: "Details",
            body: recordFacts(size, [
              { term: "From", details: marked(plan.from, plan.fromName) },
              /* One sent to a recipient outside the family has no account to mark. */
              { term: "To", details: plan.to ? marked(plan.to, plan.toName) : `${plan.toName}, by Interac e-Transfer` },
              { term: "Amount", details: cad(plan.amount) },
              { term: "Repeats", details: plan.cadence },
              { term: "Next", details: plan.status === "active" ? fullDate(plan.next) : "Not while it is paused" },
              { term: "Last sent", details: plan.last ? fullDate(plan.last) : "Not yet" },
              { term: "Sent since September", details: `${cad(fromCents(-sum(sent.map((row) => toCents(row.values.amount)))))} in ${sent.length} transfers` },
            ]),
          },
          ...(sent.length ? [{ id: "sent", title: "Sent", tab: "Sent", body: paid(sent.slice(0, 16), `Transfers made by ${plan.name}`) }] : []),
        ],
      };
    }
    if (record.page === "documents") {
      const paper = documents?.find((entry) => entry.id === record.id)?.values;
      if (!paper) return null;
      const covered = paper.account && paper.from && paper.to ? newest((transactions ?? []).filter((entry) => entry.values.account === paper.account && entry.values.date >= paper.from! && entry.values.date <= paper.to!)) : [];
      return {
        title: paper.name,
        description: paper.accountName ? `${paper.accountName}, ${paper.issuer}` : `${paper.owner}, from ${paper.issuer}`,
        banner: paper.status === "expected" ? { variant: "info", title: "Not issued yet", description: `${paper.issuer} is due to send it by ${fullDate(paper.issued)}.` } : null,
        sections: [
          {
            id: "details",
            title: "Details",
            tab: "Details",
            body: recordFacts(size, [
              { term: "Type", details: paper.kind },
              ...(paper.account ? [{ term: "Account", details: marked(paper.account, paper.accountName ?? "") }] : [{ term: "Whose", details: paper.owner }]),
              { term: "From", details: paper.issuer },
              { term: "Covers", details: paper.period },
              { term: paper.status === "ready" ? "Issued" : "Due by", details: fullDate(paper.issued) },
              ...(paper.amount ? [{ term: "Amount", details: cad(paper.amount) }] : []),
              ...(paper.kind === "Statement" ? [{ term: "Transactions", details: `${covered.length} in the period` }] : []),
            ]),
          },
          ...(covered.length ? [{ id: "lines", title: "In this statement", tab: "Transactions", body: paid(covered.slice(0, 40), `Transactions in ${paper.name}`) }] : []),
        ],
      };
    }
    if (record.page === "reports") {
      const report = FAMILY_REPORTS.find((entry) => entry.id === record.id);
      if (!report) return null;
      return { title: report.title, description: report.description, sections: [{ id: "about", title: "About this report", body: recordFacts(size, [{ term: "Covers", details: report.covers }, { term: "Worked out from", details: "The family's own records, each time it is opened" }]) }] };
    }
    return null;
  }, [record, size, transactions, bills, payments, people, accounts, recipients, schedules, documents]);
}

/** What a bill's panel offers at its foot: pay it now from a Rift account, keep one that was flagged, or cancel it; a cancelled one is resumed. Each is the app's own action. */
export function BillActions({ id }: { id: string }) {
  const size = useTemplateDensity();
  const { records } = useAppRecords<BillValues>("bills");
  const { records: accounts } = useAppRecords<AccountValues>("accounts");
  const values = records?.find((entry) => entry.id === id)?.values;
  if (!values) return null;
  /* A cancelled bill has one thing to do about it: start it again. */
  if (values.status !== "active") return <AppActionButton action="resume-bill" records={[id]} label="Resume" iconLeft="play_circle" size={size} variant="primary" />;
  const lenders = ["Housing", "Insurance"].includes(values.category);
  /* A bill is paid from a Rift account this person controls: the only accounts money is sent from. */
  const payFrom = riftCash(accounts);
  return (
    <Stack direction="row" gap="200" wrap>
      {payFrom.length ? <AppActionButton action="pay-bill" records={[payFrom[0].value]} recordChoice={{ label: "From", options: payFrom }} startWith={{ bill: id }} label="Pay now" iconLeft="payments" size={size} variant="primary" /> : null}
      {values.flag ? <AppActionButton action="keep-bill" records={[id]} label="Keep it" iconLeft="check_circle" size={size} variant="secondary" tone="neutral" /> : null}
      {!lenders ? <AppActionButton action="cancel-bill" records={[id]} label="Cancel" iconLeft="cancel" size={size} variant="secondary" tone="destructive" /> : null}
    </Stack>
  );
}

/** What a transaction's panel offers at its foot: file a purchase under another category. Money in and moves between the family's own accounts are not spending, so they have none. */
export function TransactionActions({ id }: { id: string }) {
  const size = useTemplateDensity();
  const { records } = useAppRecords<TransactionValues>("transactions");
  const values = records?.find((entry) => entry.id === id)?.values;
  if (!values || toCents(values.amount) >= 0 || ["Transfer", "Savings and investing", "Debt payment", "Interest", "Income"].includes(values.category)) return null;
  return <AppActionButton action="recategorize" records={[id]} label="Change category" iconLeft="label" size={size} variant="secondary" tone="neutral" />;
}

/** What a recipient's panel offers at its foot: send them money, from a Rift account. */
export function RecipientActions({ id }: { id: string }) {
  const size = useTemplateDensity();
  const { records: accounts } = useAppRecords<AccountValues>("accounts");
  const payFrom = riftCash(accounts);
  if (!payFrom.length) return null;
  return <AppActionButton action="send-money" records={[payFrom[0].value]} recordChoice={{ label: "From", options: payFrom }} startWith={{ to: id }} label="Send money" iconLeft="send" size={size} variant="primary" />;
}

/** What a scheduled transfer's panel offers at its foot: change it, pause or resume it, cancel it. */
export function ScheduleActions({ id }: { id: string }) {
  const size = useTemplateDensity();
  const { records } = useAppRecords<ScheduleValues>("schedules");
  const values = records?.find((entry) => entry.id === id)?.values;
  if (!values || values.status === "cancelled") return null;
  return (
    <Stack direction="row" gap="200" wrap>
      <AppActionButton action="change-schedule" records={[id]} label="Change" iconLeft="edit_calendar" size={size} variant="primary" />
      {values.status === "active" ? (
        <AppActionButton action="pause-schedule" records={[id]} label="Pause" iconLeft="pause_circle" size={size} variant="secondary" tone="neutral" />
      ) : (
        <AppActionButton action="resume-schedule" records={[id]} label="Resume" iconLeft="play_circle" size={size} variant="secondary" tone="neutral" />
      )}
      <AppActionButton action="cancel-schedule" records={[id]} label="Cancel" iconLeft="event_busy" size={size} variant="secondary" tone="destructive" />
    </Stack>
  );
}

/* A real file saved to the person's device: its text, under a name. */
function save(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = Object.assign(document.createElement("a"), { href: url, download: name });
  link.click();
  URL.revokeObjectURL(url);
}
const csv = (cells: readonly string[]) => cells.map((cell) => (/[",\n]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell)).join(",");

/**
 * What a document's panel offers at its foot: download it. A statement is made here from the account's own transactions for its period, as a
 * spreadsheet any program opens; a slip or a receipt is saved as its facts. Nothing is fetched: the file is built in the browser from the records.
 */
export function DocumentActions({ id }: { id: string }) {
  const size = useTemplateDensity();
  const { records } = useAppRecords<DocumentValues>("documents");
  const { records: transactions } = useAppRecords<TransactionValues>("transactions");
  const paper = records?.find((entry) => entry.id === id)?.values;
  if (!paper || paper.status !== "ready") return null;
  const download = () => {
    if (paper.kind === "Statement" && paper.account) {
      const lines = (transactions ?? []).filter((row) => row.values.account === paper.account && row.values.date >= paper.from! && row.values.date <= paper.to!).sort((x, y) => x.values.date.localeCompare(y.values.date));
      save(`${paper.accountName} ${paper.period}.csv`, [csv(["Date", "To or from", "Category", "Method", "Amount"]), ...lines.map((row) => csv([row.values.date, row.values.payee, row.values.category, row.values.method, row.values.amount]))].join("\n"), "text/csv");
    } else {
      save(`${paper.name} ${paper.issuer}.txt`, [`${paper.name}`, `From: ${paper.issuer}`, `For: ${paper.owner}`, `Covers: ${paper.period}`, `Issued: ${paper.issued}`, ...(paper.amount ? [`Amount: $${paper.amount}`] : []), "", "A sample document from the Rift demo. It is not a tax form."].join("\n"), "text/plain");
    }
  };
  return (
    <Button /* person only: saves a file to the person's own device; the assistant reads the same records instead */ size={size} variant="primary" iconLeft="download" onClick={download}>
      {paper.kind === "Statement" ? "Download statement" : "Download"}
    </Button>
  );
}
