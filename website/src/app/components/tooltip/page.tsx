"use client";

import React from "react";
import PageBreadcrumb from "@/components/PageBreadcrumb/PageBreadcrumb";
import { Tooltip } from "rift-ds/components/Tooltip/Tooltip";
import { Button } from "rift-ds/components/Button/Button";
import { IconButton } from "rift-ds/components/IconButton/IconButton";
import { SectionTitle } from "rift-ds/components/SectionTitle/SectionTitle";
import PageLinks from "../../../components/PageLinks/PageLinks";
import styles from "./page.module.css";
import { MOTION_HOVER_QUICK_SHOW_DELAY_MS } from "rift-ds/tokens/motion";
import ComponentInstallStrip from "@/components/ComponentInstallStrip/ComponentInstallStrip";

export default function TooltipPage() {
  return (
    <div className={styles.dsContent}>
      <PageBreadcrumb />
      <div className={`${styles.pageHeader} animate-in`}>
        <h1 className={styles.pageTitle}>Tooltip</h1>
        <PageLinks
          storybookPath="/?path=/docs/components-tooltip--docs"
        />
      </div>

      <div className={`${styles.introSection} animate-in animate-delay-1`}>
        <p className={styles.subDisplay}>
          Contextual labels on hover and focus
        </p>
        <p className={styles.introBody}>
          Tooltips provide brief, informative text when users hover over or focus on an element. The bubble rides the same floating surface as Popover, staying light in light mode and dark in dark, and supports four placement positions with a directional arrow. Pressing Escape dismisses a visible tooltip from anywhere on the page.
        </p>
      </div>

      {/* Positions */}
      <section className={styles.section}>
        <SectionTitle title="Positions" />
        <div className={styles.variantRow} style={{ gap: "40px", padding: "40px 0" }}>
          <Tooltip content="Tooltip on top" position="top">
            <Button label="Top" variant="secondary" />
          </Tooltip>
          <Tooltip content="Tooltip on bottom" position="bottom">
            <Button label="Bottom" variant="secondary" />
          </Tooltip>
          <Tooltip content="Tooltip on left" position="left">
            <Button label="Left" variant="secondary" />
          </Tooltip>
          <Tooltip content="Tooltip on right" position="right">
            <Button label="Right" variant="secondary" />
          </Tooltip>
        </div>
      </section>

      {/* On icon buttons */}
      <section className={styles.section}>
        <SectionTitle title="On icon buttons" />
        <div className={styles.variantRow} style={{ gap: "20px", padding: "20px 0" }}>
          <Tooltip content="Search" position="bottom">
            <IconButton icon="search" label="Search" variant="secondary" tone="neutral" tooltip={false} />
          </Tooltip>
          <Tooltip content="Settings" position="bottom">
            <IconButton icon="settings" label="Settings" variant="secondary" tone="neutral" tooltip={false} />
          </Tooltip>
          <Tooltip content="Notifications" position="bottom">
            <IconButton icon="notifications" label="Notifications" variant="secondary" tone="neutral" tooltip={false} />
          </Tooltip>
          <Tooltip content="Profile" position="bottom">
            <IconButton icon="person" label="Profile" variant="secondary" tone="neutral" tooltip={false} />
          </Tooltip>
        </div>
      </section>

      {/* Delays */}
      <section className={styles.section}>
        <SectionTitle title="Delay options" />
        <p className={styles.introBody}>
          The default delay filters out a pointer passing over on its way somewhere else. A tooltip that stands in for a missing label, such as the name of an icon on a collapsed rail, opens on the shorter{" "}
          {/* Breaks at its underscores, or the name runs out of the column on a phone. */}
          <code>MOTION_<wbr />HOVER_<wbr />QUICK_<wbr />SHOW_<wbr />DELAY_<wbr />MS</code> instead, so a run down the icons reads each one.
        </p>
        <div className={styles.variantRow} style={{ gap: "20px", padding: "20px 0" }}>
          <Tooltip content="No delay" position="top" showDelay={0} hideDelay={0}>
            <Button label="Instant" variant="tertiary" />
          </Tooltip>
          <Tooltip content={`Quick delay (${MOTION_HOVER_QUICK_SHOW_DELAY_MS}ms)`} position="top" showDelay={MOTION_HOVER_QUICK_SHOW_DELAY_MS}>
            <Button label="Quick" variant="tertiary" />
          </Tooltip>
          <Tooltip content="Default delay (300ms)" position="top">
            <Button label="Default" variant="tertiary" />
          </Tooltip>
          <Tooltip content="Slow delay (800ms)" position="top" showDelay={800}>
            <Button label="Slow" variant="tertiary" />
          </Tooltip>
        </div>
      </section>

      <ComponentInstallStrip slug="tooltip" />
    </div>
  );
}
