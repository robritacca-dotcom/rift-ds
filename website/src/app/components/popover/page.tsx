"use client";

import React from "react";
import PageBreadcrumb from "@/components/PageBreadcrumb/PageBreadcrumb";
import { Button } from "rift-ds/components/Button/Button";
import { Popover } from "rift-ds/components/Popover/Popover";
import { SectionTitle } from "rift-ds/components/SectionTitle/SectionTitle";
import PageLinks from "../../../components/PageLinks/PageLinks";
import styles from "./page.module.css";
import ComponentInstallStrip from "@/components/ComponentInstallStrip/ComponentInstallStrip";

export default function PopoverPage() {
  return (
    <div className={styles.dsContent}>
      <PageBreadcrumb />
      <div className={`${styles.pageHeader} animate-in`}>
        <h1 className={styles.pageTitle}>Popover</h1>
        <PageLinks
          storybookPath="/?path=/docs/components-popover--docs"
        />
      </div>

      <div className={`${styles.introSection} animate-in animate-delay-1`}>
        <p className={styles.subDisplay}>
          A small panel next to a trigger element
        </p>
        <p className={styles.introBody}>
          Positioned above, below, left, or right. Can open on click or on hover for tooltip-like behaviour. Closes on outside click or pressing escape.
        </p>
      </div>

      {/* Click trigger */}
      <section className={styles.section}>
        <SectionTitle title="Click trigger" />
        <div className={styles.variantRow}>
          <Popover
            trigger="click"
            position="bottom"
            content={
              <div>
                <p style={{ margin: 0, fontWeight: 600, marginBottom: "4px" }}>Popover title</p>
                <p style={{ margin: 0, color: "var(--color-text-secondary)" }}>Content appears on click.</p>
              </div>
            }
          >
            <Button label="Click me" variant="secondary" size="compact" />
          </Popover>
        </div>
      </section>

      {/* Hover trigger */}
      <section className={styles.section}>
        <SectionTitle title="Hover trigger" />
        <div className={styles.variantRow}>
          <Popover
            trigger="hover"
            position="bottom"
            content={<p style={{ margin: 0 }}>Tooltip-style popover on hover.</p>}
          >
            <Button label="Hover me" variant="tertiary" size="compact" />
          </Popover>
        </div>
      </section>

      {/* Positions */}
      <section className={styles.section}>
        <SectionTitle title="Positions" />
        <div className={styles.variantRow} style={{ gap: "80px", padding: "60px 0" }}>
          <Popover trigger="click" position="bottom" open content={<p style={{ margin: 0 }}>Bottom</p>}>
            <Button label="Bottom" variant="tertiary" size="compact" />
          </Popover>
          <Popover trigger="click" position="top" open content={<p style={{ margin: 0 }}>Top</p>}>
            <Button label="Top" variant="tertiary" size="compact" />
          </Popover>
          <Popover trigger="click" position="right" open content={<p style={{ margin: 0 }}>Right</p>}>
            <Button label="Right" variant="tertiary" size="compact" />
          </Popover>
        </div>
      </section>

      {/* Compact */}
      <section className={styles.section}>
        <SectionTitle title="Compact" />
        <div className={styles.variantRow}>
          <Popover
            trigger="click"
            position="bottom"
            size="compact"
            content={<p style={{ margin: 0, fontSize: "14px" }}>Compact popover content.</p>}
          >
            <Button label="Compact" variant="secondary" size="compact" />
          </Popover>
        </div>
      </section>

      {/* Reading width */}
      <section className={styles.section}>
        <SectionTitle title="Reading width" />
        <p className={styles.introBody}>
          A panel of prose and controls takes <code>width=&quot;reading&quot;</code>, which holds it at a reading measure instead of letting its paragraph stretch the panel across the page.
        </p>
        <div className={styles.variantRow}>
          <Popover
            trigger="click"
            position="bottom"
            width="reading"
            content={
              <p style={{ margin: 0 }}>
                Let an agent read and change these orders while you watch. Every change it makes shows here, and you can undo it from this page or from the agent.
              </p>
            }
          >
            <Button label="Connect an agent" variant="secondary" size="compact" iconLeft="add_link" />
          </Popover>
        </div>
      </section>

      <ComponentInstallStrip slug="popover" />
    </div>
  );
}
