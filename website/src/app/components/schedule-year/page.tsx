import React from "react";
import PageBreadcrumb from "@/components/PageBreadcrumb/PageBreadcrumb";
import { SectionTitle } from "rift-ds/components/SectionTitle/SectionTitle";
import PageLinks from "../../../components/PageLinks/PageLinks";
import styles from "./page.module.css";
import ComponentInstallStrip from "@/components/ComponentInstallStrip/ComponentInstallStrip";
import { ScheduleYearDemo } from "./ScheduleYearDemo";

export default function ScheduleYearPage() {
  return (
    <div className={styles.dsContent}>
      <PageBreadcrumb />
      <div className={`${styles.pageHeader} animate-in`}>
        <h1 className={styles.pageTitle}>Schedule year</h1>
        <PageLinks storybookPath="/?path=/docs/components-scheduleyear--docs" />
      </div>

      <div className={`${styles.introSection} animate-in animate-delay-1`}>
        <p className={styles.subDisplay}>A year of a schedule at a glance</p>
        <p className={styles.introBody}>
          Schedule year lays out the twelve months as small date pickers, as many to a row as fit, with a dot under every busy day. A day opens that day and a month&rsquo;s name opens the month. Each month is one tab stop, and the arrow keys carry on from one month into the next.
        </p>
      </div>

      <section className={styles.section}>
        <SectionTitle title="A year with busy days" />
        <ScheduleYearDemo />
      </section>

      <ComponentInstallStrip slug="schedule-year" />
    </div>
  );
}
