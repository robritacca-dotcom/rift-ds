"use client";

import React, { useState } from "react";
import PageBreadcrumb from "@/components/PageBreadcrumb/PageBreadcrumb";
import { Combobox } from "rift-ds/components/Combobox/Combobox";
import { Avatar } from "rift-ds/components/Avatar/Avatar";
import { SectionTitle } from "rift-ds/components/SectionTitle/SectionTitle";
import PageLinks from "../../../components/PageLinks/PageLinks";
import styles from "./page.module.css";
import ComponentInstallStrip from "@/components/ComponentInstallStrip/ComponentInstallStrip";


const jobTitles = ["Designer", "Engineer", "Product manager", "Researcher"].map((label) => ({ label, value: label }));

const countries = [
  { label: "Australia", value: "au" },
  { label: "Brazil", value: "br" },
  { label: "Canada", value: "ca" },
  { label: "Denmark", value: "dk" },
  { label: "France", value: "fr" },
  { label: "Germany", value: "de" },
  { label: "Ireland", value: "ie" },
  { label: "Japan", value: "jp" },
  { label: "Netherlands", value: "nl" },
  { label: "New Zealand", value: "nz" },
  { label: "Portugal", value: "pt" },
  { label: "Spain", value: "es" },
  { label: "Sweden", value: "se" },
  { label: "United Kingdom", value: "gb" },
  { label: "United States", value: "us" },
];

const teammates = [
  { label: "Ada Lovelace", value: "ada", description: "Engineering" },
  { label: "Grace Hopper", value: "grace", description: "Engineering" },
  { label: "Katherine Johnson", value: "katherine", description: "Research" },
  { label: "Mary Jackson", value: "mary", description: "Research" },
  { label: "Radia Perlman", value: "radia", description: "Networking" },
];

const assignees = [
  { label: "Ada Lovelace", value: "ada", description: "Engineering", icon: <Avatar name="Ada Lovelace" size="sm" />, trailing: "3 open" },
  { label: "Grace Hopper", value: "grace", description: "Engineering", icon: <Avatar name="Grace Hopper" size="sm" />, trailing: "1 open" },
  { label: "Katherine Johnson", value: "katherine", description: "Research", icon: <Avatar name="Katherine Johnson" size="sm" />, trailing: "5 open" },
  { label: "Shared queue", value: "queue", description: "Anyone on the team", icon: "inbox", trailing: "12 open" },
];

const regionGroups = [
  {
    label: "Europe",
    options: [
      { label: "France", value: "fr" },
      { label: "Germany", value: "de" },
      { label: "Portugal", value: "pt" },
      { label: "Spain", value: "es" },
    ],
  },
  {
    label: "Americas",
    options: [
      { label: "Brazil", value: "br" },
      { label: "Canada", value: "ca" },
      { label: "United States", value: "us" },
    ],
  },
  {
    label: "Asia Pacific",
    options: [
      { label: "Australia", value: "au" },
      { label: "Japan", value: "jp" },
      { label: "New Zealand", value: "nz" },
    ],
  },
];

export default function ComboboxPage() {
  const [basic, setBasic] = useState<string | string[]>("");
  const [clearable, setClearable] = useState<string | string[]>("ca");
  const [role, setRole] = useState<string | string[]>("");
  const [multi, setMulti] = useState<string | string[]>(["ca", "jp"]);
  const [grouped, setGrouped] = useState<string | string[]>("");
  const [described, setDescribed] = useState<string | string[]>("");
  const [rich, setRich] = useState<string | string[]>("");
  const [compact, setCompact] = useState<string | string[]>("");
  const [errored, setErrored] = useState<string | string[]>("");

  return (
    <div className={styles.dsContent}>
      <PageBreadcrumb />
      <div className={`${styles.pageHeader} animate-in`}>
        <h1 className={styles.pageTitle}>Combobox</h1>
        <PageLinks storybookPath="/?path=/docs/components-combobox--docs" />
      </div>

      <div className={`${styles.introSection} animate-in animate-delay-1`}>
        <p className={styles.subDisplay}>A select you can type into</p>
        <p className={styles.introBody}>
          Combobox pairs a text field with a listbox that narrows as you
          type. Reach for it when the option list is long, searchable, or
          loaded from a server, and for anything that needs multiple
          selections.
        </p>
      </div>

      {/* Default */}
      <section className={styles.section}>
        <SectionTitle title="Default" />
        <div className={styles.demoBox}>
          <Combobox
            label="Country"
            placeholder="Search countries…"
            options={countries}
            value={basic}
            onValueChange={setBasic}
            helperText="Start typing to narrow the list."
          />
        </div>
      </section>

      {/* Clearable */}
      <section className={styles.section}>
        <SectionTitle title="Clearable" />
        <div className={styles.demoBox}>
          <p className={styles.demoCaption}>
            A clear button appears once something is selected.
          </p>
          <Combobox
            label="Country"
            placeholder="Search countries…"
            options={countries}
            value={clearable}
            onValueChange={setClearable}
            clearable
          />
        </div>
      </section>

      {/* A value of their own */}
      <section className={styles.section}>
        <SectionTitle title="A value of their own" />
        <div className={styles.demoBox}>
          <p className={styles.demoCaption}>
            Where the list is only a start, text that matches nothing is
            offered as it was typed, and leaving the field keeps it.
          </p>
          <Combobox
            label="Job title"
            placeholder="Pick one or type your own"
            options={jobTitles}
            value={role}
            onValueChange={setRole}
            allowCustomValue
            clearable
          />
        </div>
      </section>

      {/* Multiple */}
      <section className={styles.section}>
        <SectionTitle title="Multiple" />
        <div className={styles.demoBox}>
          <p className={styles.demoCaption}>
            Selections become removable chips inside the control. Backspace
            on an empty query pops the last one.
          </p>
          <Combobox
            label="Countries"
            placeholder="Search countries…"
            options={countries}
            value={multi}
            onValueChange={setMulti}
            multiple
            clearable
          />
        </div>
      </section>

      {/* Grouped */}
      <section className={styles.section}>
        <SectionTitle title="Grouped" />
        <div className={styles.demoBox}>
          <p className={styles.demoCaption}>
            Groups keep their headings while filtering; empty groups drop
            out of the list.
          </p>
          <Combobox
            label="Region"
            placeholder="Search regions…"
            options={[]}
            groups={regionGroups}
            value={grouped}
            onValueChange={setGrouped}
          />
        </div>
      </section>

      {/* With descriptions */}
      <section className={styles.section}>
        <SectionTitle title="With descriptions" />
        <div className={styles.demoBox}>
          <p className={styles.demoCaption}>
            A second line disambiguates similar labels.
          </p>
          <Combobox
            label="Assign to"
            placeholder="Search teammates…"
            options={teammates}
            value={described}
            onValueChange={setDescribed}
          />
        </div>
      </section>

      {/* Rich options */}
      <section className={styles.section}>
        <SectionTitle title="Rich options" />
        <div className={styles.demoBox}>
          <p className={styles.demoCaption}>
            A leading mark and a trailing value beside the description.
            Filtering still matches the label alone.
          </p>
          <Combobox
            label="Assign to"
            placeholder="Search teammates…"
            options={assignees}
            value={rich}
            onValueChange={setRich}
          />
        </div>
      </section>

      {/* States */}
      <section className={styles.section}>
        <SectionTitle title="States" />
        <div className={styles.demoRow}>
          <div className={styles.demoBox}>
            <p className={styles.demoCaption}>Error</p>
            <Combobox
              label="Country"
              placeholder="Search countries…"
              options={countries}
              value={errored}
              onValueChange={setErrored}
              error
              required
              helperText="Please choose a country."
            />
          </div>
          <div className={styles.demoBox}>
            <p className={styles.demoCaption}>Disabled</p>
            <Combobox
              label="Country"
              placeholder="Search countries…"
              options={countries}
              disabled
              helperText="Locked for this account."
            />
          </div>
        </div>
      </section>

      {/* Compact */}
      <section className={styles.section}>
        <SectionTitle title="Compact" />
        <div className={styles.demoBox}>
          <Combobox
            label="Country"
            placeholder="Search countries…"
            options={countries}
            value={compact}
            onValueChange={setCompact}
            size="compact"
          />
        </div>
      </section>

      <ComponentInstallStrip slug="combobox" />
    </div>
  );
}
