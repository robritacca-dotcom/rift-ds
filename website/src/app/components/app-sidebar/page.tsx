"use client";

import React from "react";
import PageBreadcrumb from "@/components/PageBreadcrumb/PageBreadcrumb";
import { AppSidebar, type AppSidebarSection } from "rift-ds/components/AppSidebar/AppSidebar";
import { SectionTitle } from "rift-ds/components/SectionTitle/SectionTitle";
import { SegmentedControl } from "rift-ds/components/SegmentedControl/SegmentedControl";
import {
  EntitySwitcher,
  type EntitySwitcherAction,
  type EntitySwitcherItem,
} from "rift-ds/components/EntitySwitcher/EntitySwitcher";
import PageLinks from "../../../components/PageLinks/PageLinks";
import styles from "./page.module.css";
import ComponentInstallStrip from "@/components/ComponentInstallStrip/ComponentInstallStrip";

/** A placeholder app screen behind each demo rail, so the rail reads beside content. */
/** The page a demo rail has open: its tab and title, and which way the last
    tab switch moved, so the page slides in from the tab's side as the rail
    does. A change of `turn` replays the entrance. */
type MockPage = { tab: string; title: string; turn: number; direction?: "forward" | "back" };

function MockAppContent({ page, appBar = false }: { page?: MockPage; appBar?: boolean } = {}) {
  return (
    <div className={styles.mockContent} aria-hidden="true">
      {/* The flush layout's app bar: AppToolbar in the band above the page (its search, icon controls and AI button), on the brand row's line. */}
      {appBar && (
        <div className={styles.mockAppBar}>
          <span className={styles.mockSearch} />
          <span className={styles.mockBarEnd}>
            <span className={styles.mockIcon} />
            <span className={styles.mockIcon} />
            <span className={styles.mockAi} />
          </span>
        </div>
      )}
      <div className={styles.mockSurface}>
        <div
          key={page?.turn}
          className={`${styles.mockPage} ${page?.direction ? styles.mockPageIn : page?.turn ? styles.mockPageFade : ""}`}
          style={page?.direction === "back" ? ({ "--mock-page-dir": -1 } as React.CSSProperties) : undefined}
        >
        <div className={styles.mockHeader}>
          {page ? (
            <div className={styles.mockHeading}>
              <span className={styles.mockEyebrow}>{page.tab}</span>
              <span className={styles.mockPageTitle}>{page.title}</span>
            </div>
          ) : (
            <span className={styles.mockTitle} />
          )}
          <span className={styles.mockAction} />
        </div>
        <div className={styles.mockStats}>
          <span className={styles.mockBlock} />
          <span className={styles.mockBlock} />
          <span className={styles.mockBlock} />
        </div>
        <span className={`${styles.mockBlock} ${styles.mockChart}`} />
        <div className={styles.mockList}>
          <span className={styles.mockRow} />
          <span className={styles.mockRow} />
          <span className={styles.mockRow} />
        </div>
        </div>
      </div>
    </div>
  );
}

const demoEntities: EntitySwitcherItem[] = [
  {
    id: "northwind",
    name: "Northwind Group",
    fill: 2,
    description: "Company",
    children: [
      { id: "consumer", name: "Consumer", description: "Business unit", fill: 4 },
      { id: "enterprise", name: "Enterprise", description: "Business unit", fill: 6 },
    ],
  },
  { id: "halcyon", name: "Halcyon Studio", description: "Agency client", fill: 3 },
];

const switcherSections = [
  {
    items: [
      { key: "dashboard", icon: "dashboard", label: "Dashboard" },
      { key: "analytics", icon: "analytics", label: "Analytics" },
      { key: "projects", icon: "folder", label: "Projects" },
      { key: "calendar", icon: "calendar_today", label: "Calendar" },
    ],
  },
];

/* A nav longer than the short demo frame, in three groups, the last row's
   icon a swatch node rather than a glyph. */
const longSections = [
  {
    category: "Analytics",
    items: [
      { key: "home", icon: "home", label: "Home" },
      { key: "realtime", icon: "monitoring", label: "Realtime" },
      { key: "audience", icon: "groups", label: "Audience" },
      { key: "acquisition", icon: "conversion_path", label: "Acquisition" },
      { key: "events", icon: "bolt", label: "Events" },
      { key: "reports", icon: "description", label: "Reports", badge: 4 },
    ],
  },
  {
    category: "Account",
    items: [
      { key: "support", icon: "headset_mic", label: "Support" },
      { key: "settings", icon: "settings", label: "Settings" },
    ],
  },
  {
    category: "Appearance",
    items: [
      { key: "theme", icon: <span className={styles.swatch} aria-hidden="true" />, label: "Theme", value: "Ember" },
      { key: "mode", icon: "dark_mode", label: "Mode", value: "Dark" },
    ],
  },
];

const demoSections = [
  {
    category: "Main",
    items: [
      { key: "dashboard", icon: "dashboard", label: "Dashboard" },
      { key: "analytics", icon: "analytics", label: "Analytics" },
      { key: "projects", icon: "folder", label: "Projects" },
      { key: "tasks", icon: "task_alt", label: "Tasks" },
      { key: "calendar", icon: "calendar_today", label: "Calendar" },
    ],
  },
  {
    category: "Design",
    items: [
      {
        key: "components",
        icon: "widgets",
        label: "Components",
        children: [
          { key: "buttons", label: "Buttons" },
          { key: "inputs", label: "Inputs" },
          { key: "cards", label: "Cards" },
        ],
      },
      {
        key: "foundations",
        icon: "palette",
        label: "Foundations",
        children: [
          { key: "colours", label: "Colours" },
          { key: "typography", label: "Typography" },
          { key: "spacing", label: "Spacing" },
        ],
      },
      { key: "icons", icon: "emoji_symbols", label: "Icons" },
    ],
  },
  {
    items: [
      { key: "settings", icon: "settings", label: "Settings" },
      { key: "help", icon: "help", label: "Help" },
    ],
  },
];

const reportsChildren = [
  { key: "standard", label: "Standard reports" },
  { key: "custom", label: "Custom reports" },
  { key: "kpis", label: "KPIs", badge: "New" },
  {
    key: "planning",
    label: "Financial planning",
    children: [
      { key: "cash-overview", label: "Cash flow overview" },
      { key: "cash-planner", label: "Cash flow planner" },
      { key: "budgets", label: "Budgets" },
      { key: "forecasts", label: "Forecasts" },
    ],
  },
];

const threeLevelSections = [
  {
    items: [
      { key: "home", icon: "home", label: "Home" },
      { key: "create", icon: "add_circle", label: "Create" },
      { key: "reports", icon: "monitoring", label: "Reports", children: reportsChildren },
      { key: "apps", icon: "apps", label: "My apps" },
    ],
  },
  {
    category: "Pinned",
    items: [
      { key: "clients", icon: "group", label: "Clients" },
      { key: "payroll", icon: "payments", label: "Payroll" },
    ],
  },
];

const demoProfile = {
  name: "Avery",
  email: "avery@example.com",
};

const footerViews = [
  { label: "List", value: "list", icon: "view_list" },
  { label: "Grid", value: "grid", icon: "grid_view" },
];

type DemoLayout = "flush" | "floating" | "inset";

const layoutOptions: { label: string; value: DemoLayout }[] = [
  { label: "Flush", value: "flush" },
  { label: "Floating", value: "floating" },
  { label: "Inset", value: "inset" },
];

/** What each layout does, shown under the switch for the one picked. */
const layoutNotes: Record<DemoLayout, string> = {
  flush:
    "Flush runs the rail edge to edge on the shell colour behind a hairline divider, and the panel sits on the page's surface beside it, nothing raised.",
  floating:
    "Floating sets the rail as a card of the page's own surface, inset from the edges and set off by a hairline and the shell shadow, and the panel joins it as a second card, one gap along from the first.",
  inset:
    "Inset, the default, runs the rail flush on the app shell colour, the panel continues it with a divider between them, and the content sits in a raised inset surface beyond both. Inside AppLayout the panel moves into that raised surface, at its start.",
};

/* ---- The rail's own content: a section that carries content (a short
   history), a heading action, a key hint and folding sections. Fictional
   threads for a fictional product. */
const accentSections: AppSidebarSection[] = [
  {
    category: "Main",
    items: [
      { key: "overview", icon: "dashboard", label: "Overview" },
      { key: "reports", icon: "bar_chart", label: "Reports" },
    ],
  },
  {
    category: "Sites",
    items: [
      { key: "storefront", icon: "storefront", label: "Storefront", accent: "cobalt" },
      { key: "docs", icon: "menu_book", label: "Docs", accent: "mint" },
      { key: "blog", icon: "edit_note", label: "Blog", accent: "coral" },
      { key: "web-app", icon: "web", label: "Web app", accent: "violet" },
      { key: "status", icon: "monitor_heart", label: "Status page", accent: "amber" },
    ],
  },
];

const contentSections: AppSidebarSection[] = [
  { items: [{ key: "new", icon: "edit_square", label: "New chat", keys: "mod+shift+o" }] },
  {
    category: "Projects",
    action: { label: "New project", icon: "add", onClick: () => {} },
    items: [
      { key: "atlas-app", label: "Atlas app", pixelAvatar: "atlas-app" },
      { key: "atlas-docs", label: "Atlas docs", pixelAvatar: "atlas-docs" },
    ],
  },
  {
    category: "Recent",
    items: [],
    content: (
      <ul className={styles.contentList}>
        <li>Rework the onboarding flow</li>
        <li>Speed up the search index</li>
        <li>Untangle the billing webhooks</li>
      </ul>
    ),
  },
  {
    category: "Account",
    items: [
      { key: "support", icon: "headset_mic", label: "Support" },
      { key: "settings", icon: "settings", label: "Settings" },
    ],
  },
];

function ContentDemo() {
  return (
    <div className={styles.containedDemo} data-anchor-ignore>
      <AppSidebar
        sections={contentSections}
        profile={demoProfile}
        fixed={false}
        defaultExpanded
        collapsibleSections
      />
      <div className={styles.containedContent} />
    </div>
  );
}

const frameWidths = [
  { value: "wide", label: "Wide" },
  { value: "narrow", label: "Narrow" },
];

function ContainerDemo() {
  const [frame, setFrame] = React.useState("wide");
  return (
    <>
      <div className={styles.layoutSwitch}>
        <SegmentedControl
          aria-label="Frame width"
          size="compact"
          segments={frameWidths}
          value={frame}
          onValueChange={setFrame}
        />
      </div>
      <div
        className={`${styles.containedDemo} ${frame === "narrow" ? styles.containedDemoNarrow : ""}`}
        data-anchor-ignore
      >
        <AppSidebar
          sections={contentSections}
          profile={demoProfile}
          fixed={false}
          responsive="container"
          defaultExpanded
        />
        <div className={styles.containedContent} />
      </div>
    </>
  );
}

const modeOptions = ["System", "Light", "Dark"];

const accountActions: EntitySwitcherAction[] = [
  { id: "settings", label: "Account settings", icon: "manage_accounts", href: "#account" },
  { id: "sign-out", label: "Log out", icon: "logout", destructive: true },
];

/* A setting picked in place, and the account as a menu of its own. */
function MenuRowsDemo() {
  const [mode, setMode] = React.useState("System");
  return (
    <div className={styles.sidebarDemo} data-anchor-ignore>
      <MockAppContent />
      <AppSidebar
        sections={[
          ...switcherSections,
          {
            category: "Appearance",
            placement: "end",
            items: [
              {
                key: "mode",
                icon: "contrast",
                label: "Mode",
                value: mode,
                subNav: "menu",
                children: modeOptions.map((option) => ({
                  key: `mode-${option.toLowerCase()}`,
                  label: option,
                  selected: option === mode,
                  onClick: () => setMode(option),
                })),
              },
            ],
          },
        ]}
        profile={{ ...demoProfile, actions: accountActions }}
        activeKey="dashboard"
        subNav="panel"
        defaultExpanded={true}
        showMobileTrigger={false}
      />
    </div>
  );
}

const tabDemo = [
  {
    key: "banking",
    label: "Banking",
    icon: "account_balance",
    sections: [
      {
        items: [
          { key: "home", icon: "home", label: "Home" },
          { key: "transactions", icon: "receipt_long", label: "Transactions" },
          { key: "cards", icon: "credit_card", label: "Cards" },
        ],
      },
    ],
  },
  {
    key: "payroll",
    label: "Payroll",
    icon: "group",
    sections: [
      {
        items: [
          { key: "overview", icon: "space_dashboard", label: "Overview" },
          { key: "people", icon: "group", label: "People" },
          { key: "run", icon: "play_circle", label: "Run payroll" },
        ],
      },
    ],
  },
  {
    key: "books",
    label: "Books",
    icon: "menu_book",
    sections: [
      {
        items: [
          { key: "ledger", icon: "description", label: "General ledger" },
          { key: "reconcile", icon: "rule", label: "Reconciliation" },
        ],
      },
    ],
  },
];

const tabDemoShared: AppSidebarSection[] = [
  { category: "Account", items: [{ key: "settings", icon: "settings", label: "Settings" }] },
];

const densities = [
  { value: "default", label: "Default" },
  { value: "compact", label: "Compact" },
];

function TabsDemo() {
  const [density, setDensity] = React.useState<"default" | "compact">("default");
  const [active, setActive] = React.useState("home");
  const [tab, setTab] = React.useState("banking");
  const [turn, setTurn] = React.useState<{ n: number; direction?: "forward" | "back" }>({ n: 0 });
  const current = tabDemo.find((t) => t.key === tab) ?? tabDemo[0];
  const title =
    [...current.sections, ...tabDemoShared].flatMap((s) => s.items).find((i) => i.key === active)?.label ?? "";
  return (
    <>
      <div className={styles.layoutSwitch}>
        <SegmentedControl
          aria-label="Density"
          size="compact"
          segments={densities}
          value={density}
          onValueChange={(v) => setDensity(v as "default" | "compact")}
        />
      </div>
      <div className={styles.sidebarDemo} data-anchor-ignore>
        <MockAppContent page={{ tab: current.label, title, turn: turn.n, direction: turn.direction }} />
        <AppSidebar
          tabs={tabDemo.map((t) => ({
            ...t,
            sections: t.sections.map((s) => ({
              ...s,
              items: s.items.map((i) => ({
                ...i,
                onClick: () => {
                  setActive(i.key);
                  setTurn((t) => ({ n: t.n + 1 }));
                },
              })),
            })),
          }))}
          tab={tab}
          onTabChange={(key, { direction }) => {
            // A new tab opens on its first page, and the page follows the rail.
            setTab(key);
            setActive(tabDemo.find((t) => t.key === key)!.sections[0].items[0].key);
            setTurn((t) => ({ n: t.n + 1, direction }));
          }}
          sections={tabDemoShared.map((sec) => ({
            ...sec,
            items: sec.items.map((i) => ({
              ...i,
              onClick: () => {
                setActive(i.key);
                setTurn((t) => ({ n: t.n + 1 }));
              },
            })),
          }))}
          size={density}
          profile={demoProfile}
          activeKey={active}
          subNav="panel"
          defaultExpanded={true}
          showMobileTrigger={false}
          persistentTopSlot
          topSlot={<EntitySwitcher items={demoEntities} defaultValue="consumer" switcherLabel="Switch workspace" />}
        />
      </div>
    </>
  );
}

export default function AppSidebarPage() {
  const [demoLayout, setDemoLayout] = React.useState<DemoLayout>("inset");

  return (
    <div className={styles.dsContent}>
      <PageBreadcrumb />
      <div className={`${styles.pageHeader} animate-in`}>
        <h1 className={styles.pageTitle}>App sidebar</h1>
        <PageLinks
          storybookPath="/?path=/docs/components-appsidebar--docs"
        />
      </div>

      <div className={`${styles.introSection} animate-in animate-delay-1`}>
        <p className={styles.subDisplay}>
          Collapsible navigation for app layouts
        </p>
        <p className={styles.introBody}>
          A two-state sidebar that collapses to an 80px rail naming each destination under its icon, or expands to 280px with labels, category headings and a profile section at the bottom. Items take an optional count badge; topSlot and footerSlot host consumer content that fades out while collapsed, persistentTopSlot keeps the top slot for content with a collapsed form of its own, collapsedFooterSlot stands in for the footer while it is, and a click on the empty space of the collapsed rail expands it; and the layout prop sets how the rail meets the page: inset, the default, flush on the app shell colour beside an inset content surface; flush, edge to edge behind a hairline; or floating, a glass card inset from the viewport edges.
        </p>
        <p className={styles.introBody}>
          Navigation runs three levels deep, and subNav picks the shape once per sidebar. In the default panel mode a top-level row opens its sub-items straight into a SubNavPanel beside the rail, whose own accordion carries the third level, and the collapsed rail is 80px wide to put a label under every icon. In accordion mode the second level is the accordion under a row, the collapsed rail is a 64px icon rail, and a sub-item with children of its own opens them as the third level in the panel. A row can also take subNav set to menu, over the sidebar&apos;s choice, and open its children as a dropdown from the row, for a setting picked in place. On small screens none of them shows a panel or a dropdown: the drawer drills in to a second screen with a back row.
        </p>
      </div>

      {/* Expanded */}
      <section className={styles.section}>
        <SectionTitle title="Expanded" />
        <div className={styles.sidebarDemo}>
          <MockAppContent />
          <AppSidebar
            sections={demoSections}
            profile={demoProfile}
            activeKey="dashboard"
            defaultExpanded={true}
          />
        </div>
      </section>

      {/* Collapsed */}
      <section className={styles.section}>
        <SectionTitle title="Collapsed" />
        <div className={styles.sidebarDemo}>
          <MockAppContent />
          <AppSidebar
            sections={demoSections}
            profile={demoProfile}
            activeKey="dashboard"
            defaultExpanded={false}
          />
        </div>
      </section>

      {/* Compact */}
      <section className={styles.section}>
        <SectionTitle title="Compact" />
        <p className={styles.sectionBody}>
          At size compact the rows take the compact button&apos;s geometry: 32px tall, 20px icons and a lighter label. The rail is 240px open and 56px collapsed in either mode, with icons alone and no labels under them, and the side panel opens 200px wide. Generated avatars and a section&apos;s own content, such as a chat&apos;s history, step down with the rows, so every mark and heading keeps one edge. Wherever a row shows no label, on this rail or the collapsed accordion rail, hovering or focusing it shows its name in a tooltip after a short delay. Inside an AppLayout the rail takes the layout&apos;s size, and so does its toolbar.
        </p>
        <div className={styles.sidebarDemo}>
          <MockAppContent />
          <AppSidebar
            sections={demoSections}
            profile={demoProfile}
            activeKey="dashboard"
            size="compact"
            defaultExpanded={true}
          />
        </div>
      </section>

      <section className={styles.section}>
        <SectionTitle title="Accent tiles" />
        <p className={styles.sectionBody}>
          A row that names one of a set of things, such as a list of sites or projects, can take an accent: its icon is drawn as Icon&apos;s accent tile, the accent as a soft square behind the glyph and the glyph in the accent, so each is told apart by colour as well as by shape. The tile fills the icon seat, 24px or 20px at compact, with the glyph two thirds of it, so the labels keep their line with the plain rows. The accents are the six ambient accent roles every theme recolours. A tile is a mark, not an action, and it holds on the collapsed rail and in the phone drawer.
        </p>
        <div className={styles.sidebarDemo}>
          <MockAppContent />
          <AppSidebar
            sections={accentSections}
            profile={demoProfile}
            activeKey="docs"
            subNav="accordion"
            defaultExpanded={true}
          />
        </div>
      </section>

      <section className={styles.section}>
        <SectionTitle title="Loading" />
        <p className={styles.sectionBody}>
          While the app&apos;s navigation loads, loading draws each row as a placeholder in the row&apos;s own seat: a dot where its icon sits and a bar where its label sits, with a bar under each heading and a disc for the profile. They follow the rail&apos;s size and state, collapsing with it, so the rail is already its final width and nothing moves when the rows arrive. The logo, the toggle and the slots stay as they are.
        </p>
        <div className={styles.sidebarDemo}>
          <MockAppContent />
          <AppSidebar
            sections={demoSections}
            profile={demoProfile}
            loading
            defaultExpanded={true}
          />
        </div>
      </section>

      {/* A long nav on the collapsed rail */}
      <section className={styles.section}>
        <SectionTitle title="A long nav" />
        <p className={styles.sectionBody}>
          When the rows outgrow the rail, as a long nav or a roomy theme&apos;s taller rows do, the rows scroll in a block of their own between the logo and the profile, which never move. An end with more beyond it fades out, and the collapsed rail hides its scrollbar, since the fade is the cue. Collapsed, the gaps between groups close up and a short divider on the icons&apos; axis marks each break where the expanded rail names the group. An item&apos;s icon can be a node, such as a theme swatch, centred on the same axis as the glyphs.
        </p>
        <div className={`${styles.sidebarDemo} ${styles.sidebarDemoShort}`} data-anchor-ignore>
          <MockAppContent />
          <AppSidebar
            sections={longSections}
            profile={demoProfile}
            activeKey="realtime"
            defaultExpanded={false}
            showMobileTrigger={false}
          />
        </div>
      </section>

      {/* Collapsed footer */}
      <section className={styles.section}>
        <SectionTitle title="Collapsed footer" />
        <p className={styles.introBody}>
          <code>collapsedFooterSlot</code> takes the footer&apos;s place while the rail is
          collapsed: the same controls at their smallest, stacked on the rail&apos;s axis. Click
          the rail&apos;s empty space to expand it and see the footer it stands in for.
        </p>
        <div className={styles.sidebarDemo}>
          <MockAppContent />
          <AppSidebar
            sections={demoSections}
            profile={demoProfile}
            activeKey="dashboard"
            defaultExpanded={false}
            footerSlot={
              <SegmentedControl
                aria-label="View"
                size="compact"
                segments={footerViews}
                defaultValue="list"
              />
            }
            collapsedFooterSlot={
              <SegmentedControl
                aria-label="View"
                size="compact"
                segments={footerViews}
                defaultValue="list"
                cycle
              />
            }
          />
        </div>
      </section>

      {/* Entity switcher in the top slot */}
      <section className={styles.section}>
        <SectionTitle title="Entity switcher" />
        <p className={styles.sectionBody}>
          The top slot under the logo is where an EntitySwitcher sits, the company, team or account the app is scoped to. With persistentTopSlot the slot stays through the collapse: the switcher keeps its mark on the rail&apos;s axis and fades the rest, so nothing moves as the rail sweeps, and its panel opens beside the collapsed rail. Collapse the rail to see it.
        </p>
        <div className={styles.sidebarDemo} data-anchor-ignore>
          <MockAppContent />
          <AppSidebar
            sections={switcherSections}
            profile={demoProfile}
            activeKey="dashboard"
            subNav="panel"
            defaultExpanded={true}
            showMobileTrigger={false}
            persistentTopSlot
            topSlot={
              <EntitySwitcher
                items={demoEntities}
                defaultValue="consumer"
                switcherLabel="Switch workspace"
              />
            }
          />
        </div>
      </section>

      {/* Top tabs */}
      <section className={styles.section}>
        <SectionTitle title="Tabs" />
        <p className={styles.sectionBody}>
          When a product has parts with a nav of their own, such as banking, payroll and books, tabs at the top of the rail switch between them. Each tab carries its own sections, and the rail&apos;s sections follow every tab&apos;s as the shared ones. Picking a tab slides the new nav in from the side of the tab you picked, and onTabChange reports that direction so the page can follow. The selected tab wears its icon unless the labels need the room, the strip takes the rail&apos;s density, and on the collapsed rail it becomes one circle that steps through the tabs.
        </p>
        <TabsDemo />
      </section>

      {/* Third level, accordion mode */}
      <section className={styles.section}>
        <SectionTitle title="Accordion mode" />
        <p className={styles.sectionBody}>
          With subNav set to accordion, Reports holds the second level as its accordion. Financial planning has children of its own, so it carries a trailing chevron and opens them in the panel beside the rail. The accordion and the panel holding the current page both start open. Press Financial planning again, or the panel’s collapse control, to close it.
        </p>
        <div className={styles.sidebarDemo} data-anchor-ignore>
          <MockAppContent />
          <AppSidebar
            sections={threeLevelSections}
            profile={demoProfile}
            activeKey="reports"
            activeSubKey="planning"
            activeTertiaryKey="budgets"
            subNav="accordion"
            defaultExpanded={true}
            showMobileTrigger={false}
          />
        </div>
      </section>

      {/* Panel mode, in each layout */}
      <section className={styles.section}>
        <SectionTitle title="Panel mode" />
        <p className={styles.sectionBody}>
          In panel mode, the default, the collapsed rail is the whole first level, so it is 80px wide and names each destination under its icon. Reports opens its sub-items straight into the panel, and Financial planning becomes the panel’s own accordion. The row feeding the open panel takes a quieter open fill, and the current page keeps its selection, so opening a setting never loses your place. The layout prop sets how the rail and its panel meet the page.
        </p>
        <div className={styles.layoutSwitch}>
          <SegmentedControl
            aria-label="Layout"
            size="compact"
            segments={layoutOptions}
            value={demoLayout}
            onValueChange={(value) => setDemoLayout(value as DemoLayout)}
          />
          <p className={styles.layoutNote} aria-live="polite">
            {layoutNotes[demoLayout]}
          </p>
        </div>
        <div
          className={[
            styles.sidebarDemo,
            demoLayout === "floating" ? styles.sidebarDemoTinted : "",
          ]
            .filter(Boolean)
            .join(" ")}
          data-app-bar={demoLayout === "flush" ? "" : undefined}
          data-anchor-ignore
        >
          <MockAppContent appBar={demoLayout === "flush"} />
          <AppSidebar
            sections={threeLevelSections}
            profile={demoProfile}
            activeKey="reports"
            activeSubKey="standard"
            subNav="panel"
            layout={demoLayout}
            defaultExpanded={false}
            showMobileTrigger={false}
          />
        </div>
      </section>

      {/* A product's rail: locked panel, section links, settings at the foot */}
      <section className={styles.section}>
        <SectionTitle title="Locked panel and settings at the foot" />
        <p className={styles.sectionBody}>
          With panelLocked the side panel follows the current page: it shows the pages of the section you are in, stays open with no collapse control, and swaps in place when you move to another section. A section row with an href is a link to the section&apos;s own page that also opens its pages, in one press. A section with placement end sits at the rail&apos;s foot, so settings stand apart from the pages; its choices open over the page&apos;s panel with a close X, and closing them brings the pages back.
        </p>
        <div className={styles.sidebarDemo} data-app-bar="" data-anchor-ignore>
          <MockAppContent appBar />
          <AppSidebar
            sections={[
              {
                items: [
                  { key: "home", icon: "home", label: "Home", href: "#home" },
                  {
                    key: "reports",
                    icon: "monitoring",
                    label: "Reports",
                    href: "#reports",
                    children: [
                      { key: "reports-index", label: "Dashboard", href: "#reports" },
                      { key: "standard", label: "Standard reports", href: "#standard" },
                      { key: "custom", label: "Custom reports", href: "#custom" },
                    ],
                  },
                ],
              },
              {
                category: "Appearance",
                placement: "end",
                items: [
                  {
                    key: "mode",
                    icon: "contrast",
                    label: "Mode",
                    value: "System",
                    children: [
                      { key: "mode-system", label: "System", selected: true },
                      { key: "mode-light", label: "Light" },
                      { key: "mode-dark", label: "Dark" },
                    ],
                  },
                ],
              },
            ]}
            activeKey="reports"
            activeSubKey="standard"
            subNav="panel"
            layout="flush"
            panelLocked
            showMobileTrigger={false}
          />
        </div>
      </section>

      {/* Menu rows and the account menu */}
      <section className={styles.section}>
        <SectionTitle title="Settings menus and the account menu" />
        <p className={styles.sectionBody}>
          A setting picked in place, such as the colour mode, does not need a panel. Give its row subNav set to menu and its children open as a dropdown from the row, at the row&apos;s width while the rail is expanded and beside the row while it is collapsed. The row is always a button, and each child without an href is announced as one of a set of choices. Give the profile actions and it becomes an EntitySwitcher account card: its menu is headed by the account, and its commands follow, such as account settings and logging out. An action with an href is a link. On a phone the drawer drills in to a menu row&apos;s choices as it does any row&apos;s.
        </p>
        <MenuRowsDemo />
      </section>

      {/* The rail's own content */}
      <section className={styles.section}>
        <SectionTitle title="Content and folding sections" />
        <p className={styles.sectionBody}>
          A rail can carry more than destinations. A section&apos;s content follows its rows, as the recent threads do here, at the expanded rail&apos;s width; the collapsed rail has no room for it and folds it away. A section&apos;s action puts an icon button on its heading, such as a project list&apos;s add, and an item&apos;s keys draws a shortcut hint at the row&apos;s end. With collapsibleSections each heading takes a chevron that folds its rows, and every section starts open. In the drawer the content follows the section&apos;s rows and the action becomes a row of its own. A chat&apos;s history rail is built this way.
        </p>
        <ContentDemo />
      </section>

      {/* Sized by its container */}
      <section className={styles.section}>
        <SectionTitle title="Sized by its container" />
        <p className={styles.sectionBody}>
          By default the rail follows the window: it folds in the tablet band and becomes a drawer on a phone. With responsive set to container it follows its parent instead, so a rail in a framed host switches at the same widths; narrow the frame and the rail becomes a drawer behind its menu button, opening inside the frame. A host that measures its own room passes rail or drawer and opens the drawer through drawerOpen and onDrawerOpenChange, as a chat does from its header. foldForPanel folds the rail to its icon form when the side panel opens without room beside it. Every value but viewport needs fixed set to false.
        </p>
        <ContainerDemo />
      </section>

      <ComponentInstallStrip slug="app-sidebar" />
    </div>
  );
}
