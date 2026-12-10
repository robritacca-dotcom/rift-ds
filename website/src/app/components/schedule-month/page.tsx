import React from "react";
import PageBreadcrumb from "@/components/PageBreadcrumb/PageBreadcrumb";
import { SectionTitle } from "rift-ds/components/SectionTitle/SectionTitle";
import PageLinks from "../../../components/PageLinks/PageLinks";
import styles from "./page.module.css";
import ComponentInstallStrip from "@/components/ComponentInstallStrip/ComponentInstallStrip";
import { ScheduleMonthDemo } from "./ScheduleMonthDemo";

export default function ScheduleMonthPage() {
  return (
    <div className={styles.dsContent}>
      <PageBreadcrumb />
      <div className={`${styles.pageHeader} animate-in`}>
        <h1 className={styles.pageTitle}>Schedule month</h1>
        <PageLinks storybookPath="/?path=/docs/components-schedulemonth--docs" />
      </div>

      <div className={`${styles.introSection} animate-in animate-delay-1`}>
        <p className={styles.subDisplay}>A month of events you can move</p>
        <p className={styles.introBody}>
          Schedule month draws the weeks of a month with timed events as pills and all-day events as bars across their days. Drag an event to another day, drag the end of a bar to stretch it, or drag across empty days to add an event; Alt with an arrow does the same from the keyboard. A day with more than fits shows how many more, and on a phone every event becomes a coloured chip.
        </p>
      </div>

      <section className={styles.section}>
        <SectionTitle title="Drag to move, stretch and create" />
        <ScheduleMonthDemo />
      </section>

      <ComponentInstallStrip slug="schedule-month" />
    </div>
  );
}
