"use client";

import React from "react";
import PageBreadcrumb from "@/components/PageBreadcrumb/PageBreadcrumb";
import { Icon } from "rift-ds/components/Icon/Icon";
import { SelectionCard } from "rift-ds/components/SelectionCard/SelectionCard";
import { PHOTO_LANDSCAPE, PHOTO_LANDSCAPE_MONO } from "@/lib/attachment-demo";
import { SectionTitle } from "rift-ds/components/SectionTitle/SectionTitle";
import PageLinks from "../../../components/PageLinks/PageLinks";
import styles from "./page.module.css";
import ComponentInstallStrip from "@/components/ComponentInstallStrip/ComponentInstallStrip";


export default function SelectionCardPage() {
  return (
    <div className={styles.dsContent}>
      <PageBreadcrumb />
      <div className={`${styles.pageHeader} animate-in`}>
        <h1 className={styles.pageTitle}>Selection card</h1>
        <PageLinks
          storybookPath="/?path=/docs/components-selectioncard--docs"
        />
      </div>

      <div className={`${styles.introSection} animate-in animate-delay-1`}>
        <p className={styles.subDisplay}>
          Pick one or more from a set of prominent options
        </p>
        <p className={styles.introBody}>
          Selection cards give each option a large, descriptive surface so users can make informed decisions. Use radio mode when only one option is allowed, checkbox mode when multiple options can be selected, and toggle mode for independent on/off settings. Each card shows the matching indicator in its right edge.
        </p>
      </div>

      {/* Radio */}
      <section className={styles.section}>
        <SectionTitle title="Radio (single select)" />
        <div className={styles.demoContainer}>
          <SelectionCard
            mode="radio"
            aria-label="Compute Environment"
            name="compute_environment"
            value="kubernetes"
            options={[
              {
                value: "kubernetes",
                label: "Kubernetes",
                description: "Run GPU workloads on a K8s configured cluster. This is the default.",
              },
              {
                value: "vm",
                label: "Virtual Machine",
                description: "Access a VM configured cluster to run workloads.",
              },
            ]}
          />
        </div>
      </section>

      {/* Toggle */}
      <section className={styles.section}>
        <SectionTitle title="Toggle (on/off switches)" />
        <div className={styles.demoContainer}>
          <SelectionCard
            mode="toggle"
            aria-label="Settings"
            name="settings"
            value={["notifications", "analytics"]}
            options={[
              {
                value: "notifications",
                label: "Notifications",
                description: "Enable push notifications for important updates.",
              },
              {
                value: "analytics",
                label: "Analytics",
                description: "Share anonymous usage data to help improve the product.",
              },
              {
                value: "beta",
                label: "Beta features",
                description: "Get early access to experimental features.",
              },
            ]}
          />
        </div>
      </section>

      {/* Checkbox */}
      <section className={styles.section}>
        <SectionTitle title="Checkbox (multi select)" />
        <div className={styles.demoContainer}>
          <SelectionCard
            mode="checkbox"
            aria-label="Features"
            name="features"
            value={["monitoring", "backups"]}
            options={[
              {
                value: "monitoring",
                label: "Monitoring",
                description: "Enable real-time monitoring and alerting for your cluster.",
              },
              {
                value: "logging",
                label: "Logging",
                description: "Centralised log aggregation and search.",
              },
              {
                value: "backups",
                label: "Backups",
                description: "Automated daily backups with point-in-time recovery.",
              },
            ]}
          />
        </div>
      </section>

      {/* Disabled */}
      <section className={styles.section}>
        <SectionTitle title="With disabled option" />
        <div className={styles.demoContainer}>
          <SelectionCard
            mode="radio"
            aria-label="Plan"
            name="plan"
            value="pro"
            options={[
              {
                value: "pro",
                label: "Pro",
                description: "For teams and growing businesses.",
              },
              {
                value: "enterprise",
                label: "Enterprise",
                description: "Custom solutions for large organisations. Coming soon.",
                disabled: true,
              },
            ]}
          />
        </div>
      </section>

      {/* Icons */}
      <section className={styles.section}>
        <SectionTitle title="With icons" />
        <p>An option&apos;s <code>icon</code> sits at the card&apos;s start: an Icon, an Avatar or a company&apos;s logo, for choices people know by sight. It is decorative, since the label names the card.</p>
        <div className={styles.demoContainer}>
          <SelectionCard
            mode="radio"
            aria-label="Payout method"
            defaultValue="bank"
            options={[
              { value: "bank", label: "Bank transfer", description: "Two business days.", icon: <Icon name="account_balance" tile inline accent="cobalt" /> },
              { value: "card", label: "Debit card", description: "Within the hour.", icon: <Icon name="credit_card" tile inline accent="cobalt" /> },
            ]}
          />
        </div>
      </section>

      {/* Pictures */}
      <section className={styles.section}>
        <SectionTitle title="With pictures" />
        <p>When choices are told apart by how they look, an option&apos;s <code>media</code> draws a picture of it across the top of the card, above its words. Like the icon, it is decorative. <code>layout=&quot;grid&quot;</code> sets the cards side by side, as many as fit.</p>
        <div className={styles.demoContainer}>
          <SelectionCard
            mode="radio"
            aria-label="Photo style"
            defaultValue="colour"
            layout="grid"
            options={[
              /* eslint-disable @next/next/no-img-element -- the plain element a consumer would pass, sized by the card */
              { value: "colour", label: "Colour", description: "As it was taken.", media: <img src={PHOTO_LANDSCAPE} alt="" /> },
              { value: "mono", label: "Black and white", description: "The colour taken out.", media: <img src={PHOTO_LANDSCAPE_MONO} alt="" /> },
              /* eslint-enable @next/next/no-img-element */
            ]}
          />
        </div>
      </section>

      {/* No description */}
      <section className={styles.section}>
        <SectionTitle title="Without descriptions" />
        <div className={styles.demoContainer}>
          <SelectionCard
            mode="radio"
            aria-label="Theme"
            name="theme"
            value="dark"
            options={[
              { value: "light", label: "Light" },
              { value: "dark", label: "Dark" },
              { value: "system", label: "System" },
            ]}
          />
        </div>
      </section>

      <ComponentInstallStrip slug="selection-card" />
    </div>
  );
}
