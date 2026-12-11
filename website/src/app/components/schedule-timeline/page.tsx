import React from "react";
import PageBreadcrumb from "@/components/PageBreadcrumb/PageBreadcrumb";
import { SectionTitle } from "rift-ds/components/SectionTitle/SectionTitle";
import PageLinks from "../../../components/PageLinks/PageLinks";
import styles from "./page.module.css";
import ComponentInstallStrip from "@/components/ComponentInstallStrip/ComponentInstallStrip";
import { ScheduleTimelineDemo } from "./ScheduleTimelineDemo";

export default function ScheduleTimelinePage() {
  return (
    <div className={styles.dsContent}>
      <PageBreadcrumb />
      <div className={`${styles.pageHeader} animate-in`}>
        <h1 className={styles.pageTitle}>Schedule timeline</h1>
        <PageLinks storybookPath="/?path=/docs/components-scheduletimeline--docs" />
      </div>

      <div className={`${styles.introSection} animate-in animate-delay-1`}>
        <p className={styles.subDisplay}>Who is free, and when</p>
        <p className={styles.introBody}>
          Schedule timeline sets people as rows against time running across a few days, grouped by team, with each person’s off hours shaded. Drag an event along its row to move it, or onto another person to hand it over; drag either end to change its times, or draw on empty time to book someone. Tick two or more people and the find-a-time row offers every stretch they are all free.
        </p>
      </div>

      <section className={styles.section}>
        <SectionTitle title="Three days of a team" />
        <ScheduleTimelineDemo />
      </section>

      <ComponentInstallStrip slug="schedule-timeline" />
    </div>
  );
}
