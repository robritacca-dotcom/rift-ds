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
import { AppLive, AppProvider, connectApp, useApp, useAppRecords } from "rift-ds/app/client";
import { AppControlsProvider } from "rift-ds/behaviors/AppControls";
import { LinkProvider } from "rift-ds/behaviors/LinkProvider";
import { ChatLauncher, ChatProvider, ReaderFocusProvider, useChatAgentState, useChatWidget, useReaderRecord } from "rift-ds/chat";
import "rift-ds/chat/chat.css";
import { Drawer } from "rift-ds/components/Drawer/Drawer";
import { Button } from "rift-ds/components/Button/Button";
import { IconButton } from "rift-ds/components/IconButton/IconButton";
import BrandMark from "@/components/BrandMark/BrandMark";
import salesStyles from "@/components/demos/orders/orders.module.css";
import shopStyles from "@/components/demos/RiftDemo.module.css";
import { useDemoSwitcher } from "@/components/demos/demoSwitcher";
import { OpenRecordContext, RecordLink } from "@/components/demos/RecordLink";
import { RecordTabs, useRecordPanel, type PanelRecord } from "@/components/demos/recordPanel";
import TemplateShell from "@/components/templates/TemplateShell/TemplateShell";
import TemplateToolbar from "@/components/templates/TemplateShell/TemplateToolbar";
import { useAppearanceMenus } from "@/components/templates/TemplateShell/appearance-menus";
import { useTemplateDensity, useTemplateLayout } from "@/components/templates/TemplateShell/useTemplateLayout";
import { MEMBERS } from "@/data/family-ledger";
import { MERCHANT_CHAT_MODELS, MERCHANT_DEFAULT_MODEL } from "@/lib/chat-model";
import { FAMILY_API, FAMILY_PATH, type AccountValues } from "@/lib/demos/family/features";
import { AccountActions, useAccountParts } from "./FamilyAccounts";
import { startersFor } from "./starters";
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
const SETTINGS = [{ key: "permissions", label: "AI permissions", icon: "shield_person", href: `${FAMILY_PATH}/permissions` }];
const firstName = (name: string) => name.split(" ")[0];
/** A member's own dashboard. */
export const memberPath = (id: string) => `${FAMILY_PATH}/people/${id}`;
const SECTIONS = [
  { items: PAGES },
  /* Each member as they chose to be drawn (MemberAvatar), at an icon's size, so the rail matches every other place they are named. */
  { category: "Family", items: MEMBERS.map((member) => ({ key: `member-${member.id}`, label: firstName(member.name), avatar: <MemberAvatar name={member.name} size="icon" />, href: memberPath(member.id) })) },
  /* The same two pages the Shop's rail has: how the demos are built, and how to start with the library. They are the Rift demo's own pages, shared by both demos, so they open in its shell. */
  { category: "About", items: [{ key: "how-it-works", label: "How it works", icon: "school", href: "/demo/how-it-works" }, { key: "get-started", label: "Get started", icon: "rocket_launch", href: "/demo/get-started" }] },
  /* At the foot of the rail, as the Shop keeps its own. */
  { category: "Settings", items: SETTINGS, placement: "end" as const },
];

const WIDGET = {
  title: "Agent",
  tagline: "What do you want to know about the family's money?",
  /* Drawn as the Shop's are: the mark over the line, and the starters a numbered list. */
  welcomeAlign: "center" as const,
  welcomeLogo: <BrandMark />,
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
          <ChatProvider endpoint={`${FAMILY_API}/chat`} followups={false} feedback={false}>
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
  const { state } = useApp();
  const { records } = useAppRecords<AccountValues>("accounts");
  const { open, setOpen, returnFocusRef } = useChatWidget();
  /* The starters follow the page: three written for where the person is, revealed afresh when they move. */
  const widget = useMemo(() => {
    const { key, starters } = startersFor(pathname);
    return { ...WIDGET, starters, startersKey: key };
  }, [pathname]);
  const agentState = useChatAgentState();
  const layout = useTemplateLayout();
  const switcher = useDemoSwitcher("family");
  const appearanceMenus = useAppearanceMenus({ background: true });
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
  const page = [...PAGES, ...SETTINGS].filter((row) => pathname === row.href || pathname.startsWith(`${row.href}/`)).at(-1) ?? PAGES[0];
  /* The member whose dashboard is open, or whose accounts Accounts is narrowed to. */
  const onPerson = MEMBERS.find((row) => pathname === memberPath(row.id));
  /* An account's page ends the trail with the account's own name; a member's view, with theirs. */
  const onPage = recordAt(pathname);
  const opened = onPage ? records?.find((record) => record.id === onPage.id) : undefined;
  const onReport = FAMILY_REPORTS.find((report) => pathname === reportPath(report.id));
  const last = opened?.values.name ?? (pathname === MORTGAGE_PATH ? "Mortgage" : (onReport?.title ?? null));
  const trail = useMemo(() => (onPerson ? [{ label: "Family", icon: "group" }, { label: firstName(onPerson.name) }] : [{ label: page.label, ...(last ? { href: page.href } : {}), icon: page.icon }, ...(last ? [{ label: last }] : [])]), [page, last, onPerson]);
  useEffect(() => {
    if (!open) returnFocusRef.current?.focus();
  }, [open, returnFocusRef]);
  return (
    <TemplateShell
      background
      appearanceInRail={false}
      sidebar={{ sections: SECTIONS, activeKey: onPerson ? `member-${onPerson.id}` : page.key, activeSubKey: page.key === "reports" ? (onReport ? `report-${onReport.id}` : "reports-index") : page.key === "move" ? (pathname.endsWith("/scheduled") ? "move-scheduled" : pathname.endsWith("/bills") ? "move-bills" : pathname.endsWith("/recipients") ? "move-recipients" : "move-index") : undefined, panelLocked: true, logo: <BrandMark />, logoText: DEMO_NAME, profile: state ? { name: state.person.name, email: "Parent", actions: SETTINGS.map(({ key, label, icon, href }) => ({ id: key, label, icon, href })) } : undefined, footerButton: { label: "Back to Rift", icon: "arrow_back", href: "/demo" } }}
      /* The way between the demos: each is its own app, and this is all they share with each other. */
      entitySwitcher={switcher}
      assistant={<ChatLauncher fab={false} label="Ask Rift AI" icon={<BrandMark />} widget={widget} surface={layout === "flush" ? "flush" : layout === "inset" ? "inset" : "raised"} />}
      frame={{ title: DEMO_NAME }}
      breadcrumb={trail}
      toolbar={
        <TemplateToolbar
          actions={appearanceMenus}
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
      {/* Every link to an account opens it beside the page (RecordLink); the panel's own button goes on to its page. */}
      <OpenRecordContext.Provider value={panel.openRecord}>
        <LinkProvider linkComponent={RecordLink}>
          {/* The Shop's own content column (RiftDemo.module.css): a page's blocks stand a --gap-1000 apart, a section's heading --gap-500 over what it heads. */}
          <div className={`${salesStyles.content} ${shopStyles.content}`}>{children}</div>
          <AccountPanel beside={panel.beside} steps={panel.besideTrail} openRecord={panel.openRecord} place={{ label: onPerson ? firstName(onPerson.name) : (last ?? page.label), icon: page.icon }} onClose={() => panel.setBeside(null)} looking={panel.beside ?? onPage} />
        </LinkProvider>
      </OpenRecordContext.Provider>
    </TemplateShell>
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
