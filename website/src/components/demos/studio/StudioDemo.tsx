"use client";

/**
 * Fernwork Studio, the second demo (plans/studio-demo.md): its providers, its
 * frame and its pages, on the same TemplateShell as the Rift demo, drawn only
 * from the library: Home (what is owed and how late), a page for each kind of
 * record with its table, each record's own page, and Activity and Permissions.
 * An invoice's document is assembled from Heading, Badge, DescriptionList and
 * Table rather than a component of its own. Rift AI and the bar's MCP button are
 * the Rift demo's, over the studio's records.
 *
 * The ledger is read as of the `today` the server sent (app/demo/studio/layout.tsx),
 * so the server and the browser draw the same invoices, overdue or not.
 */

import React, { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";
import { BREAKPOINT_MOBILE_PX, mediaAbove } from "rift-ds/tokens/breakpoints";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChatLauncher, useChatAgentState, useChatWidget } from "rift-ds/chat";
import { AppControlsProvider, useAppControl } from "rift-ds/behaviors/AppControls";
import { SegmentedControl } from "rift-ds/components/SegmentedControl/SegmentedControl";
import { ScheduleToolbar } from "rift-ds/components/ScheduleToolbar/ScheduleToolbar";
import { TimesheetTimeline } from "./TimesheetTimeline";
import { Badge } from "rift-ds/components/Badge/Badge";
import { AlertDialog } from "rift-ds/components/AlertDialog/AlertDialog";
import { Avatar } from "rift-ds/components/Avatar/Avatar";
import { studioLogo } from "@/lib/demos/studio/logos";
import { Banner } from "rift-ds/components/Banner/Banner";
import { BarChart } from "rift-ds/components/Chart/BarChart";
import { Button } from "rift-ds/components/Button/Button";
import { DataTable, useDataTable, type DataTableColumn, type DataTableRow } from "rift-ds/components/DataTable/DataTable";
import { DescriptionList } from "rift-ds/components/DescriptionList/DescriptionList";
import { DocumentViewer } from "rift-ds/components/DocumentViewer/DocumentViewer";
import { EmptyState } from "rift-ds/components/EmptyState/EmptyState";
import { RECEIPT } from "@/lib/attachment-demo";
import { Grid } from "rift-ds/components/Grid/Grid";
import { Heading } from "rift-ds/components/Heading/Heading";
import { PageHeader } from "rift-ds/components/PageHeader/PageHeader";
import { Panel } from "rift-ds/components/Panel/Panel";
import { Table, type TableRow } from "rift-ds/components/Table/Table";
import { useToast } from "rift-ds/components/Toast/Toast";
import { TableToolbar, type TableToolbarSelection } from "rift-ds/components/TableToolbar/TableToolbar";
import { Stack } from "rift-ds/components/Stack/Stack";
import { Text } from "rift-ds/components/Text/Text";
import { Timeline, type TimelineItem } from "rift-ds/components/Timeline/Timeline";
import type { AppSidebarSection } from "rift-ds/components/AppSidebar/AppSidebar";
import type { BreadcrumbItem } from "rift-ds/components/Breadcrumb/Breadcrumb";
import { documentTotals, formatMoney, sumDecimal } from "rift-ds/format";
import TemplateShell from "@/components/templates/TemplateShell/TemplateShell";
import TemplateToolbar from "@/components/templates/TemplateShell/TemplateToolbar";
import { useTemplateDensity, useTemplateLayout, useTemplateTableSize } from "@/components/templates/TemplateShell/useTemplateLayout";
import { MerchantChatProvider, useMerchantChatWidgetProps, useToastsClearOfPanel, type OpenPage, type TableBridge } from "@/components/templates/MerchantSales/MerchantChat";
import { OrderEditsProvider } from "@/components/templates/MerchantSales/orderEdits";
import { StudioRecordsProvider, useStudioRecords } from "./records";
import { STUDIO_RENDERERS, StudioActionDialog, useStudioAskReadout, useStudioChangeToast } from "./StudioActions";
import { DemoAppProvider, usePermissionsTrail } from "../permissions";
import { useDemoPermissions } from "../permissionGate";
import { InPageLinks } from "../../../../../src/cli/templates/blocks/components/blocks/inPage";
import { MAX_STUDIO_LINES, STUDIO_ACTIONS, STUDIO_ACTION_IDS, linesFrom, linesParam, optionLabel, type StudioActionId } from "@/lib/demos/studio/actions";
import type { ParamSpec, ParamValues } from "@/lib/demos/engine/params";
import { ParamForm } from "../ParamForm";
import { Dropdown } from "rift-ds/components/Dropdown/Dropdown";
import { actionValues, studioEventReadout } from "@/lib/demos/studio/records";
import BrandMark from "@/components/BrandMark/BrandMark";
import { useDemoStore } from "@/lib/demos/client";
import { AgentAskDialog, useAgentPageReport, useAgentViewRequests, useConnectAction, type DemoStoreHandle } from "../agent";
import { useTrailInBar } from "@/components/templates/TemplateShell/context";
import { AppContextProvider, useAppContext } from "@/lib/demos/engine/context";
import { allDemoPages, demoById, type DemoPage } from "@/data/demos";
import { STUDIO_CURRENCY,
  STUDIO_LOCALE,
  STUDIO_TAX_RATE,
  aging,
  daysBetween,
  daysOverdue,
  invoiceStatus,
  outstanding,
  overdueTotal,
  paidWithin,
  STUDIO_PEOPLE,
  STUDIO_CLIENTS,
  estimateStatus,
  studioLedger,
  unbilledMinutes,
  STUDIO_SERVICES,
  addDays,
  type StudioClient,
  type StudioExpense as StudioExpenseRecord,
  type StudioLedger,
  type StudioLine,
  type StudioProject,
  type StudioEstimate,
  type StudioInvoice,
  type StudioInvoiceStatus,
} from "@/data/studio-ledger";
import { ESTIMATE_STATUS_OPTIONS, INVOICE_STATUS_OPTIONS, payPeriods, timeIn, timesheetRows, type StudioTable, type StudioTableId } from "@/lib/demos/studio/tables";
import { studioTableFor } from "@/lib/demos/studio/access";
import { allows, canRead, type AppAccess } from "@/lib/demos/engine/permissions";
import { askTable } from "@/lib/order-ledger-command";
import { StatBandView, type BandFigure } from "../StatBand";
import salesStyles from "@/components/templates/MerchantSales/MerchantSales.module.css";
import styles from "../RiftDemo.module.css";
import studioStyles from "./StudioDemo.module.css";

const STUDIO = demoById("studio")!;
export const pageOf = (id: string) => allDemoPages(STUDIO).find((page) => page.id === id)!;
const money = (value: string | number) => formatMoney(String(value), { currency: STUDIO_CURRENCY, locale: STUDIO_LOCALE });
const dateText = (date: string) => new Intl.DateTimeFormat(STUDIO_LOCALE, { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));
const statusLabel = (status: StudioInvoiceStatus) => INVOICE_STATUS_OPTIONS.find((option) => option.value === status)!.label;
const statusTone = (status: StudioInvoiceStatus) => INVOICE_STATUS_OPTIONS.find((option) => option.value === status)!.status;
export const recordPath = (page: (typeof RECORD_PAGES)[number], id: string) => `${pageOf(page).path}/${id}`;
const invoicePath = (id: string) => recordPath("invoices", id);

/* Room for a frameless table's hanging checkbox: the page's margin reaches the
   control's 40px only above the mobile step, so below it the checkbox is an
   ordinary first column rather than hung off the screen's edge. */
const ROOMY_QUERY = mediaAbove(BREAKPOINT_MOBILE_PX);
const subscribeRoomy = (change: () => void) => {
  const media = window.matchMedia(ROOMY_QUERY);
  media.addEventListener("change", change);
  return () => media.removeEventListener("change", change);
};
const useRoomForOuterControl = () => useSyncExternalStore(subscribeRoomy, () => window.matchMedia(ROOMY_QUERY).matches, () => true);

/* The actions whose params are a document's lines: they open the editor rather than a dialog. */
const EDITOR_PATHS: Partial<Record<StudioActionId, (id: string) => string>> = {
  "edit-draft": (id) => `${recordPath("invoices", id)}/edit`,
  "create-invoice": (id) => `${pageOf("invoices").path}/new?client=${encodeURIComponent(id)}`,
  "create-estimate": (id) => `${pageOf("estimates").path}/new?client=${encodeURIComponent(id)}`,
};

/* The records an action's entity names, by id: what a table's rows and a page's buttons look up. */
type ActionRecord = StudioInvoice | StudioEstimate | StudioClient | StudioProject | StudioExpenseRecord;
const actionRecords = (ledger: StudioLedger, entity: string): ActionRecord[] =>
  entity === "invoices" ? ledger.invoices : entity === "estimates" ? ledger.estimates : entity === "clients" ? ledger.clients : entity === "projects" ? ledger.projects : entity === "expenses" ? ledger.expenses : [];
/* An entity's actions on records a person picks: not one that acts on none, nor a workflow that finds its own (its page's head starts it). */
const ROW_ACTIONS = (entity: string, access: AppAccess) => STUDIO_ACTION_IDS.filter((action) => STUDIO_ACTIONS[action].entity === entity && allows(access, STUDIO_ACTIONS[action].needs) && !STUDIO_ACTIONS[action].standalone && !STUDIO_ACTIONS[action].find);
/* The actions a record offers, as it stands: its own kind's, not one that acts on no record, and only the ones that would change it. */
const offeredFor = (entity: string, record: ActionRecord, ledger: StudioLedger, access: AppAccess) => {
  const values = actionValues(record, ledger.today);
  return ROW_ACTIONS(entity, access).filter((action) => !STUDIO_ACTIONS[action].skip(values) && (STUDIO_ACTIONS[action].offered?.(values, ledger) ?? true));
};

/* ------------------------------------------------------------ today */

const TodayContext = React.createContext<string | null>(null);

/** The studio's today, as its server read it. */
export function useStudioToday() {
  const today = React.useContext(TodayContext);
  if (!today) throw new Error("Fernwork Studio's pages need StudioDemoProviders, in app/demo/studio/layout.tsx.");
  return today;
}

/** The studio's ledger as of its today. */
export const useStudioLedger = () => useStudioRecords().ledger;

/** The studio's tables on screen, by id, for the chat to steer; and a change asked for off a table's page, run once the table is drawn there. */
type StudioValue = {
  tables: React.RefObject<Map<string, TableBridge>>;
  demo: DemoStoreHandle;
  openPage: OpenPage;
  pendingRun: { table: string; run: (table: TableBridge) => void } | null;
  setPendingRun: (run: { table: string; run: (table: TableBridge) => void } | null) => void;
};
const StudioContext = React.createContext<StudioValue | null>(null);
export const useStudio = () => {
  const value = React.useContext(StudioContext);
  if (!value) throw new Error("Fernwork Studio's pages need StudioDemoProviders, in app/demo/studio/layout.tsx.");
  return value;
};

/** How often a change asked for off a table's page checks whether the table has its rows yet. */
const PENDING_RUN_CHECK = 100;

/**
 * Everything the studio's pages share: its today, the parts and controls on
 * screen, and Rift AI, through the same chat host as the Rift demo
 * (MerchantChatProvider), named for this demo so the route reads the studio's
 * tables, pages and tools (app/api/merchant-chat). It has no orders: the orders'
 * edits stay empty, and it pairs with no agent yet.
 */
export function StudioDemoProviders({ today, children }: { today: string; children: React.ReactNode }) {
  const tables = React.useRef(new Map<string, TableBridge>());
  /* No orders table: the chat's orders bridge stays empty. */
  const ordersBridge = React.useRef<TableBridge | null>(null);
  const otherTables = useMemo(() => ({ get: (id: string) => tables.current.get(id) ?? null, drawn: () => [...tables.current.entries()] }), []);
  const pathname = usePathname();
  const router = useRouter();
  const pageTitle = React.useCallback(() => placeOf(pathname, today).trail.at(-1)!.label, [pathname, today]);
  const [pendingRun, setPendingRun] = React.useState<StudioValue["pendingRun"]>(null);
  const openPage = React.useCallback<OpenPage>(
    (path, run, table) => {
      if (run && table) setPendingRun({ table, run });
      if (path !== pathname) router.push(path);
    },
    [pathname, router],
  );
  /* The studio's store, once someone connects an agent (lib/demos/client.tsx): its log of changes to invoices, which the records provider follows, with what the page reports and what an agent asks it to show. */
  const demo = useDemoStore("studio");
  const code = demo.code;
  const storeCode = React.useCallback(() => code, [code]);
  const value = useMemo(() => ({ tables, pendingRun, setPendingRun, demo, openPage }), [pendingRun, demo, openPage]);
  return (
    <TodayContext.Provider value={today}>
      <StudioContext.Provider value={value}>
        <AppContextProvider>
          <AppControlsProvider>
            <DemoAppProvider demo="studio" handle={demo}>
            <StudioRecordsProvider today={today} store={demo.records}>
              <OrderEditsProvider>
                <StudioChatHost bridge={ordersBridge} tables={otherTables} storeCode={storeCode} pageTitle={pageTitle} openPage={openPage}>
                  <StudioAgentEffects />
                  {children}
                </StudioChatHost>
              </OrderEditsProvider>
            </StudioRecordsProvider>
            </DemoAppProvider>
          </AppControlsProvider>
        </AppContextProvider>
      </StudioContext.Provider>
    </TodayContext.Provider>
  );
}

/**
 * Rift AI over the studio: the Rift demo's chat host, sending the studio's own
 * log and its cards' marks with each request (the route reads the records
 * through them) and drawing the studio's own cards.
 */
function StudioChatHost({ children, ...props }: Omit<React.ComponentProps<typeof MerchantChatProvider>, "assistant" | "demo" | "context" | "renderers">) {
  const { getEvents, takeConfirmation, takeUndo, settings } = useStudioRecords();
  const { takePasses } = useDemoPermissions()!;
  const { tables } = useStudio();
  const pathname = usePathname();
  const context = React.useCallback(() => {
    /* On a record's own page the chat is told the list page it belongs to (a page title it knows) and the record itself. */
    const place = recordOf(pathname);
    return { records: getEvents(), settings, passes: takePasses(), confirmation: takeConfirmation(), undo: takeUndo(), record: place?.record ?? null, ticked: tickedIn(tables), ...(place ? { page: pageOf(place.page).title } : {}) };
  }, [getEvents, takeConfirmation, takeUndo, takePasses, settings, pathname, tables]);
  return (
    <MerchantChatProvider {...props} assistant="Rift AI" demo="studio" context={context} renderers={STUDIO_RENDERERS}>
      {children}
    </MerchantChatProvider>
  );
}

/** The record whose own page a path is, by kind ("invoice", "client"), for the chat's "this invoice"; null on a list or Home. */
const RECORD_KINDS = { invoices: "invoice", estimates: "estimate", clients: "client", projects: "project", expenses: "expense" } as const;
/** The record a path names under one of its lists, and what it opens: the record itself, its editor, or a new one ("new"). */
function pathRecord(pathname: string): { page: (typeof RECORD_PAGES)[number]; id: string; view: "record" | "edit" | "new" } | null {
  for (const page of RECORD_PAGES) {
    const { path } = pageOf(page);
    if (!pathname.startsWith(`${path}/`)) continue;
    const [id, rest] = decodeURIComponent(pathname.slice(path.length + 1)).split("/");
    return id === "new" ? { page, id: "", view: "new" } : { page, id, view: rest === "edit" ? "edit" : "record" };
  }
  return null;
}

function recordOf(pathname: string): { page: (typeof RECORD_PAGES)[number]; record: { kind: string; id: string } } | null {
  const place = pathRecord(pathname);
  return place && place.view !== "new" ? { page: place.page, record: { kind: RECORD_KINDS[place.page], id: place.id } } : null;
}

/** The rows ticked on screen, and the table they are in: the first drawn table with any. */
function tickedIn(tables: React.RefObject<Map<string, TableBridge>>): { table: string; ids: string[] } | null {
  for (const [table, bridge] of tables.current) if (bridge.selectedIds.length) return { table, ids: bridge.selectedIds.slice(0, 200) };
  return null;
}

/** A table's page: the one whose registry row shows it. */
const pageOfTable = (id: string) => allDemoPages(STUDIO).find((page) => page.shows?.includes(`${id}-table`)) ?? pageOf("invoices");

/** What reaches the page from an agent while paired, as on the Rift demo (components/demos/agent.tsx): the views and controls it asks for, and the page's report back. The studio's records do not change yet, so there are no record changes to announce. */
function StudioAgentEffects() {
  const { demo, tables, openPage } = useStudio();
  const { today, undoChange } = useStudioRecords();
  const toast = useStudioChangeToast(openPage);
  const { onRemote } = demo;
  /* What an agent changed lands as one toast per arrival, with the same Show and Undo the page's and Rift AI's changes get (ai-layer principle 8); it holds while the reader is away. */
  useEffect(
    () =>
      onRemote((arrived, events) => {
        /* One entry per change: the events of one group (an estimate accepted and its invoice drafted) are one change. */
        const groupOf = (id?: string) => { const made = events.find((event) => event.id === id); return (made && made.kind !== "undo" ? made.group : undefined) ?? id; };
        const seen = new Set<string>();
        const batch = arrived.filter((entry) => {
          const key = `${groupOf(entry.id)}:${entry.undone ? 1 : 0}`;
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        });
        const who = batch[0].client ?? "Your agent";
        const made = batch.filter((entry) => !entry.undone && entry.id);
        const undid = batch.filter((entry) => entry.undone);
        const words = (entry: (typeof batch)[number]) => (entry.id ? studioEventReadout(today, events, entry.id)?.title : null) ?? `${entry.count} ${entry.count === 1 ? "record" : "records"} changed`;
        const description = [made.length ? `${who}: ${made.map(words).join(", then ")}.` : "", undid.length ? `${who} undid: ${undid.map(words).join(", then ")}.` : ""].filter(Boolean).join(" ");
        toast.show({
          description,
          ids: [...new Set(batch.flatMap((entry) => entry.ids))],
          holdWhileAway: true,
          onUndo: made.length
            ? () => {
                for (const entry of [...made].reverse()) {
                  const undone = undoChange(entry.id!, "bar");
                  if (!undone.ok) toast.refused(undone.problem);
                }
              }
            : undefined,
        });
      }),
    [onRemote, toast, today, undoChange],
  );
  const tableFor = React.useCallback((id: string) => tables.current.get(id) ?? null, [tables]);
  useAgentViewRequests({ demo, tableFor, openPage, pageOfTable, defaultTable: "invoices" });
  /* The ticked rows, so an agent's "selected" means the invoices or estimates the person ticked. */
  const selection = React.useCallback(() => ({ selected: tickedIn(tables)?.ids ?? [], filters: [], matching: 0 }), [tables]);
  useAgentPageReport({ demo, selection });
  return null;
}

/** A drawn table's seat: hands its handle to the chat, and runs what was asked of it from another page once its rows are there. */
function StudioTableSeat({ id }: { id: string }) {
  const table = useDataTable();
  const { tables, pendingRun, setPendingRun } = useStudio();
  useEffect(() => {
    if (table) tables.current.set(id, table);
  });
  useEffect(() => () => void tables.current.delete(id), [id, tables]);
  useEffect(() => {
    if (!pendingRun || pendingRun.table !== id) return;
    const timer = setInterval(() => {
      const drawn = tables.current.get(id);
      if (!drawn || drawn.totalCount === 0) return;
      clearInterval(timer);
      setPendingRun(null);
      pendingRun.run(drawn);
    }, PENDING_RUN_CHECK);
    return () => clearInterval(timer);
  }, [id, pendingRun, setPendingRun, tables]);
  return null;
}

/* ------------------------------------------------------------ the frame */

/** The pages whose records have pages of their own, at `<page path>/<id>`. */
const RECORD_PAGES = ["invoices", "estimates", "clients", "projects", "expenses"] as const;

/** A record's name in the trail: an invoice by its id, a client or a project by its name. */
function recordLabel(page: string, id: string, today: string): string {
  const ledger = studioLedger(today);
  if (page === "clients") return ledger.clients.find((client) => client.id === id)?.name ?? id;
  if (page === "projects") return ledger.projects.find((project) => project.id === id)?.name ?? id;
  return id;
}

/** The page a path shows (a record's page belongs to its list) and the trail to it. */
function placeOf(pathname: string, today: string): { active: string; trail: BreadcrumbItem[] } {
  const place = pathRecord(pathname);
  if (place) {
    const list = pageOf(place.page);
    const head = { label: list.title, href: list.path };
    if (place.view === "new") return { active: place.page, trail: [head, { label: place.page === "estimates" ? "New estimate" : "New invoice" }] };
    if (place.view === "edit") return { active: place.page, trail: [head, { label: recordLabel(place.page, place.id, today), href: recordPath(place.page, place.id) }, { label: "Edit lines" }] };
    return { active: place.page, trail: [head, { label: recordLabel(place.page, place.id, today) }] };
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

/** The page's registry row, for the chat's welcome: a record's page asks its list's questions. */
const registryPageOf = (active: string) => pageOf(active);

/** The assistant: the library's ChatLauncher, opened from the bar's AI button, docked in the shell's own mode, as the Rift demo's is. */
function StudioChat({ surface, active, title }: { surface: "raised" | "inset" | "flush"; active: string; title: string }) {
  const page = registryPageOf(active);
  const pool = useMemo(() => page.chatStarters.map((label) => ({ id: label, label })), [page]);
  /* The studio's records are fictional; it has no orders. */
  const widget = { ...useMerchantChatWidgetProps(pool, title, { title: "Rift AI", logo: <BrandMark /> }, `studio-${page.id}`), title: "Agent", disclaimer: "Answers may be wrong. Fictional records only.", welcomeDescription: "What do you want to know about the studio?" };
  useToastsClearOfPanel();
  return <ChatLauncher fab={false} label="Ask Rift AI" icon={<BrandMark />} widget={widget} surface={surface} />;
}

/**
 * The demo's Reset, from the bar on every page and confirmed first, because it
 * takes back every change, an agent's included: the invoices and estimates, the
 * store when one is open, and Rift AI's conversation. A connected agent stays
 * connected and sees the reset on its next read.
 */
function StudioResetDialog({ open, onOpenChange, reset, changed, paired }: { open: boolean; onOpenChange: (open: boolean) => void; reset: () => void; changed: boolean; paired: boolean }) {
  const chat = useChatWidget();
  return (
    <AlertDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Reset the demo?"
      description={[
        changed ? "Every change to the invoices and estimates is undone." : "Nothing has changed yet, so the records stay as they are.",
        "The assistant starts a new conversation.",
        paired ? "Your connected agent stays connected and sees the reset too." : "",
      ]
        .filter(Boolean)
        .join(" ")}
      confirmLabel="Reset demo"
      cancelLabel="Keep going"
      tone={changed ? "destructive" : "default"}
      onConfirm={() => {
        reset();
        chat.reset();
        onOpenChange(false);
      }}
    />
  );
}

export function StudioDemoFrame({ children }: { children: React.ReactNode }) {
  const place = placeOf(usePathname(), useStudioToday());
  const { active } = place;
  const { dismissAll } = useToast();
  const { access } = useStudioRecords();
  /* A page of a blocked feature is not in the rail, and its address says so and names nothing on it. */
  const shut = !canRead(access, pageOf(active).feature);
  const whole = usePermissionsTrail(active, place.trail);
  const trail = shut ? [{ label: pageOf(active).title }] : whole;
  const agentReadout = useStudioAskReadout();
  const sections = useMemo(() => sectionsFor(STUDIO.pages.filter((page) => canRead(access, page.feature))), [access]);
  const { open, setOpen, returnFocusRef } = useChatWidget();
  const agentState = useChatAgentState();
  const { demo } = useStudio();
  const { events, reset: resetRecords } = useStudioRecords();
  const [confirmingReset, setConfirmingReset] = React.useState(false);
  /* The bar's MCP button, as on the Rift demo; the studio has no How it works page yet. A store opened now starts from the changes the page already made. */
  const connectAction = useConnectAction({ demo, ...useStudioConnect() });
  const layout = useTemplateLayout();
  /* Closing hands focus back to whatever opened it. */
  useEffect(() => {
    if (!open) returnFocusRef.current?.focus();
  }, [open, returnFocusRef]);
  return (
    <InPageLinks>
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
      assistant={<StudioChat surface={layout === "flush" ? "flush" : layout === "inset" ? "inset" : "raised"} active={active} title={trail.at(-1)!.label} />}
      /* The bar every app screen carries: the trail, the site's search and the AI button. No icon controls yet: the studio's activity and help arrive with its actions and How it works. */
      toolbar={
        <TemplateToolbar
          actions={[
            /* Reset starts the whole demo over from any page, confirmed first (StudioResetDialog). */
            { id: "reset", icon: "restart_alt", label: "Reset demo", onSelect: () => setConfirmingReset(true) },
          ]}
          secondaryAction={connectAction}
          chatLabel="Agent"
          chatIcon={<BrandMark />}
          chatState={agentState}
          chatExpanded={open}
          onChat={(event) => {
            returnFocusRef.current = event.currentTarget;
            setOpen(!open);
          }}
        />
      }
    >
      <div className={`${salesStyles.content} ${styles.content}`}>{shut ? <NoAccess page={pageOf(active).title} /> : children}</div>
      <AgentAskDialog demo="studio" handle={demo} readout={agentReadout} />
      <StudioResetDialog
        open={confirmingReset}
        onOpenChange={setConfirmingReset}
        changed={events.length > 0}
        paired={demo.connection.status === "paired"}
        reset={() => {
          resetRecords();
          demo.reset();
          /* A toast still up offers to undo a change that is gone. */
          dismissAll();
        }}
      />
    </TemplateShell>
    </InPageLinks>
  );
}

/** How the studio connects an agent, from the bar or the Permissions page: its store starts from the changes the page already made, and what the person let Rift AI do. */
export function useStudioConnect() {
  const { demo } = useStudio();
  const { getEvents } = useStudioRecords();
  const { permissions } = useDemoPermissions()!;
  return {
    onOpen: () => void demo.open(getEvents(), permissions()),
    intro: "Let an agent such as Claude read these records over MCP, send and chase invoices and record payments, while you watch and can undo each change.",
  };
}

/** A page the person viewing has no access to: what it is, who they are, and where that is set. */
function NoAccess({ page }: { page: string }) {
  const density = useTemplateDensity();
  return (
    <EmptyState
      icon="lock"
      title={`You have no access to ${page}`}
      description="Your permissions do not include it. Neither do those of Rift AI or an agent acting for you."
      size={density}
    />
  );
}

/** A band with only the figures the person viewing may see; gone when none is left. */
function StudioBand({ figures, ...props }: Omit<React.ComponentProps<typeof StatBandView>, "figures"> & { figures: StudioFigure[] }) {
  const { access } = useStudioRecords();
  const seen = figures.filter((figure) => canRead(access, figure.feature ?? null));
  return seen.length ? <StatBandView {...props} figures={seen} /> : null;
}
/** A figure worked out from a feature other than its page's own names it. */
type StudioFigure = BandFigure & { feature?: string };

/** A studio page's header, with its trail shown in the page only while the bar has given it up. */
export function StudioPageHeader(props: { title: React.ReactNode; description?: React.ReactNode; actions?: React.ReactNode }) {
  const place = placeOf(usePathname(), useStudioToday());
  const trail = usePermissionsTrail(place.active, place.trail);
  return <PageHeader {...props} breadcrumb={trail} breadcrumbFromBar={useTrailInBar()} linkComponent={Link} />;
}

/* ------------------------------------------------------------ Home */

export function StudioHome() {
  const { access } = useStudioRecords();
  const ledger = useStudioLedger();
  const density = useTemplateDensity();
  const drafts = ledger.invoices.filter((invoice) => invoice.state === "draft");
  const figures: StudioFigure[] = [
    { icon: "account_balance_wallet", feature: "invoices", label: "Outstanding", value: money(outstanding(ledger)), caption: "Sent and not yet paid" },
    { icon: "schedule", feature: "invoices", label: "Overdue", value: money(overdueTotal(ledger)), caption: "Past its due date" },
    { icon: "payments", feature: "payments", label: "Paid", value: money(paidWithin(ledger, 30)), caption: "Last 30 days" },
    { icon: "edit_note", feature: "invoices", label: "Drafts", value: drafts.length.toLocaleString(STUDIO_LOCALE), caption: "Not yet sent" },
  ];
  return (
    <>
      <StudioPageHeader title="Home" description={pageOf("home").description} />
      <StudioBand part="studio-kpis" label="What the studio is owed" figures={figures} />
      {canRead(access, "invoices") ? (
        <Grid columns={2} minColumnWidth="22rem">
          <AgingChart />
          <OverdueList size={density} />
        </Grid>
      ) : (
        <EmptyState icon="timer" title="Nothing here for you" description="Home shows what the studio is owed, which your permissions do not include." size={density} action={<Button size={density} variant="secondary" tone="neutral" label="Open Timesheet" href={pageOf("timesheet").path} linkComponent={Link} />} />
      )}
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
    <section className={studioStyles.tableSection}>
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
    </section>
  );
}

/* ------------------------------------------------------------ the list pages */

/**
 * A studio table, drawn from its row (lib/demos/studio/tables.ts), as every list
 * page draws one: the standard bar with Describe (driven through the table
 * command's route), search, filters, columns and density. `links` turns a
 * column's value into a link to the record it names.
 */
function StudioTableView({ id, links = {}, rowsOf, caption, body, toolbarActions }: { id: StudioTableId; links?: Record<string, (row: DataTableRow) => string>; /** The rows in place of the spec's own, for a page that narrows them (the Timesheet's pay period). */ rowsOf?: (ledger: StudioLedger) => DataTableRow[]; /** The caption in place of the spec's, to match those rows. */ caption?: string; /** Another view of the same rows in the table's place, its toolbar kept (DataTable's `body`). */ body?: React.ReactNode; /** Controls at the end of the table's toolbar (a view switch). */ toolbarActions?: React.ReactNode }) {
  useAppContext(`${id}-table`);
  const ledger = useStudioLedger();
  const { access, settings } = useStudioRecords();
  const spec: StudioTable = studioTableFor(id, access);
  const rows = useMemo(() => (rowsOf ?? spec.rows)(ledger), [rowsOf, spec, ledger]);
  const columns = useMemo<DataTableColumn[]>(
    () =>
      spec.columns.map((col) => {
        /* The row header's link is the whole row's (rowHref below), so it is not drawn twice. */
        const link: ((row: DataTableRow) => string) | undefined = col.key === spec.rowKey ? undefined : links[col.key];
        const text = (row: DataTableRow) => (link ? <Link href={link(row)}>{String(row.values[col.key])}</Link> : String(row.values[col.key]));
        /* A client's name wears the client's mark, as an organisation's Avatar does, beside the words that name it. */
        if (col.key === "client")
          return {
            ...col,
            render: (row: DataTableRow) =>
              row.values.client == null ? null : (
                <span className={studioStyles.named}>
                  <ClientMark name={String(row.values.client)} />
                  {text(row)}
                </span>
              ),
          };
        return link !== undefined ? { ...col, render: (row: DataTableRow) => (row.values[col.key] == null ? null : text(row)) } : col;
      }),
    // The links are written inline by each page; the spec is what changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [spec],
  );
  const [size, setSize] = useTemplateTableSize();
  const roomy = useRoomForOuterControl();
  const { openPage, demo } = useStudio();
  /* A table whose rows have actions (lib/demos/studio/actions.ts names their entity) ticks rows and offers those actions over them. */
  const entity = ROW_ACTIONS(id, access).length ? id : null;
  const [selected, setSelected] = React.useState<string[]>([]);
  const [dialog, setDialog] = React.useState<{ action: StudioActionId; ids: string[] } | null>(null);
  const router = useRouter();
  /* An action on lines opens the editor for its one record; the rest open their dialog. */
  const setActing = React.useCallback((next: { action: StudioActionId; ids: string[] }) => {
    const editor = EDITOR_PATHS[next.action];
    if (editor) router.push(editor(next.ids[0]));
    else setDialog(next);
  }, [router]);
  const acting = dialog;
  const bulkActions = useMemo(() => {
    if (!entity) return undefined;
    const records = new Map<string, ActionRecord>(actionRecords(ledger, entity).map((record) => [record.id, record]));
    return ROW_ACTIONS(entity, access).map((action) => {
      const row = STUDIO_ACTIONS[action];
      /* Unavailable when none of the ticked rows would change, or when it takes one record and several are ticked. */
      const applies = selected.some((recordId) => {
        const record = records.get(recordId);
        if (!record) return false;
        const values = actionValues(record, ledger.today);
        return !row.skip(values) && (row.offered?.(values, ledger) ?? true);
      });
      return {
        id: action,
        label: row.label,
        icon: row.icon,
        destructive: row.destructive,
        disabled: !applies || (row.single === true && selected.length > 1),
        onSelect: (selection: TableToolbarSelection) => setActing({ action, ids: selection.ids }),
      };
    });
  }, [entity, ledger, access, selected, setActing]);
  const rowActionsFor = React.useCallback(
    (row: DataTableRow) => {
      if (!entity) return [];
      const record = actionRecords(ledger, entity).find((candidate) => candidate.id === row.id);
      if (!record) return [];
      return offeredFor(entity, record, ledger, access).map((action) => ({
        id: action,
        label: STUDIO_ACTIONS[action].label,
        icon: STUDIO_ACTIONS[action].icon,
        destructive: STUDIO_ACTIONS[action].destructive,
        onSelect: () => setActing({ action, ids: [record.id] }),
      }));
    },
    [entity, ledger, access, setActing],
  );
  return (
    <>
    <DataTable
      frameless
      columns={columns}
      rows={rows}
      caption={caption ?? spec.drawn.caption}
      defaultSort={spec.sort}
      defaultPageSize={25}
      /* The header holds under the page's bar as the rows scroll (DataTable's default), and the totals at the screen's foot. */
      stickyFooter={spec.drawn.totals}
      body={body}
      /* A row that leads somewhere (its record's page, or a payment's invoice) is a link from end to end. */
      rowHref={links[spec.rowKey]}
      /* Each row's own actions, as it stands: the ones that would change it, in the same dialog the bar and the record's page open. */
      rowActions={entity ? rowActionsFor : undefined}
      selectable={Boolean(entity)}
      /* The checkbox hangs at the row's start and shows on hover, on focus, when ticked, or while any row is. */
      outerControl={Boolean(entity) && roomy}
      onSelectionChange={entity ? setSelected : undefined}
      multiSort
      columnMenu
      resizableColumns
      reorderableColumns
      totalsRow={spec.drawn.totals}
      phoneLayout="stack"
      size={size}
      onSizeChange={setSize}
      toolbar={
        <>
          <StudioTableSeat id={id} />
          <TableToolbar
            /* density: follows its DataTable */
            command={{
              onSubmit: async (request) => {
                const { view, message } = await askTable(id, request, { store: demo.code, settings });
                return { view, message };
              },
            }}
            labels={{ search: spec.drawn.searchPlaceholder, commandPlaceholder: spec.drawn.describePlaceholder }}
            bulkActions={bulkActions}
            actions={toolbarActions}
          />
        </>
      }
    />
    {/* The same dialog an invoice's or an estimate's own page opens: its form, what it will change and what it leaves alone, then one change with one Undo. */}
    {acting ? <StudioActionDialog key={acting.action} action={acting.action} ids={acting.ids} open onOpenChange={(open) => !open && setDialog(null)} openPage={openPage} size={size} /> : null}
    </>
  );
}

/** A client's mark by its name, as the tables hold it: its fictional logo (lib/demos/studio/logos.ts) in an organisation's Avatar, decorative beside the name. */
const CLIENT_BY_NAME = new Map(STUDIO_CLIENTS.map((client) => [client.name, client.id]));
function ClientMark({ name, size = "sm" }: { name: string; size?: "sm" | "md" | "lg" }) {
  const id = CLIENT_BY_NAME.get(name);
  return <Avatar shape="square" size={size} src={id ? studioLogo(id) : undefined} name={name} aria-hidden />;
}

/** Each list page's band, as the registry names it: one of a page's records, then "-kpis". */
const BAND_PART: Record<string, string> = { invoices: "invoice", clients: "client", projects: "project", estimates: "estimate", payments: "payment", expenses: "expense", timesheet: "timesheet" };

/** A list page: its header, its band of four figures, then its table. */
function StudioListPage({ page, figures, label, links, start, body }: { page: string; figures: StudioFigure[]; label: string; links?: Record<string, (row: DataTableRow) => string>; start?: React.ReactNode; /** Drawn in place of the page's table, for a page that offers another view of its rows. */ body?: React.ReactNode }) {
  const density = useTemplateDensity();
  /* A list of documents starts a new one: the editor, with no client picked yet. */
  const { access } = useStudioRecords();
  const fresh = (page === "invoices" && allows(access, STUDIO_ACTIONS["create-invoice"].needs)) || (page === "estimates" && allows(access, STUDIO_ACTIONS["create-estimate"].needs)) ? { label: page === "invoices" ? "New invoice" : "New estimate", href: `${pageOf(page).path}/new` } : null;
  return (
    <>
      <StudioPageHeader title={pageOf(page).title} description={pageOf(page).description} actions={<>{start}{fresh ? <Button size={density} variant="primary" iconLeft="add" label={fresh.label} href={fresh.href} linkComponent={Link} /> : null}</>} />
      <StudioBand part={`${BAND_PART[page]}-kpis`} label={label} figures={figures} />
      {body ?? <StudioTableView id={page as StudioTableId} links={links} />}
    </>
  );
}

const count = (n: number) => n.toLocaleString(STUDIO_LOCALE);
const hours = (minutes: number) => `${(Math.round((minutes / 60) * 10) / 10).toLocaleString(STUDIO_LOCALE)} h`;
const isOpen = (state: string) => state === "sent" || state === "viewed" || state === "partly paid";
const clientLink = (ledger: StudioLedger) => {
  const byName = new Map(ledger.clients.map((client) => [client.name, client.id]));
  return (row: DataTableRow) => recordPath("clients", byName.get(String(row.values.client)) ?? "");
};

export function StudioInvoices() {
  const ledger = useStudioLedger();
  const open = ledger.invoices.filter((invoice) => isOpen(invoice.state));
  return (
    <StudioListPage
      page="invoices"
      start={<StartAction action="chase-overdue" secondary />}
      label="The invoices in figures"
      figures={[
        { icon: "receipt_long", label: "Invoices", value: count(ledger.invoices.length), caption: "Last 18 months" },
        { icon: "pending_actions", label: "Open", value: count(open.length), caption: "Sent, not yet paid" },
        { icon: "account_balance_wallet", label: "Outstanding", value: money(outstanding(ledger)), caption: "On open invoices" },
        { icon: "schedule", label: "Overdue", value: money(overdueTotal(ledger)), caption: "Past its due date" },
      ]}
      links={{ invoice: (row) => invoicePath(String(row.values.invoice)), client: clientLink(ledger) }}
    />
  );
}

export function StudioClients() {
  const ledger = useStudioLedger();
  const owing = new Set(ledger.invoices.filter((invoice) => isOpen(invoice.state)).map((invoice) => invoice.client));
  const late = new Set(ledger.invoices.filter((invoice) => invoiceStatus(invoice, ledger.today) === "overdue").map((invoice) => invoice.client));
  return (
    <StudioListPage
      page="clients"
      label="The clients in figures"
      figures={[
        { icon: "groups", label: "Clients", value: count(ledger.clients.length), caption: "On the books" },
        { icon: "pending_actions", feature: "invoices", label: "Owing", value: count(owing.size), caption: "With an open invoice" },
        { icon: "schedule", feature: "invoices", label: "Paying late", value: count(late.size), caption: "With an overdue invoice" },
        { icon: "account_balance_wallet", feature: "invoices", label: "Outstanding", value: money(outstanding(ledger)), caption: "Across every client" },
      ]}
      links={{ client: clientLink(ledger) }}
    />
  );
}

export function StudioProjects() {
  const ledger = useStudioLedger();
  const byName = new Map(ledger.projects.map((project) => [`${project.client}:${project.name}`, project.id]));
  const clientId = new Map(ledger.clients.map((client) => [client.name, client.id]));
  const active = ledger.projects.filter((project) => project.status === "active");
  const unbilled = unbilledMinutes(ledger);
  const recent = ledger.time.filter((entry) => daysBetween(entry.date, ledger.today) < 28).reduce((total, entry) => total + entry.minutes, 0);
  return (
    <StudioListPage
      page="projects"
      label="The projects in figures"
      figures={[
        { icon: "folder_open", label: "Active projects", value: count(active.length), caption: `Of ${count(ledger.projects.length)}` },
        { icon: "timer", feature: "time", label: "Logged", value: hours(recent), caption: "Last 4 weeks" },
        { icon: "hourglass_top", feature: "time", label: "Unbilled", value: hours(unbilled), caption: "Time not yet invoiced" },
        { icon: "account_balance_wallet", feature: "invoices", label: "Outstanding", value: money(outstanding(ledger)), caption: "On open invoices" },
      ]}
      links={{
        project: (row) => recordPath("projects", byName.get(`${clientId.get(String(row.values.client))}:${row.values.project}`) ?? ""),
        client: clientLink(ledger),
      }}
    />
  );
}

export function StudioEstimates() {
  const ledger = useStudioLedger();
  const statuses = ledger.estimates.map((estimate) => estimateStatus(estimate, ledger.today));
  const out = ledger.estimates.filter((_, i) => statuses[i] === "sent");
  const decided = statuses.filter((status) => status === "accepted" || status === "declined");
  const accepted = statuses.filter((status) => status === "accepted").length;
  return (
    <StudioListPage
      page="estimates"
      label="The estimates in figures"
      figures={[
        { icon: "request_quote", label: "Estimates", value: count(ledger.estimates.length), caption: "Last 18 months" },
        { icon: "outgoing_mail", label: "Out now", value: count(out.length), caption: "Sent, still valid" },
        { icon: "payments", label: "Out, in value", value: money(sumDecimal(out.map((estimate) => estimate.total))), caption: "Including HST" },
        { icon: "handshake", label: "Win rate", value: `${Math.round((accepted / Math.max(1, decided.length)) * 100)}%`, caption: "Of those decided" },
      ]}
      links={{ estimate: (row) => recordPath("estimates", String(row.values.estimate)), client: clientLink(ledger) }}
    />
  );
}

export function StudioPayments() {
  const ledger = useStudioLedger();
  const year = ledger.payments.filter((payment) => daysBetween(payment.paidOn, ledger.today) < 365);
  const paidInvoices = ledger.invoices.filter((invoice) => invoice.state === "paid");
  const lastPaid = new Map(ledger.payments.map((payment) => [payment.invoice, payment.paidOn]));
  const days = paidInvoices.map((invoice) => daysBetween(invoice.issued, lastPaid.get(invoice.id) ?? invoice.issued));
  return (
    <StudioListPage
      page="payments"
      label="The payments in figures"
      figures={[
        { icon: "payments", label: "Received", value: money(paidWithin(ledger, 30)), caption: "Last 30 days" },
        { icon: "calendar_month", label: "This year", value: money(sumDecimal(year.map((payment) => payment.amount))), caption: "Last 12 months" },
        { icon: "receipt", label: "Payments", value: count(year.length), caption: "Last 12 months" },
        { icon: "timelapse", feature: "invoices", label: "Days to pay", value: count(Math.round(days.reduce((a, b) => a + b, 0) / Math.max(1, days.length))), caption: "On average, issue to paid" },
      ]}
      links={{ payment: (row) => invoicePath(String(row.values.invoice)), invoice: (row) => invoicePath(String(row.values.invoice)), client: clientLink(ledger) }}
    />
  );
}

export function StudioExpenses() {
  const ledger = useStudioLedger();
  const within = (days: number) => ledger.expenses.filter((expense) => daysBetween(expense.date, ledger.today) < days);
  const byCategory = new Map<string, number>();
  for (const expense of ledger.expenses) byCategory.set(expense.category, (byCategory.get(expense.category) ?? 0) + Number(expense.amount));
  const [top] = [...byCategory].sort((a, b) => b[1] - a[1]);
  return (
    <StudioListPage
      page="expenses"
      label="The expenses in figures"
      figures={[
        { icon: "shopping_cart", label: "Spent", value: money(sumDecimal(within(30).map((expense) => expense.amount))), caption: "Last 30 days" },
        { icon: "calendar_month", label: "This year", value: money(sumDecimal(ledger.expenses.map((expense) => expense.amount))), caption: "Last 12 months" },
        { icon: "receipt", label: "No receipt", value: count(ledger.expenses.filter((expense) => !expense.receipt).length), caption: "To find and file" },
        { icon: "category", label: "Biggest category", value: top[0], caption: money(top[1].toFixed(2)) },
      ]}
      links={{ expense: (row) => recordPath("expenses", String(row.values.expense)) }}
      start={<StartAction action="add-expense" />}
    />
  );
}

export function StudioTimesheet() {
  const ledger = useStudioLedger();
  const density = useTemplateDensity();
  /* The pay periods, newest first: this week, then every week back to the first with time logged. Both views and the band read the one picked. */
  const periods = useMemo(() => payPeriods(ledger), [ledger]);
  const [periodStart, setPeriodStart] = React.useState<string | null>(null);
  const days = periods.find((week) => week[0] === periodStart) ?? periods[0];
  const thisWeek = days === periods[0];
  const entries = useMemo(() => timeIn(ledger, days), [ledger, days]);
  const rowsOf = useCallback((current: StudioLedger) => timesheetRows(current, days), [days]);
  const perPerson = new Map<string, number>();
  for (const entry of entries) perPerson.set(entry.person, (perPerson.get(entry.person) ?? 0) + entry.minutes);
  const periodText = (week: readonly string[]) => periodFormat.formatRange(new Date(`${week[0]}T00:00:00Z`), new Date(`${week[4]}T00:00:00Z`));
  const step = (direction: -1 | 1) => {
    /* Newest first, so going back is a later index; held at either end. */
    const at = periods.indexOf(days) - direction;
    setPeriodStart(periods[Math.min(Math.max(at, 0), periods.length - 1)][0]);
  };
  useAppControl({
    id: "timesheet.period",
    label: "Timesheet: pay period",
    does: "Picks the pay period (a week, Monday to Friday) the Timesheet's figures, table and timeline show, by its Monday.",
    values: periods.map((week) => week[0]),
    value: days[0],
    set: (next) => setPeriodStart(next),
    valueLabel: (value) => periodText(periods.find((week) => week[0] === value) ?? periods[0]),
  });
  /* The period as a table of durations or as a timeline of who worked on what, each day; registered so Rift AI and an agent can switch it too. */
  const [view, setView] = React.useState<"table" | "timeline">("table");
  useAppControl({
    id: "timesheet.view",
    label: "Timesheet: view",
    does: "Shows the pay period's time as a table of durations per person and project, or as a timeline with one row per person and each entry a bar on its day. The table's search and filters narrow both.",
    values: ["table", "timeline"],
    value: view,
    set: (next) => setView(next === "timeline" ? "timeline" : "table"),
    valueLabel: (value) => (value === "timeline" ? "Timeline" : "Table"),
  });
  const when = thisWeek ? "this week" : "in this period";
  return (
    <StudioListPage
      page="timesheet"
      label="The pay period's time in figures"
      figures={[
        { icon: "timer", label: thisWeek ? "This week" : "Logged", value: hours(entries.reduce((total, entry) => total + entry.minutes, 0)), caption: `From ${dateText(days[0])}` },
        { icon: "group", label: "People logging", value: count(perPerson.size), caption: `Of ${count(STUDIO_PEOPLE.length)}` },
        { icon: "folder_open", label: "Projects", value: count(new Set(entries.map((entry) => entry.project)).size), caption: `With time ${when}` },
        { icon: "hourglass_top", label: "Unbilled", value: hours(unbilledMinutes(ledger)), caption: "Time not yet invoiced" },
      ]}
      start={<StartAction action="log-time" pickFrom={{ label: "Project", options: ledger.projects.filter((project) => project.status === "active").map((project) => ({ value: project.id, label: project.name })) }} />}
      body={
        <>
          <ScheduleToolbar
            title={periodText(days)}
            titleAs="h2"
            size={density}
            todayLabel="This week"
            previousLabel="Previous week"
            nextLabel="Next week"
            onToday={() => setPeriodStart(null)}
            onStep={step}
            actions={
              <Dropdown
                size={density}
                aria-label="Pay period"
                value={days[0]}
                onValueChange={setPeriodStart}
                options={periods.map((week, i) => ({ value: week[0], label: i === 0 ? `This week (${periodText(week)})` : periodText(week) }))}
              />
            }
          />
          <StudioTableView
            id="timesheet"
            rowsOf={rowsOf}
            caption={thisWeek ? undefined : `Time for ${periodText(days)}`}
            body={view === "timeline" ? <TimesheetTimeline ledger={ledger} days={days} entries={entries} /> : undefined}
            toolbarActions={
              <SegmentedControl
                aria-label="View"
                size={density}
                value={view}
                onValueChange={(next) => setView(next === "timeline" ? "timeline" : "table")}
                segments={[
                  { value: "table", label: "Table", icon: "table_rows" },
                  { value: "timeline", label: "Timeline", icon: "view_timeline" },
                ]}
              />
            }
          />
        </>
      }
    />
  );
}

/** A pay period as the toolbar names it: "Dec 14 – 18, 2026". */
const periodFormat = new Intl.DateTimeFormat(STUDIO_LOCALE, { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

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

/**
 * An invoice or an estimate as its client reads it, assembled from Heading,
 * DescriptionList and Table (the plan's P3): its parties and dates, its lines,
 * and the totals worked out from them. The record pages and the editor's
 * preview draw the same sheet.
 */
function DocumentSheet({
  kind,
  id,
  badge,
  dates,
  client,
  project,
  lines,
  paid,
}: {
  kind: "invoice" | "estimate";
  id: string;
  badge?: React.ReactNode;
  /** The two dates beside its terms: issued and due, or issued and valid until. */
  dates: { term: string; details: React.ReactNode }[];
  client: StudioClient;
  project?: StudioProject;
  lines: readonly StudioLine[];
  /** For an invoice with payments on it: what is paid, and the balance when it is not simply what is left (a void one owes nothing). */
  paid?: { paid: string; balance?: string };
}) {
  const density = useTemplateDensity();
  const ledger = useStudioLedger();
  const unitOf = new Map(ledger.services.map((service) => [service.id, service.unit]));
  const totals = documentTotals({ lines: lines.map((line) => ({ quantity: line.quantity, rate: line.rate, taxRate: STUDIO_TAX_RATE })), paid: paid?.paid, currency: STUDIO_CURRENCY });
  const noun = kind === "invoice" ? "Invoice" : "Estimate";
  const rows: TableRow[] = [
    ...lines.map((line, i) => ({
      id: line.id,
      cells: { description: line.description, quantity: `${line.quantity}${unitOf.get(line.service) === "hour" ? " h" : ""}`, rate: money(line.rate), amount: money(totals.lineAmounts[i]) },
    })),
    { id: "subtotal", variant: "total" as const, cells: { description: "Subtotal", amount: money(totals.subtotal) } },
    { id: "tax", variant: "total" as const, cells: { description: `HST ${STUDIO_TAX_RATE}%`, amount: money(totals.tax) } },
    { id: "total", variant: "total" as const, cells: { description: "Total", amount: money(totals.total) } },
    ...(paid
      ? [
          { id: "paid", variant: "total" as const, cells: { description: "Paid", amount: money(totals.paid) } },
          { id: "balance", variant: "total" as const, cells: { description: "Balance due", amount: money(paid.balance ?? totals.balance) } },
        ]
      : []),
  ];
  return (
    <article className={studioStyles.document} aria-labelledby={`${id}-title`}>
      <div className={studioStyles.invoiceHead}>
        <Heading level={2} tier="heading-3" id={`${id}-title`}>
          {noun} {id}
        </Heading>
        {badge}
      </div>
      <DescriptionList
        size={density}
        layout="grid"
        columns={3}
        items={[
          ...dates,
          { term: "Terms", details: `Net ${client.terms}` },
          { term: "From", details: <>{STUDIO.label}<br />12 Alder Lane, Halden</> },
          { term: kind === "invoice" ? "Bill to" : "Prepared for", details: <>{client.name}<br />Attn: {client.contact}<br />{client.city}</> },
          { term: "Project", details: project?.name ?? "None yet" },
        ]}
      />
      <Table
        size={density}
        frameless
        caption={`Line items on ${id}`}
        captionHidden
        columns={[
          { key: "description", header: "Description", rowHeader: true },
          { key: "quantity", header: "Qty", align: "end" },
          { key: "rate", header: "Rate", align: "end" },
          { key: "amount", header: "Amount", align: "end" },
        ]}
        rows={rows}
      />
      <Text tier="paragraph-sm" tone="neutral">
        {kind === "invoice" ? `Payment by bank transfer or card within ${client.terms} days of the issue date. Amounts in ${STUDIO_CURRENCY}.` : `Valid for 30 days from the issue date. Amounts in ${STUDIO_CURRENCY}.`}
      </Text>
    </article>
  );
}

export function StudioInvoice({ id }: { id: string }) {
  const ledger = useStudioLedger();
  const density = useTemplateDensity();
  const index = ledger.invoices.findIndex((invoice) => invoice.id === id);
  const invoice = ledger.invoices[index];
  if (!invoice) return <MissingRecord noun="invoice" list="invoices" />;
  const client = ledger.clients.find((row) => row.id === invoice.client)!;
  const project = ledger.projects.find((row) => row.id === invoice.project)!;
  const payments = ledger.payments.filter((payment) => payment.invoice === invoice.id);
  const status = invoiceStatus(invoice, ledger.today);
  const banner = stateBanner(invoice, ledger.today, payments.at(-1)?.paidOn);
  const previous = ledger.invoices[index - 1];
  const next = ledger.invoices[index + 1];
  /* In the order things happened: issued (or sent, with its note), then each payment and the latest reminder by their dates. */
  const dated: { at: string; item: TimelineItem }[] = [
    ...payments.map((payment) => ({
      at: payment.paidOn,
      item: { title: `Paid ${money(payment.amount)}`, meta: dateText(payment.paidOn), description: { transfer: "By bank transfer", card: "By card", cheque: "By cheque" }[payment.method], icon: "payments" },
    })),
    ...(invoice.remindedOn ? [{ at: invoice.remindedOn, item: { title: "Reminder sent", meta: dateText(invoice.remindedOn), description: `${optionLabel("remind", "template", invoice.reminder)} tone`, icon: "notifications_active" } }] : []),
  ];
  const history: TimelineItem[] = [
    invoice.note
      ? { title: "Sent", meta: dateText(invoice.issued), description: optionLabel("send", "template", invoice.note), icon: "send" }
      : { title: invoice.state === "draft" ? "Drafted" : "Issued", meta: dateText(invoice.issued), description: invoice.estimate ? <>From estimate <Link href={recordPath("estimates", invoice.estimate)}>{invoice.estimate}</Link></> : undefined, icon: "description" },
    ...[...dated].sort((a, b) => a.at.localeCompare(b.at)).map((entry) => entry.item),
    ...(status === "void" ? [{ title: "Voided", description: invoice.voidReason ? optionLabel("void", "reason", invoice.voidReason) : undefined, icon: "block" }] : []),
  ];

  return (
    <>
      <StudioPageHeader
        title={`Invoice ${invoice.id}`}
        description={`${client.name}, ${project.name}`}
        actions={
          <>
            <RecordActions record={invoice} entity="invoices" />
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
          <DocumentSheet
            kind="invoice"
            id={invoice.id}
            badge={<Badge variant={statusTone(status)} label={statusLabel(status)} />}
            dates={[
              { term: "Issued", details: dateText(invoice.issued) },
              { term: "Due", details: dateText(invoice.due) },
            ]}
            client={client}
            project={project}
            lines={invoice.lines}
            paid={payments.length ? { paid: invoice.paid, balance: status === "void" ? "0" : undefined } : undefined}
          />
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

/** An action a list page starts with no record of its own (Add expense), or one it picks first (Log time, its project): the same dialog every page uses. */
function StartAction({ action, pickFrom, secondary = false }: { action: StudioActionId; /** Beside the page's own primary. */ secondary?: boolean; pickFrom?: { label: string; options: { value: string; label: string }[] } }) {
  const density = useTemplateDensity();
  const { openPage } = useStudio();
  const [open, setOpen] = React.useState(false);
  const row = STUDIO_ACTIONS[action];
  const { access } = useStudioRecords();
  if (!allows(access, row.needs)) return null;
  return (
    <>
      <Button size={density} variant={secondary ? "secondary" : "primary"} tone={secondary ? "neutral" : "default"} iconLeft={row.icon} label={row.label} onClick={() => setOpen(true)} />
      {open ? <StudioActionDialog action={action} ids={[]} pickFrom={pickFrom} open onOpenChange={setOpen} openPage={openPage} size={density} /> : null}
    </>
  );
}

/**
 * The actions an invoice takes as it stands, as the page's own buttons: only the
 * ones that would change it (a draft is sent; an open one is reminded or paid),
 * the main one first. Each opens its dialog, the form its params ask for.
 */
function RecordActions({ record, entity }: { record: ActionRecord; entity: "invoices" | "estimates" | "clients" | "projects" | "expenses" }) {
  const density = useTemplateDensity();
  const { openPage } = useStudio();
  const ledger = useStudioLedger();
  const [acting, setActing] = React.useState<StudioActionId | null>(null);
  /* The record's own kind of action, and only the ones that would change it as it stands. */
  const offered = offeredFor(entity, record, ledger, useStudioRecords().access);
  /* The step that moves it on is the primary: sending a draft, recording what was paid, accepting an estimate. */
  const primary = (["send", "record-payment", "accept-estimate"] as const).find((action) => offered.includes(action));
  return (
    <>
      {offered.map((action) => {
        const editor = EDITOR_PATHS[action];
        return (
          <Button
            key={action}
            size={density}
            variant={action === primary ? "primary" : "secondary"}
            tone={action === primary ? "default" : STUDIO_ACTIONS[action].destructive ? "destructive" : "neutral"}
            iconLeft={STUDIO_ACTIONS[action].icon}
            label={STUDIO_ACTIONS[action].label}
            {...(editor ? { href: editor(record.id), linkComponent: Link } : { onClick: () => setActing(action) })}
          />
        );
      })}
      {acting ? <StudioActionDialog key={acting} action={acting} ids={[record.id]} open onOpenChange={(open) => !open && setActing(null)} openPage={openPage} size={density} /> : null}
    </>
  );
}

/** A record this tab's ledger does not hold: one a change made elsewhere (an invoice drafted from an estimate) that has since been undone, or a link from another visit. */
function MissingRecord({ noun, list }: { noun: string; list: (typeof RECORD_PAGES)[number] }) {
  const density = useTemplateDensity();
  return (
    <>
      <StudioPageHeader title={`No such ${noun}`} />
      <EmptyState
        icon="search_off"
        title={`This ${noun} is not in the studio's records`}
        description={`It may have been made and undone in another visit. The ${pageOf(list).title} page lists every ${noun} there is.`}
        size={density}
        action={<Button size={density} variant="secondary" tone="neutral" label={`Open ${pageOf(list).title}`} href={pageOf(list).path} linkComponent={Link} />}
      />
    </>
  );
}

/* ------------------------------------------------------------ an estimate */

/** What the banner says about an estimate in each state. */
function estimateBanner(estimate: StudioEstimate, today: string): { variant: "info" | "positive" | "warning" | "error" | "neutral"; title: string; text: string } {
  switch (estimateStatus(estimate, today)) {
    case "draft":
      return { variant: "neutral", title: "Draft.", text: "Not yet sent to the client." };
    case "accepted":
      return { variant: "positive", title: "Accepted.", text: estimate.acceptedOn ? `The client accepted it on ${dateText(estimate.acceptedOn)}.` : "The client accepted it." };
    case "declined":
      return { variant: "neutral", title: "Declined.", text: "The client turned it down." };
    case "expired":
      return { variant: "warning", title: "Expired.", text: `It was valid until ${dateText(estimate.validUntil)}.` };
    default:
      return { variant: "info", title: "Sent.", text: `Valid until ${dateText(estimate.validUntil)}, in ${daysBetween(today, estimate.validUntil)} days.` };
  }
}

export function StudioEstimate({ id }: { id: string }) {
  const ledger = useStudioLedger();
  const at = ledger.estimates.findIndex((estimate) => estimate.id === id);
  const estimate = ledger.estimates[at];
  if (!estimate) return <MissingRecord noun="estimate" list="estimates" />;
  const client = ledger.clients.find((row) => row.id === estimate.client)!;
  const project = ledger.projects.find((row) => row.id === estimate.project)!;
  const status = estimateStatus(estimate, ledger.today);
  const option = ESTIMATE_STATUS_OPTIONS.find((row) => row.value === status)!;
  const banner = estimateBanner(estimate, ledger.today);
  const drafted = ledger.invoices.find((invoice) => invoice.estimate === estimate.id);
  const history: TimelineItem[] = [
    { title: estimate.state === "draft" ? "Drafted" : "Sent", meta: dateText(estimate.issued), icon: "description" },
    ...(status === "accepted" ? [{ title: "Accepted", meta: estimate.acceptedOn ? dateText(estimate.acceptedOn) : undefined, icon: "task_alt" }] : []),
    ...(drafted ? [{ title: "Invoice drafted", meta: dateText(drafted.issued), description: <Link href={invoicePath(drafted.id)}>{drafted.id}</Link>, icon: "receipt_long" }] : []),
    ...(status === "declined" ? [{ title: "Declined", icon: "do_not_disturb_on" }] : []),
  ];
  return (
    <>
      <StudioPageHeader
        title={`Estimate ${estimate.id}`}
        description={`${client.name}, ${project.name}`}
        actions={
          <>
            <RecordActions record={estimate} entity="estimates" />
            <PreviousNext page="estimates" ids={ledger.estimates.map((row) => row.id)} at={at} noun="estimate" />
          </>
        }
      />
      <Banner variant={banner.variant} title={banner.title}>
        {banner.text}
      </Banner>
      <Grid columns={2} minColumnWidth="20rem" className={studioStyles.invoiceGrid}>
        <Panel bordered>
          <DocumentSheet
            kind="estimate"
            id={estimate.id}
            badge={<Badge variant={option.status} label={option.label} />}
            dates={[
              { term: "Issued", details: dateText(estimate.issued) },
              { term: "Valid until", details: dateText(estimate.validUntil) },
            ]}
            client={client}
            project={project}
            lines={estimate.lines}
          />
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

/* ------------------------------------------------------------ the editor */

/** One line as the editor holds it: a DataTable row, its rate a decimal string. */
type EditorLine = DataTableRow & { values: { service: string; quantity: number; rate: string } };
const toEditorLines = (lines: readonly { service: unknown; quantity: unknown; rate?: unknown }[]): EditorLine[] =>
  lines.map((line, i) => ({ id: `l${i + 1}`, values: { service: String(line.service), quantity: Number(line.quantity), rate: String(line.rate ?? STUDIO_SERVICES.find((service) => service.id === line.service)?.rate ?? "0") } }));
const fromEditorLines = (rows: EditorLine[]) => rows.map((row) => ({ service: row.values.service, quantity: String(row.values.quantity), rate: row.values.rate }));

const lineColumns: DataTableColumn[] = [
  { key: "service", header: "Service", rowHeader: true, editor: "select", options: STUDIO_SERVICES.map((service) => ({ value: service.id, label: service.name })) },
  { key: "quantity", header: "Qty", type: "number", editable: true, width: "6rem" },
  { key: "rate", header: "Rate", type: "currency", format: { currency: STUDIO_CURRENCY, locale: STUDIO_LOCALE }, editable: true, width: "8rem" },
  { key: "amount", header: "Amount", type: "currency", format: { currency: STUDIO_CURRENCY, locale: STUDIO_LOCALE }, width: "8rem", compute: (values) => Number(values.quantity ?? 0) * Number(values.rate ?? 0) },
];

/**
 * A new invoice or estimate for a client, or a draft invoice's lines, built
 * from line items beside the document they make (decision 5: a lines table
 * beside a read-only document). Save is the action itself (create-invoice,
 * create-estimate or edit-draft), planned by the one dry run every surface
 * uses, so the form refuses what Rift AI and an agent would; it lands with the
 * toast and Undo. Kept plain on purpose: the owner will redesign the screens,
 * and the behaviour is what carries over.
 */
export function StudioDocumentEditor({ kind, client: clientId, invoice: invoiceId }: { kind: "invoice" | "estimate"; client?: string; invoice?: string }) {
  const { today, ledger, access, propose, run } = useStudioRecords();
  const { openPage } = useStudio();
  const router = useRouter();
  const density = useTemplateDensity();
  const toast = useStudioChangeToast(openPage);
  const draft = invoiceId ? ledger.invoices.find((invoice) => invoice.id === invoiceId) : undefined;
  const action: StudioActionId = draft ? "edit-draft" : kind === "estimate" ? "create-estimate" : "create-invoice";
  const row = STUDIO_ACTIONS[action];
  const [client, setClient] = React.useState(draft?.client ?? (ledger.clients.some((row) => row.id === clientId) ? clientId! : ""));
  const clientRecord = ledger.clients.find((row) => row.id === client);
  const [fields, setFields] = React.useState<ParamValues>(() => (clientRecord ? row.defaults(actionValues(clientRecord, today), today) : { issuedOn: today }));
  const [lines, setLines] = React.useState<EditorLine[]>(() => toEditorLines(draft ? linesParam(draft.lines) : [{ service: "design", quantity: 1 }]));
  const nextLine = React.useRef(lines.length + 1);

  if (invoiceId && !draft) return <MissingRecord noun="invoice" list="invoices" />;
  if (!allows(access, row.needs)) return <NoAccess page={draft ? "editing invoices" : `new ${kind}s`} />;
  const list = kind === "estimate" ? "estimates" : "invoices";
  const noun = kind === "estimate" ? "estimate" : "invoice";

  /* The project and the date, as the action's own params, the project narrowed to the client's own. */
  const ownProjects = ledger.projects.filter((project) => project.client === client);
  const fieldSpec: ParamSpec | null =
    draft || !row.params
      ? null
      : {
          project: { ...(row.params.project as Extract<ParamSpec[string], { kind: "choice" }>), options: ownProjects.map((project) => ({ value: project.id, label: project.name })) },
          issuedOn: row.params.issuedOn,
        };
  const params = draft ? { lines: fromEditorLines(lines) } : { ...fields, lines: fromEditorLines(lines) };
  const target = draft ? draft.id : client;
  const proposal = target ? propose(action, [target], params) : null;
  const problems = proposal && !proposal.ok ? proposal.problems : [];
  const ready = Boolean(proposal?.ok && proposal.ids.length && lines.length);
  const preview = linesFrom({ lines: params.lines }, draft?.project ?? fields.project);
  const project = ledger.projects.find((row) => row.id === (draft?.project ?? fields.project));

  const pickClient = (id: string) => {
    setClient(id);
    const record = ledger.clients.find((row) => row.id === id);
    if (record) setFields(row.defaults(actionValues(record, today), today));
  };
  const save = () => {
    const made = run(action, [target], params, "bar");
    if ("problems" in made) return;
    toast.show({
      key: made.change,
      description: `${made.readout.title}.`,
      ids: made.ids,
      onUndo: () => {
        const undone = made.undo("bar");
        if (!undone.ok) toast.refused(undone.problem);
      },
    });
    router.push(recordPath(list, made.ids[0]));
  };

  return (
    <>
      <StudioPageHeader
        title={draft ? `Edit lines on ${draft.id}` : `New ${noun}`}
        description={clientRecord ? clientRecord.name : `Pick a client to ${noun}.`}
        actions={
          <>
            <Button size={density} variant="secondary" tone="neutral" label="Cancel" href={draft ? recordPath("invoices", draft.id) : pageOf(list).path} linkComponent={Link} />
            <Button size={density} variant="primary" label={draft ? "Save lines" : `Save draft ${noun}`} disabled={!ready} onClick={save} />
          </>
        }
      />
      {problems.length > 0 && lines.length > 0 && (
        <Banner variant="warning" title="Not ready to save">
          {problems.join(" ")}
        </Banner>
      )}
      <Grid columns={2} minColumnWidth="20rem" className={studioStyles.invoiceGrid}>
        <Panel bordered>
          <Stack gap="400">
            {!draft && (
              <Dropdown
                /* density: the template's, from useTemplateDensity */
                size={density}
                label="Client"
                name="client"
                options={ledger.clients.map((row) => ({ value: row.id, label: row.name }))}
                value={client || undefined}
                onValueChange={pickClient}
              />
            )}
            {fieldSpec && clientRecord && <ParamForm spec={fieldSpec} values={fields} onValuesChange={setFields} problems={problems} currency={STUDIO_CURRENCY} locale={STUDIO_LOCALE} size={density} />}
            <DataTable
              columns={lineColumns}
              rows={lines}
              caption="Line items"
              size={density}
              onCellEdit={({ row: edited, key, value }) =>
                setLines((current) =>
                  current.map((line) => {
                    if (line.id !== edited.id) return line;
                    const values = { ...line.values, [key]: key === "rate" ? String(value ?? "0") : key === "quantity" ? Number(value) : String(value) };
                    /* A new service brings its own rate. */
                    if (key === "service") values.rate = STUDIO_SERVICES.find((service) => service.id === value)?.rate ?? values.rate;
                    return { ...line, values } as EditorLine;
                  }),
                )
              }
              onRowAdd={
                lines.length < MAX_STUDIO_LINES
                  ? () => {
                      const id = `l${nextLine.current++}`;
                      setLines((current) => [...current, { id, values: { service: "design", quantity: 1, rate: STUDIO_SERVICES[0].rate } }]);
                      return id;
                    }
                  : undefined
              }
              addRowLabel="Add line"
              rowActions={(line) => [{ id: "remove", label: "Remove line", icon: "delete", inline: true, destructive: true, onSelect: () => setLines((current) => current.filter((row) => row.id !== line.id)) }]}
            />
          </Stack>
        </Panel>
        <Panel bordered>
          {clientRecord ? (
            <DocumentSheet
              kind={kind}
              id={draft?.id ?? "draft"}
              badge={<Badge variant="neutral" label="Draft" />}
              dates={
                kind === "estimate"
                  ? [
                      { term: "Issued", details: dateText(String(fields.issuedOn ?? today)) },
                      { term: "Valid until", details: dateText(addDays(String(fields.issuedOn ?? today), 30)) },
                    ]
                  : [
                      { term: "Issued", details: dateText(draft?.issued ?? String(fields.issuedOn ?? today)) },
                      { term: "Due", details: dateText(draft?.due ?? addDays(String(fields.issuedOn ?? today), clientRecord.terms)) },
                    ]
              }
              client={clientRecord}
              project={project}
              lines={preview}
            />
          ) : (
            <EmptyState size={density} title="No client yet" description={`Pick the client this ${noun} is for, and the document shows here as you build it.`} />
          )}
        </Panel>
      </Grid>
    </>
  );
}

/* ------------------------------------------------------------ a client, a project */

/** Previous and next in a list, as the record pages share them. */
function PreviousNext({ page, ids, at, noun }: { page: (typeof RECORD_PAGES)[number]; ids: string[]; at: number; noun: string }) {
  const density = useTemplateDensity();
  const previous = ids[at - 1];
  const next = ids[at + 1];
  return (
    <>
      <Button size={density} variant="secondary" tone="neutral" iconOnly iconLeft="chevron_left" label={`Previous ${noun}`} href={previous ? recordPath(page, previous) : undefined} disabled={!previous} linkComponent={Link} />
      <Button size={density} variant="secondary" tone="neutral" iconOnly iconLeft="chevron_right" label={`Next ${noun}`} href={next ? recordPath(page, next) : undefined} disabled={!next} linkComponent={Link} />
    </>
  );
}

/** A short list of invoices in a panel, each linking to its page. */
function InvoiceList({ title, invoices, size, today }: { title: string; invoices: StudioInvoice[]; size: "default" | "compact"; today: string }) {
  const rows: TableRow[] = invoices.map((invoice) => {
    const status = invoiceStatus(invoice, today);
    return {
      id: invoice.id,
      cells: {
        invoice: <Link href={invoicePath(invoice.id)}>{invoice.id}</Link>,
        issued: dateText(invoice.issued),
        status: <Badge variant={statusTone(status)} label={statusLabel(status)} />,
        total: money(invoice.total),
        balance: money(invoice.balance),
      },
    };
  });
  return (
    <section className={studioStyles.tableSection}>
      <Heading level={2} tier="title-body">
        {title}
      </Heading>
      <Table
        size={size}
        frameless
        caption={title}
        captionHidden
        columns={[
          { key: "invoice", header: "Invoice", rowHeader: true },
          { key: "issued", header: "Issued" },
          { key: "status", header: "Status" },
          { key: "total", header: "Total", align: "end" },
          { key: "balance", header: "Balance", align: "end" },
        ]}
        rows={rows}
      />
    </section>
  );
}

export function StudioClient({ id }: { id: string }) {
  const ledger = useStudioLedger();
  const { access } = useStudioRecords();
  const density = useTemplateDensity();
  const at = ledger.clients.findIndex((client) => client.id === id);
  const client = ledger.clients[at];
  const invoices = ledger.invoices.filter((invoice) => invoice.client === id && invoice.state !== "draft").reverse();
  const projects = ledger.projects.filter((project) => project.client === id);
  const owed = sumDecimal(invoices.filter((invoice) => isOpen(invoice.state)).map((invoice) => invoice.balance));
  const late = sumDecimal(invoices.filter((invoice) => invoiceStatus(invoice, ledger.today) === "overdue").map((invoice) => invoice.balance));
  const billed = sumDecimal(invoices.filter((invoice) => invoice.state !== "void").map((invoice) => invoice.total));
  return (
    <>
      <StudioPageHeader title={<span className={studioStyles.named}><ClientMark name={client.name} size="lg" />{client.name}</span>} description={`${client.contact}, ${client.city}`} actions={
          <>
            <RecordActions record={client} entity="clients" />
            <PreviousNext page="clients" ids={ledger.clients.map((row) => row.id)} at={at} noun="client" />
          </>
        }
      />
      <StudioBand
        part={null}
        label={`${client.name} in figures`}
        figures={[
          { icon: "receipt_long", feature: "invoices", label: "Billed", value: money(billed), caption: "Last 18 months" },
          { icon: "account_balance_wallet", feature: "invoices", label: "Outstanding", value: money(owed), caption: "On open invoices" },
          { icon: "schedule", feature: "invoices", label: "Overdue", value: money(late), caption: "Past its due date" },
          { icon: "folder_open", feature: "projects", label: "Projects", value: count(projects.length), caption: `${count(projects.filter((project) => project.status === "active").length)} active` },
        ]}
      />
      <Grid columns={2} minColumnWidth="20rem" className={studioStyles.invoiceGrid}>
        {canRead(access, "invoices") ? <InvoiceList title="Invoices" invoices={invoices} size={density} today={ledger.today} /> : null}
        <Panel bordered>
          <Heading level={2} tier="title-body">
            Details
          </Heading>
          <DescriptionList
            size={density}
            items={[
              { term: "Contact", details: client.contact },
              { term: "Email", details: client.email },
              { term: "City", details: client.city },
              { term: "Terms", details: `Net ${client.terms}` },
              { term: "Projects", details: <>{projects.map((project, i) => <React.Fragment key={project.id}>{i > 0 && ", "}<Link href={recordPath("projects", project.id)}>{project.name}</Link></React.Fragment>)}</> },
            ]}
          />
        </Panel>
      </Grid>
    </>
  );
}

export function StudioProject({ id }: { id: string }) {
  const ledger = useStudioLedger();
  const { access } = useStudioRecords();
  const density = useTemplateDensity();
  const at = ledger.projects.findIndex((project) => project.id === id);
  const project = ledger.projects[at];
  const client = ledger.clients.find((row) => row.id === project.client)!;
  const invoices = ledger.invoices.filter((invoice) => invoice.project === id && invoice.state !== "draft").reverse();
  const time = ledger.time.filter((entry) => entry.project === id);
  const minutes = (entries: typeof time) => entries.reduce((total, entry) => total + entry.minutes, 0);
  const perPerson = STUDIO_PEOPLE.map((person) => {
    const theirs = time.filter((entry) => entry.person === person);
    return { id: person, cells: { person, logged: hours(minutes(theirs)), unbilled: hours(minutes(theirs.filter((entry) => !entry.billed))) } };
  }).filter((row) => row.cells.logged !== hours(0));
  return (
    <>
      <StudioPageHeader
        title={project.name}
        description={<Link href={recordPath("clients", client.id)}>{client.name}</Link>}
        actions={
          <>
            <RecordActions record={project} entity="projects" />
            <PreviousNext page="projects" ids={ledger.projects.map((row) => row.id)} at={at} noun="project" />
          </>
        }
      />
      <StudioBand
        part={null}
        label={`${project.name} in figures`}
        figures={[
          { icon: "flag", label: "Status", value: project.status === "active" ? "Active" : "Complete", caption: client.name },
          { icon: "timer", feature: "time", label: "Logged", value: hours(minutes(time)), caption: "Last 12 weeks" },
          { icon: "hourglass_top", feature: "time", label: "Unbilled", value: hours(minutes(time.filter((entry) => !entry.billed))), caption: "Time not yet invoiced" },
          { icon: "account_balance_wallet", feature: "invoices", label: "Outstanding", value: money(sumDecimal(invoices.filter((invoice) => isOpen(invoice.state)).map((invoice) => invoice.balance))), caption: "On open invoices" },
        ]}
      />
      <Grid columns={2} minColumnWidth="20rem" className={studioStyles.invoiceGrid}>
        {canRead(access, "invoices") ? <InvoiceList title="Invoices" invoices={invoices} size={density} today={ledger.today} /> : null}
        {canRead(access, "time") ? (
        <section className={studioStyles.tableSection}>
          <Heading level={2} tier="title-body">
            Time, last 12 weeks
          </Heading>
          <Table
            size={density}
            frameless
            caption="Time by person"
            captionHidden
            columns={[
              { key: "person", header: "Person", rowHeader: true },
              { key: "logged", header: "Logged", align: "end" },
              { key: "unbilled", header: "Unbilled", align: "end" },
            ]}
            rows={perPerson}
          />
        </section>
        ) : null}
      </Grid>
    </>
  );
}

/* ------------------------------------------------------------ an expense */

export function StudioExpense({ id }: { id: string }) {
  const ledger = useStudioLedger();
  const density = useTemplateDensity();
  const at = ledger.expenses.findIndex((expense) => expense.id === id);
  const expense = ledger.expenses[at];
  const project = expense.project ? ledger.projects.find((row) => row.id === expense.project) : undefined;
  return (
    <>
      <StudioPageHeader
        title={`${expense.vendor}, ${money(expense.amount)}`}
        description={`${expense.id}, ${dateText(expense.date)}`}
        actions={
          <>
            <RecordActions record={expense} entity="expenses" />
            <PreviousNext page="expenses" ids={ledger.expenses.map((row) => row.id)} at={at} noun="expense" />
          </>
        }
      />
      {!expense.receipt && (
        <Banner variant="warning" title="No receipt on file.">
          Find the receipt for this expense and file it, so it can be claimed.
        </Banner>
      )}
      <Grid columns={2} minColumnWidth="20rem" className={studioStyles.invoiceGrid}>
        <Panel bordered>
          <Heading level={2} tier="title-body">
            Receipt
          </Heading>
          {expense.receipt ? (
            /* The sample set's receipt stands in for every expense's: the demo keeps no file of its own (plans/studio-demo.md). */
            <>
              <Text tier="paragraph-sm" tone="neutral">
                An example receipt: the demo keeps no files, so every expense shows the same one.
              </Text>
              <DocumentViewer src={RECEIPT} title={`Example receipt for ${expense.id}`} kind="image" fileName="example-receipt.jpg" height="tall" />
            </>
          ) : (
            <EmptyState icon="receipt" title="No receipt yet" description="This expense has no receipt on file." size={density} />
          )}
        </Panel>
        <Panel bordered>
          <Heading level={2} tier="title-body">
            Details
          </Heading>
          <DescriptionList
            size={density}
            items={[
              { term: "What", details: expense.vendor },
              { term: "Category", details: expense.category },
              { term: "Date", details: dateText(expense.date) },
              { term: "Amount", details: money(expense.amount) },
              { term: "Project", details: project ? <Link href={recordPath("projects", project.id)}>{project.name}</Link> : "None" },
            ]}
          />
        </Panel>
      </Grid>
    </>
  );
}
