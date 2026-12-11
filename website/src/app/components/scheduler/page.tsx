import React from "react";
import PageBreadcrumb from "@/components/PageBreadcrumb/PageBreadcrumb";
import { SectionTitle } from "rift-ds/components/SectionTitle/SectionTitle";
import PageLinks from "../../../components/PageLinks/PageLinks";
import styles from "./page.module.css";
import ComponentInstallStrip from "@/components/ComponentInstallStrip/ComponentInstallStrip";
import { SchedulerDemo } from "./SchedulerDemo";

export default function SchedulerPage() {
  return (
    <div className={styles.dsContent}>
      <PageBreadcrumb />
      <div className={`${styles.pageHeader} animate-in`}>
        <h1 className={styles.pageTitle}>Scheduler</h1>
        <PageLinks storybookPath="/?path=/docs/components-scheduler--docs" />
      </div>

      <div className={`${styles.introSection} animate-in animate-delay-1`}>
        <p className={styles.subDisplay}>A whole calendar in one component</p>
        <p className={styles.introBody}>
          Scheduler puts the schedule toolbar over a day, week, month, year, agenda or people view, opens each event in a panel, and makes new events from Create or a drag on empty time. It keeps the day in view, the view and the open event; your app keeps the events and hears every change. Leave out a handler and its action goes, or set it read-only to show a calendar nobody can change.
        </p>
      </div>

      <section className={styles.section}>
        <SectionTitle title="A team’s week" />
        <SchedulerDemo />
      </section>

      <section className={styles.section}>
        <SectionTitle title="Read-only, with a legend" />
        <SchedulerDemo readOnly />
      </section>

      <ComponentInstallStrip slug="scheduler" />
    </div>
  );
}
