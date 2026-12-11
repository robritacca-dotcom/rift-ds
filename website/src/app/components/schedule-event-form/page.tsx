import React from "react";
import PageBreadcrumb from "@/components/PageBreadcrumb/PageBreadcrumb";
import { SectionTitle } from "rift-ds/components/SectionTitle/SectionTitle";
import PageLinks from "../../../components/PageLinks/PageLinks";
import styles from "./page.module.css";
import ComponentInstallStrip from "@/components/ComponentInstallStrip/ComponentInstallStrip";
import { ScheduleEventFormDemo } from "./ScheduleEventFormDemo";

export default function ScheduleEventFormPage() {
  return (
    <div className={styles.dsContent}>
      <PageBreadcrumb />
      <div className={`${styles.pageHeader} animate-in`}>
        <h1 className={styles.pageTitle}>Schedule event form</h1>
        <PageLinks storybookPath="/?path=/docs/components-scheduleeventform--docs" />
      </div>

      <div className={`${styles.introSection} animate-in animate-delay-1`}>
        <p className={styles.subDisplay}>Make an event, or change one</p>
        <p className={styles.introBody}>
          Schedule event form holds every field an event has: its title, whether it runs all day, its date and times, its place, its calendar and its notes. An end time before the start runs into the next day, and the form says so. Opened on an event drawn on the calendar, it starts as a quick title with More options for the rest.
        </p>
      </div>

      <section className={styles.section}>
        <SectionTitle title="Editing an event" />
        <ScheduleEventFormDemo />
      </section>

      <section className={styles.section}>
        <SectionTitle title="The quick form" />
        <ScheduleEventFormDemo quick />
      </section>

      <ComponentInstallStrip slug="schedule-event-form" />
    </div>
  );
}
