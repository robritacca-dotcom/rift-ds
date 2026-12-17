"use client";

/**
 * Fernwork Studio, the second demo (plans/studio-demo.md): its providers, its
 * frame and its pages, on the same TemplateShell as the Rift demo, drawn only
 * from the library. This slice reads: Home (what is owed and how late), the
 * Invoices table (with Describe), and an invoice's own page, whose document is
 * assembled from Heading, Badge, DescriptionList and Table rather than a
 * component of its own. Its assistant and an agent's pairing arrive with the
 * slice that teaches the chat route its records; until then the frame offers
 * only what works.
 *
 * The ledger is read as of the `today` the server sent (app/demo/studio/layout.tsx),
 * so the server and the browser draw the same invoices, overdue or not.
 */

import React, { useMemo } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AppControlsProvider } from "rift-ds/behaviors/AppControls";
import { Badge } from "rift-ds/components/Badge/Badge";
import { Banner } from "rift-ds/components/Banner/Banner";
import { BarChart } from "rift-ds/components/Chart/BarChart";
import { Button } from "rift-ds/components/Button/Button";
import { DataTable, type DataTableColumn } from "rift-ds/components/DataTable/DataTable";
import { DescriptionList } from "rift-ds/components/DescriptionList/DescriptionList";
import { Grid } from "rift-ds/components/Grid/Grid";
import { Heading } from "rift-ds/components/Heading/Heading";
import { PageHeader } from "rift-ds/components/PageHeader/PageHeader";
import { Panel } from "rift-ds/components/Panel/Panel";
import { Table, type TableRow } from "rift-ds/components/Table/Table";
import { TableToolbar } from "rift-ds/components/TableToolbar/TableToolbar";
import { Text } from "rift-ds/components/Text/Text";
import { Timeline, type TimelineItem } from "rift-ds/components/Timeline/Timeline";
import type { AppSidebarSection } from "rift-ds/components/AppSidebar/AppSidebar";
import type { BreadcrumbItem } from "rift-ds/components/Breadcrumb/Breadcrumb";
import { documentTotals, formatMoney } from "rift-ds/format";
import TemplateShell from "@/components/templates/TemplateShell/TemplateShell";
import TemplateToolbar from "@/components/templates/TemplateShell/TemplateToolbar";
import { useTemplateDensity, useTemplateTableSize } from "@/components/templates/TemplateShell/useTemplateLayout";
import { useTrailInBar } from "@/components/templates/TemplateShell/context";
import { AppContextProvider, useAppContext } from "@/lib/demos/engine/context";
import { allDemoPages, demoById, type DemoPage } from "@/data/demos";
import {
  STUDIO_CURRENCY,
  STUDIO_LOCALE,
  STUDIO_TAX_RATE,
  aging,
  daysBetween,
  daysOverdue,
  invoiceStatus,
  outstanding,
  overdueTotal,
  paidWithin,
  studioLedger,
  type StudioInvoice,
  type StudioInvoiceStatus,
} from "@/data/studio-ledger";
import { INVOICE_STATUS_OPTIONS, STUDIO_TABLES } from "@/lib/demos/studio/tables";
import { askTable } from "@/lib/order-ledger-command";
import { StatBandView, type BandFigure } from "../StatBand";
import salesStyles from "@/components/templates/MerchantSales/MerchantSales.module.css";
import styles from "../RiftDemo.module.css";
import studioStyles from "./StudioDemo.module.css";

const STUDIO = demoById("studio")!;
const pageOf = (id: string) => allDemoPages(STUDIO).find((page) => page.id === id)!;
const money = (value: string | number) => formatMoney(String(value), { currency: STUDIO_CURRENCY, locale: STUDIO_LOCALE });
const dateText = (date: string) => new Intl.DateTimeFormat(STUDIO_LOCALE, { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));
const statusLabel = (status: StudioInvoiceStatus) => INVOICE_STATUS_OPTIONS.find((option) => option.value === status)!.label;
const statusTone = (status: StudioInvoiceStatus) => INVOICE_STATUS_OPTIONS.find((option) => option.value === status)!.status;
const invoicePath = (id: string) => `${pageOf("invoices").path}/${id}`;

/* ------------------------------------------------------------ today */

const TodayContext = React.createContext<string | null>(null);

/** The studio's today, as its server read it. */
export function useStudioToday() {
  const today = React.useContext(TodayContext);
  if (!today) throw new Error("Fernwork Studio's pages need StudioDemoProviders, in app/demo/studio/layout.tsx.");
  return today;
}

/** The studio's ledger as of its today. */
export const useStudioLedger = () => studioLedger(useStudioToday());

export function StudioDemoProviders({ today, children }: { today: string; children: React.ReactNode }) {
  return (
    <TodayContext.Provider value={today}>
      <AppContextProvider>
        <AppControlsProvider>{children}</AppControlsProvider>
      </AppContextProvider>
    </TodayContext.Provider>
  );
}

/* ------------------------------------------------------------ the frame */

/** The page a path shows (an invoice's page belongs to Invoices) and the trail to it. */
function placeOf(pathname: string): { active: string; trail: BreadcrumbItem[] } {
  const invoices = pageOf("invoices");
  if (pathname.startsWith(`${invoices.path}/`)) {
    return { active: "invoices", trail: [{ label: invoices.title, href: invoices.path }, { label: decodeURIComponent(pathname.slice(invoices.path.length + 1)) }] };
  }
  const page = allDemoPages(STUDIO).find((candidate) => candidate.path === pathname) ?? pageOf("home");
  return { active: page.id, trail: [{ label: page.title }] };
}

/** The rail: the studio's pages, from its registry row, so nothing there leads nowhere. */
const sectionsFor = (pages: DemoPage[]): AppSidebarSection[] => [
  { items: pages.map((page) => ({ key: page.id, label: page.title, icon: page.icon, href: page.path })) },
];

/** The studio's mark: a monogram tile, since the business is fictional and has no logo of its own. */
function StudioMark() {
  return (
    <span className="material-symbols-rounded" aria-hidden="true">
      design_services
    </span>
  );
}

export function StudioDemoFrame({ children }: { children: React.ReactNode }) {
  const { active, trail } = placeOf(usePathname());
  const sections = useMemo(() => sectionsFor(STUDIO.pages), []);
  return (
    <TemplateShell
      sidebar={{
        sections,
        activeKey: active,
        logo: <StudioMark />,
        logoText: STUDIO.label,
        /* The way out of the demo is back into the system it is drawn with. */
        footerButton: { label: "Back to Rift", icon: "arrow_back", href: "/" },
      }}
      frame={{ title: STUDIO.label }}
      breadcrumb={trail}
      /* The bar every app screen carries: the trail and the site's search. No icon controls and no AI button yet: the studio's assistant arrives with the slice that teaches the chat its records. */
      toolbar={<TemplateToolbar actions={[]} />}
    >
      <div className={`${salesStyles.content} ${styles.content}`}>{children}</div>
    </TemplateShell>
  );
}

/** A studio page's header, with its trail shown in the page only while the bar has given it up. */
function StudioPageHeader(props: { title: React.ReactNode; description?: React.ReactNode; actions?: React.ReactNode }) {
  const { trail } = placeOf(usePathname());
  return <PageHeader {...props} breadcrumb={trail} breadcrumbFromBar={useTrailInBar()} linkComponent={Link} />;
}

/* ------------------------------------------------------------ Home */

export function StudioHome() {
  const ledger = useStudioLedger();
  const density = useTemplateDensity();
  const drafts = ledger.invoices.filter((invoice) => invoice.state === "draft");
  const figures: BandFigure[] = [
    { icon: "account_balance_wallet", label: "Outstanding", value: money(outstanding(ledger)), caption: "Sent and not yet paid" },
    { icon: "schedule", label: "Overdue", value: money(overdueTotal(ledger)), caption: "Past its due date" },
    { icon: "payments", label: "Paid", value: money(paidWithin(ledger, 30)), caption: "Last 30 days" },
    { icon: "edit_note", label: "Drafts", value: drafts.length.toLocaleString(STUDIO_LOCALE), caption: "Not yet sent" },
  ];
  return (
    <>
      <StudioPageHeader title="Home" description={pageOf("home").description} />
      <StatBandView part="studio-kpis" label="What the studio is owed" figures={figures} />
      <Grid columns={2} minColumnWidth="22rem">
        <AgingChart />
        <OverdueList size={density} />
      </Grid>
    </>
  );
}

function AgingChart() {
  useAppContext("aging-chart");
  const ledger = useStudioLedger();
  const data = aging(ledger).map(({ bucket, amount, count }) => ({ bucket, amount: Number(amount), count }));
  return (
    <BarChart
      title="What clients owe, by how late"
      subtitle="Open invoices, as of today"
      data={data}
      xKey="bucket"
      yKey="amount"
      dataLabel="Owed"
      locale={STUDIO_LOCALE}
      yAxisFormatter={(value) => formatMoney(String(value), { currency: STUDIO_CURRENCY, locale: STUDIO_LOCALE, notation: "compact" })}
    />
  );
}

function OverdueList({ size }: { size: "default" | "compact" }) {
  useAppContext("overdue-list");
  const ledger = useStudioLedger();
  const clientName = new Map(ledger.clients.map((client) => [client.id, client.name]));
  const overdue = ledger.invoices
    .filter((invoice) => invoiceStatus(invoice, ledger.today) === "overdue")
    .sort((a, b) => daysOverdue(b, ledger.today) - daysOverdue(a, ledger.today));
  const rows: TableRow[] = overdue.map((invoice) => ({
    id: invoice.id,
    cells: {
      invoice: <Link href={invoicePath(invoice.id)}>{invoice.id}</Link>,
      client: clientName.get(invoice.client),
      days: daysOverdue(invoice, ledger.today).toLocaleString(STUDIO_LOCALE),
      balance: money(invoice.balance),
    },
  }));
  return (
    <Panel bordered>
      <Heading level={2} tier="title-body">
        Overdue
      </Heading>
      <Table
        size={size}
        frameless
        caption="Overdue invoices, latest first"
        captionHidden
        columns={[
          { key: "invoice", header: "Invoice", rowHeader: true },
          { key: "client", header: "Client" },
          { key: "days", header: "Days late", align: "end" },
          { key: "balance", header: "Balance", align: "end" },
        ]}
        rows={rows}
      />
    </Panel>
  );
}

/* ------------------------------------------------------------ Invoices */

export function StudioInvoices() {
  const ledger = useStudioLedger();
  const open = ledger.invoices.filter((invoice) => ["sent", "viewed", "partly paid"].includes(invoice.state));
  const figures: BandFigure[] = [
    { icon: "receipt_long", label: "Invoices", value: ledger.invoices.length.toLocaleString(STUDIO_LOCALE), caption: "Last 18 months" },
    { icon: "pending_actions", label: "Open", value: open.length.toLocaleString(STUDIO_LOCALE), caption: "Sent, not yet paid" },
    { icon: "account_balance_wallet", label: "Outstanding", value: money(outstanding(ledger)), caption: "On open invoices" },
    { icon: "schedule", label: "Overdue", value: money(overdueTotal(ledger)), caption: "Past its due date" },
  ];
  return (
    <>
      <StudioPageHeader title="Invoices" description={pageOf("invoices").description} />
      <StatBandView part="invoice-kpis" label="The invoices in figures" figures={figures} />
      <InvoicesTable />
    </>
  );
}

function InvoicesTable() {
  useAppContext("invoices-table");
  const today = useStudioToday();
  const spec = STUDIO_TABLES.invoices;
  const rows = useMemo(() => spec.rows(today), [spec, today]);
  /* The invoice column opens the invoice's own page. */
  const columns = useMemo<DataTableColumn[]>(
    () => spec.columns.map((col) => (col.key === "invoice" ? { ...col, render: (row) => <Link href={invoicePath(String(row.values.invoice))}>{String(row.values.invoice)}</Link> } : col)),
    [spec],
  );
  const [size, setSize] = useTemplateTableSize();
  return (
    <DataTable
      columns={columns}
      rows={rows}
      caption={spec.drawn.caption}
      defaultSort={spec.sort}
      defaultPageSize={25}
      multiSort
      columnMenu
      resizableColumns
      reorderableColumns
      totalsRow={spec.drawn.totals}
      phoneLayout="stack"
      size={size}
      onSizeChange={setSize}
      toolbar={
        <TableToolbar
          /* density: follows its DataTable */
          command={{
            onSubmit: async (request) => {
              const { view, message } = await askTable("invoices", request);
              return { view, message };
            },
          }}
          labels={{ search: spec.drawn.searchPlaceholder, commandPlaceholder: spec.drawn.describePlaceholder }}
        />
      }
    />
  );
}

/* ------------------------------------------------------------ an invoice */

/** What the banner says about an invoice in each state: the one fact a reader needs first. */
function stateBanner(invoice: StudioInvoice, today: string, lastPaid?: string): { variant: "info" | "positive" | "warning" | "error" | "neutral"; title: string; text: string } | null {
  const status = invoiceStatus(invoice, today);
  switch (status) {
    case "draft":
      return { variant: "neutral", title: "Draft.", text: "Not yet sent to the client." };
    case "overdue":
      return { variant: "error", title: `${daysOverdue(invoice, today)} days overdue.`, text: `The balance of ${money(invoice.balance)} was due on ${dateText(invoice.due)}.` };
    case "partly paid":
      return { variant: "warning", title: "Partly paid.", text: `The balance of ${money(invoice.balance)} is due on ${dateText(invoice.due)}.` };
    case "paid":
      return { variant: "positive", title: "Paid in full.", text: `The last payment arrived on ${dateText(lastPaid ?? invoice.issued)}.` };
    case "void":
      return { variant: "neutral", title: "Void.", text: "This invoice was voided, so nothing is owed on it." };
    default:
      return { variant: "info", title: status === "viewed" ? "Viewed by the client." : "Sent.", text: `Due on ${dateText(invoice.due)}, in ${daysBetween(today, invoice.due)} days.` };
  }
}

export function StudioInvoice({ id }: { id: string }) {
  const ledger = useStudioLedger();
  const density = useTemplateDensity();
  const index = ledger.invoices.findIndex((invoice) => invoice.id === id);
  const invoice = ledger.invoices[index];
  const client = ledger.clients.find((row) => row.id === invoice.client)!;
  const project = ledger.projects.find((row) => row.id === invoice.project)!;
  const payments = ledger.payments.filter((payment) => payment.invoice === invoice.id);
  const status = invoiceStatus(invoice, ledger.today);
  const banner = stateBanner(invoice, ledger.today, payments.at(-1)?.paidOn);
  const previous = ledger.invoices[index - 1];
  const next = ledger.invoices[index + 1];
  const totals = documentTotals({
    lines: invoice.lines.map((line) => ({ quantity: line.quantity, rate: line.rate, taxRate: STUDIO_TAX_RATE })),
    paid: invoice.paid,
    currency: STUDIO_CURRENCY,
  });
  const serviceName = new Map(ledger.services.map((service) => [service.id, service]));

  const lineRows: TableRow[] = [
    ...invoice.lines.map((line, i) => ({
      id: line.id,
      cells: {
        description: line.description,
        quantity: `${line.quantity}${serviceName.get(line.service)?.unit === "hour" ? " h" : ""}`,
        rate: money(line.rate),
        amount: money(totals.lineAmounts[i]),
      },
    })),
    { id: "subtotal", variant: "total" as const, cells: { description: "Subtotal", amount: money(totals.subtotal) } },
    { id: "tax", variant: "total" as const, cells: { description: `HST ${STUDIO_TAX_RATE}%`, amount: money(totals.tax) } },
    { id: "total", variant: "total" as const, cells: { description: "Total", amount: money(totals.total) } },
    ...(payments.length
      ? [
          { id: "paid", variant: "total" as const, cells: { description: "Paid", amount: money(totals.paid) } },
          { id: "balance", variant: "total" as const, cells: { description: "Balance due", amount: money(status === "void" ? "0" : totals.balance) } },
        ]
      : []),
  ];

  const history: TimelineItem[] = [
    { title: invoice.state === "draft" ? "Drafted" : "Issued", meta: dateText(invoice.issued), icon: "description" },
    ...payments.map((payment) => ({
      title: `Paid ${money(payment.amount)}`,
      meta: dateText(payment.paidOn),
      description: { transfer: "By bank transfer", card: "By card", cheque: "By cheque" }[payment.method],
      icon: "payments",
    })),
    ...(status === "void" ? [{ title: "Voided", icon: "block" }] : []),
  ];

  return (
    <>
      <StudioPageHeader
        title={`Invoice ${invoice.id}`}
        description={`${client.name}, ${project.name}`}
        actions={
          <>
            <Button size={density} variant="secondary" tone="neutral" iconOnly iconLeft="chevron_left" label="Previous invoice" href={previous ? invoicePath(previous.id) : undefined} disabled={!previous} linkComponent={Link} />
            <Button size={density} variant="secondary" tone="neutral" iconOnly iconLeft="chevron_right" label="Next invoice" href={next ? invoicePath(next.id) : undefined} disabled={!next} linkComponent={Link} />
          </>
        }
      />
      {banner && (
        <Banner variant={banner.variant} title={banner.title}>
          {banner.text}
        </Banner>
      )}
      <Grid columns={2} minColumnWidth="20rem" className={studioStyles.invoiceGrid}>
        <Panel bordered>
          <article className={studioStyles.document} aria-labelledby={`${invoice.id}-title`}>
            <div className={studioStyles.invoiceHead}>
              <Heading level={2} tier="heading-3" id={`${invoice.id}-title`}>
                Invoice {invoice.id}
              </Heading>
              <Badge variant={statusTone(status)} label={statusLabel(status)} />
            </div>
            <DescriptionList
              size={density}
              layout="grid"
              columns={3}
              items={[
                { term: "Issued", details: dateText(invoice.issued) },
                { term: "Due", details: dateText(invoice.due) },
                { term: "Terms", details: `Net ${client.terms}` },
                { term: "From", details: <>{STUDIO.label}<br />12 Alder Lane, Halden</> },
                { term: "Bill to", details: <>{client.name}<br />Attn: {client.contact}<br />{client.city}</> },
                { term: "Project", details: project.name },
              ]}
            />
            <Table
              size={density}
              caption={`Line items on ${invoice.id}`}
              captionHidden
              columns={[
                { key: "description", header: "Description", rowHeader: true },
                { key: "quantity", header: "Qty", align: "end" },
                { key: "rate", header: "Rate", align: "end" },
                { key: "amount", header: "Amount", align: "end" },
              ]}
              rows={lineRows}
            />
            <Text tier="paragraph-sm" tone="neutral">
              Payment by bank transfer or card within {client.terms} days of the issue date. Amounts in {STUDIO_CURRENCY}.
            </Text>
          </article>
        </Panel>
        <Panel bordered>
          <Heading level={2} tier="title-body">
            History
          </Heading>
          <Timeline items={history} />
        </Panel>
      </Grid>
    </>
  );
}
