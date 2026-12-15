"use client";

/**
 * The Rift demo: a small business's sales dashboard that the page, its own chat
 * and an agent over MCP can all change. It is composed, not copied: the Sales
 * page's body is the merchant sales template's (SalesBoard), its chat is the
 * template's (MerchantChatProvider over /api/merchant-chat), its edits the
 * template's provider (OrderEditsProvider), and the shell is the site's one app
 * shell, TemplateShell (the library's AppLayout, the Appearance rows driving its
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

import React, { useCallback, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import { ChatLauncher, ChatWidget, useChatAgentState, useChatWidget, type ChatModelOption } from "rift-ds/chat";
import "rift-ds/chat/chat.css";
import type { BreadcrumbItem } from "rift-ds/components/Breadcrumb/Breadcrumb";
import type { AppSidebarSection } from "rift-ds/components/AppSidebar/AppSidebar";
import { Button } from "rift-ds/components/Button/Button";
import { Popover } from "rift-ds/components/Popover/Popover";
import { Stack } from "rift-ds/components/Stack/Stack";
import { AlertDialog } from "rift-ds/components/AlertDialog/AlertDialog";
import { PageHeader, type PageHeaderProps } from "rift-ds/components/PageHeader/PageHeader";
import { useToast } from "rift-ds/components/Toast/Toast";
import { MOTION_ACTION_DISMISS_MS } from "rift-ds/tokens/motion";
import { MerchantChatProvider, useMerchantChatWidgetProps, useToastsClearOfPanel, type OpenPage, type TableBridge } from "@/components/templates/MerchantSales/MerchantChat";
import TemplateShell from "@/components/templates/TemplateShell/TemplateShell";
import TemplateToolbar from "@/components/templates/TemplateShell/TemplateToolbar";
import { useTemplateDensity, useTemplateLayout } from "@/components/templates/TemplateShell/useTemplateLayout";
import { useTrailInBar } from "@/components/templates/TemplateShell/context";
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
import { HomeInsights } from "./HomeInsights";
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
  /* The trail starts at the section the page sits in (Home is a place of its own, not a parent), then the page as the side panel names it: a section's index is its row there ("Dashboard", "Overview"), since the two are the same page. */
  const trail: BreadcrumbItem[] = inSection
    ? [
        { label: section!.title, href: section!.path },
        { label: active === section!.id ? indexLabel(section!) : page.title },
      ]
    : [{ label: page.title }];
  return { active, page, section, inSection, trail };
}

/**
 * A demo page's header: PageHeader with the page's trail, shown in the page only while
 * the app bar has given it up (its `leadingOverflow="page"`: too tight to show it whole,
 * and always on a phone), so the trail is always whole in exactly one place.
 */
export function DemoPageHeader(props: Omit<PageHeaderProps, "breadcrumb" | "breadcrumbFromBar" | "linkComponent">) {
  const { trail } = placeOf(usePathname());
  return <PageHeader {...props} breadcrumb={trail} breadcrumbFromBar={useTrailInBar()} linkComponent={Link} />;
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


type Store = ReturnType<typeof useDemoStore>;

type DemoValue = {
  demo: Store;
  bridge: React.RefObject<TableBridge | null>;
  /** An order the search asked the Sales page to show, applied once its table is there. */
  pendingOrder: string | null;
  setPendingOrder: (id: string | null) => void;
  /** What the assistant asked to run on the orders table once its page has drawn it (openPage). */
  pendingRun: ((table: TableBridge) => void) | null;
  setPendingRun: (run: ((table: TableBridge) => void) | null) => void;
  /** Takes the reader to the orders table, then runs this on it once drawn. */
  openPage: OpenPage;
  /** Takes the reader to these orders: the Orders page, filtered to them, the rows pulsing. */
  showChange: (ids: string[]) => void;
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
  const [pendingRun, setPendingRunState] = React.useState<((table: TableBridge) => void) | null>(null);
  const setPendingRun = useCallback((run: ((table: TableBridge) => void) | null) => setPendingRunState(() => run), []);
  const router = useRouter();
  /* The assistant takes the reader to a page, then runs this on its table once drawn: a "show" asked for elsewhere, an undo, an Open link. */
  const openPage = useCallback<OpenPage>(
    (path, run) => {
      if (run) setPendingRun(run);
      if (path !== pathname) router.push(path);
    },
    [pathname, router, setPendingRun],
  );
  const showChange = useCallback(
    (ids: string[]) =>
      openPage(pageOf("orders").path, (table) => {
        table.applyView(nextView(table.view, { search: "", filters: [{ column: "orderId", operator: "isAnyOf", value: ids }], sorts: null, visibleColumns: null, pinnedColumns: null, grouping: [], density: null }));
        requestAnimationFrame(() => requestAnimationFrame(() => flashRows(ids, { scroll: true })));
      }),
    [openPage],
  );
  const value = useMemo(
    () => ({ demo, bridge, pendingOrder, setPendingOrder, pendingRun, setPendingRun, openPage, showChange }),
    [demo, pendingOrder, pendingRun, setPendingRun, openPage, showChange],
  );
  return (
    <DemoContext.Provider value={value}>
      <OrderEditsProvider store={demo.store ?? undefined}>
        <MerchantChatProvider bridge={bridge} storeCode={storeCode} assistant="Rift AI" pageTitle={pageTitle} openPage={openPage}>
          <AgentEffects />
          {children}
        </MerchantChatProvider>
      </OrderEditsProvider>
    </DemoContext.Provider>
  );
}

/** What reaches the page from an agent while paired: its changes, the views it asks for, and the page's report back. */
function AgentEffects() {
  const { demo, bridge, openPage, showChange } = useDemo();
  const { toast, dismiss } = useToast();
  const { store, onRemote, onShow, shown, report, connection } = demo;

  /* What an agent changed lands as one toast per arrival, however many steps: who, what, a Show to the orders it touched and one Undo for all of it.
     Its timer holds while the reader is away (holdWhileAway), so it is there when they look back from the agent's reply. */
  useEffect(
    () =>
      onRemote((batch) => {
        const who = batch[0].client ?? "Your agent";
        const say = (entry: (typeof batch)[number]) => `${entry.count.toLocaleString("en-US")} ${entry.count === 1 ? "order" : "orders"} ${ORDER_ACTIONS[entry.action].done}`;
        const made = batch.filter((entry) => !entry.undone);
        const undid = batch.filter((entry) => entry.undone);
        const ids = [...new Set(batch.flatMap((entry) => entry.ids))];
        const description = [made.length ? `${who} changed this page: ${made.map(say).join(", then ")}.` : "", undid.length ? `${who} undid: ${undid.map(say).join(", then ")}.` : ""].filter(Boolean).join(" ");
        const toastId = toast({
          variant: made.length ? "positive" : "info",
          description,
          duration: MOTION_ACTION_DISMISS_MS,
          holdWhileAway: true,
          action: (
            <Stack direction="row" gap="200">
              {ids.length ? (
                <Button
                  /* density: compact by design, a toast's action */
                  variant="secondary"
                  tone="neutral"
                  size="compact"
                  label="Show"
                  onClick={() => {
                    showChange(ids);
                    dismiss(toastId);
                  }}
                />
              ) : null}
              {made.length ? (
                <Button
                  /* density: compact by design, a toast's action */
                  variant="secondary"
                  tone="neutral"
                  size="compact"
                  iconLeft="undo"
                  label="Undo"
                  onClick={() => {
                    for (const entry of [...made].reverse()) if (entry.id) store?.undo(entry.id, "bar");
                    dismiss(toastId);
                  }}
                />
              ) : null}
            </Stack>
          ),
        });
      }),
    [onRemote, toast, dismiss, store, showChange],
  );

  /* A view an agent asked for is applied to the table once; off the table's page, the reader is taken to it first, as the assistant's own "show" does. */
  useEffect(
    () =>
      onShow((request) => {
        const table = bridge.current;
        if (table) table.applyView(nextView(table.view, request.view));
        else openPage(pageOf("orders").path, (drawn) => drawn.applyView(nextView(drawn.view, request.view)));
        shown(request.id);
      }),
    [onShow, shown, bridge, openPage],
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
  /* A page head action: it follows the rail's Density row. */
  const density = useTemplateDensity();
  return (
    <Popover
      /* density: compact by design, the Connect panel it holds is */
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
      <Button variant={paired ? "secondary" : "primary"} size={density} iconLeft={paired ? "link" : "add_link"} label={paired ? `Connected: ${demo.code}` : "Connect an agent"} />
    </Popover>
  );
}

/**
 * The shell every demo page sits in: TemplateShell (the library's AppLayout), with the demo's real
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
  const { demo, setPendingOrder, showChange } = useDemo();
  const { edits, getEvents } = useOrderEdits();
  const router = useRouter();
  const [searching, setSearching] = React.useState(false);
  const { open, setOpen, returnFocusRef, view, setView } = useChatWidget();
  /* Experiment: on Home the chat is the page (inline) until the reader collapses it to the dock; expanding the dock on Home brings it back inline. */
  const onHome = active === "home";
  const [homeDocked, setHomeDocked] = React.useState(false);
  const inlineOnHome = onHome && !homeDocked;
  /* Inline is the widget's full view, seated in the page rather than over it, so its top-right toggle reads as collapse. */
  useEffect(() => {
    if (!inlineOnHome) return;
    setOpen(true);
    setView("full");
  }, [inlineOnHome, setOpen, setView]);
  /* The widget's own toggle moves the chat between the page and the dock. */
  const lastView = useRef(view);
  useEffect(() => {
    const was = lastView.current;
    lastView.current = view;
    if (!onHome || was === view) return;
    if (was === "full" && view === "panel") setHomeDocked(true);
    if (was === "panel" && view === "full") setHomeDocked(false);
  }, [view, onHome]);
  /* Leaving Home with the chat inline takes it along in the dock, not as a takeover of the next page. */
  const wasInline = useRef(inlineOnHome);
  useEffect(() => {
    if (wasInline.current && !onHome) setView("panel");
    wasInline.current = inlineOnHome;
  }, [onHome, inlineOnHome, setView]);
  /* The widget's props, worked out once: the starters a model writes for them are one request, which two callers would race. */
  const widget = useDemoWidgetProps();
  /* The phone drawer, held here so its Agent row can close it as the chat opens. */
  const [drawerOpen, setDrawerOpen] = React.useState(false);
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
  /* The chat docks in the shell's own mode. */
  const layout = useTemplateLayout();
  /* Closing hands focus back to whatever opened it. */
  useEffect(() => {
    if (!open) returnFocusRef.current?.focus();
  }, [open, returnFocusRef]);
  return (
    <>
      {/* The site's one app shell, AppLayout underneath, as every template's is. */}
      <TemplateShell
        sidebar={{
          sections,
          activeKey,
          activeSubKey,
          /* A Rift demo, so Rift's own mark: in the rail, on the Agent button and in the chat. */
          logo: <BrandMark />,
          logoText: DEMO.label,
          panelLocked: true,
          /* The way out of the demo is back into the system it is drawn with. */
          footerButton: { label: "Back to Rift", icon: "arrow_back", href: "/" },
          drawerOpen,
          onDrawerOpenChange: setDrawerOpen,
          /* The bar's Agent button, pinned at the foot of the phone drawer on every level; only while the drawer is open, as the wide rail has the bar's. */
          footerAction: drawerOpen ? (
            <Button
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
        assistant={<DemoChat widget={widget} hidden={inlineOnHome} surface={layout === "flush" ? "flush" : layout === "inset" ? "inset" : "raised"} />}
        frame={{ title: DEMO.label }}
        breadcrumb={trail}
        toolbar={
          <TemplateToolbar
            onSearch={() => setSearching(true)}
            actions={[
              /* The bell is the demo's activity: every change, whoever made it, each with its Undo. */
              { id: "activity", icon: "notifications", label: "Activity", badge: activity.unread > 0 ? activity.unread : undefined, panel: <ActivityPanel seenAt={seenAt} onSeen={() => setSeenAt(Date.now())} onShow={showChange} /> },
              { id: "help", icon: "help", label: "How it works", href: pageOf("how-it-works").path },
            ]}
            chatLabel="Agent"
            chatIcon={<BrandMark />}
            chatState={agentState}
            chatExpanded={open}
            /* Inline on Home the chat is already the page, so the bar has no Agent button. */
            onChat={
              inlineOnHome
                ? undefined
                : (event) => {
                    returnFocusRef.current = event.currentTarget;
                    setOpen(!open);
                  }
            }
          />
        }
      >
        <div className={`${salesStyles.content} ${styles.content}`}>
          <HomeChatInline.Provider value={inlineOnHome ? widget : null}>{children}</HomeChatInline.Provider>
        </div>
      </TemplateShell>
      <DemoSearch open={searching} onOpenChange={setSearching} pages={allDemoPages(DEMO)} edits={edits} onShowOrder={showOrder} actions={searchActions} />
    </>
  );
}

/** Experiment: the models Rift AI offers, the two /api/merchant-chat serves (its `models`), shared by the panel's picker and Home's. */
const RIFT_DEMO_MODELS: ChatModelOption[] = [
  { value: "sonnet", id: "claude-sonnet-5-5", label: "Sonnet 5.5", description: "More depth for harder questions.", adaptiveThinking: true },
  { value: "haiku", id: "claude-haiku-5-5", label: "Haiku 5.5", description: "Fast answers, the everyday pick.", adaptiveThinking: true },
];
const RIFT_DEMO_DEFAULT_MODEL = "sonnet";

/** Experiment: Home's chat while it is inline (the page) rather than in the dock: the widget's props, or null while it is docked. */
const HomeChatInline = React.createContext<ReturnType<typeof useDemoWidgetProps> | null>(null);

/** The assistant's widget props, one source for the dock and Home's inline chat. */
function useDemoWidgetProps() {
  /* Unfocused, the composer's note names the page in front, not the template's one page. */
  const { page } = placeOf(usePathname());
  /* The assistant is Rift AI; its panel is headed Agent, as the bar's button is. */
  return { ...useMerchantChatWidgetProps(MERCHANT_CHAT_STARTERS, page.title, { title: "Rift AI", logo: <BrandMark /> }), title: "Agent", models: RIFT_DEMO_MODELS, defaultModel: RIFT_DEMO_DEFAULT_MODEL };
}

/** The assistant: the library's ChatLauncher, opened from the bar's Ask AI, docked in the shell's own mode. Hidden while Home holds the chat inline. */
function DemoChat({ widget, surface, hidden }: { widget: ReturnType<typeof useDemoWidgetProps>; surface: "raised" | "inset" | "flush"; hidden: boolean }) {
  useToastsClearOfPanel();
  return <ChatLauncher fab={false} label="Ask Rift AI" icon={<BrandMark />} widget={widget} surface={surface} hidden={hidden} />;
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
  /* A page head action: it follows the rail's Density row. */
  const density = useTemplateDensity();
  const paired = demo.connection.status === "paired";
  return (
    <>
      <Button variant="tertiary" size={density} label="Reset demo" iconLeft="restart_alt" onClick={() => setConfirming(true)} />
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
  const { demo, bridge, pendingOrder, setPendingOrder, pendingRun, setPendingRun } = useDemo();
  const { setOpen } = useChatWidget();

  /* What the assistant asked of the table from another page: run once the table's rows are there. */
  useEffect(() => {
    if (!pendingRun) return;
    const timer = setInterval(() => {
      const table = bridge.current;
      if (!table || table.totalCount === 0) return;
      clearInterval(timer);
      setPendingRun(null);
      pendingRun(table);
    }, SHOW_ORDER_CHECK);
    return () => clearInterval(timer);
  }, [pendingRun, setPendingRun, bridge]);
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

/**
 * Experiment: Home's chat, the real widget seated in the page. It is the same
 * conversation the dock shows (ChatProvider holds it), drawn in the widget's
 * full view: sending carries on here as full screen would, and the header's
 * collapse toggle hands it to the dock, leaving Home a plain dashboard.
 */
function HomeChat({ widget, motion, onLeft }: { widget: ReturnType<typeof useDemoWidgetProps>; motion?: "enter" | "leave"; onLeft?: () => void }) {
  const { turns } = useChatWidget();
  return (
    <div
      className={styles.homeChat}
      data-talking={turns.length > 0 || undefined}
      data-motion={motion}
      /* Leaving, it stays mounted until its fade and fold end, then goes. Only its own animation counts, not the widget's inside it. */
      onAnimationEnd={(event) => {
        if (motion === "leave" && event.target === event.currentTarget) onLeft?.();
      }}
    >
      <ChatWidget {...widget} disclaimer="" closeEnabled={false} placementEnabled={false} />
    </div>
  );
}

/** Home: the sum of every section, each one's summary under its title and a link to its dashboard. */
export function RiftDemoHome() {
  const { bridge } = useDemo();
  usePageFocus(bridge);
  const widget = React.useContext(HomeChatInline);
  const inline = widget !== null;
  const { turns, open, view } = useChatWidget();
  /* Mounted once the frame has the chat open in its full view, so the widget first paints as it will stay. */
  const seated = inline && open && view === "full";
  /* Collapsing, the chat fades and folds away while the dashboard rises into its place; expanding back, it grows in above it. The first seating on arrival only fades, as the widget's own welcome does. */
  const lastWidget = useRef(widget);
  if (widget) lastWidget.current = widget;
  const [leaving, setLeaving] = React.useState(false);
  const [grow, setGrow] = React.useState(false);
  const wasSeated = useRef(seated);
  useEffect(() => {
    const was = wasSeated.current;
    wasSeated.current = seated;
    if (was && !seated) {
      setLeaving(true);
      setGrow(true);
    }
    if (seated) setLeaving(false);
  }, [seated]);
  /* Once the conversation starts, the chat is the page, as full screen is; the dashboard comes back when it is collapsed to the dock. */
  const talking = inline && turns.length > 0;
  return (
    <div className={styles.home} data-inline={inline || undefined}>
      {widget && seated && <HomeChat widget={widget} motion={grow ? "enter" : undefined} />}
      {!seated && leaving && lastWidget.current && <HomeChat widget={lastWidget.current} motion="leave" onLeft={() => setLeaving(false)} />}
      {!talking &&
        demoSections(DEMO).map((section) => {
        const { summary: Summary } = groupViews(section.id);
        if (!Summary) throw new Error(`The demo section "${section.id}" feeds Home but has no summary in components/demos/sections.tsx.`);
        return (
          <Stack as="section" key={section.id} gap="400" aria-labelledby={`home-${section.id}`}>
            <Stack direction="row" justify="between" align="baseline" gap="300">
              <Heading level={2} tier="heading-3" id={`home-${section.id}`}>
                {section.title}
              </Heading>
              <RiftLink /* density: compact by design, on a section heading's line */ href={section.path} variant="standalone" size="compact" iconRight="arrow_forward" linkComponent={Link}>
                {`${section.title} dashboard`}
              </RiftLink>
            </Stack>
            <Summary />
          </Stack>
        );
      })}
      {!talking && <HomeInsights />}
    </div>
  );
}
