import React from "react";
import PageBreadcrumb from "@/components/PageBreadcrumb/PageBreadcrumb";
import { SectionTitle } from "rift-ds/components/SectionTitle/SectionTitle";
import { Icon } from "rift-ds/components/Icon/Icon";
import { Stack } from "rift-ds/components/Stack/Stack";
import PageLinks from "../../../components/PageLinks/PageLinks";
import styles from "./page.module.css";
import ComponentInstallStrip from "@/components/ComponentInstallStrip/ComponentInstallStrip";

/* A made-up company's logo, on the 24 by 24 grid Simple Icons draws on. */
const BRAND_LOGO = "M12 2 22 20H2z";

export default function IconPage() {
  return (
    <div className={styles.dsContent}>
      <PageBreadcrumb />
      <div className={`${styles.pageHeader} animate-in`}>
        <h1 className={styles.pageTitle}>Icon</h1>
        <PageLinks storybookPath="/?path=/docs/components-icon--docs" />
      </div>

      <div className={`${styles.introSection} animate-in animate-delay-1`}>
        <p className={styles.subDisplay}>One glyph on the icon scale</p>
        <p className={styles.introBody}>
          Icon draws one Material Symbol for the places no other component draws one: beside a heading, in a line of text, at the head of a card. It sits on the icon scale, mirrors in a right-to-left context when it points along the line, and stays hidden from assistive tech unless it carries meaning of its own, when a label names it.
        </p>
      </div>

      <section className={styles.section}>
        <SectionTitle title="Sizes" />
        <div className={styles.demoSurface}>
          <Stack direction="row" gap="500">
            <Icon name="settings" size="500" />
            <Icon name="settings" size="600" />
            <Icon name="settings" size="800" />
            <Icon name="settings" size="1200" />
          </Stack>
        </div>
      </section>

      <section className={styles.section}>
        <SectionTitle title="Tones, filled and tile" />
        <div className={styles.demoSurface}>
          <Stack direction="row" gap="500">
            <Icon name="star" />
            <Icon name="star" tone="neutral" />
            <Icon name="star" filled />
            <Icon name="payments" size="500" tile />
            <Icon name="lock" label="Private" />
          </Stack>
        </div>
      </section>

      <section className={styles.section}>
        <SectionTitle title="Accent tiles" />
        <p className={styles.sectionBody}>
          With an accent, a tile takes one of the six ambient accent roles: the accent as a soft fill behind the glyph and the glyph in the accent, so every theme recolours both. It marks one of a set of things, a site or a project, and never an action. AppSidebar draws a row&apos;s accent with it.
        </p>
        <div className={styles.demoSurface}>
          <Stack direction="row" gap="300" wrap>
            <Icon name="storefront" size="500" tile accent="cobalt" />
            <Icon name="menu_book" size="500" tile accent="mint" />
            <Icon name="edit_note" size="500" tile accent="coral" />
            <Icon name="web" size="500" tile accent="violet" />
            <Icon name="monitor_heart" size="500" tile accent="amber" />
            <Icon name="language" size="500" tile accent="gold" />
          </Stack>
        </div>
      </section>

      <section className={styles.section}>
        <SectionTitle title="Inline tiles" />
        <p className={styles.sectionBody}>
          An inline tile is the small mark beside a name, in a table row, a list row or a nav row. It is the icon&apos;s own size across in place of a control&apos;s height, with the glyph two thirds of it, so it sits on the name&apos;s line at either density. A link around the name underlines the name and never the glyph.
        </p>
        <div className={styles.demoSurface}>
          <Stack gap="300">
            <Stack direction="row" gap="200" align="center">
              <Icon name="storefront" tile inline accent="cobalt" />
              <span>Default, on the 600 step</span>
            </Stack>
            <Stack direction="row" gap="200" align="center">
              <Icon name="menu_book" size="500" tile inline accent="mint" />
              <span>Compact, on the 500 step</span>
            </Stack>
          </Stack>
        </div>
      </section>

      <section className={styles.section}>
        <SectionTitle title="Logos" />
        <p className={styles.sectionBody}>
          Give a <code>path</code> in place of a name to draw a logo, and <code>tileColor</code> for the company&apos;s own colour. The tile is a tint of it, or the whole colour with <code>solid</code>.
        </p>
        <div className={styles.demoSurface}>
          <Stack direction="row" gap="300" align="center">
            <Icon path={BRAND_LOGO} size="800" tile inline tileColor="var(--color-core-accent-violet)" />
            <Icon path={BRAND_LOGO} size="800" tile inline tileColor="var(--color-core-accent-violet)" solid />
          </Stack>
        </div>
      </section>

      <ComponentInstallStrip slug="icon" />
    </div>
  );
}
