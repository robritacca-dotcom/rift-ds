"use client";

import React from "react";
import PageBreadcrumb from "@/components/PageBreadcrumb/PageBreadcrumb";
import { Tabs } from "rift-ds/components/Tabs/Tabs";
import { SectionTitle } from "rift-ds/components/SectionTitle/SectionTitle";
import PageLinks from "../../../components/PageLinks/PageLinks";
import styles from "./page.module.css";
import ComponentInstallStrip from "@/components/ComponentInstallStrip/ComponentInstallStrip";

function PanelsDemo() {
  const [value, setValue] = React.useState("overview");
  return (
    <div className={styles.variantStack}>
      <Tabs
        aria-label="Project sections"
        value={value}
        onValueChange={setValue}
        tabs={[
          { value: "overview", label: "Overview", panelId: "tabs-demo-overview" },
          { value: "activity", label: "Activity", panelId: "tabs-demo-activity" },
        ]}
      />
      <p id="tabs-demo-overview" role="tabpanel" aria-label="Overview" hidden={value !== "overview"} className={styles.introBody}>
        The project at a glance.
      </p>
      <p id="tabs-demo-activity" role="tabpanel" aria-label="Activity" hidden={value !== "activity"} className={styles.introBody}>
        What changed, most recent first.
      </p>
    </div>
  );
}

export default function TabsPage() {
  return (
    <div className={styles.dsContent}>
      <PageBreadcrumb />
      <div className={`${styles.pageHeader} animate-in`}>
        <h1 className={styles.pageTitle}>Tabs</h1>
        <PageLinks
          storybookPath="/?path=/docs/components-tabs--docs"
        />
      </div>

      <div className={`${styles.introSection} animate-in animate-delay-1`}>
        <p className={styles.subDisplay}>
          Switch between views or sections within the same page
        </p>
        <p className={styles.introBody}>
          The active tab gets an underline and a colour change. Supports optional icons and a full-width mode that stretches tabs to fill the container.
        </p>
      </div>

      {/* Default */}
      <section className={styles.section}>
        <SectionTitle title="Default" />
        <div className={styles.variantStack}>
          <Tabs
            tabs={[
              { label: "Overview", value: "overview" },
              { label: "Tokens", value: "tokens" },
              { label: "Usage", value: "usage" },
            ]}
            value="overview"
            onValueChange={() => {}}
          />
        </div>
      </section>

      {/* With icons */}
      <section className={styles.section}>
        <SectionTitle title="With icons" />
        <div className={styles.variantStack}>
          <Tabs
            tabs={[
              { label: "Design", value: "design", icon: "palette" },
              { label: "Code", value: "code", icon: "code" },
              { label: "Accessibility", value: "a11y", icon: "accessibility" },
            ]}
            value="design"
            onValueChange={() => {}}
          />
        </div>
      </section>

      {/* Compact */}
      <section className={styles.section}>
        <SectionTitle title="Compact" />
        <div className={styles.variantStack}>
          <Tabs
            tabs={[
              { label: "All", value: "all" },
              { label: "Active", value: "active" },
              { label: "Archived", value: "archived" },
            ]}
            value="all"
            size="compact"
            onValueChange={() => {}}
          />
        </div>
      </section>

      {/* A count that needs you */}
      <section className={styles.section}>
        <SectionTitle title="A count that needs you" />
        <p className={styles.introBody}>
          Set <code>attention</code> on a tab whose count is waiting on the reader, and the count is
          drawn as the filled red badge a nav shows. A plain count only says how many there are.
        </p>
        <div className={styles.variantStack}>
          <Tabs
            tabs={[
              { label: "All", value: "all", count: 14 },
              { label: "Needs you", value: "needs", count: 2, attention: true },
              { label: "Closed", value: "closed" },
            ]}
            value="all"
            onValueChange={() => {}}
          />
        </div>
      </section>

      {/* Full width */}
      <section className={styles.section}>
        <SectionTitle title="Full width" />
        <div className={styles.variantStack} style={{ width: "100%" }}>
          <Tabs
            tabs={[
              { label: "Details", value: "details" },
              { label: "Reviews", value: "reviews" },
              { label: "Related", value: "related" },
            ]}
            value="details"
            fullWidth
            onValueChange={() => {}}
          />
          <Tabs
            tabs={[
              { label: "Details", value: "details" },
              { label: "Reviews", value: "reviews" },
            ]}
            value="details"
            fullWidthLine
            onValueChange={() => {}}
          />
        </div>
      </section>

      {/* With disabled */}
      <section className={styles.section}>
        <SectionTitle title="With disabled tab" />
        <div className={styles.variantStack}>
          <Tabs
            tabs={[
              { label: "Published", value: "published" },
              { label: "Drafts", value: "drafts" },
              { label: "Scheduled", value: "scheduled", disabled: true },
            ]}
            value="published"
            onValueChange={() => {}}
          />
        </div>
      </section>

      {/* With panels */}
      <section className={styles.section}>
        <SectionTitle title="With panels" />
        <p className={styles.introBody}>
          Tabs draws the tab list and you render the panels. Give a tab a <code>panelId</code>{" "}
          and it points at its panel for assistive technology.
        </p>
        <PanelsDemo />
      </section>

      <ComponentInstallStrip slug="tabs" />
    </div>
  );
}
