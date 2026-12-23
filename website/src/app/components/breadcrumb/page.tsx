"use client";

import React from "react";
import PageBreadcrumb from "@/components/PageBreadcrumb/PageBreadcrumb";
import { Breadcrumb } from "rift-ds/components/Breadcrumb/Breadcrumb";
import { SectionTitle } from "rift-ds/components/SectionTitle/SectionTitle";
import PageLinks from "../../../components/PageLinks/PageLinks";
import styles from "./page.module.css";
import ComponentInstallStrip from "@/components/ComponentInstallStrip/ComponentInstallStrip";

export default function BreadcrumbPage() {
  return (
    <div className={styles.dsContent}>
      <PageBreadcrumb />
      <div className={`${styles.pageHeader} animate-in`}>
        <h1 className={styles.pageTitle}>Breadcrumb</h1>
        <PageLinks
          storybookPath="/?path=/docs/components-breadcrumb--docs"
        />
      </div>

      <div className={`${styles.introSection} animate-in animate-delay-1`}>
        <p className={styles.subDisplay}>
          The page&apos;s place in the hierarchy
        </p>
        <p className={styles.introBody}>
          A horizontal trail of links that shows the user&apos;s current location within the site hierarchy. Middle items collapse automatically when the path is long.
        </p>
      </div>

      {/* Default */}
      <section className={styles.section}>
        <SectionTitle title="Default" />
        <Breadcrumb
          items={[
            { label: "Home", href: "/" },
            { label: "Components", href: "/components" },
            { label: "Breadcrumb" },
          ]}
        />
      </section>

      {/* Long path. The demo trails point at "#", not realistic-looking
          paths: an href is invisible in the rendered breadcrumb, and live
          anchors to fictional routes hand every crawler (and every
          curious click) a 404. */}
      <section className={styles.section}>
        <SectionTitle title="Long path" />
        <Breadcrumb
          items={[
            { label: "Home", href: "/" },
            { label: "Products", href: "#" },
            { label: "Category", href: "#" },
            { label: "Subcategory", href: "#" },
            { label: "Item detail" },
          ]}
        />
      </section>

      {/* Collapsed */}
      <section className={styles.section}>
        <SectionTitle title="Collapsed" />
        <Breadcrumb
          items={[
            { label: "Home", href: "/" },
            { label: "Section", href: "#" },
            { label: "Category", href: "#" },
            { label: "Components", href: "#" },
            { label: "Breadcrumb" },
          ]}
          maxItems={3}
        />
      </section>

      {/* On one line */}
      <section className={styles.section}>
        <SectionTitle title="On one line" />
        <p className={styles.introBody}>
          With <code>overflow=&quot;collapse&quot;</code> the trail never wraps. The levels between fold behind a button that lists them, then the first level shrinks to its icon, and the current page stays in view. Drag this box narrower to see it.
        </p>
        <div className={styles.resizable}>
          <Breadcrumb
            aria-label="Breadcrumb on one line"
            overflow="collapse"
            items={[
              { label: "Orders", href: "#", icon: "receipt_long" },
              { label: "Northwind Traders", href: "#" },
              { label: "Standing desk", href: "#" },
              { label: "Order 10482" },
            ]}
          />
        </div>
      </section>

      <ComponentInstallStrip slug="breadcrumb" />
    </div>
  );
}
