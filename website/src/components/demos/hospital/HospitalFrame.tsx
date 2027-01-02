"use client";

/**
 * The hospital demo's frame: its connection to its own app (rift-ds/app, at
 * /api/demos/hospital), its chat, the record panel beside the page, and the
 * site's one app shell around its pages. Mounted once from the demo's layout,
 * so the rail, the panel and the chat hold still between pages. It is drawn
 * from the same parts as the other demos: TemplateShell and its bar, the
 * docked record panel (recordPanel.tsx) and RecordLink.
 */

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { trailCrumbs } from "rift-ds/behaviors/useTrail";
import { AppLive, AppProvider, connectApp, useApp, useAppRecords, useAppChatContext } from "rift-ds/app/client";
import { AppControlsProvider, useAppControl } from "rift-ds/behaviors/AppControls";
import { LinkProvider } from "rift-ds/behaviors/LinkProvider";
import { chartRenderers } from "rift-ds/chat/charts";
import { APP_RECORD_CARD_KIND, ChatLauncher, ChatProvider, ReaderFocusProvider, useChatAgentState, useChatWidget, useReaderRecord, type AppRecordCardProps } from "rift-ds/chat";
import "rift-ds/chat/chat.css";
import { AlertDialog } from "rift-ds/components/AlertDialog/AlertDialog";
import { Drawer } from "rift-ds/components/Drawer/Drawer";
import { IconButton } from "rift-ds/components/IconButton/IconButton";
import BrandMark from "@/components/BrandMark/BrandMark";
import { ConnectPanel } from "@/components/demos/ConnectPanel";
import salesStyles from "@/components/demos/orders/orders.module.css";
import shopStyles from "@/components/demos/RiftDemo.module.css";
import { DemoMark } from "@/components/demos/DemoMark";
import { HOSPITAL_WELCOME } from "./welcome";
import { useDemoSwitcher } from "@/components/demos/demoSwitcher";
import { OpenRecordContext, RecordLink } from "@/components/demos/RecordLink";
import { RecordStack, useRecordPanel, type PanelRecord } from "@/components/demos/recordPanel";
import TemplateShell from "@/components/templates/TemplateShell/TemplateShell";
import TemplateToolbar from "@/components/templates/TemplateShell/TemplateToolbar";
import { useAppearanceMenus } from "@/components/templates/TemplateShell/appearance-menus";
import { useAppearanceReset } from "@/components/templates/TemplateShell/appearance-reset";
import { useTemplateDensity, useTemplateLayout } from "@/components/templates/TemplateShell/useTemplateLayout";
import { MERCHANT_CHAT_MODELS, MERCHANT_DEFAULT_MODEL } from "@/lib/chat-model";
import { HOSPITAL_API, HOSPITAL_PATH, SIGNED_IN, type PatientValues, type VisitValues } from "@/lib/demos/hospital/features";
import { HospitalSearch } from "./HospitalSearch";
import { HospitalRecordCard } from "./PatientCard";
import { PatientActions, VisitActions, recordAt, recordPath, useRecordParts } from "./panel";
import { besideHref, useMentions } from "./shared";
import { startersFor } from "./starters";

/** The name over every demo, in each one's rail. */
const DEMO_NAME = "Rift demo";
const connection = connectApp(`${HOSPITAL_API}/app`);

const PAGES = [
  { key: "dashboard", label: "Dashboard", icon: "home", href: HOSPITAL_PATH },
  { key: "tracking", label: "Tracking", icon: "view_kanban", href: `${HOSPITAL_PATH}/tracking` },
  { key: "patients", label: "Patients", icon: "group", href: `${HOSPITAL_PATH}/patients` },
  { key: "activity", label: "Activity", icon: "history", href: `${HOSPITAL_PATH}/activity` },
];
const SETTINGS_PATH = `${HOSPITAL_PATH}/settings`;
const APPEARANCE = [
  { key: "settings-theme", label: "Theme", icon: "palette", href: SETTINGS_PATH },
  { key: "settings-background", label: "Background", icon: "wallpaper", href: `${SETTINGS_PATH}/background` },
  { key: "settings-mode", label: "Mode", icon: "contrast", href: `${SETTINGS_PATH}/mode` },
  { key: "settings-layout", label: "Layout", icon: "space_dashboard", href: `${SETTINGS_PATH}/layout` },
];
const SETTINGS = [
  { key: "appearance", label: "Appearance", icon: "palette", href: SETTINGS_PATH, children: APPEARANCE },
  { key: "permissions", label: "AI permissions", icon: "shield_person", href: `${HOSPITAL_PATH}/permissions` },
];
/* How it works is two pages, listed under it in the rail: the guide itself, and the demo's spec. */
const SPEC = { key: "spec", label: "Spec", icon: "fact_check", href: `${HOSPITAL_PATH}/how-it-works/spec` };
const HOW_IT_WORKS = { key: "how-it-works", label: "How it works", icon: "school", href: `${HOSPITAL_PATH}/how-it-works`, children: [{ key: "how-it-works-guide", label: "How it works", icon: "school", href: `${HOSPITAL_PATH}/how-it-works` }, SPEC] };
const GET_STARTED = { key: "get-started", label: "Get started", icon: "rocket_launch", href: `${HOSPITAL_PATH}/get-started` };
const SEARCH_PAGES = [...PAGES, ...APPEARANCE, SETTINGS[1], HOW_IT_WORKS.children[0], SPEC, GET_STARTED];
const SECTIONS = [
  { items: PAGES },
  /* The same two pages every demo's rail has: how this demo works, a page of its own, and how to start with the library, each a page of this demo's own. */
  { category: "About", items: [HOW_IT_WORKS, GET_STARTED] },
  { category: "Settings", items: SETTINGS, placement: "end" as const },
];

/* The chat's cards beyond the engine's own: its charts drawn, and a patient or a visit asked about by name on the Hospital's own patient card. */
const RENDERERS = { ...chartRenderers, [APP_RECORD_CARD_KIND]: (data: unknown) => <HospitalRecordCard record={data as AppRecordCardProps["record"]} /> };

/* Whether this browser asked to connect an agent, so the code is shown again on a later visit. */
const PAIRED = "rift-hospital-mcp";

const WIDGET = {
  title: "Agent",
  tagline: HOSPITAL_WELCOME.tagline,
  welcomeDescription: HOSPITAL_WELCOME.description,
  welcomeAlign: "center" as const,
  welcomeLogo: <DemoMark demo="hospital" />,
  showGreeting: false,
  startersLayout: "list" as const,
  startersNumbered: true,
  models: MERCHANT_CHAT_MODELS,
  defaultModel: MERCHANT_DEFAULT_MODEL,
  disclaimer: "A demo over fictional patients. A triage level is always the nurse's to give.",
};

const pageAt = () => "dashboard";

export function HospitalFrame({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return (
    <AppProvider connection={connection}>
      <AppControlsProvider>
        <ReaderFocusProvider page={pathname}>
          <ChatProvider endpoint={`${HOSPITAL_API}/chat`} followups={false} feedback={false} renderers={RENDERERS}>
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
  const router = useRouter();
  const { state, disconnectAgent } = useApp();
  const { open, setOpen, returnFocusRef, reset: resetChat } = useChatWidget();
  const mentions = useMentions();
  /* The composer names the page the person is on, from the pages the app declared: nothing here lists one. */
  const context = useAppChatContext(pathname);
  const widget = useMemo(() => {
    const { key, starters } = startersFor(pathname);
    return { ...WIDGET, starters, startersKey: key, mentions, context, contextClearLabel: "Back to the whole page" };
  }, [pathname, mentions, context]);
  const agentState = useChatAgentState();
  const layout = useTemplateLayout();
  const switcher = useDemoSwitcher("hospital");
  const appearanceMenus = useAppearanceMenus({ background: true, importedTheme: true });
  const panel = useRecordPanel<PanelRecord>({ recordAt, pageAt });
  /* A record the assistant or a search opens arrives as `?beside=`: it opens in the panel and the address is tidied. */
  const asked = useSearchParams().get("beside");
  const { setBeside } = panel;
  useEffect(() => {
    if (!asked) return;
    const [kind, ...rest] = asked.split(":");
    setBeside({ page: kind, id: rest.join(":") });
    router.replace(pathname);
  }, [asked, pathname, router, setBeside]);
  /* A visit's own page sits under Tracking, where visits are listed. */
  const onVisit = pathname.startsWith(`${HOSPITAL_PATH}/visits/`);
  const page = onVisit ? PAGES[1] : ([...PAGES, ...SETTINGS, HOW_IT_WORKS, GET_STARTED].filter((row) => pathname === row.href || (row.href !== HOSPITAL_PATH && pathname.startsWith(`${row.href}/`))).at(-1) ?? PAGES[0]);
  /* A record's own page ends the trail with its name. */
  const onRecord = pathname.match(/\/(visits|patients)\/([^/]+)$/);
  const { records: everyVisit } = useAppRecords<VisitValues>("visits");
  const { records: everyPatient } = useAppRecords<PatientValues>("patients");
  const recordId = onRecord ? decodeURIComponent(onRecord[2]) : null;
  /* The spec ends the trail under How it works. */
  const last = pathname === SPEC.href ? SPEC.label : !onRecord ? null : onRecord[1] === "visits" ? (everyVisit?.find((row) => row.id === recordId)?.values.patientName ?? null) : (everyPatient?.find((row) => row.id === recordId)?.values.name ?? null);
  const trail = useMemo(() => [{ label: page.label, icon: page.icon, ...(last ? { href: page.href } : {}) }, ...(last ? [{ label: last }] : [])], [page, last]);
  useEffect(() => {
    if (!open) returnFocusRef.current?.focus();
  }, [open, returnFocusRef]);
  /* Reset demo, last under Settings: a press, confirmed first, that starts the visitor a department of their own again. */
  const [confirmingReset, setConfirmingReset] = useState(false);
  const sections = useMemo(() => SECTIONS.map((section) => ("placement" in section && section.placement === "end" ? { ...section, items: [...section.items, { key: "reset", /* reach: control demo.reset */ label: "Reset demo", icon: "restart_alt", onClick: () => setConfirmingReset(true) }] } : section)), []);
  useAppControl({ id: "demo.reset", label: "Reset demo", does: "Asks the reader to confirm starting the whole demo over, as Reset demo in the side rail does.", values: ["press"], value: "", set: () => setConfirmingReset(true) });
  const appearance = useAppearanceReset();
  const reset = async () => {
    await fetch(`${HOSPITAL_API}/app`, { method: "DELETE" }).catch(() => {});
    window.localStorage.removeItem(PAIRED);
    appearance.reset();
    resetChat();
    window.location.assign(HOSPITAL_PATH);
  };
  /* The way in for an outside agent: a short code the agent joins this department by, through the site's one demo connector (lib/demos/hospital/bridge.ts). */
  const [code, setCode] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [refused, setRefused] = useState<string | null>(null);
  const connect = useCallback(() => {
    setConnecting(true);
    setRefused(null);
    fetch(`${HOSPITAL_API}/code`)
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
        intro="Let an agent such as Claude read and change this department over MCP while you watch. Every change it makes shows here, a triage asks you first, and you can undo it."
        things="the department's patients"
      />
    ),
  };
  const [searching, setSearching] = useState(false);
  useAppControl({ id: "search.open", label: "Search", does: "Opens or closes the search palette, which finds patients, tonight's visits, pages and actions.", values: ["open", "closed"], value: searching ? "open" : "closed", set: (next) => setSearching(next === "open") });
  const { openRecord } = panel;
  const openFound = useCallback((href: string) => void (openRecord(href) || router.push(href)), [openRecord, router]);
  const searchActions = useMemo(
    () => [
      { /* reach: control agent.connection */ id: "connect", label: code ? "Show the agent's code" : "Connect an agent", icon: "add_link", keywords: ["agent", "mcp", "claude", "pair", "code"], onSelect: connect },
      { /* reach: control chat.open */ id: "chat", label: "Ask Rift AI", icon: <DemoMark demo="hospital" />, keywords: ["chat", "assistant", "ai"], onSelect: () => setOpen(true) },
    ],
    [code, connect, setOpen],
  );
  const onSpec = pathname === SPEC.href;
  const activeSubKey = page.key === "how-it-works" ? (onSpec ? SPEC.key : "how-it-works-guide") : page.key === "appearance" ? (pathname.endsWith("/background") ? "settings-background" : pathname.endsWith("/mode") ? "settings-mode" : pathname.endsWith("/layout") ? "settings-layout" : "settings-theme") : undefined;
  return (
    <>
      <TemplateShell
        background
        appearanceInRail={false}
        sidebar={{ sections, activeKey: page.key, activeSubKey, panelLocked: true, logo: <BrandMark />, logoText: DEMO_NAME, profile: state ? { name: state.person.name, email: SIGNED_IN.role, actions: SETTINGS.map(({ key, label, icon, href }) => ({ id: key, label, icon, href })) } : undefined, footerButton: { label: "Back to Rift", icon: "arrow_back", href: "/demo" } }}
        /* The way between the demos: each is its own app, and this is all they share with each other. */
        entitySwitcher={switcher}
        assistant={<ChatLauncher fab={false} label="Ask Rift AI" icon={<DemoMark demo="hospital" />} widget={widget} surface={layout === "flush" ? "flush" : layout === "inset" ? "inset" : "raised"} />}
        frame={{ title: DEMO_NAME }}
        breadcrumb={trail}
        toolbar={
          <TemplateToolbar
            actions={appearanceMenus}
            onSearch={() => setSearching(true)}
            secondaryAction={connectAction}
            chatLabel="Agent"
            chatIcon={<DemoMark demo="hospital" />}
            chatState={agentState}
            chatExpanded={open}
            onChat={(event) => {
              returnFocusRef.current = event.currentTarget;
              setOpen(!open);
            }}
          />
        }
      >
        {/* Every link to a visit or a patient opens it beside the page (RecordLink). */}
        <OpenRecordContext.Provider value={panel.openRecord}>
          <LinkProvider linkComponent={RecordLink}>
            <div className={`${salesStyles.content} ${shopStyles.content}`}>{children}</div>
            <RecordPanel beside={panel.beside} steps={panel.besideTrail} openRecord={panel.openRecord} place={{ label: page.label, icon: page.icon }} onClose={() => panel.setBeside(null)} />
          </LinkProvider>
        </OpenRecordContext.Provider>
      </TemplateShell>
      <HospitalSearch open={searching} onOpenChange={setSearching} pages={SEARCH_PAGES} onOpen={openFound} actions={searchActions} />
      <AlertDialog /* person only: starting over cannot be undone, so the yes is theirs. The control demo.reset asks for it */
        open={confirmingReset}
        onOpenChange={setConfirmingReset}
        title="Reset the demo?"
        description="Every change you made to the department's records is undone, the assistant starts a new conversation, and the theme and every appearance setting go back to how they started. An agent you connected needs connecting again."
        confirmLabel="Reset demo"
        cancelLabel="Keep going"
        tone="destructive"
        onConfirm={() => void reset()}
      />
    </>
  );
}

/** What is open beside the page: a visit or a patient, its facts under the trail and its actions in the foot. */
function RecordPanel({ beside, steps, openRecord, place, onClose }: { beside: PanelRecord | null; /** Every record opened in the panel, in order, ending on the one in view. */ steps: readonly PanelRecord[]; openRecord: (href: string, how?: "open" | "into") => boolean; /** The page behind the panel: the trail's first level. */ place: { label: string; icon: string }; onClose: () => void }) {
  const density = useTemplateDensity();
  const pathname = usePathname();
  const router = useRouter();
  const { records: visits } = useAppRecords<VisitValues>("visits");
  const { records: patients } = useAppRecords<PatientValues>("patients");
  const [shown, setShown] = useState(beside);
  if (beside && beside !== shown) setShown(beside);
  const record = beside ?? shown;
  const parts = useRecordParts(record, density);
  /* The open record is what the reader points at: "this patient" means it. */
  useReaderRecord(beside && parts ? { id: beside.id, label: parts.title, kind: beside.page === "visits" ? "visit" : "patient" } : null);
  /* A link pressed inside the panel adds to its trail; the trail's first level is the page behind it, and pressing that closes the panel. */
  const openWithin = useCallback((href: string) => (href === pathname ? (onClose(), true) : openRecord(href, "into")), [openRecord, pathname, onClose]);
  const trail = useMemo(() => {
    const named = (step: PanelRecord) => (step.page === "visits" ? `${visits?.find((row) => row.id === step.id)?.values.patientName ?? step.id}, visit` : (patients?.find((row) => row.id === step.id)?.values.name ?? step.id));
    return [{ label: place.label, href: pathname, icon: place.icon }, ...trailCrumbs(steps, { label: named, href: (step) => besideHref(pathname, step.page as "visits" | "patients", step.id) })];
  }, [steps, place, pathname, visits, patients]);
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
        actions={record ? <IconButton /* reach: tool open_page */ /* density: compact by design, beside the panel's compact close */ size="compact" variant="tertiary" tone="neutral" icon="open_in_full" label="Open the full page" onClick={() => router.push(recordPath(record.page, record.id))} /> : undefined}
        footer={!record ? undefined : record.page === "visits" ? <VisitActions key={record.id} id={record.id} /> : <PatientActions key={record.id} id={record.id} />}
      >
        {parts ? <RecordStack parts={parts} size={density} /> : null}
      </Drawer>
    </OpenRecordContext.Provider>
  );
}
