import React from "react";
import PageBreadcrumb from "@/components/PageBreadcrumb/PageBreadcrumb";
import { SectionTitle } from "rift-ds/components/SectionTitle/SectionTitle";
import PageLinks from "../../../components/PageLinks/PageLinks";
import styles from "./page.module.css";
import ComponentInstallStrip from "@/components/ComponentInstallStrip/ComponentInstallStrip";
import { BoardDemo, BoardOrderDemo } from "./BoardDemo";

export default function BoardPage() {
  return (
    <div className={styles.dsContent}>
      <PageBreadcrumb />
      <div className={`${styles.pageHeader} animate-in`}>
        <h1 className={styles.pageTitle}>Board</h1>
        <PageLinks storybookPath="/?path=/docs/components-board--docs" />
      </div>

      <div className={`${styles.introSection} animate-in animate-delay-1`}>
        <p className={styles.subDisplay}>Where every piece of work stands</p>
        <p className={styles.introBody}>
          Board sets work out as cards in columns, one column per stage. Drag a card to another column to move it on, hold Alt and press an arrow key, or pick a column under Move to in its menu, which is the way on a phone. The columns stretch and compress to share the width, then scroll sideways. Your app owns the cards: the board asks for a move and draws what you give back, so a move can be refused, confirmed or undone.
        </p>
      </div>

      <section className={styles.section}>
        <SectionTitle title="Four stages" />
        <BoardDemo />
      </section>

      <section className={styles.section}>
        <SectionTitle title="In order, with a limit" />
        <p className={styles.introBody}>
          With reorderable set, a line shows where the card will land in the column. A limit shows beside the count and warns once it is passed; it never blocks a move.
        </p>
        <BoardOrderDemo />
      </section>

      <ComponentInstallStrip slug="board" />
    </div>
  );
}
