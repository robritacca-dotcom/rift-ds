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
import NextLink from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChatLauncher, useChatAgentState, useChatWidget } from "rift-ds/chat";
import { AppControlsProvider, useAppControl } from "rift-ds/behaviors/AppControls";
import { SegmentedControl } from "rift-ds/components/SegmentedControl/SegmentedControl";
import { ScheduleToolbar } from "rift-ds/components/ScheduleToolbar/ScheduleToolbar";
import { OpenRecordContext, StudioLink as Link } from "./StudioLink";
import { stepInto, trailCrumbs, trailTo } from "rift-ds/behaviors/useTrail";
import { TimeEntryDetails } from "./TimeEntryEditor";
import { LinkProvider } from "rift-ds/behaviors/LinkProvider";
import { Drawer } from "rift-ds/components/Drawer/Drawer";
import { TimesheetTimeline, type TimesheetEdits } from "./TimesheetTimeline";
import { ProjectBoard } from "./ProjectBoard";
import { Alert } from "rift-ds/components/Alert/Alert";
import { Badge } from "rift-ds/components/Badge/Badge";
import homeStyles from "./StudioHome.module.css";
import { AlertDialog } from "rift-ds/components/AlertDialog/AlertDialog";
import { Button } from "rift-ds/components/Button/Button";
import { DataTable, useDataTable, type DataTableColumn, type DataTableRow } from "rift-ds/components/DataTable/DataTable";
import { DescriptionList } from "rift-ds/components/DescriptionList/DescriptionList";
import { DocumentViewer } from "rift-ds/components/DocumentViewer/DocumentViewer";
import { DropdownMenu } from "rift-ds/components/DropdownMenu/DropdownMenu";
import { EmptyState } from "rift-ds/components/EmptyState/EmptyState";
import { RECEIPT } from "@/lib/attachment-demo";
import { Grid } from "rift-ds/components/Grid/Grid";
import { Heading } from "rift-ds/components/Heading/Heading";
import { IconButton } from "rift-ds/components/IconButton/IconButton";
import { PageHeader } from "rift-ds/components/PageHeader/PageHeader";
import { Panel } from "rift-ds/components/Panel/Panel";
import { Table, type TableRow } from "rift-ds/components/Table/Table";
import { useToast } from "rift-ds/components/Toast/Toast";
import { TableToolbar, type TableToolbarSelection } from "rift-ds/components/TableToolbar/TableToolbar";
import { Stack } from "rift-ds/components/Stack/Stack";
import { Text } from "rift-ds/components/Text/Text";
import { Timeline, type TimelineItem } from "rift-ds/components/Timeline/Timeline";
import type { BreadcrumbItem } from "rift-ds/components/Breadcrumb/Breadcrumb";
import { documentTotals, formatMoney, sumDecimal } from "rift-ds/format";
import TemplateShell from "@/components/templates/TemplateShell/TemplateShell";
import TemplateToolbar from "@/components/templates/TemplateShell/TemplateToolbar";
import { useTemplateDensity, useTemplateLayout, useTemplateTableSize } from "@/components/templates/TemplateShell/useTemplateLayout";
import { useChatFocus } from "@/components/templates/MerchantSales/chatFocus";
import { usePageFocus } from "@/components/templates/MerchantSales/SalesBoard";
import { MerchantChatProvider, useMerchantChatWidgetProps, useToastsClearOfPanel, type OpenPage, type TableBridge } from "@/components/templates/MerchantSales/MerchantChat";
import { OrderEditsProvider } from "@/components/templates/MerchantSales/orderEdits";
import { StudioRecordsProvider, useStudioRecords } from "./records";
import { STUDIO_RENDERERS, StudioActionDialog, recordOptions, useProjectMove, useStudioAskReadout, useStudioChangeToast, useStudioRun } from "./StudioActions";
import { DemoAppProvider, usePermissionsTrail } from "../permissions";
import { railSections } from "../rail";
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
import { studioPageOf } from "@/lib/demos/studio/kinds";
import { STUDIO_CURRENCY,
  STUDIO_LOCALE,
  minutesOfDay,
  type StudioTimeEntry,
  STUDIO_TAX_RATE,
  daysBetween,
  daysOverdue,
  invoiceStatus,
  overdueTotal,
  STUDIO_PEOPLE,
  PROJECT_STAGES,
  estimateStatus,
  isActiveProject,
  stageOf,
  studioLedger,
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
import { ESTIMATE_STATUS_OPTIONS, INVOICE_STATUS_OPTIONS, payPeriods, projectRows, timeIn, timesheetRows, type StudioTable, type StudioTableId } from "@/lib/demos/studio/tables";
import { studioTableFor } from "@/lib/demos/studio/access";
import { allows, canRead, type AppAccess } from "@/lib/demos/engine/permissions";
import { askTable } from "@/lib/order-ledger-command";
import { ClientMark } from "./ClientMark";
import { EstimatesRow, ExpensesRow, HomeBoard, InvoicesRow, PaymentsRow, ProjectsRow, TimesheetRow } from "./StudioVisuals";
import { clientTile } from "@/lib/demos/studio/logos";
import { clientTotals, activeClients, overdueInvoices } from "@/lib/demos/studio/figures";
import { Widget } from "rift-ds/components/Widget/Widget";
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
  /** The record open in the panel beside the page: the chat says it is looking at it, and "this invoice" means it. */
  beside: RecordRef | null;
  /**
   * Opens a record in the panel, or closes it with null. `open`, the default, starts the trail afresh, as a link on the page does.
   * `into` is a link pressed inside the panel: it adds the record to the trail, or steps back to it when the trail already holds it.
   */
  setBeside: (record: RecordRef | null, how?: "open" | "into") => void;
  /** The way to the record in the panel: every record opened from inside it, in order, ending on the one in view. */
  besideTrail: readonly RecordRef[];
  /**
   * The way the reader clicked to the record page on screen, when they came through the panel: the page they set out from, then every record on the way,
   * ending on this one. Null on any other page, and after a press on the rail, which starts again.
   */
  way: Way | null;
  /** Called as the panel's record goes on to its full page: the way so far, with the panel's trail added, goes with it. */
  carryWay: () => void;
};
type Way = { /** The page the reader set out from, by its id. */ root: string; steps: readonly RecordRef[] };
type RecordRef = { page: (typeof RECORD_PAGES)[number]; id: string; /** Opened to be edited: a time entry's details start as controls. */ edit?: boolean };
const StudioContext = React.createContext<StudioValue | null>(null);
export const useStudio = () => {
  const value = React.useContext(StudioContext);
  if (!value) throw new Error("Fernwork Studio's pages need StudioDemoProviders, in app/demo/studio/layout.tsx.");
  return value;
};

const NO_TRAIL: readonly RecordRef[] = [];
/** Two steps of a trail are the same record: opened to be edited or not. */
const sameRecord = (a: Pick<RecordRef, "page" | "id">, b: Pick<RecordRef, "page" | "id">) => a.page === b.page && a.id === b.id;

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
  const pageTitle = React.useCallback(() => placeOf(pathname, studioLedger(today)).trail.at(-1)!.label, [pathname, today]);
  const [pendingRun, setPendingRun] = React.useState<StudioValue["pendingRun"]>(null);
  /* The panel belongs to the page it was opened on, so moving page closes it. */
  const [opened, setOpened] = React.useState<{ trail: readonly RecordRef[]; path: string } | null>(null);
  const besideTrail = useMemo(() => (opened?.path === pathname ? opened.trail : NO_TRAIL), [opened, pathname]);
  const beside = besideTrail.at(-1) ?? null;
  const setBeside = React.useCallback<StudioValue["setBeside"]>(
    (record, how = "open") =>
      setOpened((was) => {
        if (!record) return null;
        const trail = was?.path === pathname ? was.trail : NO_TRAIL;
        return { trail: how === "open" ? [record] : stepInto(trail, record, sameRecord), path: pathname };
      }),
    [pathname],
  );
  /* The way to a record's page lasts while the reader stays on record pages it holds; any other page (a press on the rail) ends it. */
  const [journey, setJourney] = React.useState<(Way & { /** The page it was carried from, where it waits for the record's page to arrive. */ from: string }) | null>(null);
  const here = pathRecord(pathname);
  const onRecord = here?.view === "record" ? here : null;
  if (journey && !onRecord && pathname !== journey.from) setJourney(null);
  const way = useMemo(() => {
    if (!journey || !onRecord) return null;
    const steps = trailTo(journey.steps, onRecord, sameRecord);
    return steps && { root: journey.root, steps };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- onRecord is read from the pathname
  }, [journey, pathname]);
  const carryWay = React.useCallback(() => {
    const base: Way = way ?? (onRecord ? { root: onRecord.page, steps: [{ page: onRecord.page, id: onRecord.id }] } : { root: placeOf(pathname, studioLedger(today)).active, steps: [] });
    setJourney({ root: base.root, steps: [...base.steps, ...besideTrail], from: pathname });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- onRecord is read from the pathname
  }, [way, pathname, today, besideTrail]);
  const openRecord = React.useCallback(
    (href: string) => {
      const place = pathRecord(href);
      if (place?.view !== "record" || href === pathname) return false;
      setBeside({ page: place.page, id: place.id });
      return true;
    },
    [pathname, setBeside],
  );
  const openPage = React.useCallback<OpenPage>(
    (path, run, table) => {
      /* A record opens beside the page, from a toast's Show and a chat card's button as from a link. */
      if (!run && openRecord(path)) return;
      if (run && table) setPendingRun({ table, run });
      if (path !== pathname) router.push(path);
    },
    [pathname, router, openRecord],
  );
  /* The studio's store, once someone connects an agent (lib/demos/client.tsx): its log of changes to invoices, which the records provider follows, with what the page reports and what an agent asks it to show. */
  const demo = useDemoStore("studio");
  const code = demo.code;
  const storeCode = React.useCallback(() => code, [code]);
  const value = useMemo(() => ({ tables, pendingRun, setPendingRun, demo, openPage, beside, setBeside, besideTrail, way, carryWay }), [pendingRun, demo, openPage, beside, setBeside, besideTrail, way, carryWay]);
  return (
    <TodayContext.Provider value={today}>
      <StudioContext.Provider value={value}>
        <OpenRecordContext.Provider value={openRecord}>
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
        </OpenRecordContext.Provider>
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
  const { tables, beside } = useStudio();
  const pathname = usePathname();
  const context = React.useCallback(() => {
    /* On a record's own page the chat is told the list page it belongs to (a page title it knows) and the record itself. */
    const place = recordOf(pathname);
    return { records: getEvents(), settings, passes: takePasses(), confirmation: takeConfirmation(), undo: takeUndo(), record: place?.record ?? (beside ? { kind: RECORD_KINDS[beside.page], id: beside.id } : null), ticked: tickedIn(tables), ...(place ? { page: pageOf(place.page).title } : {}) };
  }, [getEvents, takeConfirmation, takeUndo, takePasses, settings, pathname, tables, beside]);
  return (
    <MerchantChatProvider {...props} assistant="Rift AI" demo="studio" context={context} renderers={STUDIO_RENDERERS}>
      {children}
    </MerchantChatProvider>
  );
}

/** The record whose own page a path is, by kind ("invoice", "client"), for the chat's "this invoice"; null on a list or Home. */
const RECORD_KINDS = { invoices: "invoice", estimates: "estimate", clients: "client", projects: "project", expenses: "expense", timesheet: "time entry" } as const;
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
const RECORD_PAGES = ["invoices", "estimates", "clients", "projects", "expenses", "timesheet"] as const;

/** A record page's rows in the ledger: the Timesheet's are its time entries. */
const rowsOfPage = (ledger: StudioLedger, page: (typeof RECORD_PAGES)[number]): readonly { id: string }[] => (page === "timesheet" ? ledger.time : ledger[page]);

/** A record's name in the trail: an invoice by its id, a client or a project by its name. */
function recordLabel(page: string, id: string, ledger: StudioLedger): string {
  if (page === "clients") return ledger.clients.find((client) => client.id === id)?.name ?? id;
  if (page === "projects") return ledger.projects.find((project) => project.id === id)?.name ?? id;
  return id;
}

/**
 * The place on screen. A record's page reached through the panel keeps the way the reader clicked: the page they set out from, each record after it,
 * then this one, so the trail and the rail's current row say how they came. Reached any other way, it belongs to its list.
 */
function useStudioPlace(): { active: string; trail: BreadcrumbItem[]; /** The rail's current row, when the way set out from another page than the record's list. */ from?: string } {
  const pathname = usePathname();
  const ledger = useStudioLedger();
  const { way } = useStudio();
  return useMemo(() => {
    const place = placeOf(pathname, ledger);
    if (!way) return place;
    const root = pageOf(way.root);
    return {
      active: place.active,
      from: way.root,
      trail: [{ label: root.title, href: root.path }, ...trailCrumbs(way.steps, { label: (step) => recordLabel(step.page, step.id, ledger), href: (step) => recordPath(step.page, step.id) })],
    };
  }, [pathname, ledger, way]);
}

/** The page a path shows (a record's page belongs to its list) and the trail to it. */
function placeOf(pathname: string, ledger: StudioLedger): { active: string; trail: BreadcrumbItem[] } {
  const place = pathRecord(pathname);
  if (place) {
    const list = pageOf(place.page);
    const head = { label: list.title, href: list.path };
    if (place.view === "new") return { active: place.page, trail: [head, { label: place.page === "estimates" ? "New estimate" : "New invoice" }] };
    if (place.view === "edit") return { active: place.page, trail: [head, { label: recordLabel(place.page, place.id, ledger), href: recordPath(place.page, place.id) }, { label: "Edit lines" }] };
    return { active: place.page, trail: [head, { label: recordLabel(place.page, place.id, ledger) }] };
  }
  const page = allDemoPages(STUDIO).find((candidate) => candidate.path === pathname) ?? pageOf("home");
  return { active: page.id, trail: [{ label: page.title }] };
}

/** The rail: the studio's pages, from its registry row, so nothing there leads nowhere. */
const sectionsFor = (pages: DemoPage[]) =>
  railSections(pages, (page) => ({ key: page.id, label: page.title, icon: page.icon, href: page.path }));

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

/** The studio has no orders table for a highlight to tick rows in. */
const NO_ORDERS_TABLE: React.RefObject<TableBridge | null> = { current: null };

/** The assistant: the library's ChatLauncher, opened from the bar's AI button, docked in the shell's own mode, as the Rift demo's is. */
const NOT_ORDERS = { demo: "studio", orders: false };
function StudioChat({ surface, active, title }: { surface: "raised" | "inset" | "flush"; active: string; title: string }) {
  const page = registryPageOf(active);
  const pool = useMemo(() => page.chatStarters.map((label) => ({ id: label, label })), [page]);
  /* The studio's records are fictional; it has no orders. */
  const widget = { ...useMerchantChatWidgetProps(pool, title, { title: "Rift AI", logo: <BrandMark /> }, `studio-${page.id}`, NOT_ORDERS), title: "Agent", disclaimer: "Answers may be wrong. Fictional records only.", welcomeDescription: "What do you want to know about the studio?" };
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
  const place = useStudioPlace();
  const { active } = place;
  const { dismissAll } = useToast();
  const { access } = useStudioRecords();
  /* A page of a blocked feature is not in the rail, and its address says so and names nothing on it. */
  const shut = !canRead(access, pageOf(active).feature);
  const whole = usePermissionsTrail(active, place.trail);
  const trail = shut ? [{ label: pageOf(active).title }] : whole;
  const agentReadout = useStudioAskReadout();
  const ledger = useStudioLedger();
  const path = usePathname();
  const clients = useMemo(() => (canRead(access, "clients") && canRead(access, "projects") ? activeClients(ledger) : []), [access, ledger]);
  const sections = useMemo(
    () => [
      ...sectionsFor(STUDIO.pages.filter((page) => canRead(access, page.feature))),
      ...(clients.length ? [{ category: "Active clients", items: clients.map((client) => ({ key: client.id, label: client.name, ...clientTile(client.id), href: recordPath("clients", client.id) })) }] : []),
    ],
    [access, clients],
  );
  /* A client the rail lists is the current row on its own page, in place of Clients. */
  const current = clients.find((client) => path === recordPath("clients", client.id))?.id ?? place.from ?? active;
  const { open, setOpen, returnFocusRef } = useChatWidget();
  const agentState = useChatAgentState();
  const { demo, beside } = useStudio();
  const { events, reset: resetRecords } = useStudioRecords();
  /* Whatever the reader highlights, on the page or in a drawer beside it, is what the chat looks at, until they move page. */
  usePageFocus(NO_ORDERS_TABLE, { orderRows: false });
  const { setFocus } = useChatFocus();
  useEffect(() => setFocus(null), [path, beside, setFocus]);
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
        activeKey: current,
        logo: <StudioMark />,
        logoText: STUDIO.label,
        /* The way out of the demo is back into the system it is drawn with. */
        footerButton: { label: "Back to Rift", icon: "arrow_back", href: "/" },
      }}
      frame={{ title: STUDIO.label }}
      breadcrumb={trail}
      assistant={<StudioChat surface={layout === "flush" ? "flush" : layout === "inset" ? "inset" : "raised"} active={active} title={beside ? recordLabel(beside.page, beside.id, ledger) : trail.at(-1)!.label} />}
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
      {/* The rail and the trail go to a page; a record linked from the page opens beside it. */}
      <LinkProvider linkComponent={Link}>
        <div className={`${salesStyles.content} ${styles.content}`}>{shut ? <NoAccess page={pageOf(active).title} /> : children}</div>
        <RecordPanel />
      </LinkProvider>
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
          setFocus(null);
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
  const place = useStudioPlace();
  const trail = usePermissionsTrail(place.active, place.trail);
  return <PageHeader {...props} breadcrumb={trail} breadcrumbFromBar={useTrailInBar()} linkComponent={Link} />;
}

/* ------------------------------------------------------------ Home */

export function StudioHome() {
  const { access } = useStudioRecords();
  const ledger = useStudioLedger();
  const density = useTemplateDensity();
  return (
    <>
      <StudioPageHeader title="Home" />
      {["invoices", "payments", "time"].some((feature) => canRead(access, feature)) ? (
        <HomeBoard ledger={ledger} overdue={<OverdueList size={density} />} />
      ) : (
        <EmptyState icon="lock" title="Nothing here for you" description="Home shows the studio's money and its time, which your permissions do not include." size={density} />
      )}
    </>
  );
}

function OverdueList({ size }: { size: "default" | "compact" }) {
  useAppContext("overdue-list");
  const ledger = useStudioLedger();
  const clientName = new Map(ledger.clients.map((client) => [client.id, client.name]));
  const overdue = overdueInvoices(ledger);
  const rows: TableRow[] = overdue.map((invoice) => ({
    id: invoice.id,
    cells: {
      invoice: <Link href={invoicePath(invoice.id)}>{invoice.id}</Link>,
      client: (
        <span className={studioStyles.named}>
          <ClientMark name={clientName.get(invoice.client) ?? ""} />
          {clientName.get(invoice.client)}
        </span>
      ),
      days: daysOverdue(invoice, ledger.today).toLocaleString(STUDIO_LOCALE),
      balance: money(invoice.balance),
    },
  }));
  return (
    <Widget
      fill
      title="Overdue invoices"
      titleAs="h2"
      count={overdue.length}
      locale={STUDIO_LOCALE}
      description={`${money(overdueTotal(ledger))} past its due date`}
      action={overdue.length ? <StartAction action="chase-overdue" secondary /> : undefined}
    >
      <div className={homeStyles.overdueList}>
      <Table
        size={size}
        frameless
        stickyHeader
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
      </div>
    </Widget>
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
      spreadColumns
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

/** A list page: its header, the row of visuals its own data suits (StudioVisuals.tsx), then its table. */
function StudioListPage({ page, visuals, links, start, body }: { page: string; visuals: React.ReactNode; links?: Record<string, (row: DataTableRow) => string>; start?: React.ReactNode; /** Drawn in place of the page's table, for a page that offers another view of its rows. */ body?: React.ReactNode }) {
  const density = useTemplateDensity();
  /* A list of documents starts a new one: the editor, with no client picked yet. */
  const { access } = useStudioRecords();
  const fresh = (page === "invoices" && allows(access, STUDIO_ACTIONS["create-invoice"].needs)) || (page === "estimates" && allows(access, STUDIO_ACTIONS["create-estimate"].needs)) ? { label: page === "invoices" ? "New invoice" : "New estimate", href: `${pageOf(page).path}/new` } : null;
  return (
    <>
      <StudioPageHeader title={pageOf(page).title} description={pageOf(page).description} actions={<>{start}{fresh ? <Button size={density} variant="primary" iconLeft="add" label={fresh.label} href={fresh.href} linkComponent={Link} /> : null}</>} />
      {visuals}
      {body ?? <StudioTableView id={page as StudioTableId} links={links} />}
    </>
  );
}

const count = (n: number) => n.toLocaleString(STUDIO_LOCALE);
const hours = (minutes: number) => `${(Math.round((minutes / 60) * 10) / 10).toLocaleString(STUDIO_LOCALE)}\u00a0h`;
const isOpen = (state: string) => state === "sent" || state === "viewed" || state === "partly paid";
const clientLink = (ledger: StudioLedger) => {
  const byName = new Map(ledger.clients.map((client) => [client.name, client.id]));
  return (row: DataTableRow) => recordPath("clients", byName.get(String(row.values.client)) ?? "");
};

export function StudioInvoices() {
  const ledger = useStudioLedger();
  return (
    <StudioListPage
      page="invoices"
      start={<StartAction action="chase-overdue" secondary />}
      visuals={<InvoicesRow ledger={ledger} />}
      links={{ invoice: (row) => invoicePath(String(row.values.invoice)), client: clientLink(ledger) }}
    />
  );
}

export function StudioClients() {
  const ledger = useStudioLedger();
  const { access } = useStudioRecords();
  const totals = clientTotals(ledger);
  return (
    <StudioListPage
      page="clients"
      visuals={
        <StudioBand
          part="client-kpis"
          label="Clients in figures"
          figures={[
            { icon: "groups", label: "Clients", value: count(totals.clients), caption: canRead(access, "invoices") ? `${count(totals.owing)} owe money` : "On the books" },
            { icon: "receipt_long", feature: "invoices", label: "Billed", value: money(totals.billed), caption: "Last 18 months" },
            { icon: "account_balance_wallet", feature: "invoices", label: "Outstanding", value: money(totals.outstanding), caption: "On open invoices" },
            { icon: "schedule", feature: "invoices", label: "Overdue", value: money(totals.overdue), caption: totals.late === 1 ? "From 1 client" : `From ${count(totals.late)} clients` },
          ]}
        />
      }
      links={{ client: clientLink(ledger) }}
      start={<StartAction action="create-client" />}
    />
  );
}

export function StudioProjects() {
  const ledger = useStudioLedger();
  const byName = new Map(ledger.projects.map((project) => [`${project.client}:${project.name}`, project.id]));
  const clientId = new Map(ledger.clients.map((client) => [client.name, client.id]));
  const density = useTemplateDensity();
  const roomy = useRoomForOuterControl();
  const { openPage, beside, setBeside } = useStudio();
  const [view, setView] = React.useState<"board" | "table">("board");
  useAppControl({
    id: "projects.view",
    label: "Projects: view",
    does: "Shows the projects as a board, a card under each stage, or as a table with a row a project. The table's search and filters narrow both; sorting, grouping and columns show in the table.",
    values: ["board", "table"],
    value: view,
    set: (next) => setView(next === "table" ? "table" : "board"),
    valueLabel: (value) => (value === "board" ? "Board" : "Table"),
  });
  return (
    <StudioListPage
      page="projects"
      visuals={<ProjectsRow ledger={ledger} pathOf={(id) => recordPath("projects", id)} />}
      body={
        <StudioTableView
          id="projects"
          links={{
            project: (row) => recordPath("projects", byName.get(`${clientId.get(String(row.values.client))}:${row.values.project}`) ?? ""),
            client: clientLink(ledger),
          }}
          body={view === "board" ? <ProjectBoard opened={beside?.page === "projects" ? beside.id : null} onOpen={(id) => setBeside({ page: "projects", id })} openPage={openPage} /> : undefined}
          toolbarActions={
            <SegmentedControl
              aria-label="View"
              size={density}
              value={view}
              showLabels={roomy}
              onValueChange={(next) => setView(next === "table" ? "table" : "board")}
              segments={[
                { value: "board", label: "Board", icon: "view_kanban" },
                { value: "table", label: "Table", icon: "table_rows" },
              ]}
            />
          }
        />
      }
      start={<StartAction action="create-project" pickFrom={{ label: "Client", options: recordOptions(ledger, "clients") }} />}
    />
  );
}

export function StudioEstimates() {
  const ledger = useStudioLedger();
  return (
    <StudioListPage
      page="estimates"
      visuals={<EstimatesRow ledger={ledger} pathOf={(id) => recordPath("estimates", id)} />}
      links={{ estimate: (row) => recordPath("estimates", String(row.values.estimate)), client: clientLink(ledger) }}
    />
  );
}

export function StudioPayments() {
  const ledger = useStudioLedger();
  return (
    <StudioListPage
      page="payments"
      visuals={<PaymentsRow ledger={ledger} />}
      links={{ payment: (row) => invoicePath(String(row.values.invoice)), invoice: (row) => invoicePath(String(row.values.invoice)), client: clientLink(ledger) }}
    />
  );
}

export function StudioExpenses() {
  const ledger = useStudioLedger();
  return (
    <StudioListPage
      page="expenses"
      visuals={<ExpensesRow ledger={ledger} />}
      links={{ expense: (row) => recordPath("expenses", String(row.values.expense)) }}
      start={<StartAction action="add-expense" />}
    />
  );
}

export function StudioTimesheet() {
  const ledger = useStudioLedger();
  const { beside, setBeside } = useStudio();
  const density = useTemplateDensity();
  /* The pay periods, newest first: the two weeks holding today, then every two before them back to the first with time logged. Both views and the figures read the one picked. */
  const periods = useMemo(() => payPeriods(ledger), [ledger]);
  const [periodStart, setPeriodStart] = React.useState<string | null>(null);
  const days = periods.find((period) => period[0] === periodStart) ?? periods[0];
  const current = days === periods[0];
  const entries = useMemo(() => timeIn(ledger, days), [ledger, days]);
  const rowsOf = useCallback((current: StudioLedger) => timesheetRows(current, days), [days]);
  const perPerson = new Map<string, number>();
  for (const entry of entries) perPerson.set(entry.person, (perPerson.get(entry.person) ?? 0) + entry.minutes);
  const periodText = (period: readonly string[]) => periodFormat.formatRange(new Date(`${period[0]}T00:00:00Z`), new Date(`${period[period.length - 1]}T00:00:00Z`));
  const step = (direction: -1 | 1) => {
    /* Newest first, so going back is a later index; held at either end. */
    const at = periods.indexOf(days) - direction;
    setPeriodStart(periods[Math.min(Math.max(at, 0), periods.length - 1)][0]);
  };
  useAppControl({
    id: "timesheet.period",
    label: "Timesheet: pay period",
    does: "Picks the pay period (two weeks, Monday to Sunday) the Timesheet's timelines, table and figures show, by its first Monday.",
    values: periods.map((period) => period[0]),
    value: days[0],
    set: (next) => setPeriodStart(next),
    valueLabel: (value) => periodText(periods.find((period) => period[0] === value) ?? periods[0]),
  });
  /* The period as a timeline a day of who worked on what, or as a table of the same shifts; registered so Rift AI and an agent can switch it too. */
  const roomy = useRoomForOuterControl();
  /* A phone's row has no room for the year, which the chart's own title gives. */
  const rowText = (period: readonly string[]) => (roomy ? periodText(period) : periodText(period).replace(/,? \d{4}$/, ""));
  const [view, setView] = React.useState<"table" | "timeline">("timeline");
  /* Edit mode: the timeline's shifts take grips, and drawing on empty time logs a new one. */
  const [editing, setEditing] = React.useState(false);
  useAppControl({
    id: "timesheet.editing",
    label: "Timesheet: edit mode",
    does: "Turns the timeline's Edit mode on or off: on, a person drags shifts to move them, stretches them to change their length, and draws on empty time to log a new one. Each of those is Log time, Edit time or Delete time, which Rift AI and an agent make directly.",
    values: ["on", "off"],
    value: editing ? "on" : "off",
    set: (next) => setEditing(next === "on"),
    valueLabel: (value) => (value === "on" ? "On" : "Off"),
  });
  const { access } = useStudioRecords();
  const canChangeTime = allows(access, STUDIO_ACTIONS["edit-time"].needs);
  const { openPage } = useStudio();
  const change = useStudioRun(openPage);
  const refused = useStudioChangeToast(openPage).refused;
  const [logging, setLogging] = React.useState<ParamValues | null>(null);
  const edits: TimesheetEdits = {
    onEdit: (id, params) => {
      const entry = ledger.time.find((row) => row.id === id);
      if (!entry) return;
      if (entry.billed) return refused("Billed time is on an invoice, so it stays as it is.");
      change("edit-time", [id], { ...params, person: params.person ?? entry.person });
    },
    onLog: (params) => setLogging(params),
    onDelete: (id) => {
      if (change("delete-time", [id], {}) && beside?.id === id) setBeside(null);
    },
    onEditDetails: (id) => setBeside({ page: "timesheet", id, edit: true }),
  };
  useAppControl({
    id: "timesheet.view",
    label: "Timesheet: view",
    does: "Shows the pay period's shifts as one timeline a day, stacked, a row for each person who worked it, or as a table with a row a shift. The table's search and filters narrow both.",
    values: ["timeline", "table"],
    value: view,
    set: (next) => setView(next === "table" ? "table" : "timeline"),
    valueLabel: (value) => (value === "timeline" ? "Timeline" : "Table"),
  });
  return (
    <StudioListPage
      page="timesheet"
      /* The days lead, so the figures that sum them up close the page. */
      visuals={null}
      start={<StartAction action="log-time" pickFrom={{ label: "Project", options: recordOptions({ ...ledger, projects: ledger.projects.filter(isActiveProject) }, "projects") }} />}
      body={
        <>
          <ScheduleToolbar
            title={rowText(days)}
            titleAs="h2"
            size={density}
            todayLabel="This period"
            previousLabel="Previous period"
            nextLabel="Next period"
            onToday={() => setPeriodStart(null)}
            onStep={step}
            actions={
              <Dropdown
                size={density}
                className={studioStyles.periodPicker}
                aria-label="Pay period"
                value={days[0]}
                onValueChange={setPeriodStart}
                options={periods.map((period, i) => ({ value: period[0], label: i > 0 ? rowText(period) : roomy ? `This period (${periodText(period)})` : "This period" }))}
              />
            }
          />
          <StudioTableView
            id="timesheet"
            rowsOf={rowsOf}
            caption={current ? undefined : `Time for ${periodText(days)}`}
            links={{ project: (row) => recordPath("timesheet", row.id), client: clientLink(ledger) }}
            body={
              view === "timeline" ? (
                <TimesheetTimeline
                  ledger={ledger}
                  days={days}
                  entries={entries}
                  opened={beside?.page === "timesheet" ? beside.id : null}
                  onOpen={(id) => setBeside(id ? { page: "timesheet", id } : null)}
                  editing={editing && canChangeTime}
                  edits={canChangeTime ? edits : undefined}
                />
              ) : undefined
            }
            toolbarActions={
              <>
              {view === "timeline" && canChangeTime ? (
                <Button
                  size={density}
                  variant={editing ? "primary" : "secondary"}
                  tone={editing ? "default" : "neutral"}
                  iconLeft={editing ? "check" : "edit"}
                  label={editing ? "Done" : "Edit"}
                  aria-pressed={editing}
                  onClick={() => setEditing((was) => !was)}
                />
              ) : null}
              <SegmentedControl
                aria-label="View"
                size={density}
                value={view}
                /* Beside the bar's own controls a phone has room for the icons alone. */
                showLabels={roomy}
                onValueChange={(next) => setView(next === "table" ? "table" : "timeline")}
                segments={[
                  { value: "timeline", label: "Timeline", icon: "view_timeline" },
                  { value: "table", label: "Table", icon: "table_rows" },
                ]}
              />
              </>
            }
          />
          {logging ? (
            <StudioActionDialog
              action="log-time"
              ids={[]}
              initial={logging}
              pickFrom={{ label: "Project", options: recordOptions({ ...ledger, projects: ledger.projects.filter(isActiveProject) }, "projects") }}
              open
              onOpenChange={(open) => !open && setLogging(null)}
              openPage={openPage}
              size={density}
            />
          ) : null}
          <TimesheetRow ledger={ledger} days={days} period={periodText(days)} />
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
  narrow = false,
}: {
  /** Drawn in the panel, which already names it. */
  narrow?: boolean;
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
      cells: { description: line.description, quantity: `${line.quantity}${unitOf.get(line.service) === "hour" ? "\u00a0h" : ""}`, rate: money(line.rate), amount: money(totals.lineAmounts[i]) },
    })),
    { id: "subtotal", variant: "total" as const, cells: { description: "Subtotal", amount: money(totals.subtotal) } },
    { id: "tax", variant: "total" as const, cells: { description: `Tax ${STUDIO_TAX_RATE}%`, amount: money(totals.tax) } },
    { id: "total", variant: "total" as const, cells: { description: "Total", amount: money(totals.total) } },
    ...(paid
      ? [
          { id: "paid", variant: "total" as const, cells: { description: "Paid", amount: money(totals.paid) } },
          { id: "balance", variant: "total" as const, cells: { description: "Balance due", amount: money(paid.balance ?? totals.balance) } },
        ]
      : []),
  ];
  return (
    <article className={studioStyles.document} {...(narrow ? { "aria-label": `${noun} ${id}` } : { "aria-labelledby": `${id}-title` })}>
      {narrow ? null : (
      <div className={studioStyles.invoiceHead}>
        <Heading level={2} tier="heading-3" id={`${id}-title`}>
          {noun} {id}
        </Heading>
        {badge}
      </div>
      )}
      {(narrow ? (items: Parameters<typeof facts>[1]) => facts(density, items) : (items: Parameters<typeof facts>[1]) => <DescriptionList size={density} layout="grid" columns={3} items={items} />)([
          ...dates,
          { term: "Terms", details: `Net ${client.terms}` },
          { term: "From", details: <>{STUDIO.label}<br />12 Alder Lane, Toronto</> },
          { term: kind === "invoice" ? "Bill to" : "Prepared for", details: <>{client.name}<br />Attn: {client.contact}<br />{client.city}</> },
          { term: "Project", details: project?.name ?? "None yet" },
      ])}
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

function invoiceRecord({ ledger, density, narrow }: RecordHost, id: string): RecordParts | null {
  const invoice = ledger.invoices.find((row) => row.id === id);
  if (!invoice) return null;
  const client = ledger.clients.find((row) => row.id === invoice.client)!;
  const project = ledger.projects.find((row) => row.id === invoice.project)!;
  const payments = ledger.payments.filter((payment) => payment.invoice === invoice.id);
  const status = invoiceStatus(invoice, ledger.today);
  const banner = stateBanner(invoice, ledger.today, payments.at(-1)?.paidOn);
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

  return {
    title: `Invoice ${invoice.id}`,
    description: `${client.name}, ${project.name}`,
    record: invoice,
    banner: banner && { variant: banner.variant, title: banner.title, description: banner.text },
    sections: [
      {
        id: "document",
        boxed: true,
        body: (
          <DocumentSheet
            kind="invoice"
            narrow={narrow}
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
        ),
      },
      { id: "history", title: "History", aside: true, boxed: true, body: <Timeline size={density} items={history} /> },
    ],
  };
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
function RecordActions({ record, entity, shown, without }: { /** An action the record already offers as a control of its own (a project's stage). */ without?: StudioActionId; record: ActionRecord; entity: (typeof RECORD_PAGES)[number]; /** How many stand as buttons, the rest in a More menu. All of them, unless a page's title needs the room. */ shown?: number }) {
  const density = useTemplateDensity();
  const { openPage } = useStudio();
  const ledger = useStudioLedger();
  const [acting, setActing] = React.useState<StudioActionId | null>(null);
  /* The record's own kind of action, and only the ones that would change it as it stands. */
  const offered = offeredFor(entity, record, ledger, useStudioRecords().access).filter((action) => action !== without);
  /* The step that moves it on is the primary: sending a draft, recording what was paid, accepting an estimate. */
  const primary = (["send", "record-payment", "accept-estimate"] as const).find((action) => offered.includes(action));
  const more = offered.slice(shown ?? offered.length);
  const router = useRouter();
  return (
    <>
      {offered.slice(0, shown).map((action) => {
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
      {more.length > 0 ? (
        <DropdownMenu
          trigger={<IconButton icon="more_horiz" variant="secondary" tone="neutral" size={density} label="More actions" />}
          size={density}
          items={more.map((action) => {
            const editor = EDITOR_PATHS[action];
            return { label: STUDIO_ACTIONS[action].label, icon: STUDIO_ACTIONS[action].icon, destructive: Boolean(STUDIO_ACTIONS[action].destructive), onClick: () => (editor ? router.push(editor(record.id)) : setActing(action)) };
          })}
        />
      ) : null}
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

function estimateRecord({ ledger, density, narrow }: RecordHost, id: string): RecordParts | null {
  const estimate = ledger.estimates.find((row) => row.id === id);
  if (!estimate) return null;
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
  return {
    title: `Estimate ${estimate.id}`,
    description: `${client.name}, ${project.name}`,
    record: estimate,
    banner: { variant: banner.variant, title: banner.title, description: banner.text },
    sections: [
      {
        id: "document",
        boxed: true,
        body: (
          <DocumentSheet
            kind="estimate"
            narrow={narrow}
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
        ),
      },
      { id: "history", title: "History", aside: true, boxed: true, body: <Timeline size={density} items={history} /> },
    ],
  };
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
  const [fields, setFields] = React.useState<ParamValues>(() => (clientRecord ? row.defaults(actionValues(clientRecord, today), today, ledger) : { issuedOn: today }));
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
          project: row.params.project,
          issuedOn: row.params.issuedOn,
        };
  const params = draft ? { lines: fromEditorLines(lines) } : { ...fields, lines: fromEditorLines(lines) };
  const target = draft ? draft.id : client;
  const proposal = target ? propose(action, [target], params) : null;
  const problems = proposal && !proposal.ok ? proposal.problems : [];
  const ready = Boolean(proposal?.ok && proposal.ids.length && lines.length);
  const project = ledger.projects.find((row) => row.id === (draft?.project ?? fields.project));
  const preview = linesFrom({ lines: params.lines }, project);

  const pickClient = (id: string) => {
    setClient(id);
    const record = ledger.clients.find((row) => row.id === id);
    if (record) setFields(row.defaults(actionValues(record, today), today, ledger));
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
        <Alert size={density} variant="warning" title="Not ready to save" description={problems.join(" ")} />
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
            {fieldSpec && clientRecord && <ParamForm spec={fieldSpec} values={fields} onValuesChange={setFields} problems={problems} records={() => ownProjects.map((project) => ({ value: project.id, label: project.name }))} currency={STUDIO_CURRENCY} locale={STUDIO_LOCALE} size={density} />}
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

/* ------------------------------------------------------------ records */

/** What a record is drawn for: the panel, narrow, or its page. */
type RecordHost = { ledger: StudioLedger; access: AppAccess; density: "default" | "compact"; narrow: boolean };

/**
 * A record, described once: the panel and its page draw the same parts. In the
 * panel they follow one another in this order; on the page those marked `aside`
 * stand in a column beside the rest.
 */
type RecordParts = {
  title: string;
  description: string;
  /** What its actions act on; null for a kind no action changes (a time entry: Log time makes one on its project). */
  record: ActionRecord | null;
  banner?: { variant: "info" | "positive" | "warning" | "error" | "neutral"; title: string; description: string } | null;
  sections: { id: string; title?: string; aside?: boolean; /** On a card of its own on the page. */ boxed?: boolean; body: React.ReactNode }[];
  /** An action one of its sections already offers as a control. */
  without?: StudioActionId;
};

/** A value with a quieter line under it: what the page's table gives a column of its own, kept in the panel's narrower one. */
function Under({ children, line, end = false }: { children: React.ReactNode; line?: React.ReactNode; /** In a column that aligns to the end. */ end?: boolean }) {
  return (
    <span className={studioStyles.stacked} data-end={end || undefined}>
      {children}
      {line ? <span className={studioStyles.under}>{line}</span> : null}
    </span>
  );
}

/** A record's invoices: every figure at either width, five columns on the page and three in the panel. */
function invoicesSection({ ledger, access, density, narrow }: RecordHost, invoices: StudioInvoice[]): RecordParts["sections"] {
  if (!canRead(access, "invoices") || !invoices.length) return [];
  const rows: TableRow[] = invoices.map((invoice) => {
    const status = invoiceStatus(invoice, ledger.today);
    const link = <Link href={invoicePath(invoice.id)}>{invoice.id}</Link>;
    return {
      id: invoice.id,
      cells: {
        invoice: narrow ? <Under line={dateText(invoice.issued)}>{link}</Under> : link,
        issued: dateText(invoice.issued),
        status: <Badge variant={statusTone(status)} label={statusLabel(status)} />,
        total: narrow ? <Under end line={Number(invoice.balance) > 0 ? `${money(invoice.balance)} due` : undefined}>{money(invoice.total)}</Under> : money(invoice.total),
        balance: money(invoice.balance),
      },
    };
  });
  return [
    {
      id: "invoices",
      title: "Invoices",
      body: (
        <Table
          size={density}
          frameless
          caption="Invoices"
          captionHidden
          columns={[
            { key: "invoice", header: "Invoice", rowHeader: true },
            ...(narrow ? [] : [{ key: "issued", header: "Issued" }]),
            { key: "status", header: "Status" },
            { key: "total", header: "Total", align: "end" },
            ...(narrow ? [] : [{ key: "balance", header: "Balance", align: "end" as const }]),
          ]}
          rows={rows}
        />
      ),
    },
  ];
}

/** A record's facts as the chat's cards list theirs: a quiet label, its value beside it, left-aligned, no rules between. */
const facts = (density: "default" | "compact", items: { term: string; details: React.ReactNode }[]) => <DescriptionList size={density} layout="inline" termWidth="narrow" items={items} />;

/** A client's projects, with the time and money of each the reader may see. */
function projectsSection({ ledger, access, density, narrow }: RecordHost, client: string): RecordParts["sections"] {
  if (!canRead(access, "projects")) return [];
  const ids = new Set(ledger.projects.filter((project) => project.client === client).map((project) => project.id));
  if (!ids.size) return [];
  const time = canRead(access, "time");
  const invoices = canRead(access, "invoices");
  const rows: TableRow[] = projectRows(ledger)
    .filter((row) => ids.has(row.id))
    .map(({ id, values }) => {
      const link = <Link href={recordPath("projects", id)}>{String(values.project)}</Link>;
      const worked = hours(Number(values.hours) * 60);
      const billed = money(String(values.billed));
      const outstanding = money(String(values.outstanding));
      return {
        id,
        cells: {
          project: narrow && time ? <Under line={`${worked} logged`}>{link}</Under> : link,
          status: <Badge variant={stageOf(values.status).status} label={stageOf(values.status).label} />,
          hours: worked,
          billed: narrow ? <Under end line={Number(values.outstanding) > 0 ? `${outstanding} due` : undefined}>{billed}</Under> : billed,
          outstanding,
        },
      };
    });
  return [
    {
      id: "projects",
      title: "Projects",
      body: (
        <Table
          size={density}
          frameless
          caption="Projects"
          captionHidden
          columns={[
            { key: "project", header: "Project", rowHeader: true },
            { key: "status", header: "Status" },
            ...(time && !narrow ? [{ key: "hours", header: "Last 12 weeks", align: "end" as const }] : []),
            ...(invoices ? [{ key: "billed", header: "Billed", align: "end" as const }] : []),
            ...(invoices && !narrow ? [{ key: "outstanding", header: "Outstanding", align: "end" as const }] : []),
          ]}
          rows={rows}
        />
      ),
    },
  ];
}

function clientRecord(host: RecordHost, id: string): RecordParts | null {
  const { ledger, access, density } = host;
  const client = ledger.clients.find((row) => row.id === id);
  if (!client) return null;
  const invoices = ledger.invoices.filter((invoice) => invoice.client === id && invoice.state !== "draft").reverse();
  const owed = sumDecimal(invoices.filter((invoice) => isOpen(invoice.state)).map((invoice) => invoice.balance));
  const late = sumDecimal(invoices.filter((invoice) => invoiceStatus(invoice, ledger.today) === "overdue").map((invoice) => invoice.balance));
  const billed = sumDecimal(invoices.filter((invoice) => invoice.state !== "void").map((invoice) => invoice.total));
  return {
    title: client.name,
    description: client.id,
    record: client,
    sections: [
      {
        id: "details",
        title: "Details",
        aside: true,
        boxed: true,
        body: facts(density, [
          { term: "Contact", details: client.contact },
          { term: "Email", details: client.email },
          { term: "City", details: client.city },
          { term: "Terms", details: `Net ${client.terms}` },
          ...(canRead(access, "invoices")
            ? [
                { term: "Billed", details: money(billed) },
                { term: "Outstanding", details: money(owed) },
                { term: "Overdue", details: money(late) },
              ]
            : []),
        ]),
      },
      ...projectsSection(host, id),
      ...invoicesSection(host, invoices),
    ],
  };
}

/** A project's stage, as a control: picking one is the move-project action. */
function StageControl({ project, size }: { project: StudioProject; size: "default" | "compact" }) {
  const { access } = useStudioRecords();
  const { openPage } = useStudio();
  const move = useProjectMove(openPage);
  return (
    <Dropdown
      size={size}
      label={STUDIO_ACTIONS["move-project"].params?.status.label ?? ""}
      options={PROJECT_STAGES.map(({ value, label }) => ({ value, label }))}
      value={project.status}
      disabled={!allows(access, STUDIO_ACTIONS["move-project"].needs)}
      onValueChange={(status) => status !== project.status && move(project.id, status)}
    />
  );
}

function projectRecord(host: RecordHost, id: string): RecordParts | null {
  const { ledger, access, density, narrow } = host;
  const project = ledger.projects.find((row) => row.id === id);
  if (!project) return null;
  const client = ledger.clients.find((row) => row.id === project.client)!;
  const invoices = ledger.invoices.filter((invoice) => invoice.project === id && invoice.state !== "draft").reverse();
  const time = ledger.time.filter((entry) => entry.project === id);
  const minutes = (entries: typeof time) => entries.reduce((total, entry) => total + entry.minutes, 0);
  const latest = (entries: typeof time) => entries.reduce((last, entry) => (entry.date > last ? entry.date : last), "");
  const people = STUDIO_PEOPLE.map((person) => ({ person, entries: time.filter((entry) => entry.person === person) })).filter((row) => row.entries.length);
  return {
    title: project.name,
    description: project.id,
    record: project,
    without: "move-project",
    sections: [
      {
        id: "details",
        title: "Details",
        aside: true,
        boxed: true,
        body: (
          <Stack gap="400">
            <StageControl project={project} size={density} />
            {facts(density, [
              { term: "Client", details: <Link href={recordPath("clients", client.id)}>{client.name}</Link> },
              ...(canRead(access, "time")
                ? [
                    { term: "Logged", details: hours(minutes(time)) },
                    { term: "Unbilled", details: hours(minutes(time.filter((entry) => !entry.billed))) },
                    { term: "Last worked", details: time.length ? dateText(latest(time)) : "Not yet" },
                  ]
                : []),
              ...(canRead(access, "invoices")
                ? [
                    { term: "Billed", details: money(sumDecimal(invoices.filter((invoice) => invoice.state !== "void").map((invoice) => invoice.total))) },
                    { term: "Outstanding", details: money(sumDecimal(invoices.filter((invoice) => isOpen(invoice.state)).map((invoice) => invoice.balance))) },
                  ]
                : []),
            ])}
          </Stack>
        ),
      },
      ...(canRead(access, "time") && people.length
        ? [
            {
              id: "time",
              title: "Time, last 12 weeks",
              body: (
                <Table
                  size={density}
                  frameless
                  caption="Time by person"
                  captionHidden
                  columns={[
                    { key: "person", header: "Person", rowHeader: true },
                    ...(narrow ? [] : [{ key: "last", header: "Last logged" }]),
                    { key: "logged", header: "Logged", align: "end" },
                    { key: "billed", header: "Billed", align: "end" },
                    { key: "unbilled", header: "Unbilled", align: "end" },
                  ]}
                  rows={people.map(({ person, entries }) => ({
                    id: person,
                    cells: {
                      person: narrow ? <Under line={`Last on ${dateText(latest(entries))}`}>{person}</Under> : person,
                      last: dateText(latest(entries)),
                      logged: hours(minutes(entries)),
                      billed: hours(minutes(entries.filter((entry) => entry.billed))),
                      unbilled: hours(minutes(entries.filter((entry) => !entry.billed))),
                    },
                  }))}
                />
              ),
            },
          ]
        : []),
      ...invoicesSection(host, invoices),
    ],
  };
}

function expenseRecord({ ledger, density, narrow }: RecordHost, id: string): RecordParts | null {
  const expense = ledger.expenses.find((row) => row.id === id);
  if (!expense) return null;
  const project = expense.project ? ledger.projects.find((row) => row.id === expense.project) : undefined;
  return {
    title: narrow ? expense.vendor : `${expense.vendor}, ${money(expense.amount)}`,
    description: expense.id,
    record: expense,
    banner: expense.receipt ? null : { variant: "warning", title: "No receipt on file.", description: "Find the receipt for this expense and file it, so it can be claimed." },
    sections: [
      {
        id: "details",
        title: "Details",
        aside: true,
        boxed: true,
        body: facts(density, [
          { term: "Amount", details: money(expense.amount) },
          { term: "Category", details: expense.category },
          { term: "Date", details: dateText(expense.date) },
          { term: "Project", details: project ? <Link href={recordPath("projects", project.id)}>{project.name}</Link> : "None" },
        ]),
      },
      {
        id: "receipt",
        title: "Receipt",
        boxed: true,
        body: expense.receipt ? (
          /* The sample set's receipt stands in for every expense's: the demo keeps no file of its own (plans/studio-demo.md). */
          <Stack gap="300">
            <Text tier="paragraph-sm" tone="neutral">
              An example receipt: the demo keeps no files, so every expense shows the same one.
            </Text>
            <DocumentViewer src={RECEIPT} title={`Example receipt for ${expense.id}`} kind="image" fileName="example-receipt.jpg" height="tall" />
          </Stack>
        ) : (
          <EmptyState icon="receipt" title="No receipt yet" description="This expense has no receipt on file." size={density} />
        ),
      },
    ],
  };
}

/** A time entry's details, editable in place (TimeEntryDetails): it closes its panel when deleted. */
function TimeEntryFacts({ entry, facts: shown, size }: { entry: StudioTimeEntry; facts: React.ReactNode; size: "default" | "compact" }) {
  const { openPage, beside, setBeside } = useStudio();
  const edit = beside?.id === entry.id && beside.edit === true;
  return <TimeEntryDetails key={`${entry.id}:${edit}`} entry={entry} facts={shown} size={size} openPage={openPage} startEditing={edit} onDeleted={() => beside?.id === entry.id && setBeside(null)} />;
}

/** A shift's start and end as a reader says them: "9:00 AM – 12:30 PM". */
const shiftFormat = new Intl.DateTimeFormat(STUDIO_LOCALE, { hour: "numeric", minute: "2-digit", timeZone: "UTC" });
const shiftOf = (entry: StudioTimeEntry) => {
  const at = (minutes: number) => shiftFormat.format(new Date(Date.UTC(2000, 0, 1, 0, minutes)));
  return `${at(minutesOfDay(entry.start))} – ${at(minutesOfDay(entry.start) + entry.minutes)}`;
};

/** A time entry: who worked, on what, when and for how long, with the rest of that person's day. */
function timeRecord({ ledger, density, narrow }: RecordHost, id: string): RecordParts | null {
  const entry = ledger.time.find((row) => row.id === id);
  if (!entry) return null;
  const project = ledger.projects.find((row) => row.id === entry.project);
  const client = ledger.clients.find((row) => row.id === entry.client);
  const work = (service: string) => STUDIO_SERVICES.find((row) => row.id === service)?.name ?? service;
  const projectName = project?.name ?? entry.project;
  const day = ledger.time.filter((row) => row.person === entry.person && row.date === entry.date);
  return {
    title: narrow ? projectName : `${entry.person}, ${projectName}`,
    description: `${narrow ? `${entry.person}, ` : ""}${dateText(entry.date)}, ${entry.id}`,
    record: null,
    banner: entry.billed ? null : { variant: "info", title: "Not billed yet.", description: `It goes on the next invoice for ${client?.name ?? "this client"}.` },
    sections: [
      {
        id: "details",
        title: "Details",
        aside: true,
        boxed: true,
        body: (
          <TimeEntryFacts
            entry={entry}
            size={density}
            facts={facts(density, [
          { term: "Shift", details: shiftOf(entry) },
          { term: "Time", details: hours(entry.minutes) },
          { term: "Person", details: entry.person },
          { term: "Date", details: dateText(entry.date) },
          { term: "Work", details: work(entry.service) },
          { term: "Project", details: project ? <Link href={recordPath("projects", project.id)}>{project.name}</Link> : entry.project },
          { term: "Client", details: client ? <Link href={recordPath("clients", client.id)}>{client.name}</Link> : entry.client },
          { term: "Status", details: <Badge variant={entry.billed ? "positive" : "warning"} label={entry.billed ? "Billed" : "Not billed"} /> },
            ])}
          />
        ),
      },
      {
        id: "day",
        title: `${entry.person.split(" ")[0]}'s day`,
        body: (
          <Table
            size={density}
            frameless
            caption={`${entry.person}'s time on ${dateText(entry.date)}`}
            captionHidden
            columns={[
              { key: "project", header: "Project", rowHeader: true },
              ...(narrow ? [] : [{ key: "work", header: "Work" }]),
              { key: "time", header: "Time", align: "end" as const },
            ]}
            rows={day.map((row) => {
              const name = ledger.projects.find((p) => p.id === row.project)?.name ?? row.project;
              const link = row.id === entry.id ? <strong>{name}</strong> : <Link href={recordPath("timesheet", row.id)}>{name}</Link>;
              return { id: row.id, selected: row.id === entry.id, cells: { project: narrow ? <Under line={work(row.service)}>{link}</Under> : link, work: work(row.service), time: hours(row.minutes) } };
            })}
          />
        ),
      },
    ],
  };
}

/** Every kind of record, by its page: adding one here gives it both its panel and its page. */
const RECORDS: Record<(typeof RECORD_PAGES)[number], (host: RecordHost, id: string) => RecordParts | null> = {
  invoices: invoiceRecord,
  estimates: estimateRecord,
  clients: clientRecord,
  projects: projectRecord,
  expenses: expenseRecord,
  timesheet: timeRecord,
};

/** Previous and next in a record's list, on the record's own page: each goes to that record's page. The panel has none; its trail is the way back. */
function PreviousNext({ page, id }: RecordRef) {
  const density = useTemplateDensity();
  const ids = rowsOfPage(useStudioLedger(), page).map((row) => row.id);
  const at = ids.indexOf(id);
  return [
    { to: ids[at - 1], word: "Previous", icon: "chevron_left" },
    { to: ids[at + 1], word: "Next", icon: "chevron_right" },
  ].map(({ to, word, icon }) => (
    <IconButton
      key={word}
      size={density}
      variant="secondary"
      tone="neutral"
      icon={icon}
      label={`${word} ${RECORD_KINDS[page]}`}
      href={to ? recordPath(page, to) : undefined}
      disabled={!to}
      linkComponent={NextLink}
    />
  ));
}

/** A record's own page: its parts in two columns, what it is made of beside its facts. */
export function StudioRecordPage({ page, id }: RecordRef) {
  const ledger = useStudioLedger();
  const { access } = useStudioRecords();
  const density = useTemplateDensity();
  const parts = RECORDS[page]({ ledger, access, density, narrow: false }, id);
  if (!parts) return <MissingRecord noun={RECORD_KINDS[page]} list={page} />;
  const draw = (sections: RecordParts["sections"]) =>
    sections.map(({ id: key, title, boxed, body }) => {
      const content = (
        <>
          {title ? (
            <Heading level={2} tier="title-body">
              {title}
            </Heading>
          ) : null}
          {body}
        </>
      );
      return boxed ? (
        <Panel key={key} bordered>
          {content}
        </Panel>
      ) : (
        <section key={key} className={studioStyles.tableSection}>
          {content}
        </section>
      );
    });
  const main = parts.sections.filter((section) => !section.aside);
  return (
    <>
      <StudioPageHeader
        title={parts.title}
        description={parts.description}
        actions={
          <>
            {parts.record ? <RecordActions key={id} record={parts.record} entity={page} shown={3} without={parts.without} /> : null}
            <PreviousNext page={page} id={id} />
          </>
        }
      />
      {parts.banner ? <Alert size={density} {...parts.banner} /> : null}
      <Grid columns={2} minColumnWidth="20rem" className={studioStyles.invoiceGrid}>
        <div className={studioStyles.recordColumn}>
          {main.length ? draw(main) : <EmptyState icon="inbox" title="Nothing here yet" description={`No time or invoices on this ${RECORD_KINDS[page]} so far.`} size={density} />}
        </div>
        <div className={studioStyles.recordColumn}>{draw(parts.sections.filter((section) => section.aside))}</div>
      </Grid>
    </>
  );
}

/**
 * The record a link opened, in the shell's panel beside the page: the same
 * parts and the same actions as its page, one under another, with a button
 * that goes on to that page. It stays on the record it showed while it closes.
 */
function RecordPanel() {
  const { beside, setBeside, besideTrail, carryWay } = useStudio();
  const ledger = useStudioLedger();
  const { access } = useStudioRecords();
  const density = useTemplateDensity();
  const pathname = usePathname();
  /* A link pressed inside the panel adds to its trail, where one on the page starts it afresh. */
  const openWithin = React.useCallback(
    (href: string) => {
      const place = pathRecord(href);
      if (place?.view !== "record" || href === pathname) return false;
      setBeside({ page: place.page, id: place.id }, "into");
      return true;
    },
    [pathname, setBeside],
  );
  const trail = useMemo(
    () => trailCrumbs(besideTrail, { label: (step) => recordLabel(step.page, step.id, ledger), href: (step) => recordPath(step.page, step.id) }),
    [besideTrail, ledger],
  );
  const [shown, setShown] = React.useState(beside);
  if (beside && beside !== shown) setShown(beside);
  const record = beside ?? shown;
  const parts = record && canRead(access, pageOf(record.page).feature) ? RECORDS[record.page]({ ledger, access, density, narrow: true }, record.id) : null;
  const offers = parts?.record && record ? offeredFor(record.page, parts.record, ledger, access).some((action) => action !== parts.without) : false;
  const key = record ? `${record.page}/${record.id}` : "none";
  /* Registered, so Rift AI and an agent open any record the reader can, as a link does. */
  useAppControl({
    id: "record.panel",
    label: "Record panel",
    does: "Opens one record beside the page the reader is on, with its details and actions: an invoice, an estimate, a client, a project, an expense or a time entry, by its id (INV-0138, EST-0031, CL-01, PR-04, EXP-0042, T-00042). Use it when asked to open or show one record. none closes it.",
    values: { kind: "text", maxLength: 12 },
    value: beside?.id ?? "none",
    set: (next) => {
      const id = next.trim().toUpperCase();
      const page = studioPageOf(id);
      if (id === "NONE") return setBeside(null);
      if (!page) return `${next} is not the id of an invoice, an estimate, a client, a project, an expense or a time entry.`;
      if (!canRead(access, pageOf(page).feature)) return "the person's permissions do not include that record.";
      if (!rowsOfPage(ledger, page).some((row) => row.id === id)) return `there is no ${RECORD_KINDS[page]} ${id}.`;
      setBeside({ page, id });
    },
    valueLabel: (id) => (id === "none" ? "Closed" : id),
  });
  return (
    <OpenRecordContext.Provider value={openWithin}>
    <Drawer
      open={Boolean(beside && parts)}
      onOpenChange={(open) => !open && setBeside(null)}
      layout="docked"
      breadcrumb={trail}
      breadcrumbLabel="Records opened in this panel"
      linkComponent={Link}
      title={parts?.title ?? ""}
      description={parts?.description}
      closeLabel="Close panel"
      actions={
        record ? (
          <>
            <IconButton /* density: compact by design, beside the panel's compact close */ size="compact" variant="tertiary" tone="neutral" icon="open_in_full" label={`Open ${RECORD_KINDS[record.page]} page`} href={recordPath(record.page, record.id)} linkComponent={NextLink} onClick={(event: React.MouseEvent) => (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ? undefined : carryWay())} />
          </>
        ) : undefined
      }
      footer={parts?.record && record && offers ? <RecordActions key={key} record={parts.record} entity={record.page} shown={2} without={parts.without} /> : undefined}
    >
      {parts ? (
        <div key={key} className={studioStyles.recordColumn}>
          {parts.banner ? <Alert size={density} {...parts.banner} /> : null}
          {parts.sections.map(({ id: section, title, body }, i) => (
            <section key={section} className={studioStyles.tableSection}>
              {/* The panel's own title names the section it opens on. */}
              {title && i > 0 ? (
                <Heading level={3} tier="title-body">
                  {title}
                </Heading>
              ) : null}
              {body}
            </section>
          ))}
        </div>
      ) : null}
    </Drawer>
    </OpenRecordContext.Provider>
  );
}
