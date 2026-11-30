"use client";

import React from "react";
import PageBreadcrumb from "@/components/PageBreadcrumb/PageBreadcrumb";
import { Stat } from "rift-ds/components/Stat/Stat";
import { COMPONENT_COUNT } from "rift-ds/components/registry";
import { Panel } from "rift-ds/components/Panel/Panel";
import { SectionTitle } from "rift-ds/components/SectionTitle/SectionTitle";
import PageLinks from "../../../components/PageLinks/PageLinks";
import styles from "./page.module.css";
import ComponentInstallStrip from "@/components/ComponentInstallStrip/ComponentInstallStrip";

export default function StatPage() {
  return (
    <div className={styles.dsContent}>
      <PageBreadcrumb />
      <div className={`${styles.pageHeader} animate-in`}>
        <h1 className={styles.pageTitle}>Stat</h1>
        <PageLinks
          storybookPath="/?path=/docs/components-stat--docs"
        />
      </div>

      <div className={`${styles.introSection} animate-in animate-delay-1`}>
        <p className={styles.subDisplay}>
          Headline metrics with labels and trend deltas
        </p>
        <p className={styles.introBody}>
          A Stat gives one number room to speak: display-weight numeral, quiet label,
          and an optional trend annotation. Compose several in a row for the metrics
          band that opens a dashboard or a report.
        </p>
      </div>

      {/* Sizes */}
      <section className={styles.section}>
        <SectionTitle title="Sizes" />
        <div className={styles.variantRow}>
          <Stat value="~50M" label="Sessions served" />
          <Stat size="large" value="95%+" label="Modelling effort reduced" />
        </div>
      </section>

      {/* Trends */}
      <section className={styles.section}>
        <SectionTitle title="Trend deltas" />
        <div className={styles.variantRow}>
          <Stat value="~900%" label="Successful generations" trend="up" delta="after clash visualisation" />
          <Stat value="42%" label="Time to outcome" trend="down" delta="faster than baseline" />
          <Stat value={String(COMPONENT_COUNT)} label="Components in the library" trend="neutral" delta="and counting" />
        </div>
      </section>

      {/* Sentiment */}
      <section className={styles.section}>
        <SectionTitle title="Sentiment" />
        <div className={styles.variantRow}>
          <Stat value="4m 12s" label="Median first reply" trend="down" sentiment="positive" delta="3 min faster" />
          <Stat value="2.8%" label="Monthly churn" trend="up" sentiment="negative" delta="+0.4 pts" />
          <Stat value="61" label="Net promoter score" trend="down" sentiment="neutral" delta="-1, within the margin" />
        </div>
      </section>

      {/* Delta placement */}
      <section className={styles.section}>
        <SectionTitle title="Delta placement" />
        <p className={styles.sectionIntro}>
          Where the delta sits is a prop. The default stacks it at the bottom, under
          the label; deltaPlacement=&quot;inline&quot; moves it to the top, riding the
          value&apos;s baseline, which is the arrangement dashboard KPI tiles want.
          deltaPlacement=&quot;auto&quot; chooses by the room it has: inline in a wide tile,
          under the value whenever a long figure leaves it no room beside it, and
          stacked once the tile is narrow, such as two KPI tiles side by side on a phone.
          It fills its parent and reads its own width, so it restacks wherever it sits.
        </p>
        <div className={styles.variantRow}>
          <Stat value="$24,380" label="Stacked, the default" trend="up" delta="+8.4%" />
          <Stat value="$24,380" label="Inline, for KPI tiles" trend="up" delta="+8.4%" deltaPlacement="inline" />
        </div>
        <div className={styles.variantRow}>
          <div className={styles.autoWide}>
            <Stat value="$24,380" label="Auto, in a wide tile" trend="up" delta="+8.4%" deltaPlacement="auto" />
          </div>
          <div className={styles.autoNarrow}>
            <Stat value="$24,380" label="Auto, narrow" trend="up" delta="+8.4%" deltaPlacement="auto" />
          </div>
        </div>
      </section>

      {/* KPI tiles */}
      <section className={styles.section}>
        <SectionTitle title="KPI tiles" />
        <p className={styles.introBody}>
          A Stat has no surface of its own. On a dashboard, give each one a bordered Panel:
          a grid of tiles, one metric in each, with deltaPlacement=&quot;auto&quot; so a
          tile restacks when it gets narrow. The dashboard block ships the same grid
          with deltaPlacement=&quot;inline&quot;, so its row reads as one shape. The
          figures here are demo data.
        </p>
        <div className={styles.kpiGrid}>
          <Panel bordered>
            <Stat value="1,284" label="Open tasks" trend="down" delta="-6.2%" deltaPlacement="auto" />
          </Panel>
          <Panel bordered>
            <Stat value="92%" label="On-time delivery" trend="up" delta="+3.1%" deltaPlacement="auto" />
          </Panel>
          <Panel bordered>
            <Stat value="$24,380" label="Revenue this week" trend="up" delta="+8.4%" deltaPlacement="auto" />
          </Panel>
          <Panel bordered>
            <Stat value="18" label="Active projects" trend="neutral" delta="No change" deltaPlacement="auto" />
          </Panel>
        </div>
      </section>

      {/* Metrics band */}
      <section className={styles.section}>
        <SectionTitle title="Metrics band" />
        <p className={styles.introBody}>
          Bare on the page, a row of stats leads a report, replacing numbers
          buried in body copy. The figures here are demo data.
        </p>
        <div className={styles.variantRow}>
          <Stat value="~900%" label="Successful generations" trend="up" delta="clash visualisation" />
          <Stat value="~400%" label="Solution analysis" trend="up" delta="same release" />
          <Stat value="42%" label="Faster outcomes" />
          <Stat value="2×" label="First-generation usability" />
        </div>
      </section>

      <ComponentInstallStrip slug="stat" />
    </div>
  );
}
