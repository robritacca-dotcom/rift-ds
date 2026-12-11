import React from "react";
import PageBreadcrumb from "@/components/PageBreadcrumb/PageBreadcrumb";
import { SectionTitle } from "rift-ds/components/SectionTitle/SectionTitle";
import PageLinks from "../../../components/PageLinks/PageLinks";
import styles from "./page.module.css";
import ComponentInstallStrip from "@/components/ComponentInstallStrip/ComponentInstallStrip";
import { ScheduleEventPanelDemo } from "./ScheduleEventPanelDemo";

export default function ScheduleEventPanelPage() {
  return (
    <div className={styles.dsContent}>
      <PageBreadcrumb />
      <div className={`${styles.pageHeader} animate-in`}>
        <h1 className={styles.pageTitle}>Schedule event panel</h1>
        <PageLinks storybookPath="/?path=/docs/components-scheduleeventpanel--docs" />
      </div>

      <div className={`${styles.introSection} animate-in animate-delay-1`}>
        <p className={styles.subDisplay}>Everything about one event</p>
        <p className={styles.introBody}>
          Schedule event panel is what an event opens to in a schedule view: its time and place, who is invited and how they replied, its notes and calendar. When the reader is a guest it asks for their reply. Edit, Duplicate, Colour, Delete and Close show only when you handle them, so with none it is a card to read.
        </p>
      </div>

      <section className={styles.section}>
        <SectionTitle title="A meeting the reader is invited to" />
        <ScheduleEventPanelDemo />
      </section>

      <ComponentInstallStrip slug="schedule-event-panel" />
    </div>
  );
}
