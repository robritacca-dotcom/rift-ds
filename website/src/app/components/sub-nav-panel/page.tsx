"use client";

import React, { useState } from "react";
import PageBreadcrumb from "@/components/PageBreadcrumb/PageBreadcrumb";
import { SubNavPanel } from "rift-ds/components/SubNavPanel/SubNavPanel";
import type { SubNavPanelItem } from "rift-ds/components/SubNavPanel/SubNavPanel";
import { Button } from "rift-ds/components/Button/Button";
import { SectionTitle } from "rift-ds/components/SectionTitle/SectionTitle";
import PageLinks from "../../../components/PageLinks/PageLinks";
import styles from "./page.module.css";
import ComponentInstallStrip from "@/components/ComponentInstallStrip/ComponentInstallStrip";

const reportItems: SubNavPanelItem[] = [
  { key: "standard", label: "Standard reports" },
  { key: "custom", label: "Custom reports" },
  { key: "management", label: "Management reports" },
  { key: "kpis", label: "KPIs", badge: "New" },
  { key: "sync", label: "Spreadsheet sync" },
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

const settingsItems: SubNavPanelItem[] = [
  { key: "profile", label: "Profile", group: "Account" },
  { key: "security", label: "Security", group: "Account" },
  { key: "notifications", label: "Notifications", group: "Account", badge: 3 },
  { key: "members", label: "Members", group: "Workspace", badge: 12 },
  { key: "billing", label: "Billing", group: "Workspace" },
  { key: "integrations", label: "Integrations", group: "Workspace" },
];

function CollapseDemo() {
  const [open, setOpen] = useState(true);
  return (
    <div className={styles.panelDemo}>
      {open ? (
        <SubNavPanel
          items={reportItems}
          title="Reports and analytics"
          activeKey="custom"
          onCollapse={() => setOpen(false)}
        />
      ) : (
        <div className={styles.demoStage}>
          <Button
            variant="secondary"
            size="compact"
            iconLeft="left_panel_open"
            label="Show reports"
            onClick={() => setOpen(true)}
          />
        </div>
      )}
    </div>
  );
}

/* A setting's choices laid over a page's panel: the X dismisses them and the page's links come back. */
function CloseDemo() {
  const [mode, setMode] = useState("System");
  const [overlay, setOverlay] = useState(true);
  const choices: SubNavPanelItem[] = ["System", "Light", "Dark"].map((value) => ({
    key: `mode-${value}`,
    label: value,
    selected: value === mode,
    onClick: () => setMode(value),
  }));
  return (
    <div className={styles.panelDemo}>
      {overlay ? (
        <SubNavPanel items={choices} title="Mode" onClose={() => setOverlay(false)} />
      ) : (
        <div className={styles.demoStage}>
          <SubNavPanel items={reportItems} title="Reports and analytics" activeKey="custom" />
          <Button variant="secondary" size="compact" iconLeft="contrast" label="Choose a mode" onClick={() => setOverlay(true)} />
        </div>
      )}
    </div>
  );
}

function DrillInDemo() {
  const [screen, setScreen] = useState<"menu" | "reports">("reports");
  const menuItems: SubNavPanelItem[] = [
    { key: "home", label: "Home" },
    { key: "reports", label: "Reports", onClick: () => setScreen("reports") },
    { key: "clients", label: "Clients" },
    { key: "payroll", label: "Payroll" },
  ];
  return (
    <div className={styles.panelDemo}>
      {screen === "reports" ? (
        <SubNavPanel
          items={reportItems}
          title="Reports and analytics"
          activeKey="standard"
          onBack={() => setScreen("menu")}
          backLabel="Menu"
        />
      ) : (
        <SubNavPanel items={menuItems} title="Menu" activeKey="reports" />
      )}
    </div>
  );
}

export default function SubNavPanelPage() {
  return (
    <div className={styles.dsContent}>
      <PageBreadcrumb />
      <div className={`${styles.pageHeader} animate-in`}>
        <h1 className={styles.pageTitle}>Sub-nav panel</h1>
        <PageLinks storybookPath="/?path=/docs/components-subnavpanel--docs" />
      </div>

      <div className={`${styles.introSection} animate-in animate-delay-1`}>
        <p className={styles.subDisplay}>
          The second column of app navigation
        </p>
        <p className={styles.introBody}>
          A 240px column listing the pages inside one section, under a heading that names it. Items can sit under group headings, carry a count badge, and nest one level deep as an accordion. It works on its own, and it is the panel AppSidebar opens beside the rail when navigation runs to a third level.
        </p>
      </div>

      <section className={`${styles.section} animate-in animate-delay-2`}>
        <SectionTitle title="Default" />
        <p className={styles.sectionBody}>
          Flat rows with one accordion. Financial planning stays closed until it is pressed, and its rows hang from a tree line under the label.
        </p>
        <div className={styles.panelDemo} data-anchor-ignore>
          <SubNavPanel
            items={reportItems}
            title="Reports and analytics"
            activeKey="standard"
          />
        </div>
      </section>

      <section className={styles.section}>
        <SectionTitle title="Compact" />
        <p className={styles.sectionBody}>
          At size compact the rows take the rail&apos;s compact geometry: 32px tall, with the label in the smaller paragraph style. Inside an AppLayout the panel takes the layout&apos;s size without being told, and AppSidebar opens it 200px wide at that size.
        </p>
        <div className={styles.panelDemo} data-anchor-ignore>
          <SubNavPanel
            items={reportItems}
            title="Reports and analytics"
            activeKey="standard"
            size="compact"
          />
        </div>
      </section>

      <section className={`${styles.section} animate-in animate-delay-3`}>
        <SectionTitle title="Current page inside an accordion" />
        <p className={styles.sectionBody}>
          When activeKey names a nested row, the accordion holding it starts open, so the reader lands with their place already showing. Close it and the parent row keeps the emphasis weight.
        </p>
        <div className={styles.panelDemo} data-anchor-ignore>
          <SubNavPanel
            items={reportItems}
            title="Reports and analytics"
            activeKey="budgets"
          />
        </div>
      </section>

      <section className={`${styles.section} animate-in animate-delay-4`}>
        <SectionTitle title="Groups and badges" />
        <p className={styles.sectionBody}>
          Consecutive items that share a group render under one heading. A badge adds the same count pill the app sidebar uses.
        </p>
        <div className={styles.panelDemo} data-anchor-ignore>
          <SubNavPanel
            items={settingsItems}
            title="Settings"
            activeKey="profile"
          />
        </div>
      </section>

      <section className={styles.section}>
        <SectionTitle title="Collapse control" />
        <p className={styles.sectionBody}>
          Passing onCollapse adds a close control beside the heading. The panel reports the press; the host decides what showing and hiding it means.
        </p>
        <div data-anchor-ignore>
          <CollapseDemo />
        </div>
      </section>

      <section className={styles.section}>
        <SectionTitle title="Close control" />
        <p className={styles.sectionBody}>
          Passing onClose instead draws a close X, for a panel laid over another, such as a setting&apos;s choices over a page&apos;s links: closing dismisses it rather than folding the panel away. It takes the collapse control&apos;s place on the heading&apos;s row, so the panel is the same height either way.
        </p>
        <div data-anchor-ignore>
          <CloseDemo />
        </div>
      </section>

      <section className={styles.section}>
        <SectionTitle title="Back row" />
        <p className={styles.sectionBody}>
          Passing onBack adds a row above the heading that returns to the level above, for a host that drills into the panel as a screen of its own. The app sidebar’s phone drawer drills in on a drill menu instead. Press Menu, then Reports, to move between the two levels.
        </p>
        <div data-anchor-ignore>
          <DrillInDemo />
        </div>
      </section>

      <ComponentInstallStrip slug="sub-nav-panel" />
    </div>
  );
}
