"use client";

import React from "react";
import PageBreadcrumb from "@/components/PageBreadcrumb/PageBreadcrumb";
import { Dropdown } from "rift-ds/components/Dropdown/Dropdown";
import { SectionTitle } from "rift-ds/components/SectionTitle/SectionTitle";
import PageLinks from "../../../components/PageLinks/PageLinks";
import styles from "./page.module.css";
import ComponentInstallStrip from "@/components/ComponentInstallStrip/ComponentInstallStrip";
const colourOptions = [
  { label: "Red", value: "red" },
  { label: "Teal", value: "teal" },
  { label: "Purple", value: "purple" },
  { label: "Yellow", value: "yellow" },
  { label: "Green", value: "green" },
];


export default function DropdownPage() {
  return (
    <div className={styles.dsContent}>
      <PageBreadcrumb />
      <div className={`${styles.pageHeader} animate-in`}>
        <h1 className={styles.pageTitle}>Dropdown</h1>
        <PageLinks
          storybookPath="/?path=/docs/components-dropdown--docs"
        />
      </div>

      <div className={`${styles.introSection} animate-in animate-delay-1`}>
        <p className={styles.subDisplay}>
          A select menu for choosing one option from a list, or several
        </p>
        <p className={styles.introBody}>
          Opens a styled dropdown panel with keyboard navigation and a check mark on what is selected. Use this instead of a native select when you need consistent styling across browsers.
        </p>
      </div>

      {/* Default */}
      <section className={styles.section}>
        <SectionTitle title="Default" />
        <div className={styles.variantRow}>
          <div className={styles.variantItem}>
            <Dropdown label="Placeholder" placeholder="Select a colour" options={colourOptions} onValueChange={() => {}} />
          </div>
          <div className={styles.variantItem}>
            <Dropdown label="With value" value="teal" options={colourOptions} onValueChange={() => {}} />
          </div>
          <div className={styles.variantItem}>
            <Dropdown label="Required" placeholder="Select..." required options={colourOptions} onValueChange={() => {}} />
          </div>
        </div>
      </section>

      {/* Compact */}
      <section className={styles.section}>
        <SectionTitle title="Compact" />
        <div className={styles.variantRow}>
          <div className={styles.variantItem}>
            <Dropdown label="Placeholder" placeholder="Select a colour" size="compact" options={colourOptions} onValueChange={() => {}} />
          </div>
          <div className={styles.variantItem}>
            <Dropdown label="With value" value="teal" size="compact" options={colourOptions} onValueChange={() => {}} />
          </div>
          <div className={styles.variantItem}>
            <Dropdown label="Required" placeholder="Select..." required size="compact" options={colourOptions} onValueChange={() => {}} />
          </div>
        </div>
      </section>

      {/* Grouped */}
      <section className={styles.section}>
        <SectionTitle title="Grouped options" />
        <div className={styles.variantRow}>
          <div className={styles.variantItem}>
            <Dropdown
              label="Font family"
              placeholder="Choose a font"
              options={[]}
              groups={[
                {
                  label: "Sans-serif",
                  options: [
                    { label: "Inter", value: "inter" },
                    { label: "Roboto", value: "roboto" },
                    { label: "Open Sans", value: "open-sans" },
                  ],
                },
                {
                  label: "Serif",
                  options: [
                    { label: "Georgia", value: "georgia" },
                    { label: "Merriweather", value: "merriweather" },
                  ],
                },
                {
                  label: "Monospace",
                  options: [
                    { label: "Fira Code", value: "fira-code" },
                    { label: "JetBrains Mono", value: "jetbrains-mono" },
                  ],
                },
              ]}
              onValueChange={() => {}}
            />
          </div>
        </div>
      </section>

      {/* Font preview */}
      <section className={styles.section}>
        <SectionTitle title="Typeface preview" />
        <div className={styles.variantRow}>
          <div className={styles.variantItem}>
            <Dropdown
              label="Typeface"
              value="georgia"
              options={[
                { label: "Georgia", value: "georgia", font: "Georgia, 'Times New Roman', serif" },
                { label: "Verdana", value: "verdana", font: "Verdana, sans-serif" },
                { label: "Courier New", value: "courier", font: "'Courier New', monospace" },
                { label: "Arial", value: "arial", font: "Arial, sans-serif" },
              ]}
              onValueChange={() => {}}
            />
          </div>
        </div>
      </section>

      {/* Width and open state */}
      <section className={styles.section}>
        <SectionTitle title="Width and open state" />
        <p className={styles.demoText}>
          The list sizes to its longest option and an option never wraps,
          but it is never narrower than the trigger. It opens below, flips
          above when there is no room, and caps its height to the room it
          has. Whether it is open follows the usual pair: open,
          defaultOpen and onOpenChange, for a host that needs to own it.
        </p>
        <div className={styles.variantRow}>
          <div className={styles.variantItem}>
            <Dropdown
              label="Long options"
              placeholder="Choose a plan"
              options={[
                { label: "Free", value: "free" },
                { label: "Team, billed monthly per seat", value: "team" },
                { label: "Enterprise, with single sign-on and audit logs", value: "enterprise" },
              ]}
              onValueChange={() => {}}
            />
          </div>
        </div>
      </section>

      {/* Rich options */}
      <section className={styles.section}>
        <SectionTitle title="Rich options" />
        <div className={styles.variantRow}>
          <div className={styles.variantItem}>
            <Dropdown
              label="Workspace"
              defaultValue="design"
              options={[
                { label: "Design", value: "design", icon: "palette", description: "Lisbon", trailing: "12 members" },
                { label: "Engineering", value: "engineering", icon: "terminal", description: "Toronto", trailing: "48 members" },
                { label: "Research", value: "research", icon: "science", description: "Nairobi", trailing: "7 members" },
              ]}
              helperText="A second line and a trailing value show in the list only."
            />
          </div>
        </div>
      </section>

      {/* Several choices */}
      <section className={styles.section}>
        <SectionTitle title="Several choices" />
        <div className={styles.variantRow}>
          <div className={styles.variantItem}>
            <Dropdown
              label="Regions"
              multiple
              defaultValues={["europe", "asia"]}
              options={[
                { label: "Every region", value: "all", exclusive: true },
                { label: "Europe", value: "europe" },
                { label: "Asia Pacific", value: "asia" },
                { label: "North America", value: "north-america" },
              ]}
              helperText="The list stays open while you tick. An exclusive option stands alone."
            />
          </div>
        </div>
      </section>

      {/* Status options */}
      <section className={styles.section}>
        <SectionTitle title="Status options" />
        <div className={styles.variantRow}>
          <div className={styles.variantItem}>
            <Dropdown
              label="Send invoice"
              defaultValue="ask"
              options={[
                { label: "Blocked", value: "block", icon: "block", variant: "error" },
                { label: "Ask first", value: "ask", icon: "front_hand", variant: "warning" },
                { label: "Always allow", value: "always", icon: "done_all", variant: "positive" },
              ]}
              helperText="For choices that are statuses. The field takes the colour of the one picked."
            />
          </div>
        </div>
      </section>

      {/* States */}
      <section className={styles.section}>
        <SectionTitle title="States" />
        <div className={styles.variantRow}>
          <div className={styles.variantItem}>
            <Dropdown label="Helper text" placeholder="Choose..." helperText="This sets the primary colour" options={colourOptions} onValueChange={() => {}} />
          </div>
          <div className={styles.variantItem}>
            <Dropdown label="Error" placeholder="Select..." error helperText="Please select an option" options={colourOptions} onValueChange={() => {}} />
          </div>
          <div className={styles.variantItem}>
            <Dropdown label="Disabled" value="teal" disabled options={colourOptions} onValueChange={() => {}} />
          </div>
          <div className={styles.variantItem}>
            <Dropdown
              label="Disabled option"
              value="pro"
              options={[
                { label: "Free", value: "free" },
                { label: "Pro", value: "pro" },
                { label: "Enterprise (coming soon)", value: "enterprise", disabled: true },
              ]}
              onValueChange={() => {}}
            />
          </div>
        </div>
      </section>

      <ComponentInstallStrip slug="dropdown" />
    </div>
  );
}
