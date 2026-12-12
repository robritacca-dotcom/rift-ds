"use client";

/**
 * The Rift demo: a small business's sales dashboard that the page, its own chat
 * and an agent over MCP can all change. It is composed, not copied: the Sales
 * page's body is the merchant sales template's (SalesBoard), its chat is the
 * template's (MerchantChatProvider over /api/merchant-chat), its edits the
 * template's provider (OrderEditsProvider), and the shell is the library's own
 * AppLayout, AppToolbar and ChatLauncher, as a consumer builds it, with the site's
 * Appearance rows (Theme, Mode, Layout) driving its props.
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

import React, { useCallback, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import { ChatLauncher, useChatAgentState, useChatWidget } from "rift-ds/chat";
import "rift-ds/chat/chat.css";
import { AppLayout } from "rift-ds/components/AppLayout/AppLayout";
import { AppToolbar } from "rift-ds/components/AppToolbar/AppToolbar";
import { Breadcrumb, type BreadcrumbItem } from "rift-ds/components/Breadcrumb/Breadcrumb";
import type { AppSidebarSection } from "rift-ds/components/AppSidebar/AppSidebar";
import { Button } from "rift-ds/components/Button/Button";
import { Popover } from "rift-ds/components/Popover/Popover";
import { Stack } from "rift-ds/components/Stack/Stack";
import { AlertDialog } from "rift-ds/components/AlertDialog/AlertDialog";
import { PageHeader, type PageHeaderProps } from "rift-ds/components/PageHeader/PageHeader";
import { useToast } from "rift-ds/components/Toast/Toast";
import { MOTION_ACTION_DISMISS_MS } from "rift-ds/tokens/motion";
import { MerchantChatProvider, useMerchantChatWidgetProps, useToastsClearOfPanel, type TableBridge } from "@/components/templates/MerchantSales/MerchantChat";
import { useAppearanceRailSection } from "@/components/templates/TemplateShell/appearance-section";
import { useShellHydrated, useTemplateDensity, useTemplateLayout, useTemplateWidth } from "@/components/templates/TemplateShell/useTemplateLayout";
import {
  DEFAULT_LAYOUTS,
  DEFAULT_TEMPLATE_DENSITY,
  DEFAULT_TEMPLATE_WIDTH,
  TEMPLATE_DENSITY_KEY,
  TEMPLATE_LAYOUT_KEY,
  TEMPLATE_NARROW_WIDTH_PX,
  TEMPLATE_WIDTH_KEY,
} from "@/lib/templateLayout";
import BrandMark from "@/components/BrandMark/BrandMark";
import { OrderEditsProvider, useOrderEdits } from "@/components/templates/MerchantSales/orderEdits";
import { SalesBoard, usePageFocus } from "@/components/templates/MerchantSales/SalesBoard";
import { useChatFocus } from "@/components/templates/MerchantSales/chatFocus";
import { Heading } from "rift-ds/components/Heading/Heading";
import { Link as RiftLink } from "rift-ds/components/Link/Link";
import { allDemoPages, demoSections, indexLabel } from "@/data/demos";
import { groupViews } from "./sections";
import { LinkList } from "rift-ds/components/LinkList/LinkList";
import styles from "./RiftDemo.module.css";
import salesStyles from "@/components/templates/MerchantSales/MerchantSales.module.css";
import { MERCHANT_CHAT_STARTERS } from "@/data/merchant-sales";
import { ROW_COUNT } from "@/data/order-ledger";
import { demoById, type DemoPage } from "@/data/demos";
import { useDemoStore } from "@/lib/demos/client";
import { ORDER_ACTIONS } from "@/lib/order-actions";
import { nextView } from "@/lib/order-ledger-view";
import { ConnectPanel } from "./ConnectPanel";
import { DemoSearch } from "./DemoSearch";
import { ActivityPanel, useActivity } from "./ActivityPanel";
import { flashRows } from "@/components/templates/MerchantSales/chatFocus";
import { usePathname, useRouter } from "next/navigation";
import type { CommandPaletteCommand } from "rift-ds/components/CommandPalette/CommandPalette";

const DEMO = demoById("rift")!;
const pageOf = (id: string) => allDemoPages(DEMO).find((page) => page.id === id)!;
/** The section a page sits in, for the rail and the trail. */
const sectionOf = (id: string) => DEMO.pages.find((page) => page.id === id || page.children?.some((child) => child.id === id));

/** The page a path shows (Home for any other), its section, and the trail to it: one reading for the bar and the page's header. */
function placeOf(pathname: string) {
  const active = allDemoPages(DEMO).find((candidate) => candidate.path === pathname)?.id ?? "home";
  const page = pageOf(active);
  const section = sectionOf(active);
  const inSection = Boolean(section?.children?.length);
  const trail: BreadcrumbItem[] = [
    { label: DEMO.label, href: pageOf("home").path },
    ...(inSection && active !== section!.id ? [{ label: section!.title, href: section!.path }] : []),
    { label: page.title },
  ];
  return { active, page, section, inSection, trail };
}

/**
 * A demo page's header: PageHeader with the page's trail, shown in the page only while
 * the app bar has given it up (its `leadingOverflow="page"`: too tight to show it whole,
 * and always on a phone), so the trail is always whole in exactly one place.
 */
export function DemoPageHeader(props: Omit<PageHeaderProps, "breadcrumb" | "breadcrumbFromBar" | "linkComponent">) {
  const { trail } = placeOf(usePathname());
  return <PageHeader {...props} breadcrumb={trail} breadcrumbFromBar linkComponent={Link} />;
}

/**
 * The rail: the demo's pages, from the registry, so nothing there leads nowhere. A
 * group's row is a link to its index page that also opens its pages in the side
 * panel, in one press.
 */
const sectionsFor = (pages: DemoPage[]): AppSidebarSection[] => [
  {
    items: pages.map((page) => ({
      key: page.id,
      label: page.title,
      icon: page.icon,
      href: page.path,
      ...(page.children?.length
        ? { children: [{ key: `${page.id}-index`, label: indexLabel(page), href: page.path }, ...page.children.map((child) => ({ key: child.id, label: child.title, href: child.path }))] }
        : {}),
    })),
  },
];

/** How often the page reports what it shows, while paired: compared first, sent only when it moved. */
const REPORT_EVERY = 1000;
/** How often a picked order checks whether the Sales table has its rows yet. */
const SHOW_ORDER_CHECK = 100;

/** Set on <html> while a saved, non-default layout waits for hydration; RiftDemo.module.css hides the shell under it. */
const PENDING_ATTR = "data-demo-layout-pending";
const PENDING_LAYOUT_SCRIPT = `(function(){try{var s=localStorage,d=${JSON.stringify({ [TEMPLATE_LAYOUT_KEY]: DEFAULT_LAYOUTS.templates, [TEMPLATE_WIDTH_KEY]: DEFAULT_TEMPLATE_WIDTH, [TEMPLATE_DENSITY_KEY]: DEFAULT_TEMPLATE_DENSITY })};for(var k in d){var v=s.getItem(k);if(v&&v!==d[k]){document.documentElement.setAttribute(${JSON.stringify(PENDING_ATTR)},"");break;}}}catch(e){}})();`;

type Store = ReturnType<typeof useDemoStore>;

type DemoValue = {
  demo: Store;
  bridge: React.RefObject<TableBridge | null>;
  /** An order the search asked the Sales page to show, applied once its table is there. */
  pendingOrder: string | null;
  setPendingOrder: (id: string | null) => void;
};

const DemoContext = React.createContext<DemoValue | null>(null);

function useDemo() {
  const value = React.useContext(DemoContext);
  if (!value) throw new Error("The Rift demo's pages need RiftDemoProviders, in app/demo/layout.tsx.");
  return value;
}

/** Everything the demo's pages share: the store, the edits, the chat and its launcher, and what reaches the page from an agent. */
export function RiftDemoProviders({ children }: { children: React.ReactNode }) {
  const bridge = useRef<TableBridge | null>(null);
  const demo = useDemoStore(DEMO.id);
  const code = demo.code;
  const storeCode = useCallback(() => code, [code]);
  /* The page in front, for the chat's context: read when a message goes, from the path. */
  const pathname = usePathname();
  const pageTitle = useCallback(() => placeOf(pathname).page.title, [pathname]);
  const [pendingOrder, setPendingOrder] = React.useState<string | null>(null);
  const value = useMemo(() => ({ demo, bridge, pendingOrder, setPendingOrder }), [demo, pendingOrder]);
  return (
    <DemoContext.Provider value={value}>
      <OrderEditsProvider store={demo.store ?? undefined}>
        <MerchantChatProvider bridge={bridge} storeCode={storeCode} assistant="Rift AI" pageTitle={pageTitle}>
          <AgentEffects />
          {children}
        </MerchantChatProvider>
      </OrderEditsProvider>
    </DemoContext.Provider>
  );
}

/** What reaches the page from an agent while paired: its changes, the views it asks for, and the page's report back. */
function AgentEffects() {
  const { demo, bridge } = useDemo();
  const { toast, dismiss } = useToast();
  const { store, onRemote, onShow, shown, report, connection } = demo;

  /* An agent's change lands with a toast naming who made it, and its Undo. */
  useEffect(
    () =>
      onRemote((entry) => {
        if (!entry.id) return;
        const who = entry.client ?? "Your agent";
        const what = `${entry.count.toLocaleString("en-US")} ${entry.count === 1 ? "order" : "orders"} ${ORDER_ACTIONS[entry.action].done}`;
        const id = entry.id;
        const toastId = toast({
          variant: entry.undone ? "info" : "positive",
          description: entry.undone ? `${who} undid: ${what}.` : `${who} changed this page: ${what}.`,
          duration: MOTION_ACTION_DISMISS_MS,
          action: entry.undone ? undefined : (
            <Button
              variant="secondary"
              tone="neutral"
              size="compact"
              iconLeft="undo"
              label="Undo"
              onClick={() => {
                store?.undo(id, "bar");
                dismiss(toastId);
              }}
            />
          ),
        });
      }),
    [onRemote, toast, dismiss, store],
  );

  /* A view an agent asked for is applied to the table once (on the Sales page, where the table is). */
  useEffect(
    () =>
      onShow((request) => {
        const table = bridge.current;
        if (table) table.applyView(nextView(table.view, request.view));
        shown(request.id);
      }),
    [onShow, shown, bridge],
  );

  /* While paired, the page says what it shows, so an agent's "these" means what the person sees. */
  useEffect(() => {
    if (connection.status !== "paired") return;
    const timer = setInterval(() => {
      const table = bridge.current;
      report({
        path: window.location.pathname,
        selected: table ? table.selectedIds.slice(0, 500) : [],
        filters: table ? (table.view.filters ?? []).map(({ column, operator, value }) => ({ column, operator, value })) : [],
        /* Never the table's search: the store keeps no words a visitor typed. */
        matching: table?.matchingCount ?? 0,
      });
    }, REPORT_EVERY);
    return () => clearInterval(timer);
  }, [connection.status, report, bridge]);

  return null;
}

/** The Connect control: a page-head button whose popover pairs the page with an agent. */
export function ConnectButton() {
  const { demo } = useDemo();
  const { getEvents } = useOrderEdits();
  const paired = demo.connection.status === "paired";
  return (
    <Popover
      aria-label="Connect an agent"
      position="bottom"
      align="end"
      width="reading"
      content={
        <ConnectPanel
          connection={demo.connection}
          onOpen={() => void demo.open(getEvents())}
          onLeave={demo.leave}
          howItWorks={pageOf("how-it-works").path}
        />
      }
    >
      <Button variant={paired ? "secondary" : "primary"} size="compact" iconLeft={paired ? "link" : "add_link"} label={paired ? `Connected: ${demo.code}` : "Connect an agent"} />
    </Popover>
  );
}

/**
 * The shell every demo page sits in: the library's AppLayout, with the demo's real
 * pages in the rail. A group's pages stay open in the side panel while one of them
 * is in front (`panelLocked`), and moving between two groups swaps the panel in place.
 */
export function RiftDemoFrame({ children }: { children: React.ReactNode }) {
  /* Mounted once, in the demo's layout, so the rail, its panel and the assistant hold still between pages; the page in front is read from the path. */
  const pathname = usePathname();
  const { active, section, inSection, trail } = placeOf(pathname);
  /* In a section, the rail marks the section and the page in its panel (the dashboard is the section's own page). */
  const activeKey = section?.id ?? active;
  const activeSubKey = inSection ? (active === section!.id ? `${active}-index` : active) : undefined;
  const { demo, setPendingOrder } = useDemo();
  const { edits, getEvents } = useOrderEdits();
  const router = useRouter();
  const [searching, setSearching] = React.useState(false);
  const { open, setOpen, returnFocusRef } = useChatWidget();
  const paired = demo.connection.status === "paired";
  /* Search's actions: only what the demo really does from anywhere, worded as the controls are. */
  const searchActions = useMemo<CommandPaletteCommand[]>(
    () => [
      paired
        ? { id: "disconnect", label: "Disconnect the agent", icon: "link_off", keywords: ["agent", "mcp", "claude"], onSelect: demo.leave }
        : { id: "connect", label: "Connect an agent", icon: "add_link", keywords: ["agent", "mcp", "claude", "pair"], onSelect: () => void demo.open(getEvents()) },
      { id: "chat", label: "Ask Rift AI", icon: <BrandMark />, keywords: ["chat", "assistant", "ai"], onSelect: () => setOpen(true) },
    ],
    [paired, demo, getEvents, setOpen],
  );
  /* Picking an order shows it on the Sales page, going there first from anywhere else. */
  const showOrder = useCallback(
    (id: string) => {
      setPendingOrder(id);
      if (active !== "orders") router.push(pageOf("orders").path);
    },
    [active, router, setPendingOrder],
  );
  const agentState = useChatAgentState();
  /* When the reader last marked the activity seen: the bell counts what came after. */
  const [seenAt, setSeenAt] = React.useState(0);
  const activity = useActivity(seenAt);
  const sections = useMemo(() => sectionsFor(DEMO.pages), []);
  /* The site's Appearance rows (Theme, Mode, Layout) drive the library shell's own props: the shell is AppLayout, as a consumer's is. */
  const appearance = useAppearanceRailSection();
  const layout = useTemplateLayout();
  const density = useTemplateDensity();
  const width = useTemplateWidth();
  const hydrated = useShellHydrated();
  /* Hydrated with the visitor's own layout: the pre-paint hold, if any, lets go. */
  React.useLayoutEffect(() => {
    if (hydrated) document.documentElement.removeAttribute(PENDING_ATTR);
  }, [hydrated]);
  /* Closing hands focus back to whatever opened it. */
  useEffect(() => {
    if (!open) returnFocusRef.current?.focus();
  }, [open, returnFocusRef]);
  return (
    <>
      {/* The demo sits on the flat page colour, as the templates do: no ambient background behind the shell. */}
      <div data-bg-hidden hidden />
      {/* Before first paint: a visitor whose saved layout, width or density is not the default sees nothing until the page
          has hydrated with theirs, rather than the default flashing first (AppLayout's markup follows the layout, so a class
          swap cannot do it). Visitors on the defaults never wait. */}
      {!hydrated && <script dangerouslySetInnerHTML={{ __html: PENDING_LAYOUT_SCRIPT }} />}
      <AppLayout
        className={styles.shell}
        theme="inherit"
        sections={[...sections, appearance]}
        activeKey={activeKey}
        activeSubKey={activeSubKey}
        /* A Rift demo, so Rift's own mark: in the rail, on the Agent button and in the chat. */
        logo={<BrandMark />}
        logoText={DEMO.label}
        layout={layout}
        width={width === "full" ? "full" : "contained"}
        data-width={width}
        /* The layout is the page: the site's body leaves a docked chat's room to the shell (globals.css). */
        data-page-shell=""
        style={{ "--demo-narrow-width": `${TEMPLATE_NARROW_WIDTH_PX}px` } as React.CSSProperties}
        size={density}
        linkComponent={Link}
        sidebarProps={{
          panelLocked: true,
          /* The way out of the demo is back into the system it is drawn with. */
          footerButton: { label: "Back to Rift", icon: "arrow_back", href: "/" },
        }}
        toolbar={
          <AppToolbar
            leading={<Breadcrumb items={trail} linkComponent={Link} />}
            leadingOverflow="page"
            searchPlacement={layout === "floating" ? "start" : "center"}
            onSearch={() => setSearching(true)}
            actions={[
              /* The bell is the demo's activity: every change, whoever made it, each with its Undo. */
              { id: "activity", icon: "notifications", label: "Activity", badge: activity.unread > 0 ? activity.unread : undefined, panel: <ActivityPanel seenAt={seenAt} onSeen={() => setSeenAt(Date.now())} /> },
              { id: "help", icon: "help", label: "How it works", href: pageOf("how-it-works").path },
            ]}
            linkComponent={Link}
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
        <div className={`${salesStyles.content} ${styles.content}`}>{children}</div>
      </AppLayout>
      <DemoChat surface={layout === "flush" ? "flush" : layout === "inset" ? "inset" : "raised"} />
      <DemoSearch open={searching} onOpenChange={setSearching} pages={allDemoPages(DEMO)} edits={edits} onShowOrder={showOrder} actions={searchActions} />
    </>
  );
}

/** The assistant: the library's ChatLauncher, opened from the bar's Ask AI, docked in the shell's own mode. */
function DemoChat({ surface }: { surface: "raised" | "inset" | "flush" }) {
  /* Unfocused, the composer's note names the page in front, not the template's one page. */
  const { page } = placeOf(usePathname());
  const widget = useMerchantChatWidgetProps(MERCHANT_CHAT_STARTERS, page.title, { title: "Rift AI", logo: <BrandMark /> });
  useToastsClearOfPanel();
  return <ChatLauncher fab={false} label="Ask Rift AI" icon={<BrandMark />} widget={widget} surface={surface} />;
}

/**
 * The demo's Reset: always shown, and confirmed first, because it takes back every
 * change, an agent's included. It runs the board's reset (the orders, the table's
 * opening view, the selection and focus), resets the store when one is open, and
 * starts the assistant on a new conversation. A connected agent stays connected and
 * sees the reset on its next read.
 */
function ResetDemoButton({ reset, changed }: { reset: () => void; changed: boolean }) {
  const { demo } = useDemo();
  const chat = useChatWidget();
  const [confirming, setConfirming] = React.useState(false);
  const paired = demo.connection.status === "paired";
  return (
    <>
      <Button variant="tertiary" size="compact" label="Reset demo" iconLeft="restart_alt" onClick={() => setConfirming(true)} />
      <AlertDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Reset the demo?"
        description={[
          changed ? "Every change to the orders is undone." : "Nothing has changed yet, so the orders stay as they are.",
          "The table goes back to how it opened, and the assistant starts a new conversation.",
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
          setConfirming(false);
        }}
      />
    </>
  );
}

/** The Orders page, inside Sales: the merchant sales board's table, reset through the store when paired. */
export function RiftDemoOrders() {
  const { demo, bridge, pendingOrder, setPendingOrder } = useDemo();
  const { setOpen } = useChatWidget();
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
        onReset={demo.reset}
        figures={false}
        templateBarActions={false}
        renderReset={(reset, changed) => <ResetDemoButton reset={reset} changed={changed} />}
        actions={<ConnectButton />}
        renderHead={(actions) => (
          <DemoPageHeader
            title="Orders"
            description={`${ROW_COUNT.toLocaleString("en-US")} fictional orders. Change them here, ask the assistant, or connect an agent.`}
            actions={actions}
          />
        )}
      />
    </>
  );
}

/** The page head's actions on a dashboard: Reset (the orders, the store and the focus; no table to put back here) and Connect. */
function DashboardActions() {
  const { demo } = useDemo();
  const { reset, edits } = useOrderEdits();
  const { setFocus } = useChatFocus();
  const resetDashboard = useCallback(() => {
    reset();
    demo.reset();
    setFocus(null);
  }, [reset, demo, setFocus]);
  return (
    <>
      <ResetDemoButton reset={resetDashboard} changed={Object.keys(edits).length > 0} />
      <ConnectButton />
    </>
  );
}

/**
 * A group's index page, one recipe for every group: the page head, the group's
 * content (a section's dashboard, a guide's overview), then every page in the group.
 * Sales at /demo/sales, How it works at /demo/how-it-works.
 */
export function RiftDemoGroup({ id, children }: { id: string; children?: React.ReactNode }) {
  const { bridge } = useDemo();
  const section = pageOf(id);
  const { index: Index } = groupViews(id);
  /* A highlight on a figure becomes the assistant's focus. */
  usePageFocus(bridge);
  return (
    <>
      <DemoPageHeader
        title={section.title}
        description={section.description}
        actions={section.kind === "data" ? <DashboardActions /> : undefined}
      />
      {children ?? (Index ? <Index /> : null)}
      <Stack as="section" gap="400" aria-labelledby={`${id}-pages`}>
        <Heading level={2} tier="heading-3" id={`${id}-pages`}>
          {`In ${section.title}`}
        </Heading>
        <LinkList
          linkComponent={Link}
          items={(section.children ?? []).map((child) => ({ href: child.path, label: child.title, sub: child.description, icon: child.icon, newTab: false }))}
        />
      </Stack>
    </>
  );
}

/** Home: the sum of every section, each one's summary under its title and a link to its dashboard. */
export function RiftDemoHome() {
  const { bridge } = useDemo();
  usePageFocus(bridge);
  const home = pageOf("home");
  return (
    <>
      <DemoPageHeader title={home.title} description={home.description} actions={<DashboardActions />} />
      {demoSections(DEMO).map((section) => {
        const { summary: Summary } = groupViews(section.id);
        if (!Summary) throw new Error(`The demo section "${section.id}" feeds Home but has no summary in components/demos/sections.tsx.`);
        return (
          <Stack as="section" key={section.id} gap="400" aria-labelledby={`home-${section.id}`}>
            <Stack direction="row" justify="between" align="baseline" gap="300">
              <Heading level={2} tier="heading-3" id={`home-${section.id}`}>
                {section.title}
              </Heading>
              <RiftLink href={section.path} variant="standalone" size="compact" iconRight="arrow_forward" linkComponent={Link}>
                {`${section.title} dashboard`}
              </RiftLink>
            </Stack>
            <Summary />
          </Stack>
        );
      })}
    </>
  );
}
