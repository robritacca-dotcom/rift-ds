import React from "react";
import PageBreadcrumb from "@/components/PageBreadcrumb/PageBreadcrumb";
import { SectionTitle } from "rift-ds/components/SectionTitle/SectionTitle";
import PageLinks from "../../../components/PageLinks/PageLinks";
import styles from "./page.module.css";
import ComponentInstallStrip from "@/components/ComponentInstallStrip/ComponentInstallStrip";
import { ScheduleToolbarDemo } from "./ScheduleToolbarDemos";

export default function ScheduleToolbarPage() {
  return (
    <div className={styles.dsContent}>
      <PageBreadcrumb />
      <div className={`${styles.pageHeader} animate-in`}>
        <h1 className={styles.pageTitle}>Schedule toolbar</h1>
        <PageLinks storybookPath="/?path=/docs/components-scheduletoolbar--docs" />
      </div>

      <div className={`${styles.introSection} animate-in animate-delay-1`}>
        <p className={styles.subDisplay}>The bar over a schedule</p>
        <p className={styles.introBody}>
          Schedule toolbar holds Today, the arrows, the range in view, the view picker and the primary action in one line. It folds by its own width, as the table toolbar does: the views become a dropdown first, then the whole bar becomes a row of icon buttons with the title as a button that opens a month. With focus inside the schedule, T goes to today and J and K step forward and back.
        </p>
      </div>

      <section className={styles.section}>
        <SectionTitle title="A week at a time" />
        <ScheduleToolbarDemo />
      </section>

      <section className={styles.section}>
        <SectionTitle title="Folded in a narrow panel" />
        <ScheduleToolbarDemo narrow />
      </section>

      <ComponentInstallStrip slug="schedule-toolbar" />
    </div>
  );
}
