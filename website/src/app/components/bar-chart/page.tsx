"use client";

import React from "react";
import PageBreadcrumb from "@/components/PageBreadcrumb/PageBreadcrumb";
import { BarChart } from "rift-ds/components/Chart/BarChart";
import { SectionTitle } from "rift-ds/components/SectionTitle/SectionTitle";
import PageLinks from "../../../components/PageLinks/PageLinks";
import styles from "./page.module.css";
import ComponentInstallStrip from "@/components/ComponentInstallStrip/ComponentInstallStrip";

function generatePageViews() {
  const data: { label: string; value: number }[] = [];
  const start = new Date(2024, 3, 1);
  for (let i = 0; i < 90; i++) {
    const d = new Date(start);
    d.setDate(d.getDate() + i);
    const label = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    const value = Math.round(80 + Math.random() * 300);
    data.push({ label, value });
  }
  return data;
}

const pageViewData = generatePageViews();

const topCustomers = [
  { label: "Northwind Logistics", value: 412800 },
  { label: "Halcyon Partners", value: 365200 },
  { label: "Aperture Labs", value: 298400 },
  { label: "Vandelay Industries", value: 251900 },
  { label: "Sterling Foods", value: 187300 },
];

export default function BarChartPage() {
  return (
    <div className={styles.dsContent}>
      <PageBreadcrumb />
      <div className={`${styles.pageHeader} animate-in`}>
        <h1 className={styles.pageTitle}>Bar chart</h1>
        <PageLinks storybookPath="/?path=/docs/components-barchart--docs" />
      </div>

      <div className={`${styles.introSection} animate-in animate-delay-1`}>
        <p className={styles.subDisplay}>
          Compare values across categories or time
        </p>
        <p className={styles.introBody}>
          Bars carry a value each, with hover tooltips, an optional data label, and a summary row for headline stats. The palette leads with the action colour and steps through the accent tokens.
        </p>
      </div>

      <section className={`${styles.section} animate-in animate-delay-2`}>
        <SectionTitle title="Interactive" />
        <BarChart
          data={pageViewData}
          title="Bar chart (interactive)"
          subtitle="Showing total visitors for the last 3 months"
          dataLabel="Page views"
          summaryItems={[
            { label: "Desktop", value: 24828 },
            { label: "Mobile", value: 25010 },
          ]}
        />
      </section>

      <section className={`${styles.section} animate-in animate-delay-3`}>
        <SectionTitle title="Horizontal" />
        <p>
          Each category takes a row, with its name in full beside its bar: for a ranking, or for names too long to sit under a column.
        </p>
        <BarChart
          data={topCustomers}
          orientation="horizontal"
          title="Top customers"
          subtitle="Net revenue, last 12 months"
          dataLabel="Net revenue"
          height={240}
          yAxisFormatter={(value) => `$${value / 1000}K`}
          valueFormatter={(value) => `$${value.toLocaleString("en-US")}`}
        />
      </section>

      <ComponentInstallStrip slug="bar-chart" />
    </div>
  );
}
