import React from "react";
import PageBreadcrumb from "@/components/PageBreadcrumb/PageBreadcrumb";
import { SectionTitle } from "rift-ds/components/SectionTitle/SectionTitle";
import PageLinks from "../../../components/PageLinks/PageLinks";
import styles from "./page.module.css";
import ComponentInstallStrip from "@/components/ComponentInstallStrip/ComponentInstallStrip";
import { ScheduleTimeGridDemo } from "./ScheduleTimeGridDemo";

export default function ScheduleTimeGridPage() {
  return (
    <div className={styles.dsContent}>
      <PageBreadcrumb />
      <div className={`${styles.pageHeader} animate-in`}>
        <h1 className={styles.pageTitle}>Schedule time grid</h1>
        <PageLinks storybookPath="/?path=/docs/components-scheduletimegrid--docs" />
      </div>

      <div className={`${styles.introSection} animate-in animate-delay-1`}>
        <p className={styles.subDisplay}>The hours of a day or a week</p>
        <p className={styles.introBody}>
          Schedule time grid lays out a day or a week as hour columns, with overlapping events side by side, an all-day lane above and a line at the current time. Drag an event to move it, drag its top or bottom edge to change its times, or draw on empty time to add one; Alt with an arrow does the same from the keyboard. Drop a timed event on the all-day lane to make it all-day.
        </p>
      </div>

      <section className={styles.section}>
        <SectionTitle title="A week of a team’s events" />
        <ScheduleTimeGridDemo />
      </section>

      <ComponentInstallStrip slug="schedule-time-grid" />
    </div>
  );
}
