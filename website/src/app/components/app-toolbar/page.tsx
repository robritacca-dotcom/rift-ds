"use client";

import React from "react";
import PageBreadcrumb from "@/components/PageBreadcrumb/PageBreadcrumb";
import { AppToolbar } from "rift-ds/components/AppToolbar/AppToolbar";
import { Breadcrumb } from "rift-ds/components/Breadcrumb/Breadcrumb";
import { SectionTitle } from "rift-ds/components/SectionTitle/SectionTitle";
import PageLinks from "../../../components/PageLinks/PageLinks";
import styles from "./page.module.css";
import { openSitePalette } from "@/components/SitePalette/palette-bus";
import { useDemoNotifications } from "@/components/AppToolbarDemo/useDemoNotifications";
import ComponentInstallStrip from "@/components/ComponentInstallStrip/ComponentInstallStrip";

const noop = () => {};

/* A real host's mark, as an app shows the agent connected to it (the demo's
   own copy of the host's icon, shown beside that host's name). */
// eslint-disable-next-line @next/next/no-img-element -- a fixed-size icon in the button's icon seat, not a content image
const ClaudeLogo = () => <img src="/demos/agents/claude.svg" alt="" />;

const MODES = [
  { id: "light", label: "Light", icon: "light_mode" },
  { id: "dark", label: "Dark", icon: "dark_mode" },
];
const DENSITIES = [
  { id: "comfortable", label: "Comfortable", icon: "density_medium" },
  { id: "compact", label: "Compact", icon: "density_small" },
];

/** Two settings picked from the bar; each control wears its choice's icon. */
function ToolbarMenus() {
  const [mode, setMode] = React.useState("light");
  const [density, setDensity] = React.useState("comfortable");
  const pick = (id: string, label: string, choices: typeof MODES, value: string, set: (next: string) => void) => ({
    id,
    label,
    icon: choices.find((choice) => choice.id === value)!.icon,
    menu: choices.map((choice) => ({ id: choice.id, label: choice.label, icon: choice.icon, selected: choice.id === value, onClick: () => set(choice.id) })),
  });
  return <AppToolbar onSearch={openSitePalette} actions={[pick("mode", "Mode", MODES, mode, setMode), pick("density", "Density", DENSITIES, density, setDensity)]} onChat={noop} />;
}

export default function AppToolbarPage() {
  const notifications = useDemoNotifications();
  const actions = [
    notifications.action,
    { id: "calendar", icon: "calendar_today", label: "Calendar" },
    { id: "help", icon: "help", label: "Help" },
    { id: "settings", icon: "settings", label: "Settings", href: "#settings" },
  ];

  return (
    <div className={styles.dsContent}>
      <PageBreadcrumb />
      <div className={`${styles.pageHeader} animate-in`}>
        <h1 className={styles.pageTitle}>App toolbar</h1>
        <PageLinks storybookPath="/?path=/docs/components-apptoolbar--docs" />
      </div>

      <div className={`${styles.introSection} animate-in animate-delay-1`}>
        <p className={styles.subDisplay}>The bar along the top of an app</p>
        <p className={styles.introBody}>
          Most app screens keep the same few things above the page: the
          search, a few icon controls, the AI button and the page&apos;s
          primary action. AppToolbar lays them out in one order every time:
          the page&apos;s trail when it leads the bar, the search, space, the
          icon controls, a secondary action, the AI button and the primary
          action. An icon
          control can open a panel of its own, such as the notifications
          here, or a menu of choices, such as the colour mode. It folds in steps as the bar narrows. Seat it in
          AppLayout&apos;s toolbar slot and it stays pinned while the page
          scrolls, on the rail&apos;s brand line: in the flush layout it
          becomes the app bar above the page, and in the inset layout it runs
          across the raised surface.
        </p>
      </div>

      <section className={styles.section}>
        <SectionTitle title="Default" />
        <div className={styles.variantStack} style={{ alignItems: "stretch" }}>
          <AppToolbar onSearch={openSitePalette} actions={actions} onChat={noop} />
        </div>
      </section>

      <section className={styles.section}>
        <SectionTitle title="Primary action" />
        <p className={styles.introBody}>
          The page&apos;s one primary action goes last, after the AI button:
          a primary button with a leading icon, the same height as the AI
          button beside it.
        </p>
        <div className={styles.variantStack} style={{ alignItems: "stretch" }}>
          <AppToolbar
            onSearch={openSitePalette}
            actions={actions}
            onChat={noop}
            primaryAction={{ label: "Move money", icon: "swap_horiz" }}
          />
        </div>
      </section>

      <section className={styles.section}>
        <SectionTitle title="Secondary action" />
        <p className={styles.introBody}>
          A control the page offers beside its assistant goes just before the
          AI button: a secondary, neutral button, so it never competes with
          the assistant or the primary action. With a panel it opens that
          content below it, here the way to connect an outside agent.
        </p>
        <div className={styles.variantStack} style={{ alignItems: "stretch" }}>
          <AppToolbar
            onSearch={openSitePalette}
            actions={actions}
            onChat={noop}
            secondaryAction={{ label: "MCP", icon: "add_link", panelLabel: "Connect an agent over MCP", panel: <p className={styles.introBody}>Paste the prompt into your agent.</p> }}
          />
        </div>
        <p className={styles.introBody}>
          When the action stands for an agent connected from outside, give it
          an agent: its logo, its state and the colour its ring wears. It
          then draws as an AI button, the logo in its seat and the state on
          its ring in the agent&apos;s colour rather than the AI gradient, so
          the bar shows an outside agent at work beside its own assistant
          without reading as it. At rest it holds still on a neutral
          hairline.
        </p>
        <div className={styles.variantStack} style={{ alignItems: "stretch" }}>
          <AppToolbar
            onSearch={openSitePalette}
            actions={actions}
            onChat={noop}
            secondaryAction={{ label: "MCP", icon: "link", agent: { logo: <ClaudeLogo />, state: "working", ringColor: "#d97757" } }}
          />
        </div>
      </section>

      <section className={styles.section}>
        <SectionTitle title="With menus" />
        <p className={styles.introBody}>
          An action with a menu opens its choices below it, for a setting
          people change often. Folded into the More menu, it is a row with the
          same choices beside it.
        </p>
        <div className={styles.variantStack} style={{ alignItems: "stretch" }}>
          <ToolbarMenus />
        </div>
      </section>

      <section className={styles.section}>
        <SectionTitle title="Compact" />
        <p className={styles.introBody}>
          The compact size sets every control at the 32px row height, for a
          denser app. The search, the icon controls, the AI button and the
          primary action always share one height, at either size. Inside an
          AppLayout the bar takes the layout&apos;s size when it is given none,
          so the bar and the rail stay at one density.
        </p>
        <div className={styles.variantStack} style={{ alignItems: "stretch" }}>
          <AppToolbar
            size="compact"
            onSearch={openSitePalette}
            actions={actions}
            onChat={noop}
            primaryAction={{ label: "Move money", icon: "swap_horiz" }}
          />
        </div>
      </section>

      <section className={styles.section}>
        <SectionTitle title="Loading" />
        <p className={styles.introBody}>
          While the app loads, loading draws each control as a placeholder of
          its size: a field for the search, a disc for each icon control and
          a pill for the AI button and the primary action. They fold with the
          bar&apos;s width as the controls do, so nothing moves when the
          controls arrive, and one status names the wait for a screen reader.
        </p>
        <div className={styles.variantStack} style={{ alignItems: "stretch" }}>
          <AppToolbar
            loading
            onSearch={openSitePalette}
            actions={actions}
            onChat={noop}
            primaryAction={{ label: "Move money", icon: "swap_horiz" }}
          />
        </div>
      </section>

      <section className={styles.section}>
        <SectionTitle title="Narrowing" />
        <p className={styles.introBody}>
          The bar measures itself, not the screen, so beside an open rail or
          chat it folds the same way it does on a phone. The search keeps a
          usable width until there is no room for it. Then it folds in three
          steps: the AI button and the primary action to their icons, the
          search to its icon, and the icon controls after the first into a
          More menu. A bar with more icon controls than it has room for
          folds them at any width, before they would run over.
        </p>
        {[640, 480, 340].map((width) => (
          <div key={width} className={styles.variantStack} style={{ alignItems: "stretch", maxWidth: `${width}px` }}>
            <AppToolbar
              onSearch={openSitePalette}
              actions={actions}
              onChat={noop}
              primaryAction={{ label: "Move money", icon: "swap_horiz" }}
            />
          </div>
        ))}
      </section>

      <section className={styles.section}>
        <SectionTitle title="Beside a long trail" />
        <p className={styles.introBody}>
          When the bar leads with a page&apos;s trail, it measures the trail too. The search keeps its field only on a roomy bar, at its full width with clear room between the trail and it; otherwise it folds to its icon, the first of the icon controls, rather than crowding the trail. The trail stays on one line, and once the bar is too tight to show it whole it can move into the page header instead (leadingOverflow and Page header&apos;s breadcrumbFromBar), where it has the room to read in full.
        </p>
        <div className={styles.variantStack} style={{ alignItems: "stretch", maxWidth: "760px" }}>
          <AppToolbar
            leading={
              <Breadcrumb
                items={[
                  { label: "Larkspur", href: "#" },
                  { label: "Sales", href: "#" },
                  { label: "Fulfilment", href: "#" },
                  { label: "Returns and exchanges" },
                ]}
              />
            }
            searchPlacement="center"
            onSearch={openSitePalette}
            actions={actions}
            onChat={noop}
          />
        </div>
      </section>

      <section className={styles.section}>
        <SectionTitle title="Search at the end" />
        <p className={styles.introBody}>
          With searchPlacement set to end, the search sits just before the icon
          controls, where its folded icon goes, as a site&apos;s header carries
          its search. It stands one --gap-300 step from the first control, and
          every gap along the end of the bar is that same step.
        </p>
        <div className={styles.variantStack} style={{ alignItems: "stretch" }}>
          <AppToolbar
            searchPlacement="end"
            onSearch={openSitePalette}
            actions={actions}
            onChat={noop}
          />
        </div>
      </section>

      <ComponentInstallStrip slug="app-toolbar" />
    </div>
  );
}
