"use client";

import React from "react";
import PageBreadcrumb from "@/components/PageBreadcrumb/PageBreadcrumb";
import { MapLegend } from "rift-ds/components/MapLegend/MapLegend";
import { PageBackdrop } from "rift-ds/components/PageBackdrop/PageBackdrop";
import { PageHeader } from "rift-ds/components/PageHeader/PageHeader";
import { Panel } from "rift-ds/components/Panel/Panel";
import { SectionTitle } from "rift-ds/components/SectionTitle/SectionTitle";
import { Text } from "rift-ds/components/Text/Text";
import { WorldMap, type WorldMapPoint } from "rift-ds/components/WorldMap/WorldMap";
import PageLinks from "../../../components/PageLinks/PageLinks";
import styles from "./page.module.css";
import ComponentInstallStrip from "@/components/ComponentInstallStrip/ComponentInstallStrip";

const OPEN = "var(--color-chart-series-2)";
const CLOSED = "var(--color-chart-series-1)";

const OFFICES: WorldMapPoint[] = [
  { id: "lisbon", lat: 38.72, lng: -9.14, label: "Lisbon", color: OPEN },
  { id: "nairobi", lat: -1.29, lng: 36.82, label: "Nairobi", color: OPEN },
  { id: "osaka", lat: 34.69, lng: 135.5, label: "Osaka", color: CLOSED },
  { id: "toronto", lat: 43.65, lng: -79.38, label: "Toronto", color: CLOSED },
];

export default function PageBackdropPage() {
  return (
    <div className={styles.dsContent}>
      <PageBreadcrumb />
      <div className={`${styles.pageHeader} animate-in`}>
        <h1 className={styles.pageTitle}>Page backdrop</h1>
        <PageLinks storybookPath="/?path=/docs/components-pagebackdrop--docs" />
      </div>

      <div className={`${styles.introSection} animate-in animate-delay-1`}>
        <p className={styles.subDisplay}>The page opens on the thing it is about</p>
        <p className={styles.introBody}>
          Page backdrop puts a live scene behind the opening of a page: a map, a globe, a picture. The scene bleeds to the column’s edges and dissolves into the page, the page’s name and the key sit over it, and the cards below rise out of it. Presses in the gaps reach the scene, so every marker still opens its card. With parallax set, the scene leaves with the page a little slower than the content passing over it.
        </p>
      </div>

      <section className={styles.section}>
        <SectionTitle title="A map behind the page’s name" />
        <div className={styles.frame}>
          <PageBackdrop scene={<WorldMap points={OFFICES} fit="cover" showLabels graticuleStep={0} label="Offices by city" />}>
            <PageHeader title="Offices" />
            <Panel surface="glass" bordered padding="compact" className={styles.key}>
              <MapLegend
                title="Offices"
                items={[
                  { glyph: <span style={{ color: OPEN }}>●</span>, label: "Open now" },
                  { glyph: <span style={{ color: CLOSED }}>●</span>, label: "Closed" },
                ]}
              />
            </Panel>
          </PageBackdrop>
          <Panel surface="glass" bordered className={styles.below}>
            <Text>What follows sits over the foot of the scene. A glass Panel lets the scene show through it, softly.</Text>
          </Panel>
        </div>
      </section>

      <ComponentInstallStrip slug="page-backdrop" />
    </div>
  );
}
