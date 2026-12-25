"use client";

import PageBreadcrumb from "@/components/PageBreadcrumb/PageBreadcrumb";
import { AppLayout } from "rift-ds/components/AppLayout/AppLayout";
import { SectionTitle } from "rift-ds/components/SectionTitle/SectionTitle";
import { AppToolbar } from "rift-ds/components/AppToolbar/AppToolbar";
import { Breadcrumb } from "rift-ds/components/Breadcrumb/Breadcrumb";
import PageLinks from "../../../components/PageLinks/PageLinks";
import styles from "./page.module.css";
import { ShellPermutations, type ShellView } from "./ShellPermutations";
import { openSitePalette } from "@/components/SitePalette/palette-bus";
import { useDemoNotifications } from "@/components/AppToolbarDemo/useDemoNotifications";
import ComponentInstallStrip from "@/components/ComponentInstallStrip/ComponentInstallStrip";


/* What each framed example can show beside the page (ShellPermutations). */
const CHAT_VIEWS: ShellView[] = [
  { value: "docked", label: "Docked", chat: "docked", panel: false },
  { value: "floating", label: "Floating", chat: "floating", panel: false },
];
const PANEL_VIEWS: ShellView[] = [
  { value: "panel", label: "Panel", chat: "none", panel: true },
  { value: "both", label: "Panel and chat", chat: "docked", panel: true },
];

const demoSections = [
  {
    category: "Main",
    items: [
      { key: "dashboard", icon: "dashboard", label: "Dashboard" },
      { key: "analytics", icon: "analytics", label: "Analytics" },
      { key: "projects", icon: "folder", label: "Projects" },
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
        ],
      },
      { key: "icons", icon: "emoji_symbols", label: "Icons" },
    ],
  },
  {
    category: "Account",
    items: [{ key: "settings", icon: "settings", label: "Settings" }],
  },
];

const demoProfile = {
  name: "Avery",
  email: "avery@example.com",
};

function DemoContent({ heading, body }: { heading: string; body: string }) {
  return (
    <div>
      <h2 className={styles.demoHeading}>{heading}</h2>
      <p className={styles.demoBody}>{body}</p>
    </div>
  );
}

export default function AppLayoutPage() {
  const notifications = useDemoNotifications();
  return (
    <div className={styles.dsContent}>
      <PageBreadcrumb />
      <div className={`${styles.pageHeader} animate-in`}>
        <h1 className={styles.pageTitle}>App layout</h1>
        <PageLinks
          storybookPath="/?path=/docs/components-applayout--docs"
        />
      </div>

      <div className={`${styles.introSection} animate-in animate-delay-1`}>
        <p className={styles.subDisplay}>
          Full-page shell with a collapsible sidebar
        </p>
        <p className={styles.introBody}>
          A page shell that pairs the App sidebar with a content area. The sidebar
          collapses to a labelled rail; the main region reflows automatically. The layout prop
          picks one of the three app shell modes the blocks and the chat share: inset
          (the default), the content in a raised surface of its own; flush, the rail on the
          shell colour behind a hairline with the content crisp beside it; or floating, the
          rail as a card of the app surface with the content crisp around it. With a toolbar,
          inset lines the rail&apos;s brand and the side panel&apos;s title up with the bar and runs one
          hairline under all three, and on a window shorter than 720px it keeps that height and
          lets the page scroll, so the rail is never squeezed. The component
          pins itself to the dark theme by default; pass theme=&quot;inherit&quot; to drop the
          pin and let the layout follow the surrounding data-theme like any other component,
          as the demos below do.
        </p>
      </div>

      {/* Expanded */}
      <section className={styles.section}>
        <SectionTitle title="Expanded sidebar" />
        <div className={styles.layoutDemo}>
          <AppLayout
            theme="inherit"
            // A demo inside a page: the page has its own skip link, and each
            // demo's main region needs an id of its own.
            skipLinkLabel=""
            mainId="app-layout-demo-1"
            sections={demoSections}
            profile={demoProfile}
            activeKey="dashboard"
            logoText="Northlight"
            defaultExpanded={true}
          >
            <DemoContent
              heading="Dashboard"
              body="Content is centred in the main area. Collapse the sidebar with the toggle to see the layout reflow."
            />
          </AppLayout>
        </div>
      </section>

      {/* Collapsed */}
      <section className={styles.section}>
        <SectionTitle title="Collapsed by default" />
        <div className={styles.layoutDemo}>
          <AppLayout
            theme="inherit"
            skipLinkLabel=""
            mainId="app-layout-demo-2"
            sections={demoSections}
            profile={demoProfile}
            activeKey="analytics"
            logoText="Northlight"
            defaultExpanded={false}
          >
            <DemoContent
              heading="Analytics"
              body="The sidebar starts as an 80px rail, each destination named under its icon, and expands on demand."
            />
          </AppLayout>
        </div>
      </section>

      {/* Floating */}
      <section className={styles.section}>
        <SectionTitle title="Floating layout" />
        <div className={styles.layoutDemo}>
          <AppLayout
            theme="inherit"
            skipLinkLabel=""
            mainId="app-layout-demo-3"
            sections={demoSections}
            profile={demoProfile}
            activeKey="dashboard"
            logoText="Northlight"
            layout="floating"
          >
            <DemoContent
              heading="Dashboard"
              body="The rail floats off the edges as a card of the app surface, and the content stays centred beside it on the crisp surface."
            />
          </AppLayout>
        </div>
      </section>

      {/* Flush */}
      <section className={styles.section}>
        <SectionTitle title="Flush layout" />
        <div className={styles.layoutDemo}>
          <AppLayout
            theme="inherit"
            skipLinkLabel=""
            mainId="app-layout-demo-4"
            sections={demoSections}
            profile={demoProfile}
            activeKey="dashboard"
            logoText="Northlight"
            layout="flush"
            toolbar={
              <AppToolbar
                onSearch={openSitePalette}
                actions={[
                  notifications.action,
                  { id: "help", icon: "help", label: "Help" },
                  { id: "settings", icon: "settings", label: "Settings", href: "#settings" },
                ]}
                onChat={() => {}}
              />
            }
          >
            <DemoContent
              heading="Dashboard"
              body="The rail runs edge to edge on the shell colour behind a hairline, and the content sits crisp beside it, nothing raised. The toolbar leaves the page for an app bar on the rail's brand line, one hairline under both."
            />
          </AppLayout>
        </div>
      </section>

      {/* Toolbar */}
      <section className={styles.section}>
        <SectionTitle title="Toolbar" />
        <p className={styles.introBody}>
          The toolbar slot seats the app&apos;s bar and holds it while the page
          scrolls. In inset, the default, it runs across the whole raised
          surface on the rail&apos;s brand line, one hairline under both;
          floating keeps it at the top of the content column, at the
          content&apos;s width; flush lifts it into an app bar above the page;
          a phone keeps it in the page. Put an AppToolbar in it for the usual
          search, icon controls and AI chat, or any row of your own. Scroll the
          demo to see the bar hold its place.
        </p>
        <div className={styles.layoutDemo}>
          <AppLayout
            theme="inherit"
            skipLinkLabel=""
            mainId="app-layout-demo-5"
            sections={demoSections}
            profile={demoProfile}
            activeKey="dashboard"
            logoText="Northlight"
            toolbar={
              <AppToolbar
                onSearch={openSitePalette}
                actions={[
                  notifications.action,
                  { id: "help", icon: "help", label: "Help" },
                  { id: "settings", icon: "settings", label: "Settings", href: "#settings" },
                ]}
                onChat={() => {}}
              />
            }
          >
            <DemoContent
              heading="Dashboard"
              body="The bar above stays pinned at the top of the surface while this content scrolls under it."
            />
            {["Balances", "Recent activity", "Scheduled payments", "Statements"].map((heading) => (
              <DemoContent
                key={heading}
                heading={heading}
                body="More of the page, so the surface scrolls and the toolbar holds its place above it."
              />
            ))}
          </AppLayout>
        </div>
      </section>

      {/* Toolbar over the side panel */}
      <section className={styles.section}>
        <SectionTitle title="Toolbar over the side panel" />
        <p className={styles.introBody}>
          By default the bar starts where the content starts, so it moves over
          when a side panel opens and moves back when it closes. A trail that
          leads the bar jumps with it between pages. Set toolbarOverPanel and,
          in flush and inset, the bar runs from the rail&apos;s edge over the
          side panel&apos;s top row instead. It starts in the same place whether
          a panel is open or not, so the trail holds still, and the
          panel&apos;s title gives way to the bar. Floating ignores it and keeps
          the bar in the content column.
        </p>
        {/* The rail and its open panel leave this frame no content column in a narrow page column, so the frame keeps a floor and scrolls sideways inside this box. */}
        <div className={styles.layoutDemoScroll}>
        <div className={`${styles.layoutDemo} ${styles.layoutDemoWide}`}>
          <AppLayout
            theme="inherit"
            skipLinkLabel=""
            mainId="app-layout-demo-7"
            sections={demoSections}
            profile={demoProfile}
            activeKey="components"
            activeSubKey="buttons"
            logoText="Northlight"
            layout="flush"
            toolbarOverPanel
            sidebarProps={{ defaultPanelOpen: true }}
            toolbar={
              <AppToolbar
                leading={
                  <Breadcrumb
                    items={[
                      { label: "Design", href: "#" },
                      { label: "Components", href: "#" },
                      { label: "Buttons" },
                    ]}
                  />
                }
                onSearch={openSitePalette}
                actions={[
                  notifications.action,
                  { id: "help", icon: "help", label: "Help" },
                ]}
                onChat={() => {}}
              />
            }
          >
            <DemoContent
              heading="Buttons"
              body="The bar starts at the rail's edge, over the open panel. Close the panel and the trail stays where it is."
            />
          </AppLayout>
        </div>
        </div>
      </section>

      {/* A chat in each layout */}
      <section className={styles.section}>
        <SectionTitle title="A chat in each layout" />
        <p className={styles.introBody}>
          A chat docks at the far edge of the shell and takes its room from the
          page, and it wears the layout&apos;s own edge: in flush it runs full
          height behind a hairline with its header on the bar&apos;s line, in
          inset it is a second raised surface beside the content, and in
          floating it is a card off the edge. Pass ChatLauncher the matching
          surface (flush, inset, or raised for floating) and the shell makes
          the room itself. Floating is the reader&apos;s other seat in every
          layout: a card over the page that takes no room. Below the dock
          width the same chat becomes an overlay, and on a phone a full
          screen. Open the frame to try it.
        </p>
        <ShellPermutations views={CHAT_VIEWS} title="A chat in the app shell" viewsLabel="Chat seat" />
      </section>

      {/* A panel in each layout */}
      <section className={styles.section}>
        <SectionTitle title="A panel in each layout" />
        <p className={styles.introBody}>
          A record opens beside the page in a Drawer with layout set to docked.
          Render it inside the layout and it takes the seat the shell keeps at
          the far end of the page, under the bar, so opening it narrows the
          page rather than covering the shell. Where the two do not fit beside an
          expanded rail, the rail folds first and comes back when the panel
          closes. It follows the layout the same
          way a chat does, and with a chat docked too the panel sits between
          the page and the chat. The Drawer page covers its header, its trail
          and its keys.
        </p>
        <ShellPermutations views={PANEL_VIEWS} title="A docked panel in the app shell" viewsLabel="Beside the page" />
      </section>

      {/* Height */}
      <section className={styles.section}>
        <SectionTitle title="Screen height" />
        <p className={styles.introBody}>
          By default the page grows with its content and scrolls, or in the
          inset layout the raised surface scrolls inside itself. A screen whose
          panes scroll themselves, such as a board, a calendar or a mail
          client, passes height=&quot;viewport&quot;: the shell holds the
          window&apos;s height at every width, the page never scrolls, and the
          content&apos;s last child grows into the height left under the bar.
        </p>
      </section>

      {/* Compact */}
      <section className={styles.section}>
        <SectionTitle title="Compact" />
        <p className={styles.introBody}>
          The size prop sets the density of the whole shell. Compact draws the
          rail&apos;s rows and the toolbar&apos;s controls at 32px rather than
          40px, so a dense app fits more on the screen, and narrows the rail
          and its side panel with them. In flush the band across the top is a
          step shorter too, 56px rather than 64px, with the logo, the side
          panel&apos;s title, the bar and a docked chat&apos;s header still on one
          line. The layout hands its size to the AppToolbar in its toolbar
          slot and to a chat inside it, so the bar, the rail and the chat
          always stay at one density. An app that composes the parts itself
          mounts AppShellSizeProvider, from rift-ds/behaviors/AppShellSize,
          around them for the same effect.
        </p>
        <div className={styles.layoutDemo}>
          <AppLayout
            theme="inherit"
            skipLinkLabel=""
            mainId="app-layout-demo-6"
            sections={demoSections}
            profile={demoProfile}
            activeKey="dashboard"
            logoText="Northlight"
            size="compact"
            defaultExpanded={true}
            toolbar={
              <AppToolbar
                onSearch={openSitePalette}
                actions={[
                  notifications.action,
                  { id: "help", icon: "help", label: "Help" },
                  { id: "settings", icon: "settings", label: "Settings", href: "#settings" },
                ]}
                onChat={() => {}}
              />
            }
          >
            <DemoContent
              heading="Dashboard"
              body="The rail's rows and the toolbar's controls share the 32px step, set once on the layout."
            />
          </AppLayout>
        </div>
      </section>

      <ComponentInstallStrip slug="app-layout" />
    </div>
  );
}
