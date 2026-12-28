"use client";

/**
 * The Rift demo: a small business's sales dashboard that the page, its own chat
 * and an agent over MCP can all change. It is composed, not copied: the Sales
 * page's body is SalesBoard, its chat MerchantChatProvider over
 * /api/merchant-chat, its edits OrderEditsProvider (all in orders/), and the shell is the site's one app
 * shell, TemplateShell (the library's AppLayout, the Appearance pages driving its
 * props), with TemplateToolbar (AppToolbar) and the library's ChatLauncher.
 *
 * What the demo adds is the store (lib/demos): once someone connects an agent
 * (the toolbar's Connect panel, or a link with ?store=), the edits are held on the
 * server, every change from anywhere lands on this page, an agent's with a toast
 * and its Undo, and a view an agent asks for is applied to the table.
 *
 * The providers sit in the demo's layout (RiftDemoProviders), so the store, the
 * edits and the chat carry across its pages; the shell is RiftDemoFrame, also in the layout.
 *
 * Lean on purpose: the nav holds only pages that exist, and every control does
 * something.
 */

import React, { useCallback, useEffect, useEffectEvent, useMemo, useRef } from "react";
import Link from "next/link";
import { ChatLauncher, useChatAgentState, useChatWidget } from "rift-ds/chat";
import "rift-ds/chat/chat.css";
import { LinkProvider } from "rift-ds/behaviors/LinkProvider";
import { trailCrumbs } from "rift-ds/behaviors/useTrail";
import type { BreadcrumbItem } from "rift-ds/components/Breadcrumb/Breadcrumb";
import type { AppToolbarSecondaryAction } from "rift-ds/components/AppToolbar/AppToolbar";
import { Button } from "rift-ds/components/Button/Button";
import { useToast } from "rift-ds/components/Toast/Toast";
import { Stack } from "rift-ds/components/Stack/Stack";
import { AlertDialog } from "rift-ds/components/AlertDialog/AlertDialog";
import { PageHeader, type PageHeaderProps } from "rift-ds/components/PageHeader/PageHeader";
import { useOrderChangeToast } from "@/components/demos/orders/orderToast";
import { MerchantChatProvider, useMerchantChatWidgetProps, useToastsClearOfPanel, type OpenPage, type TableBridge } from "@/components/demos/orders/MerchantChat";
import TemplateShell from "@/components/templates/TemplateShell/TemplateShell";
import { useAppearanceMenus } from "@/components/templates/TemplateShell/appearance-menus";
import { useAppearanceReset } from "@/components/templates/TemplateShell/appearance-reset";
import TemplateToolbar from "@/components/templates/TemplateShell/TemplateToolbar";
import { useTemplateDensity, useTemplateLayout } from "@/components/templates/TemplateShell/useTemplateLayout";
import { useTrailInBar } from "@/components/templates/TemplateShell/context";
import BrandMark from "@/components/BrandMark/BrandMark";
import { OrderEditsProvider, useOrderEdits } from "@/components/demos/orders/orderEdits";
import { SalesBoard, SalesFigures, resetOrdersTable } from "@/components/demos/orders/SalesBoard";
import { useChatFocus } from "@/components/demos/orders/chatFocus";
import { Heading } from "rift-ds/components/Heading/Heading";
import { allDemoPages, indexTitle } from "@/data/demos";
import { useImportedThemePaint } from "@/lib/theme/imported-theme";
import { OrdersFigures } from "./PageFigures";
import type { ReaderFocus } from "rift-ds/chat";
import { riftFocus } from "./riftFocus";
import { useRoomForOuterControl } from "./useRoomForOuterControl";
import { PAGE_SUMMARIES } from "./sections";
import { REEL_RESET_EVENT, inReel } from "@/lib/demos/reel";
import { resetViewOf, tablePart, type DemoTableId, type DrawnTableId } from "@/lib/demos/tables";
import { RIFT_RECORD_KINDS, riftRecordAt, riftRecordId, riftRecordName, riftRecordPath, type RiftRecordPage } from "@/lib/demos/rift-records";
import { OpenRecordContext, RecordLink } from "./RecordLink";
import { useRecordPanel, type RecordPanelState } from "./recordPanel";
import { RiftRecordPanel } from "./RiftRecords";
import styles from "./RiftDemo.module.css";
import salesStyles from "@/components/demos/orders/orders.module.css";
import { demoById, type DemoPage } from "@/data/demos";
import { type useDemoStore, type AgentAsk } from "@/lib/demos/client";
import { useShopAgents } from "@/lib/demos/shop/agents";
import { createShopStore, type ShopStore } from "@/lib/demos/shop/client";
import { RIFT_ACTIONS, countOf, planOrderSequence, readoutFor, sequenceSteps, type OrderSequenceStep, type RiftActionId } from "@/lib/order-actions";
import { settingsFrom } from "@/lib/demos/app";
import type { RecordEvent } from "@/lib/demos/engine/records";
import { useDemoPermissions } from "./permissionGate";
import { DemoAppProvider, useHeldRecords, usePermissionsTrail } from "./permissions";
import { railSections } from "./rail";
import { EVERY_STOREFRONT, STOREFRONTS_LABEL, STOREFRONT_CONTROL, filtersForStorefront, storefrontNamed } from "@/lib/demos/storefronts";
import { STOREFRONTS } from "@/data/order-ledger";
import { DIRECT_SALES_ID, NAME_COLUMN, kindOfId, listedRecords, nameNow, slugOf, type FlatEdits } from "@/lib/demos/rift-catalogue";
import { StorefrontMark } from "./StorefrontMark";
import { SECTION_DATES, STATS_PERIODS, salesDates, type DashboardSection } from "@/lib/demos/rollups";
import { useStatsDates } from "./StatsDates";
import { CUSTOM, DRAFT, UNSAVED_NAME, readReport, reportAt, reportName as reportNameOf, reportPath, writeReport } from "@/lib/demos/report-settings";
import { CALENDAR_PATH, planAt, planPath } from "@/lib/demos/rift-plans";
import { CALENDAR_START, useCalendarControls, type CalendarState } from "./useCalendar";
import { sameReport, useReport, useSavedReports, type ReportView, type ReportViews } from "./useReports";
import { RIFT_CARDS } from "./ReportCard";
import type { AppSidebarSection } from "rift-ds/components/AppSidebar/AppSidebar";
import { InPageLinks } from "../../../../src/cli/templates/blocks/components/blocks/inPage";
import { nextView } from "@/lib/demos/engine/table-change";
import { useAgentPageReport, useAgentViewRequests, useConnectAction as useSharedConnectAction } from "./agent";
import { PageArrival, arrivalBlock, arrivalHead, arrivalPage } from "./arrival";
import { DemoSearch } from "./DemoSearch";
import { HomeAssistant } from "./HomeAssistant";
import { useDemoSwitcher } from "./demoSwitcher";
import { useRecordMentions } from "./recordMentions";
import { mentionsFrom } from "@/lib/demos/record-search";
import { ActivityPanel, useUnreadActivity } from "./ActivityPanel";
import { ActivityLinesContext, RiftActivityProvider, useRiftActivity } from "./riftActivity";
import type { ActivityLine } from "@/lib/demos/activity-context";
import { AppControlsProvider, useAppControl } from "rift-ds/behaviors/AppControls";
import { flashRows } from "@/components/demos/orders/chatFocus";
import { usePathname, useRouter } from "next/navigation";
import type { CommandPaletteCommand } from "rift-ds/components/CommandPalette/CommandPalette";

const DEMO = demoById("rift")!;
export const pageOf = (id: string) => allDemoPages(DEMO).find((page) => page.id === id)!;
/** The page that draws a table, by the table's id (lib/demos/tables.ts, or "orders"): the first page whose parts include it. */
const tablePageOf = (table: string) => allDemoPages(DEMO).find((page) => page.shows?.includes(tablePart(table))) ?? pageOf("orders");
/** The section a page sits in, for the rail and the trail. */
const sectionOf = (id: string) => DEMO.pages.find((page) => page.id === id || page.children?.some((child) => child.id === id));

/** A record's crumb: its name, linking to its own page. */
const crumbIn = (edits: FlatEdits) => ({
  label: (step: RiftRecord) => riftRecordName(step.page, step.id, edits) ?? step.id,
  href: (step: RiftRecord) => riftRecordPath(step.page, step.id),
});

/** The page a path shows (the Dashboard for any other; a record's own page belongs to its list), its section, and the trail to it: one reading for the bar and the page's header. */
function placeOf(pathname: string, edits: FlatEdits = {}) {
  const crumb = crumbIn(edits);
  const report = reportAt(pathname);
  if (report) {
    /* A report that comes with the demo is a page of its own; one saved or being built is Reports, under its own name (useRiftPlace). */
    const section = pageOf("reports");
    const page = section.children!.find((child) => child.id === report) ?? section;
    const trail: BreadcrumbItem[] = [{ label: section.title, href: section.path, icon: section.icon }, { label: page === section ? UNSAVED_NAME : page.title }];
    return { active: page.id, page, section, inSection: true, report, trail };
  }
  const record = riftRecordAt(pathname);
  const active = record?.page ?? allDemoPages(DEMO).find((candidate) => candidate.path === pathname)?.id ?? "home";
  const page = pageOf(active);
  const section = sectionOf(active);
  const inSection = Boolean(section?.children?.length);
  /* The trail starts, under its icon from the rail, at the section the page sits in (the Dashboard is a place of its own, not a parent), then the page as the side panel names it: a group's index is its row there ("Overview", "All accounts"), since the two are the same page, and a record's own page is its name. */
  const trail: BreadcrumbItem[] = inSection
    ? [
        { label: section!.title, href: section!.path, icon: section!.icon },
        { label: record ? crumb.label(record) : active === section!.id ? indexTitle(section!) : page.title },
      ]
    : record
      ? [{ label: page.title, href: page.path, icon: page.icon }, { label: crumb.label(record) }]
      : [{ label: page.title, icon: page.icon }];
  return { active, page, section, inSection, report: null, trail };
}

/** The place on screen. A record's page reached through the panel keeps the way the reader clicked: the page they set out from, each record after it, then this one, and the rail marks where they set out. */
export function useRiftPlace() {
  const pathname = usePathname();
  const { way, reportViews } = useDemo();
  const { edits } = useOrderEdits();
  const { name: reportName } = useReport(placeOf(pathname).report ?? DRAFT, reportViews);
  return useMemo(() => {
    const place = placeOf(pathname, edits);
    if (!way) return place.report ? { ...place, trail: [place.trail[0], { label: reportName }] } : place;
    const root = pageOf(way.root);
    const section = sectionOf(way.root);
    return { ...place, active: way.root, section, inSection: Boolean(section?.children?.length), trail: [{ label: root.title, href: root.path, icon: root.icon }, ...trailCrumbs(way.steps, crumbIn(edits))] };
  }, [pathname, way, reportName, edits]);
}

/**
 * A demo page's header (a working page is its title alone; How it works is where the demo
 * is explained): PageHeader with the page's trail, shown in the page only while
 * the app bar has given it up (its `leadingOverflow="page"`: too tight to show it whole,
 * and always on a phone), so the trail is always whole in exactly one place.
 */
export function DemoPageHeader(props: Omit<PageHeaderProps, "breadcrumb" | "breadcrumbFromBar" | "linkComponent">) {
  const place = useRiftPlace();
  const trail = usePermissionsTrail(place.active, place.trail);
  return <PageHeader {...props} breadcrumb={trail} breadcrumbFromBar={useTrailInBar()} linkComponent={Link} />;
}

/**
 * The rail: the demo's pages, from the registry, so nothing there leads nowhere. A
 * group's row is a link to its index page that also opens its pages in the side
 * panel, in one press.
 */
const sectionsFor = (pages: DemoPage[]) =>
  railSections(pages, (page) => ({
    key: page.id,
    label: page.title,
    icon: page.icon,
    href: page.path,
    ...(page.children?.length
      ? { children: [{ key: `${page.id}-index`, label: indexTitle(page), /* The group's own page wears the group's icon. */ icon: page.icon, href: page.path }, ...page.children.map((child) => ({ key: child.id, label: child.title, href: child.path, icon: child.icon, ...(child.railGroup ? { group: child.railGroup } : {}) }))] }
      : {}),
  }));

/** The rail with what a person makes in Reports, after the list of them all: the one being built, by its name (`draft`), while it is not saved, then the ones saved. */
const withReports = (sections: AppSidebarSection[], saved: ReturnType<typeof useSavedReports>, draft: string | null): AppSidebarSection[] =>
  sections.map((section) => ({
    ...section,
    items: section.items.map((item) =>
      item.key === "reports" && item.children
        ? { ...item, children: [item.children[0], ...(draft === null ? [] : [{ key: DRAFT, label: draft, group: "Not saved", icon: "edit_note", href: reportPath(DRAFT) }]), ...saved.map(({ id, name }) => ({ key: id, label: name, group: "Saved", icon: "bookmark", href: reportPath(id) })), ...item.children.slice(1)] }
        : item,
    ),
  }));

/** The rail with Reset demo last under Settings, a press rather than a page (owner, 2026-12-24): it starts the whole demo over, confirmed first (ResetDemoDialog). */
const withReset = (sections: AppSidebarSection[], reset: () => void): AppSidebarSection[] =>
  sections.map((section) => (section.placement === "end" ? { ...section, items: [...(section.items ?? []), { key: "reset", /* reach: control demo.reset */ label: "Reset demo", icon: "restart_alt", onClick: reset }] } : section));

/** The rail with the count of what waits for the reader on Activity, while anything does. */
const withNeeds = (sections: AppSidebarSection[], waiting: number): AppSidebarSection[] =>
  waiting ? sections.map((section) => ({ ...section, items: section.items?.map((item) => (item.key === "activity" ? { ...item, badge: waiting } : item)) })) : sections;

/** The rail's account row: the person using the demo, and the pages that are theirs. */
const ACCOUNT = {
  name: DEMO.roles[0].account!,
  email: DEMO.roles[0].label,
  actions: ["appearance", "permissions"].map(pageOf).map(({ id, title, icon, path }) => ({ id, label: title, icon, href: path })),
};

/** A storefront's row in the rail, by its key. */
const storefrontKey = (name: string) => `storefront-${name}`;

/** The rail with the storefronts the business has now under its working pages. A row narrows Orders to what was bought there; one just added has sold nothing yet, so it opens its own record. Orders itself goes back to every one. */
const withStorefronts = ([pages, ...rest]: AppSidebarSection[], names: readonly string[], pick: (storefront: string | null) => void): AppSidebarSection[] => [
  { ...pages, items: pages.items?.map((item) => (item.key === "orders" ? { ...item, onClick: () => pick(null) } : item)) },
  ...(names.length ? [{ category: STOREFRONTS_LABEL, items: names.map((name) => ({ key: storefrontKey(name), label: name, icon: <StorefrontMark name={name} />, ...(storefrontNamed(name) ? { onClick: () => pick(name) } : { href: riftRecordPath("storefronts", slugOf(name)) }) })) }] : []),
  ...rest,
];

/**
 * The one storefront the Orders table on screen is narrowed to, read from its own
 * Storefront filter (lib/demos/storefronts.ts), and the way to change it: the
 * table's filter in place, or the Orders page first from anywhere else.
 */
function useStorefront() {
  const { bridge, openPage } = useDemo();
  const { pageView } = useChatFocus();
  const onOrders = usePathname() === pageOf("orders").path;
  const pick = useCallback(
    (storefront: string | null) => {
      const narrow = (table: TableBridge) =>
        table.applyView(nextView(table.view, { search: "", filters: filtersForStorefront(table.view.filters ?? [], storefront), sorts: null, visibleColumns: null, pinnedColumns: null, grouping: null, density: null }));
      if (onOrders && bridge.current) narrow(bridge.current);
      else if (storefront) openPage(pageOf("orders").path, narrow);
    },
    [bridge, onOrders, openPage],
  );
  return { storefront: onOrders ? (pageView.storefront ?? null) : null, pick };
}

/** How often a picked order checks whether the Sales table has its rows yet. */
const SHOW_ORDER_CHECK = 100;


type Store = ReturnType<typeof useDemoStore>;

type RiftRecord = { page: RiftRecordPage; id: string };

type DemoValue = RecordPanelState<RiftRecord> & {
  demo: Store;
  /** The Shop on the framework's store, which keeps what the visitor changes (lib/demos/shop/client.ts), and where a change it would not make is said. */
  shop: ShopStore;
  bridge: React.RefObject<TableBridge | null>;
  /** An order the search asked the Orders page to show, applied once its table is there. */
  pendingOrder: string | null;
  setPendingOrder: (id: string | null) => void;
  /** Every table on screen besides the orders table, by its id (lib/demos/tables.ts), each set by its page while drawn. */
  tables: React.RefObject<Map<string, TableBridge>>;
  /** A table by its id, "orders" or one of lib/demos/tables.ts, while it is drawn; null otherwise. */
  tableFor: (id: string) => TableBridge | null;
  /** What the assistant or an agent asked to run on a table once its page has drawn it (openPage). */
  pendingRun: PendingRun | null;
  setPendingRun: (run: PendingRun | null) => void;
  /** Takes the reader to a page, then runs this on the named table (the orders table unless named) once drawn. */
  openPage: OpenPage;
  /** Takes the reader to what a change touched: the Orders page filtered to those orders, the rows pulsing; one product, customer, storefront or account opened beside the page; several in their own table. */
  showChange: (ids: string[]) => void;
  /** When the reader last marked the activity seen: the bell counts what came after, and Rift AI and an agent read that count. */
  seenAt: number;
  setSeenAt: (at: number) => void;
  /** The reports as they are set but not saved, by the id in their address; null puts one back as it opens. */
  reportViews: ReportViews;
  setReportView: (id: string, view: ReportView | null) => void;
  /** Puts every report back as it opens. */
  clearReportViews: () => void;
  /** How the calendar is set: its view, its day, the layers hidden and the event open. */
  calendar: CalendarState;
  setCalendar: (change: Partial<CalendarState>) => void;
};

type PendingRun = { table: string; run: (table: TableBridge) => void };

const DemoContext = React.createContext<DemoValue | null>(null);

export function useDemo() {
  const value = React.useContext(DemoContext);
  if (!value) throw new Error("The Rift demo's pages need RiftDemoProviders, in app/demo/(rift)/layout.tsx.");
  return value;
}

/** The page an address belongs to, by its id: a record's is its list. */
const pageAt = (path: string) => placeOf(path).active;

/* Hands the providers above the edits a way to read them. */
function HoldEdits({ hold }: { hold: (read: () => FlatEdits) => void }) {
  const { getEdits } = useOrderEdits();
  React.useEffect(() => hold(() => getEdits() as FlatEdits), [hold, getEdits]);
  return null;
}

/** Everything the demo's pages share: the store, the edits, the chat and its launcher, and what reaches the page from an agent. */
export function RiftDemoProviders({ children }: { children: React.ReactNode }) {
  useImportedThemePaint();
  const bridge = useRef<TableBridge | null>(null);
  const tables = useRef(new Map<string, TableBridge>());
  const tableFor = useCallback((id: string) => (id === "orders" ? bridge.current : (tables.current.get(id) ?? null)), []);
  /* The chat's hold on the tables besides Orders: one object, so the chat's transport is not rebuilt. */
  const otherTables = useMemo(() => ({ get: (id: string) => tables.current.get(id) ?? null, drawn: () => [...tables.current.entries()] }), []);
  /* The visitor's own Shop, kept on the server from their first change. The page follows it once it has answered; where it cannot be reached the page carries on by itself and keeps nothing. */
  const [shop] = React.useState(() => createShopStore());
  const [kept, setKept] = React.useState(false);
  useEffect(() => {
    /* The home page's frame plays a recording and must keep nothing. */
    if (inReel()) return;
    let current = true;
    void shop.start().then((answered) => current && setKept(answered));
    return () => {
      current = false;
    };
  }, [shop]);
  /* An outside agent on that Shop: the pairing, its mark, what it waits on and what it asks the page to show (lib/demos/shop/agents.ts). A page it asks for is opened by the demo's own way, set below. */
  const openForAgent = useRef<(path: string) => void>(() => {});
  const demo: Store = useShopAgents(shop, useCallback((path: string) => openForAgent.current(path), []));
  /* The chat is given no store's code: it reads the visitor's changes from the page, which holds what the Shop keeps. */
  const storeCode = useCallback(() => null, []);
  /* The page in front, for the chat's context: read when a message goes, from the path. */
  const pathname = usePathname();
  const pageTitle = useCallback(() => placeOf(pathname).page.title, [pathname]);
  const [pendingOrder, setPendingOrder] = React.useState<string | null>(null);
  const [pendingRun, setPendingRun] = React.useState<PendingRun | null>(null);
  const router = useRouter();
  /* The record open beside the page, the trail through it, and the way to a record's own page (recordPanel.tsx). */
  const panel = useRecordPanel<RiftRecord>({ recordAt: riftRecordAt, pageAt });
  const { openRecord } = panel;
  const [calendar, updateCalendar] = React.useState<CalendarState>(CALENDAR_START);
  const setCalendar = useCallback((change: Partial<CalendarState>) => updateCalendar((was) => ({ ...was, ...change })), []);
  /* The assistant takes the reader to a page, then runs this on its table once drawn: a "show" asked for elsewhere, an undo, an Open link. */
  const openPage = useCallback<OpenPage>(
    (path, run, table = "orders") => {
      /* A record opens beside the page, from the chat's or an agent's Open as from a link. */
      if (!run && openRecord(path)) return;
      /* A plan's address is the calendar with it open, on its own day. */
      const plan = planAt(path);
      if (plan) {
        updateCalendar((was) => ({ ...was, open: plan, date: null, hidden: was.hidden.filter((layer) => layer !== "plans") }));
        if (pathname === CALENDAR_PATH) return;
        router.push(CALENDAR_PATH);
        return true;
      }
      if (run) setPendingRun({ table, run });
      if (path === pathname) return;
      router.push(path);
      return true;
    },
    [pathname, router, setPendingRun, openRecord],
  );
  useEffect(() => {
    openForAgent.current = (path) => void openPage(path);
  }, [openPage]);
  /* The edits live below this, in OrderEditsProvider, which hands up the way to read them: a customer a person added is known by its name only there. */
  const heldEdits = useRef<() => FlatEdits>(() => ({}));
  const holdEdits = useCallback((read: () => FlatEdits) => {
    heldEdits.current = read;
  }, []);
  const follow = useCallback((focus: ReaderFocus) => riftFocus(focus, heldEdits.current()), []);
  const showChange = useCallback(
    (ids: string[]) => {
      const kind = kindOfId(ids[0] ?? "");
      /* A report is a page of its own: the first of several, since they have no table. */
      if (kind === "reports") return openPage(reportPath(ids[0]));
      /* A plan opens on the calendar; one that was taken off it leaves the calendar as it is. */
      if (kind === "plans") return openPage(planPath(ids[0]));
      const only = (column: string, value: string[]) => (table: TableBridge) => {
        table.applyView(nextView(table.view, { search: "", filters: [{ column, operator: "isAnyOf", value }], sorts: null, visibleColumns: null, pinnedColumns: null, grouping: [], density: null }));
        requestAnimationFrame(() => requestAnimationFrame(() => flashRows(value, { scroll: true })));
      };
      if (!kind) return openPage(pageOf("orders").path, only("orderId", ids));
      const names = ids.map((id) => nameNow(id, heldEdits.current()));
      /* Direct sales have no page of their own: where they go is set on Payouts. */
      if (ids.includes(DIRECT_SALES_ID)) return openPage(pageOf("payouts").path);
      /* One record opens beside the page, as a link to it does; several are their own table's. */
      if (ids.length === 1) return openPage(riftRecordPath(kind, ids[0]));
      const page = tablePageOf(kind);
      return openPage(page.path, only(NAME_COLUMN[kind], names), kind);
    },
    [openPage],
  );
  const [seenAt, setSeenAt] = React.useState(0);
  const [reportViews, setReportViews] = React.useState<ReportViews>({});
  const setReportView = useCallback((id: string, view: ReportView | null) => setReportViews((views) => Object.fromEntries([...Object.entries(views).filter(([one]) => one !== id), ...(view ? [[id, view] as const] : [])])), []);
  const clearReportViews = useCallback(() => setReportViews({}), []);
  const value = useMemo(
    () => ({ ...panel, calendar, setCalendar, reportViews, setReportView, clearReportViews, demo, shop, bridge, tables, tableFor, pendingOrder, setPendingOrder, pendingRun, setPendingRun, openPage, showChange, seenAt, setSeenAt }),
    [panel, calendar, setCalendar, reportViews, setReportView, clearReportViews, demo, shop, tableFor, pendingOrder, pendingRun, openPage, showChange, seenAt],
  );
  return (
    <DemoContext.Provider value={value}>
      <OpenRecordContext.Provider value={openRecord}>
      {/* Every control on screen registers itself here, the library's own included, for Rift AI and an agent (rift-ds/behaviors/AppControls). */}
      <AppControlsProvider>
      {/* Permissions, the agents and Activity read the Shop's own server once it has answered. */}
      <DemoAppProvider demo={DEMO.id} handle={demo} ownServer connection={kept ? shop.pages : undefined}>
      <OrderEditsProvider store={kept ? shop : undefined}>
        <HoldEdits hold={holdEdits} />
        <RiftChatHost bridge={bridge} tables={otherTables} storeCode={storeCode} pageTitle={pageTitle} openPage={openPage} showChange={showChange} follow={follow} renderers={RIFT_CARDS}>
          <RiftActivityHost>
            <AgentEffects />
            {children}
          </RiftActivityHost>
        </RiftChatHost>
      </OrderEditsProvider>
      </DemoAppProvider>
      </AppControlsProvider>
      </OpenRecordContext.Provider>
    </DemoContext.Provider>
  );
}

/** Rift AI over the orders: the chat host, told with each request what the reader lets it do the record they have open and the ones they name with @, and the page's log handed to the Activity page. */
function RiftChatHost(props: React.ComponentProps<typeof MerchantChatProvider>) {
  const { permissions } = useDemoPermissions()!;
  const { events, undoChange, getEdits } = useOrderEdits();
  const undo = useCallback((id: string) => undoChange(id, "bar"), [undoChange]);
  useHeldRecords(events as readonly RecordEvent[], undo);
  const { beside } = useDemo();
  const pathname = usePathname();
  /* The Activity list's lines, written by the list below, which reads the chat this feeds. */
  const activityLines = React.useRef<() => ActivityLine[]>(() => []);
  /* The panel's record, or the one whose own page this is: "this order" means it. */
  const context = useCallback((said: readonly string[]) => {
    const record = beside ?? riftRecordAt(pathname);
    return { settings: { assistant: settingsFrom(permissions()) }, record: record && { kind: RIFT_RECORD_KINDS[record.page].noun, id: record.id }, mentions: mentionsFrom(said, getEdits()), activity: activityLines.current() };
  }, [permissions, beside, pathname, getEdits]);
  return (
    <ActivityLinesContext.Provider value={activityLines}>
      <MerchantChatProvider {...props} context={context} />
    </ActivityLinesContext.Provider>
  );
}

/** The demo's one list of what waits for the reader and what is over (riftActivity.tsx), under the chat it links to. */
function RiftActivityHost({ children }: { children: React.ReactNode }) {
  const { demo, openPage, setBeside } = useDemo();
  return (
    <RiftActivityProvider demo={demo} readout={useRiftAskReadout()} openPage={openPage} closeRecord={() => setBeside(null)}>
      {children}
    </RiftActivityProvider>
  );
}

/** How the demo connects an agent, from the bar or the Permissions page: opening a store carries the page's own order changes into it, and what the reader let Rift AI do. */
export function useRiftConnect() {
  const { demo } = useDemo();
  return { onOpen: () => void demo.open([]), howItWorks: pageOf("how-it-works").path };
}

/** What an agent waits to be allowed would do to the orders, in the actions' own words. */
function useRiftAskReadout() {
  const { plan, valuesOf } = useOrderEdits();
  return (ask: AgentAsk) => {
    if (!ask.action || !ask.ids?.length) return null;
    if (ask.steps && ask.steps.length > 1) {
      const steps = ask.steps as OrderSequenceStep[];
      const records = [...new Set(steps.flatMap((step) => step.ids))].flatMap((id) => {
        const values = valuesOf(id);
        return values ? [{ id, values }] : [];
      });
      return { title: `${steps.length} changes, in order`, facts: [], steps: sequenceSteps(planOrderSequence(steps, records), valuesOf, "will").map((step) => ({ title: step.title, facts: step.facts.map(([label, value]) => ({ label, value })) })) };
    }
    const planned = plan(ask.action as RiftActionId, ask.ids, ask.params);
    /* A later step of a sequence may be on something an earlier one adds, which this page has yet to see. */
    if (!planned.ids.length) return { title: `${RIFT_ACTIONS[planned.action].label}: ${countOf(planned.action, ask.ids.length)}`, facts: [] };
    const readout = readoutFor(planned, planned.ids.map((id) => valuesOf(id) ?? {}), "will");
    return { title: readout.title, facts: readout.facts.map(([label, value]) => ({ label, value })) };
  };
}

/** What reaches the page from an agent while paired: its changes, the views it asks for, and the page's report back. */
function AgentEffects() {
  const { demo, shop, bridge, tableFor, openPage, showChange } = useDemo();
  const { show: showOrderToast } = useOrderChangeToast();
  const { connection, onRemote } = demo;
  const { undoChange } = useOrderEdits();
  const { toast } = useToast();

  /* A change the visitor's Shop would not make (a pause, a limit, a change gone stale) is said, and the page is put back to what is kept. */
  useEffect(() => shop.onRefused((notice) => toast({ title: "That change was not kept", description: notice, variant: "warning" })), [shop, toast]);

  /* The page lost its store, or a link's store could not be followed: said once, since the MCP button alone would only change its glyph. */
  useEffect(() => {
    if (connection.status === "refused" && connection.dropped) toast({ title: "Your agent is disconnected", description: connection.notice, variant: "warning", holdWhileAway: true });
  }, [connection, toast]);

  /* What an agent changed lands as one toast per arrival, however many steps: who, what, the way to it in Activity and the chat, and one Undo for all of it.
     Its timer holds while the reader is away (holdWhileAway), so it is there when they look back from the agent's reply. */
  useEffect(
    () =>
      onRemote((batch) => {
        /* Rift AI's, made on a card of the chat, lands the same way an agent's does. */
        const mine = batch[0].source === "chat";
        const who = mine ? "Rift AI" : (batch[0].client ?? "Your agent");
        const say = (entry: (typeof batch)[number]) => `${countOf(entry.action, entry.count)} ${RIFT_ACTIONS[entry.action].done}`;
        const made = batch.filter((entry) => !entry.undone);
        const undid = batch.filter((entry) => entry.undone);
        const ids = [...new Set(batch.flatMap((entry) => entry.ids))];
        const description = [made.length ? `${who} changed this page: ${made.map(say).join(", then ")}.` : "", undid.length ? `${who} undid: ${undid.map(say).join(", then ")}.` : ""].filter(Boolean).join(" ");
        /* The same toast Rift AI's changes land with, worded as the Activity page words them (riftActivity.tsx). An undo of its own has no line there, so it is said here. */
        showOrderToast({
          source: mine ? "chat" : "mcp",
          changes: undid.length ? undefined : made.flatMap((entry) => entry.id ?? []),
          description,
          variant: made.length ? "positive" : "info",
          holdWhileAway: true,
          onShow: ids.length ? () => showChange(ids) : undefined,
          onUndo: made.length
            ? () => {
                for (const entry of [...made].reverse()) if (entry.id) undoChange(entry.id, "bar");
              }
            : undefined,
        });
      }),
    [onRemote, showOrderToast, undoChange, showChange],
  );

  /* A view or a control an agent asked for, and the page's report while paired: the same for every demo (components/demos/agent.tsx). */
  useAgentViewRequests({ demo, tableFor, openPage, pageOfTable: tablePageOf, defaultTable: "orders" });
  const selection = useCallback(() => {
    const table = bridge.current;
    return {
      selected: table ? table.selectedIds.slice(0, 500) : [],
      filters: table ? (table.view.filters ?? []).map(({ column, operator, value }) => ({ column, operator, value })) : [],
      matching: table?.matchingCount ?? 0,
    };
  }, [bridge]);
  useAgentPageReport({ demo, selection });

  return null;
}

/**
 * The Connect control: the bar's MCP button, a secondary one just before Agent, whose
 * panel pairs the page with an outside agent and names the code. Not connected, it wears the connect glyph; paired, the link
 * glyph until an agent joins or calls, then an AiButton wearing that agent's
 * mark (its host's logo, or the Connect panel's status dot, AgentLogo.tsx) with
 * every state the page can see over MCP on its ring, in the host's colour, most
 * urgent first: `error` for a beat after a call of its fails, `done`
 * for a beat after a change of its lands, `waiting` while a preview of its waits
 * to be applied, `working` while its calls are coming in, `idle` otherwise.
 * Thinking happens in the agent's own app, between its calls, so the page never
 * sees it; AgentStatus keeps the state for hosts that can.
 */
function useConnectAction(): AppToolbarSecondaryAction {
  const { demo } = useDemo();
  return useSharedConnectAction({ demo, ...useRiftConnect() });
}

/**
 * The shell every demo page sits in: TemplateShell (the library's AppLayout), with the demo's real
 * pages in the rail. A group's pages stay open in the side panel while one of them
 * is in front (`panelLocked`), and moving between two groups swaps the panel in place.
 */
export function RiftDemoFrame({ children }: { children: React.ReactNode }) {
  /* Mounted once, in the demo's layout, so the rail, its panel and the assistant hold still between pages; the page in front is read from the path. */
  const pathname = usePathname();
  const { active, section, inSection, report, trail: placed } = useRiftPlace();
  const trail = usePermissionsTrail(active, placed);
  const { onOpen: connectAgent } = useRiftConnect();
  const needs = useRiftActivity();
  const permissions = useDemoPermissions()!;
  /* In a section, the rail marks the section and the page in its panel (the overview is the group's own page). */
  const activeKey = section?.id ?? active;
  const sectionKey = report ?? (inSection ? (active === section!.id ? `${active}-index` : active) : undefined);
  const { demo, shop, bridge, tables, openPage, beside: openBeside, setPendingOrder, showChange, seenAt, setSeenAt, reportViews, setReportView, clearReportViews, calendar, setCalendar } = useDemo();
  const { edits, reset: resetEdits } = useOrderEdits();
  const router = useRouter();
  const [searching, setSearching] = React.useState(false);
  const { open, setOpen, returnFocusRef, reset: resetChat } = useChatWidget();
  const connectAction = useConnectAction();
  /* Reset, from the bar on every page: the orders, the store, the focus, and the table on screen. */
  const { setFocus, leave } = useChatFocus();
  const [confirmingReset, setConfirmingReset] = React.useState(false);
  const { dismissAll } = useToast();
  const resetAll = () => {
    resetEdits();
    permissions.reset();
    demo.reset();
    void shop.reset();
    needs.reset();
    setSeenAt(0);
    clearReportViews();
    setCalendar(CALENDAR_START);
    /* A toast still up offers to undo a change that is gone. */
    dismissAll();
    setFocus(null);
    if (bridge.current) resetOrdersTable(bridge.current);
    for (const [table, drawn] of tables.current) {
      drawn.setSelectedIds([]);
      drawn.applyView(nextView(drawn.view, resetViewOf(table as DemoTableId)));
    }
  };
  /* The home page's recording starts over at the end of each round, with nobody to ask. */
  const startOver = useEffectEvent(() => {
    resetAll();
    resetChat();
  });
  useEffect(() => {
    if (!inReel()) return;
    const onReset = () => startOver();
    window.addEventListener(REEL_RESET_EVENT, onReset);
    return () => window.removeEventListener(REEL_RESET_EVENT, onReset);
  }, []);
  /* A focus belongs to the page it was picked on: a move to another page drops
     it, so the composer's context names the page on screen, not a highlight or
     selection left behind on the last one. */
  const pageHolder = React.useRef<HTMLDivElement>(null);
  const focusPath = React.useRef(pathname);
  React.useEffect(() => {
    if (focusPath.current === pathname) return;
    focusPath.current = pathname;
    leave();
  }, [pathname, leave]);
  /* The phone drawer, held here so its Agent row can close it as the chat opens. */
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const paired = demo.connection.status === "paired";
  /* Search's actions: only what the demo really does from anywhere, worded as the controls are. */
  const searchActions = useMemo<CommandPaletteCommand[]>(
    () => [
      paired
        ? { /* reach: control agent.connection */ id: "disconnect", label: "Disconnect the agent", icon: "link_off", keywords: ["agent", "mcp", "claude"], onSelect: demo.leave }
        : { /* reach: control agent.connection */ id: "connect", label: "Connect an agent", icon: "add_link", keywords: ["agent", "mcp", "claude", "pair"], onSelect: connectAgent },
      { /* reach: control chat.open */ id: "chat", label: "Ask Rift AI", icon: <BrandMark />, keywords: ["chat", "assistant", "ai"], onSelect: () => setOpen(true) },
    ],
    [paired, demo, connectAgent, setOpen],
  );
  /* What search opens. A record opens beside the page, as a link to it does; one that is already open there goes to its own page, since picking it again would change nothing. */
  const openFound = useCallback(
    (path: string) => {
      const found = riftRecordAt(path);
      if (found && openBeside && found.page === openBeside.page && found.id === openBeside.id) return void router.push(path);
      openPage(path);
    },
    [openBeside, router, openPage],
  );
  /* Picking an order shows it on the Orders page, going there first from anywhere else. */
  const showOrder = useCallback(
    (id: string) => {
      setPendingOrder(id);
      if (active !== "orders") router.push(pageOf("orders").path);
    },
    [active, router, setPendingOrder],
  );
  const agentState = useChatAgentState();
  /* The bell counts what waits for the reader, and wears a dot for a change that came after they last marked the activity seen, kept by the providers so Rift AI and an agent read the same. */
  const unread = useUnreadActivity(seenAt);
  const waiting = needs.waiting.length;
  /* The demo's own controls, registered as the library's register theirs (rift-ds/behaviors/AppControls), so Rift AI and an agent read and set them too. */
  useAppControl({ id: "activity.unseen", label: "Activity: changes not seen", does: "How many changes the reader has not yet seen in the Activity panel, which put a dot on the bell.", values: { kind: "number", min: 0, max: 100000 }, value: String(unread) });
  useAppControl({ id: "activity.seen", label: "Activity: mark all as read", does: "Marks everything in the Activity panel read, which clears its dots. It all stays listed, and a request is counted until it is answered.", values: ["mark-all-seen"], value: "", set: () => setSeenAt(Date.now()) });
  useAppControl({ id: "activity.needs", label: "Activity: needs you", does: "How many requests from Rift AI and outside agents wait for the reader to allow or not: the red count on the bell, the rail and the Needs you tab. Only the reader answers them.", values: { kind: "number", min: 0, max: 100000 }, value: String(waiting) });
  useAppControl({
    id: "activity.tab",
    label: "Activity: tab",
    does: "The tab in front in the Activity panel and on the Activity page: all, what needs the reader, or what is closed.",
    values: ["all", "needs", "closed"],
    value: needs.tab,
    valueLabel: (value) => ({ all: "All", needs: "Needs you", closed: "Closed" })[value] ?? value,
    set: (next) => needs.setTab(next as typeof needs.tab),
  });
  useAppControl({
    id: "agent.connection",
    label: "Outside agent",
    does: "Connects an outside agent over MCP, which gives the page a code the agent joins with, or disconnects it.",
    values: ["connected", "disconnected"],
    value: paired ? "connected" : "disconnected",
    set: (next) => (next === "connected" ? connectAgent() : demo.leave()),
  });
  useAppControl(demo.code ? { id: "agent.code", label: "Outside agent: code", does: "The code an outside agent joins this page with, as the Connect panel shows it.", values: { kind: "text", maxLength: 20 }, value: demo.code } : null);
  useAppControl({ id: "demo.reset", label: "Reset demo", does: "Asks the reader to confirm starting the whole demo over, as Reset demo in the side rail does.", values: ["press"], value: "", set: () => setConfirmingReset(true) });
  useAppControl({ id: "search.open", label: "Search", does: "Opens or closes the search palette, which finds orders, pages and actions.", values: ["open", "closed"], value: searching ? "open" : "closed", set: (next) => setSearching(next === "open") });
  useAppControl({
    id: "page.open",
    label: "Page",
    does: "Opens a page by its path: one of the demo's own, or any page of the Rift site, such as / or /components/button.",
    values: { kind: "text", maxLength: 120 },
    value: pathname,
    set: (path) => {
      if (/^\/[a-z0-9-/]*$/.test(path)) router.push(path);
    },
  });
  const shown = useReport(report ?? DRAFT, reportViews);
  const saved = useSavedReports();
  /* The panel marks the report on screen: its own row, or the saved one it became while the reader stayed on it. */
  const activeSubKey = (report ? shown.savedAs : undefined) ?? sectionKey;
  /* The one being built has a row from the moment it is anything until it is saved. */
  const draft = useReport(DRAFT, reportViews);
  const draftName = (report === DRAFT || reportViews[DRAFT]) && !draft.savedAs ? draft.name : null;
  const beforeReport = useRef<string | null>(null);
  /* Any report from anywhere, by its settings: what a report's card (ReportCard.tsx) and an agent's demo_show open one with. */
  useCalendarControls(calendar, setCalendar, () => openPage(CALENDAR_PATH), edits);
  useAppControl({
    id: "report.open",
    label: "Report",
    does: "Opens a report by its settings, in one line of name=value pairs, such as report=profit-and-loss; dates=6-months, or report=custom; measure=net-sales; group=region. A name for it goes last: name=Board pack.",
    values: { kind: "text", maxLength: 600 },
    value: report && !shown.missing ? writeReport(shown.settings, shown.called) : "",
    valueLabel: (text) => {
      const read = text ? readReport(text) : null;
      return read && "settings" in read ? (read.name ?? reportNameOf(read.settings)) : "None";
    },
    set: (text) => {
      /* None is where the reader was before a report was opened for them, which is what undoing it asks for. */
      if (!text) return router.push(beforeReport.current ?? DEMO.pages[0].path);
      const read = readReport(text);
      if ("problems" in read) return read.problems.join(" ");
      setBuilt({ at: "", report: "" });
      if (!report) beforeReport.current = pathname;
      /* One saved with these settings is that report, unless this one was given a name of its own. */
      const kept = read.name ? undefined : saved.find(({ settings }) => sameReport(settings, read.settings))?.id;
      const to = kept ?? (read.settings.report === CUSTOM ? DRAFT : read.settings.report);
      setReportView(to, kept ? null : { settings: read.settings, called: read.name });
      if (pathname !== reportPath(to)) router.push(reportPath(to));
    },
  });
  /* A report built in the chat and not gone to yet, so "only Europe" and "save it" mean that one. It counts on the page it was built on, until the reader goes to one. */
  const [built, setBuilt] = React.useState({ at: "", report: "" });
  useAppControl({
    id: "report.built",
    label: "Report: built in the chat",
    does: "The report on the last card in this chat, for the reader to go to. build_report alone sets it.",
    values: { kind: "text", maxLength: 600 },
    value: built.at === pathname ? built.report : "",
    set: (text) => setBuilt({ at: pathname, report: text }),
  });
  useAppControl({ id: "report.name", label: "Report: name", does: "The report on screen, by the name it goes by.", values: { kind: "text", maxLength: 300 }, value: report && !shown.missing ? shown.name : "" });
  const { storefront, pick: pickStorefront } = useStorefront();
  useAppControl({
    id: STOREFRONT_CONTROL,
    label: STOREFRONTS_LABEL,
    does: "Opens Orders narrowed to the storefront they were bought on: its key stats and its table together. \"all\" goes back to every order.",
    values: [EVERY_STOREFRONT, ...STOREFRONTS],
    value: storefront ?? EVERY_STOREFRONT,
    valueLabel: (value) => storefrontNamed(value) ?? "All",
    set: (next) => pickStorefront(storefrontNamed(next)),
  });
  /* The storefronts as the page's edits leave them: one added or deleted anywhere is in or out of the rail at once. */
  const storefronts = useMemo(() => {
    const changed = Object.keys(edits).some((id) => kindOfId(id) === "storefronts");
    return changed ? listedRecords("storefronts", edits).map(({ values }) => String(values.name)) : STOREFRONTS;
  }, [edits]);
  const sections = useMemo(() => withNeeds(withReset(withReports(withStorefronts(sectionsFor(DEMO.pages), storefronts, pickStorefront), saved, draftName), () => setConfirmingReset(true)), waiting), [storefronts, pickStorefront, saved, draftName, waiting]);
  /* The chat docks in the shell's own mode. */
  const layout = useTemplateLayout();
  const appearanceMenus = useAppearanceMenus({ background: true, importedTheme: true });
  const demoSwitcher = useDemoSwitcher("shop");
  /* Closing hands focus back to whatever opened it. */
  useEffect(() => {
    if (!open) returnFocusRef.current?.focus();
  }, [open, returnFocusRef]);
  return (
    <InPageLinks>
      {/* The site's one app shell, AppLayout underneath, as every template's is. */}
      <TemplateShell
        background
        importedTheme
        appearanceInRail={false}
        /* The way to the other demo, each its own app (demoSwitcher.ts). */
        entitySwitcher={demoSwitcher}
        sidebar={{
          sections,
          activeKey: storefront ? storefrontKey(storefront) : activeKey,
          activeSubKey,
          /* A Rift demo, so Rift's own mark: in the rail, on the Agent button and in the chat. */
          logo: <BrandMark />,
          logoText: DEMO.label,
          panelLocked: true,
          /* Who is using it, with the way to their settings (owner, 2026-12-24). */
          profile: ACCOUNT,
          /* The way out of the demo is back to the page that introduces it. */
          footerButton: { label: "Back to Rift", icon: "arrow_back", href: "/demo" },
          drawerOpen,
          onDrawerOpenChange: setDrawerOpen,
          /* The bar's Agent button, pinned at the foot of the phone drawer on every level; only while the drawer is open, as the wide rail has the bar's. */
          footerAction: drawerOpen ? (
            <Button /* reach: control chat.open */
              /* density: the phone drawer's foot, at the drawer's thumb size */
              variant="secondary"
              label="Agent"
              iconLeft={<BrandMark />}
              onClick={() => {
                setDrawerOpen(false);
                setOpen(true);
              }}
            />
          ) : undefined,
        }}
        assistant={<DemoChat surface={layout === "flush" ? "flush" : layout === "inset" ? "inset" : "raised"} />}
        frame={{ title: DEMO.label }}
        breadcrumb={trail}
        toolbar={
          <TemplateToolbar
            onSearch={() => setSearching(true)}
            /* Ordered and shaped so the bar fits a small phone: AppToolbar folds every
               control after the first into its More menu, except one that opens a
               panel or is a link. The bell stays; the appearance menus fold. How it works is in the rail alone. */
            actions={[
              /* The bell is the demo's activity: every change, whoever made it, and what waits for the reader, which is what it counts. */
              { id: "activity", icon: "notifications", label: "Activity", badge: waiting || (unread > 0 ? true : undefined), panel: <ActivityPanel seenAt={seenAt} onSeen={() => setSeenAt(Date.now())} seeAllHref={pageOf("activity").path} onShow={showChange} /> },
              /* How the app looks, a menu each, as the site's header has them (owner, 2026-12-24); the Appearance pages show the same choices in full. */
              ...appearanceMenus,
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
        <div ref={pageHolder} className={`${salesStyles.content} ${styles.content} ${arrivalPage}`}>
          {/* Every link in the page and its tables opens a record beside it (RecordLink). */}
          <LinkProvider linkComponent={RecordLink}>
            <PageArrival key={pathname} page={pageHolder}>{children}</PageArrival>
            <RiftRecordPanel />
          </LinkProvider>
        </div>
      </TemplateShell>
      <DemoSearch open={searching} onOpenChange={setSearching} pages={allDemoPages(DEMO)} edits={edits} onShowOrder={showOrder} onOpen={openFound} actions={searchActions} />
      <ResetDemoDialog open={confirmingReset} onOpenChange={setConfirmingReset} reset={resetAll} changed={Object.keys(edits).length > 0} />
    </InPageLinks>
  );
}

/** A page's own questions (its registry row's chatStarters) and the key they are drawn by: one storefront, so the panel's welcome and the Dashboard's composer show the same three. */
const starterPool = (page: DemoPage) => ({ pool: page.chatStarters.map((label) => ({ id: label, label })), poolKey: `rift-${page.id}` });

/** The assistant: the library's ChatLauncher, opened from the bar's Ask AI, docked in the shell's own mode. */
function DemoChat({ surface }: { surface: "raised" | "inset" | "flush" }) {
  /* Unfocused, the composer's note names the page in front, a report by its own name. */
  const { page, report, trail } = useRiftPlace();
  /* The welcome's questions are the page's own pool, drawn per page. */
  const { pool, poolKey } = useMemo(() => starterPool(page), [page]);
  /* The assistant is Rift AI; its panel is headed Agent, as the bar's button is. */
  const widget = { ...useMerchantChatWidgetProps(pool, (report && typeof trail.at(-1)?.label === "string" ? String(trail.at(-1)!.label) : null) ?? page.title, { logo: <BrandMark /> }, poolKey), title: "Agent", startersPreview: true, mentions: useRecordMentions() };
  useToastsClearOfPanel();
  /* Full screen lasts one opening: the Dashboard's composer opens the chat that way, and once it has closed every other way in opens it beside the page again. */
  const { panelPhase, setView } = useChatWidget();
  useEffect(() => {
    if (panelPhase === "closed") setView("panel");
  }, [panelPhase, setView]);
  return <ChatLauncher fab={false} label="Ask Rift AI" icon={<BrandMark />} widget={widget} surface={surface} />;
}

/**
 * The demo's Reset, opened from the rail's Reset demo on every page and confirmed first,
 * because it takes back every change, an agent's included: the orders, the store
 * when one is open, the theme and every other Appearance setting (owner, 2026-12-24), the focus, the Orders table's opening view and selection when it
 * is on screen, and the assistant's conversation. A connected agent stays connected
 * and sees the reset on its next read.
 */
function ResetDemoDialog({ open, onOpenChange, reset, changed }: { open: boolean; onOpenChange: (open: boolean) => void; reset: () => void; changed: boolean }) {
  const { demo } = useDemo();
  const chat = useChatWidget();
  const appearance = useAppearanceReset();
  const setConfirming = onOpenChange;
  const paired = demo.connection.status === "paired";
  return (
    <>
      <AlertDialog /* person only: starting over cannot be undone, so the yes is theirs. The control demo.reset asks for it */
        open={open}
        onOpenChange={onOpenChange}
        title="Reset the demo?"
        description={[
          changed ? "Every change is undone." : "No records have changed, so they stay as they are.",
          "The table goes back to how it opened, and the assistant starts a new conversation.",
          appearance.changed ? "The theme and every appearance setting go back to how they started." : "",
          appearance.imported ? "Your DESIGN.md is removed from this browser." : "",
          paired ? "Your connected agent stays connected and sees the reset too." : "",
        ]
          .filter(Boolean)
          .join(" ")}
        confirmLabel="Reset demo"
        cancelLabel="Keep going"
        tone={changed || appearance.imported ? "destructive" : "default"}
        onConfirm={() => {
          reset();
          appearance.reset();
          chat.reset();
          setConfirming(false);
        }}
      />
    </>
  );
}

/**
 * What the assistant or an agent asked of a table from another page, run on it
 * once its rows are there. Every page that draws a table calls it with the
 * table's id, so a change asked for anywhere lands on any table.
 */
export function usePendingRun(id: string) {
  const { tableFor, pendingRun, setPendingRun } = useDemo();
  useEffect(() => {
    if (!pendingRun || pendingRun.table !== id) return;
    const timer = setInterval(() => {
      const table = tableFor(id);
      if (!table || table.totalCount === 0) return;
      clearInterval(timer);
      setPendingRun(null);
      pendingRun.run(table);
    }, SHOW_ORDER_CHECK);
    return () => clearInterval(timer);
  }, [id, pendingRun, setPendingRun, tableFor]);
}

/* One function for every render, since the Orders table is memoised. */
const orderHref = (row: { id: string }) => riftRecordPath("orders", row.id);

/** A row of a table besides Orders is named by its record, so its address is that record's; a card's is its account's. */
export const ROLLUP_HREFS: Record<DrawnTableId, (row: { id: string; values?: Record<string, unknown> }) => string> = {
  /* One a person added carries its id, which is not its name. */
  customers: (row) => riftRecordPath("customers", row.values?.id ? String(row.values.id) : riftRecordId("customers", row.id)),
  products: (row) => riftRecordPath("products", row.values?.id ? String(row.values.id) : riftRecordId("products", row.id)),
  storefronts: (row) => riftRecordPath("storefronts", riftRecordId("storefronts", row.id)),
  accounts: (row) => riftRecordPath("accounts", riftRecordId("accounts", row.id)),
  reports: (row) => reportPath(String(row.values?.id)),
};

/** The Orders page: the sales board's table, reset through the store when paired. */
export function RiftDemoOrders() {
  const { bridge, pendingOrder, setPendingOrder } = useDemo();
  const roomy = useRoomForOuterControl();
  const { storefront } = useStorefront();
  const { setOpen } = useChatWidget();
  usePendingRun("orders");
  const ask = useCallback(() => setOpen(true), [setOpen]);

  /* An order picked in search: the table shows it alone, and its row pulses. Waits for the table's rows. */
  useEffect(() => {
    if (!pendingOrder) return;
    const timer = setInterval(() => {
      const table = bridge.current;
      if (!table || table.totalCount === 0) return;
      clearInterval(timer);
      table.applyView(
        nextView(table.view, {
          search: "",
          filters: [{ column: "orderId", operator: "isAnyOf", value: [pendingOrder] }],
          sorts: null,
          visibleColumns: null,
          pinnedColumns: null,
          grouping: [],
          density: null,
        }),
      );
      setPendingOrder(null);
      requestAnimationFrame(() => requestAnimationFrame(() => flashRows([pendingOrder], { scroll: true })));
    }, SHOW_ORDER_CHECK);
    return () => clearInterval(timer);
  }, [pendingOrder, setPendingOrder, bridge]);
  return (
    <>
      <SalesBoard
        bridge={bridge}
        onAsk={ask}
        tableTitle={storefront ? `${storefront} orders` : "All orders"}
        /* An order opens beside the table (RiftRecords.tsx). */
        rowHref={orderHref}
        outerControl={roomy}
        /* A table page opens with its four figures, then the table under its title (PageFigures.tsx). */
        head={
          <>
            <DemoPageHeader title="Orders" />
            <OrdersFigures storefront={storefront} />
          </>
        }
      />
    </>
  );
}

/** A group's index page (How it works, at /demo/how-it-works): the page head, then the group's overview. The side panel beside it lists its pages, so the page does not list them again. */
export function RiftDemoGroup({ id, children }: { id: string; children: React.ReactNode }) {
  const group = pageOf(id);
  return (
    <>
      <DemoPageHeader title={group.title} description={group.description} />
      {children}
    </>
  );
}

/** The Dashboard, the demo's first page: the assistant's greeting and composer in place of a page header (HomeAssistant), the sales figures and charts, then every business page's key figures under its name with a way in. */
export function RiftDemoHome() {
  const home = pageOf("home");
  return (
    <>
      <HomeAssistant title={home.title} {...starterPool(home)} />
      <SalesSection />
      {DEMO.pages.filter((page) => page.id in PAGE_SUMMARIES).map((page) => <PageSection key={page.id} page={page} />)}
    </>
  );
}

/** A section of the Dashboard's heading: its name, the dates its figures cover, and its page's way in where it has one. */
function SectionHead({ id, title, filter, children }: { id: string; title: string; filter: React.ReactNode; children?: React.ReactNode }) {
  return (
    <Stack direction="row" justify="between" align="center" gap="300" wrap className={arrivalHead}>
      <Heading level={2} tier="heading-3" id={id}>
        {title}
      </Heading>
      <Stack direction="row" align="center" gap="200" wrap>
        {filter}
        {children}
      </Stack>
    </Stack>
  );
}

const sectionDates = (section: DashboardSection, name: string) => ({ control: SECTION_DATES[section], name, does: `Which dates the Dashboard's ${name} section covers. Every section keeps its own.` });

/** The Dashboard's Sales section: the month's band and the year's charts, or whatever dates its filter is set to. */
function SalesSection() {
  const { period, filter } = useStatsDates(sectionDates("sales", "Sales"));
  const dates = useMemo(() => (period === STATS_PERIODS[0] ? undefined : salesDates(period)), [period]);
  return (
    <Stack as="section" gap="500" aria-labelledby="home-sales" {...arrivalBlock}>
      <SectionHead id="home-sales" title="Sales" filter={filter} />
      <SalesFigures glass dates={dates} />
    </Stack>
  );
}

/** A business page's section of the Dashboard: its summary (sections.tsx) under its name, with a way in. */
function PageSection({ page }: { page: DemoPage }) {
  const density = useTemplateDensity();
  const { openPage } = useDemo();
  const Summary = PAGE_SUMMARIES[page.id];
  if (!Summary) throw new Error(`The demo page "${page.id}" has no summary for the Dashboard in components/demos/sections.tsx.`);
  if (!(page.id in SECTION_DATES)) throw new Error(`The demo page "${page.id}" has no dates filter for its Dashboard section in SECTION_DATES, lib/demos/rollups.ts.`);
  const { period, filter } = useStatsDates(sectionDates(page.id as DashboardSection, page.title));
  return (
    <Stack as="section" gap="500" aria-labelledby={`home-${page.id}`} {...arrivalBlock}>
      <SectionHead id={`home-${page.id}`} title={page.title} filter={filter}>
        <Button variant="tertiary" size={density} href={page.path} linkComponent={Link} iconRight="arrow_forward" label={page.id === "calendar" ? "Open the calendar" : `All ${page.title.toLowerCase()}`} />
      </SectionHead>
      <Summary period={period} openPage={openPage} />
    </Stack>
  );
}
