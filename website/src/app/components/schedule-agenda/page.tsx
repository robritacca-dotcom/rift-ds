import React from "react";
import PageBreadcrumb from "@/components/PageBreadcrumb/PageBreadcrumb";
import { SectionTitle } from "rift-ds/components/SectionTitle/SectionTitle";
import PageLinks from "../../../components/PageLinks/PageLinks";
import styles from "./page.module.css";
import ComponentInstallStrip from "@/components/ComponentInstallStrip/ComponentInstallStrip";
import { ScheduleAgendaDemo } from "./ScheduleAgendaDemo";

export default function ScheduleAgendaPage() {
  return (
    <div className={styles.dsContent}>
      <PageBreadcrumb />
      <div className={`${styles.pageHeader} animate-in`}>
        <h1 className={styles.pageTitle}>Schedule agenda</h1>
        <PageLinks storybookPath="/?path=/docs/components-scheduleagenda--docs" />
      </div>

      <div className={`${styles.introSection} animate-in animate-delay-1`}>
        <p className={styles.subDisplay}>The days ahead as a list</p>
        <p className={styles.introBody}>
          Schedule agenda lists the days that have events, each event a row in the order it starts, with all-day events first and a heading at each new week. A row opens its event, and on a focused row Alt with an arrow moves it a day. Narrower than a phone, the rows become cards in each event&rsquo;s colour.
        </p>
      </div>

      <section className={styles.section}>
        <SectionTitle title="A fortnight of events" />
        <ScheduleAgendaDemo />
      </section>

      <ComponentInstallStrip slug="schedule-agenda" />
    </div>
  );
}
