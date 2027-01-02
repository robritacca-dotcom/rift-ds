"use client";

/**
 * The family demo's frame: its connection to its own app (rift-ds/app, at
 * /api/demos/family), its chat, the record panel beside the page, and the
 * site's one app shell around its pages. Mounted once from the demo's layout,
 * so the rail, the panel and the chat hold still between pages.
 *
 * It is drawn as the Rift demo's Shop is, from the same parts: TemplateShell and
 * its bar, the docked record panel (recordPanel.tsx) and RecordLink. Where the
 * Shop's rail lists its storefronts, this one lists the family, each a filter
 * of Accounts.
 */

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { trailCrumbs } from "rift-ds/behaviors/useTrail";
import { AppLive, AppProvider, connectApp, useApp, useAppRecords, useAppChatContext } from "rift-ds/app/client";
import { AppControlsProvider, useAppControl } from "rift-ds/behaviors/AppControls";
import { LinkProvider } from "rift-ds/behaviors/LinkProvider";
import { chartRenderers } from "rift-ds/chat/charts";
import { ChatLauncher, ChatProvider, ReaderFocusProvider, useChatAgentState, useChatWidget, useReaderRecord } from "rift-ds/chat";
import "rift-ds/chat/chat.css";
import { Drawer } from "rift-ds/components/Drawer/Drawer";
import { AlertDialog } from "rift-ds/components/AlertDialog/AlertDialog";
import { Button } from "rift-ds/components/Button/Button";
import { IconButton } from "rift-ds/components/IconButton/IconButton";
import BrandMark from "@/components/BrandMark/BrandMark";
import salesStyles from "@/components/demos/orders/orders.module.css";
import shopStyles from "@/components/demos/RiftDemo.module.css";
import { DemoMark } from "@/components/demos/DemoMark";
import { FAMILY_WELCOME } from "./welcome";
import { useDemoSwitcher } from "@/components/demos/demoSwitcher";
import { OpenRecordContext, RecordLink } from "@/components/demos/RecordLink";
import { RecordTabs, useRecordPanel, type PanelRecord } from "@/components/demos/recordPanel";
import TemplateShell from "@/components/templates/TemplateShell/TemplateShell";
import TemplateToolbar from "@/components/templates/TemplateShell/TemplateToolbar";
import { useAppearanceMenus } from "@/components/templates/TemplateShell/appearance-menus";
import { useAppearanceReset } from "@/components/templates/TemplateShell/appearance-reset";
import { useTemplateDensity, useTemplateLayout } from "@/components/templates/TemplateShell/useTemplateLayout";
import { MEMBERS } from "@/data/family-ledger";
import { MERCHANT_CHAT_MODELS, MERCHANT_DEFAULT_MODEL } from "@/lib/chat-model";
import { FAMILY_API, FAMILY_PATH, type AccountValues } from "@/lib/demos/family/features";
import { AccountActions, useAccountParts } from "./FamilyAccounts";
import { ConnectPanel } from "@/components/demos/ConnectPanel";
import { FamilySearch } from "./FamilySearch";
import { startersFor } from "./starters";
import { useFamilyMentions } from "./familyMentions";
import { MemberAvatar } from "./MemberAvatar";
import { BillActions, DocumentActions, RecipientActions, ScheduleActions, TransactionActions, besidePath, recordAt, useBesideParts, type BesideKind } from "./beside";
import { DEBTS_PATH, MORTGAGE_PATH, useMortgageParts } from "./FamilyDebts";
import { FAMILY_REPORTS, REPORTS_PATH, reportPath } from "./reports";

/** The name over both demos, in each one's rail; Shop and Family are the two under it. */
const DEMO_NAME = "Rift demo";
const ACCOUNTS_PATH = `${FAMILY_PATH}/accounts`;
const TRANSACTIONS_PATH = `${ACCOUNTS_PATH}/transactions`;
const EXPENSES_PATH = `${ACCOUNTS_PATH}/expenses`;

const connection = connectApp(`${FAMILY_API}/app`);

const MOVE_PATH = `${FAMILY_PATH}/move`;

const PAGES = [
  { key: "home", label: "Dashboard", icon: "home", href: FAMILY_PATH },
  /* Each its own row of the rail, with no panel between: owner, 2026-12-26. */
  { key: "accounts", label: "Accounts", icon: "account_balance", href: ACCOUNTS_PATH },
  { key: "transactions", label: "Transactions", icon: "receipt_long", href: TRANSACTIONS_PATH },
  /* Where the money goes. The bills that come back are under Move money. */
  /* Every date money moves on: paydays, bills, loan and card payments, scheduled transfers. */
  { key: "calendar", label: "Calendar", icon: "calendar_month", href: `${FAMILY_PATH}/calendar` },
  { key: "expenses", label: "Expenses", icon: "payments", href: EXPENSES_PATH },
  /* Moving money has one home (owner, 2026-12-26): every way of sending it, what repeats, and who is paid. */
  {
    key: "move",
    label: "Move money",
    icon: "swap_horiz",
    href: MOVE_PATH,
    children: [
      { key: "move-index", label: "Send and transfer", icon: "send", href: MOVE_PATH },
      { key: "move-scheduled", label: "Scheduled", icon: "event_repeat", href: `${MOVE_PATH}/scheduled` },
      { key: "move-bills", label: "Bills", icon: "receipt", href: `${MOVE_PATH}/bills` },
      { key: "move-recipients", label: "Recipients", icon: "contacts", href: `${MOVE_PATH}/recipients` },
    ],
  },
  { key: "cards", label: "Cards", icon: "credit_card", href: `${FAMILY_PATH}/cards` },
  { key: "debts", label: "Liabilities", icon: "home_work", href: DEBTS_PATH },
  {
    key: "reports",
    label: "Reports",
    icon: "analytics",
    href: REPORTS_PATH,
    children: [{ key: "reports-index", label: "All reports", icon: "analytics", href: REPORTS_PATH }, ...FAMILY_REPORTS.map((report) => ({ key: `report-${report.id}`, label: report.title, icon: report.icon, href: reportPath(report.id) }))],
  },
  /* Every statement, slip and receipt, across every account. */
  { key: "documents", label: "Documents", icon: "description", href: `${FAMILY_PATH}/documents` },
  { key: "activity", label: "Activity", icon: "history", href: `${FAMILY_PATH}/activity` },
];
/* Every page the search can go to: the rail's own, their sub-pages, and the settings. */
const flat = (rows: readonly { key: string; label: string; icon: string; href: string; children?: readonly { key: string; label: string; icon: string; href: string }[] }[]) => rows.flatMap((row) => (row.children ? row.children : [row]));

/* Whether this browser asked to connect an agent, so the code is shown again on a later visit. */
const PAIRED = "rift-family-mcp";
const SETTINGS_PATH = `${FAMILY_PATH}/settings`;
/* The Shop's Settings, the same: how the app looks, a page a choice, then what the assistant and each agent may do. Reset demo is added last, in the frame, since it is a press. */
const SETTINGS = [
  {
    key: "appearance",
    label: "Appearance",
    icon: "palette",
    href: SETTINGS_PATH,
    children: [
      { key: "settings-theme", label: "Theme", icon: "palette", href: SETTINGS_PATH },
      { key: "settings-background", label: "Background", icon: "wallpaper", href: `${SETTINGS_PATH}/background` },
      { key: "settings-mode", label: "Mode", icon: "contrast", href: `${SETTINGS_PATH}/mode` },
      { key: "settings-layout", label: "Layout", icon: "space_dashboard", href: `${SETTINGS_PATH}/layout` },
    ],
  },
  { key: "permissions", label: "AI permissions", icon: "shield_person", href: `${FAMILY_PATH}/permissions` },
];
/* How it works is two pages, listed under it in the rail: the guide itself, and the demo's spec. */
const SPEC = { key: "spec", label: "Spec", icon: "fact_check", href: `${FAMILY_PATH}/how-it-works/spec` };
const HOW_IT_WORKS = { key: "how-it-works", label: "How it works", icon: "school", href: `${FAMILY_PATH}/how-it-works`, children: [{ key: "how-it-works-guide", label: "How it works", icon: "school", href: `${FAMILY_PATH}/how-it-works` }, SPEC] };
const GET_STARTED = { key: "get-started", label: "Get started", icon: "rocket_launch", href: `${FAMILY_PATH}/get-started` };
const SEARCH_PAGES = [...flat(PAGES), ...flat(SETTINGS), ...HOW_IT_WORKS.children, GET_STARTED];
const firstName = (name: string) => name.split(" ")[0];
/** A member's own dashboard. */
export const memberPath = (id: string) => `${FAMILY_PATH}/people/${id}`;
const SECTIONS = [
  { items: PAGES },
  /* Each member as they chose to be drawn (MemberAvatar), at an icon's size, so the rail matches every other place they are named. */
  { category: "Family", items: MEMBERS.map((member) => ({ key: `member-${member.id}`, label: firstName(member.name), avatar: <MemberAvatar name={member.name} size="icon" />, href: memberPath(member.id) })) },
  /* The same two pages the Shop's rail has: how this demo works, a page of its own, and how to start with the library, each a page of this demo's own. */
  { category: "About", items: [HOW_IT_WORKS, GET_STARTED] },
  /* At the foot of the rail, as the Shop keeps its own. */
  { category: "Settings", items: SETTINGS, placement: "end" as const },
];

const WIDGET = {
  title: "Agent",
  tagline: FAMILY_WELCOME.tagline,
  welcomeDescription: FAMILY_WELCOME.description,
  /* Drawn as the Shop's are: the mark over the line, and the starters a numbered list. */
  welcomeAlign: "center" as const,
  welcomeLogo: <DemoMark demo="family" />,
  showGreeting: false,
  startersLayout: "list" as const,
  startersNumbered: true,
  models: MERCHANT_CHAT_MODELS,
  defaultModel: MERCHANT_DEFAULT_MODEL,
  disclaimer: "A demo over a fictional family. Changes that move money wait for you.",
};

const pageAt = () => "accounts";

export function FamilyFrame({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return (
    <AppProvider connection={connection}>
      <AppControlsProvider>
        <ReaderFocusProvider page={pathname}>
          <ChatProvider endpoint={`${FAMILY_API}/chat`} followups={false} feedback={false} renderers={chartRenderers}>
            <Shell>{children}</Shell>
            <AppLive />
          </ChatProvider>
        </ReaderFocusProvider>
      </AppControlsProvider>
    </AppProvider>
  );
}

function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { state, disconnectAgent } = useApp();
  const { records } = useAppRecords<AccountValues>("accounts");
  const { open, setOpen, returnFocusRef, reset: resetChat } = useChatWidget();
  /* The family's records behind an @ in the composer. */
  const mentions = useFamilyMentions();
  /* The composer names the page the person is on, from the pages the app declared: nothing here lists one. */
  const context = useAppChatContext(pathname);
  /* The starters follow the page: three written for where the person is, revealed afresh when they move. */
  const widget = useMemo(() => {
    const { key, starters } = startersFor(pathname);
    return { ...WIDGET, starters, startersKey: key, mentions, context, contextClearLabel: "Back to the whole page" };
  }, [pathname, mentions, context]);
  const agentState = useChatAgentState();
  const layout = useTemplateLayout();
  const switcher = useDemoSwitcher("family");
  const appearanceMenus = useAppearanceMenus({ background: true, importedTheme: true });
  const panel = useRecordPanel<PanelRecord>({ recordAt, pageAt });
  /* A full page made small again arrives at its list with `?beside=`: the record opens in the panel and the address is tidied. */
  const router = useRouter();
  const asked = useSearchParams().get("beside");
  const { setBeside } = panel;
  useEffect(() => {
    if (!asked) return;
    const [kind, ...rest] = asked.split(":");
    setBeside({ page: kind, id: rest.join(":") });
    router.replace(pathname);
  }, [asked, pathname, router, setBeside]);
  const page = [...PAGES, ...SETTINGS, HOW_IT_WORKS, GET_STARTED].filter((row) => pathname === row.href || pathname.startsWith(`${row.href}/`)).at(-1) ?? PAGES[0];
  /* The member whose dashboard is open, or whose accounts Accounts is narrowed to. */
  const onPerson = MEMBERS.find((row) => pathname === memberPath(row.id));
  /* An account's page ends the trail with the account's own name; a member's view, with theirs. */
  const onPage = recordAt(pathname);
  const opened = onPage ? records?.find((record) => record.id === onPage.id) : undefined;
  const onReport = FAMILY_REPORTS.find((report) => pathname === reportPath(report.id));
  /* The spec ends the trail under How it works, as a report does under Reports. */
  const last = opened?.values.name ?? (pathname === MORTGAGE_PATH ? "Mortgage" : pathname === SPEC.href ? SPEC.label : (onReport?.title ?? null));
  const trail = useMemo(() => (onPerson ? [{ label: "Family", icon: "group" }, { label: firstName(onPerson.name) }] : [{ label: page.label, ...(last ? { href: page.href } : {}), icon: page.icon }, ...(last ? [{ label: last }] : [])]), [page, last, onPerson]);
  useEffect(() => {
    if (!open) returnFocusRef.current?.focus();
  }, [open, returnFocusRef]);
  /* Reset demo, last under Settings as the Shop has it: a press, confirmed first, that starts the visitor a household of their own again. */
  const [confirmingReset, setConfirmingReset] = useState(false);
  const sections = useMemo(() => SECTIONS.map((section) => ("placement" in section && section.placement === "end" ? { ...section, items: [...section.items, { key: "reset", /* reach: control demo.reset */ label: "Reset demo", icon: "restart_alt", onClick: () => setConfirmingReset(true) }] } : section)), []);
  useAppControl({ id: "demo.reset", label: "Reset demo", does: "Asks the reader to confirm starting the whole demo over, as Reset demo in the side rail does.", values: ["press"], value: "", set: () => setConfirmingReset(true) });
  const appearance = useAppearanceReset();
  const reset = async () => {
    /* A new household, from the seed: the app's route hands this browser a new one, and the old is deleted a day after it was last used. */
    await fetch(`${FAMILY_API}/app`, { method: "DELETE" }).catch(() => {});
    window.localStorage.removeItem(PAIRED);
    appearance.reset();
    resetChat();
    window.location.assign(FAMILY_PATH);
  };
  /*
   * The way in for an outside agent, where the Shop's bar has it and by the same panel: a short code the agent joins this household by,
   * through the site's one demo connector (lib/demos/family/bridge.ts). The code is asked for once the person connects, and again on a
   * later visit while they stay connected.
   */
  const [code, setCode] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [refused, setRefused] = useState<string | null>(null);
  const connect = useCallback(() => {
    setConnecting(true);
    setRefused(null);
    fetch(`${FAMILY_API}/code`)
      .then(async (response) => ({ ok: response.ok, body: (await response.json()) as { code?: string; error?: string } }))
      .then(({ ok, body }) => {
        if (ok && body.code) {
          setCode(body.code);
          window.localStorage.setItem(PAIRED, "1");
        } else setRefused(body.error ?? "The demo could not make a code just now. Try again.");
      })
      .catch(() => setRefused("The demo could not make a code just now. Try again."))
      .finally(() => setConnecting(false));
  }, []);
  useEffect(() => {
    if (!window.localStorage.getItem(PAIRED)) return;
    /* After the first paint, as the page's other late reads are: the code is asked for, never read while rendering. */
    const task = setTimeout(connect);
    return () => clearTimeout(task);
  }, [connect]);
  const connected = (state?.agents ?? []).filter((agent) => agent.status === "connected");
  const leave = () => {
    window.localStorage.removeItem(PAIRED);
    setCode(null);
    for (const agent of connected) void disconnectAgent(agent.id);
  };
  const connectAction = {
    label: "MCP",
    icon: code ? "link" : "add_link",
    panelLabel: code ? `Connected over MCP: ${code}` : "Connect an agent over MCP",
    panel: (
      <ConnectPanel
        connection={code ? { status: "paired", code } : connecting ? { status: "opening" } : refused ? { status: "refused", notice: refused, dropped: false } : { status: "local" }}
        agent={connected.length ? { state: "idle", label: `${connected.map((agent) => agent.name).join(", ")} ${connected.length === 1 ? "is" : "are"} connected` } : null}
        onOpen={connect}
        onLeave={leave}
        howItWorks={`${HOW_IT_WORKS.href}#connect`}
        intro="Let an agent such as Claude read and change this household over MCP while you watch. Every change it makes shows here, the ones that move money ask you first, and you can undo it."
        things="the family's money"
      />
    ),
  };
  /* Search, over the app's own records and pages, from the bar and by Cmd+K. A record with a panel opens beside the page; one already open there, and anything with a page of its own, goes to that page. */
  const [searching, setSearching] = useState(false);
  useAppControl({ id: "search.open", label: "Search", does: "Opens or closes the search palette, which finds accounts, people, bills, transactions, pages and actions.", values: ["open", "closed"], value: searching ? "open" : "closed", set: (next) => setSearching(next === "open") });
  const { openRecord, beside: openBeside } = panel;
  const openFound = useCallback(
    (href: string) => {
      const found = recordAt(href);
      const same = found && openBeside && found.page === openBeside.page && found.id === openBeside.id;
      if (found && !same && openRecord(href)) return;
      /* Already open beside the page: an account goes to its own page; anything else has none, so it stays as it is. */
      if (found && same && found.page !== "accounts") return;
      router.push(href);
    },
    [openBeside, openRecord, router],
  );
  const searchActions = useMemo(
    () => [
      { /* reach: control agent.connection */ id: "connect", label: code ? "Show the agent's code" : "Connect an agent", icon: "add_link", keywords: ["agent", "mcp", "claude", "pair", "code"], onSelect: connect },
      { /* reach: control chat.open */ id: "chat", label: "Ask Rift AI", icon: <DemoMark demo="family" />, keywords: ["chat", "assistant", "ai"], onSelect: () => setOpen(true) },
    ],
    [code, connect, setOpen],
  );
  return (
    <>
    <TemplateShell
      background
      appearanceInRail={false}
      sidebar={{ sections, activeKey: onPerson ? `member-${onPerson.id}` : page.key, activeSubKey: page.key === "how-it-works" ? (pathname === SPEC.href ? SPEC.key : "how-it-works-guide") : page.key === "reports" ? (onReport ? `report-${onReport.id}` : "reports-index") : page.key === "move" ? (pathname.endsWith("/scheduled") ? "move-scheduled" : pathname.endsWith("/bills") ? "move-bills" : pathname.endsWith("/recipients") ? "move-recipients" : "move-index") : page.key === "appearance" ? (pathname.endsWith("/background") ? "settings-background" : pathname.endsWith("/mode") ? "settings-mode" : pathname.endsWith("/layout") ? "settings-layout" : "settings-theme") : undefined, panelLocked: true, logo: <BrandMark />, logoText: DEMO_NAME, profile: state ? { name: state.person.name, email: "Parent", actions: SETTINGS.map(({ key, label, icon, href }) => ({ id: key, label, icon, href })) } : undefined, footerButton: { label: "Back to Rift", icon: "arrow_back", href: "/demo" } }}
      /* The way between the demos: each is its own app, and this is all they share with each other. */
      entitySwitcher={switcher}
      assistant={<ChatLauncher fab={false} label="Ask Rift AI" icon={<DemoMark demo="family" />} widget={widget} surface={layout === "flush" ? "flush" : layout === "inset" ? "inset" : "raised"} />}
      frame={{ title: DEMO_NAME }}
      breadcrumb={trail}
      toolbar={
        <TemplateToolbar
          actions={appearanceMenus}
          onSearch={() => setSearching(true)}
          secondaryAction={connectAction}
          chatLabel="Agent"
          chatIcon={<DemoMark demo="family" />}
          chatState={agentState}
          chatExpanded={open}
          onChat={(event) => {
            returnFocusRef.current = event.currentTarget;
            setOpen(!open);
          }}
        />
      }
    >
      {/* Every link to an account opens it beside the page (RecordLink); the panel's own button goes on to its page. */}
      <OpenRecordContext.Provider value={panel.openRecord}>
        <LinkProvider linkComponent={RecordLink}>
          {/* The Shop's own content column (RiftDemo.module.css): a page's blocks stand a --gap-1000 apart, a section's heading --gap-500 over what it heads. */}
          <div className={`${salesStyles.content} ${shopStyles.content}`}>{children}</div>
          <AccountPanel beside={panel.beside} steps={panel.besideTrail} openRecord={panel.openRecord} place={{ label: onPerson ? firstName(onPerson.name) : (last ?? page.label), icon: page.icon }} onClose={() => panel.setBeside(null)} looking={panel.beside ?? onPage} />
        </LinkProvider>
      </OpenRecordContext.Provider>
    </TemplateShell>
      <FamilySearch open={searching} onOpenChange={setSearching} pages={SEARCH_PAGES} onOpen={openFound} actions={searchActions} />
      <AlertDialog /* person only: starting over cannot be undone, so the yes is theirs. The control demo.reset asks for it */
        open={confirmingReset}
        onOpenChange={setConfirmingReset}
        title="Reset the demo?"
        description="Every change you made to the family's records is undone, the assistant starts a new conversation, and the theme and every appearance setting go back to how they started. An agent you connected needs connecting again."
        confirmLabel="Reset demo"
        cancelLabel="Keep going"
        tone="destructive"
        onConfirm={() => void reset()}
      />
    </>
  );
}

/** What is open beside the page: an account or the mortgage under tabs with its actions at the foot, or a record with no page of its own (beside.tsx). */
function AccountPanel({ beside, steps, openRecord, place, onClose, looking }: { beside: PanelRecord | null; /** Every record opened in the panel, in order, ending on the one in view. */ steps: readonly PanelRecord[]; openRecord: (href: string, how?: "open" | "into") => boolean; /** The page behind the panel: the trail's first level. */ place: { label: string; icon: string }; onClose: () => void; looking: PanelRecord | null }) {
  const density = useTemplateDensity();
  const router = useRouter();
  const pathname = usePathname();
  const { records: everyAccount } = useAppRecords<AccountValues>("accounts");
  const [shown, setShown] = useState(beside);
  const [tab, setTab] = useState<string | null>(null);
  if (beside && beside !== shown) setShown(beside);
  const record = beside ?? shown;
  const account = record?.page === "accounts" ? record.id : null;
  const accountParts = useAccountParts(account === "mortgage" ? null : account, density, true);
  const mortgageParts = useMortgageParts(density);
  const otherParts = useBesideParts(account ? null : record, density);
  const parts = account === "mortgage" ? mortgageParts : account ? accountParts : otherParts;
  const seen = useAccountParts(looking?.id ?? null, density, true);
  /* The open account, in the panel or on its own page, is what the reader points at: "this account" means it. */
  useReaderRecord(looking && seen ? { id: looking.id, label: seen.title, kind: "account" } : null);
  /* Where the record's full page is, when it has one. The mortgage's is the house and the whole schedule. */
  const page = !record ? null : record.page === "accounts" ? (record.id === "mortgage" ? MORTGAGE_PATH : `${ACCOUNTS_PATH}/${record.id}`) : record.page === "reports" ? reportPath(record.id) : null;
  const openPage = useCallback(() => page && router.push(page), [page, router]);
  /* A link pressed inside the panel adds to its trail; the trail's first level is the page behind it, and pressing that closes the panel. */
  const openWithin = useCallback((href: string) => (href === pathname ? (onClose(), true) : openRecord(href, "into")), [openRecord, pathname, onClose]);
  const trail = useMemo(() => {
    const named = (step: PanelRecord) => (record && step.page === record.page && step.id === record.id && parts ? parts.title : step.page === "accounts" ? (everyAccount?.find((account) => account.id === step.id)?.values.name ?? step.id) : step.id);
    const at = (step: PanelRecord) => (step.page === "accounts" ? `${ACCOUNTS_PATH}/${step.id}` : besidePath(step.page as BesideKind, step.id));
    return [{ label: place.label, href: pathname, icon: place.icon }, ...trailCrumbs(steps, { label: named, href: at })];
  }, [steps, place, pathname, record, parts, everyAccount]);
  return (
    <OpenRecordContext.Provider value={openWithin}>
      <Drawer
        open={Boolean(beside && parts)}
        onOpenChange={(next) => !next && onClose()}
        layout="docked"
        breadcrumb={trail}
        breadcrumbLabel="Records opened in this panel"
        linkComponent={RecordLink}
        title={parts?.title ?? ""}
        description={parts?.description}
        closeLabel="Close panel"
        actions={page ? <IconButton /* reach: tool open_page */ /* density: compact by design, beside the panel's compact close */ size="compact" variant="tertiary" tone="neutral" icon="open_in_full" label="Open the full page" onClick={openPage} /> : undefined}
        footer={
          !record ? undefined : record.page === "accounts" ? (
            <AccountActions key={record.id} id={record.id} shown={2} />
          ) : record.page === "bills" ? (
            <BillActions key={record.id} id={record.id} />
          ) : record.page === "documents" ? (
          <DocumentActions key={record.id} id={record.id} />
        ) : record.page === "schedules" ? (
          <ScheduleActions key={record.id} id={record.id} />
        ) : record.page === "recipients" ? (
          <RecipientActions key={record.id} id={record.id} />
        ) : record.page === "transactions" ? (
            <TransactionActions key={record.id} id={record.id} />
          ) : record.page === "reports" ? (
            <Button /* reach: tool open_page */ size={density} variant="primary" iconLeft="open_in_full" onClick={openPage}>
              Open report
            </Button>
          ) : undefined
        }
      >
        {parts ? <RecordTabs key={`${record!.page}-${record!.id}`} parts={parts} size={density} tab={tab} onTabChange={setTab} /> : null}
      </Drawer>
    </OpenRecordContext.Provider>
  );
}
