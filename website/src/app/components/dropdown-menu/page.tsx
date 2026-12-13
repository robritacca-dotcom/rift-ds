"use client";

import React from "react";
import PageBreadcrumb from "@/components/PageBreadcrumb/PageBreadcrumb";
import { DropdownMenu, DropdownMenuEntry } from "rift-ds/components/DropdownMenu/DropdownMenu";
import { SectionTitle } from "rift-ds/components/SectionTitle/SectionTitle";
import { Button } from "rift-ds/components/Button/Button";
import PageLinks from "../../../components/PageLinks/PageLinks";
import styles from "./page.module.css";
import ComponentInstallStrip from "@/components/ComponentInstallStrip/ComponentInstallStrip";


/* ============================================
   DEMO DATA
   ============================================ */

const DENSITY_OPTIONS = [
  { id: "compact", label: "Compact", icon: "density_small" },
  { id: "comfortable", label: "Comfortable", icon: "density_medium" },
  { id: "spacious", label: "Spacious", icon: "density_large" },
];

/* A choice set needs somewhere to keep the choice, so this demo holds state. */
function SelectedStateDemo() {
  const [density, setDensity] = React.useState("comfortable");
  return (
    <DropdownMenu
      trigger={<Button label="Density" variant="secondary" />}
      items={[
        {
          type: "group",
          label: "Row density",
          items: DENSITY_OPTIONS.map((option) => ({
            label: option.label,
            icon: option.icon,
            selected: density === option.id,
            onClick: () => setDensity(option.id),
          })),
        },
      ]}
    />
  );
}

/* A choice whose options need a word of explanation: each row carries a
   description line under its label. */
function WithDescriptionsDemo() {
  const [access, setAccess] = React.useState("team");
  return (
    <DropdownMenu
      trigger={<Button label="Who can open it" variant="secondary" />}
      items={[
        {
          label: "Only me",
          description: "Nobody else sees it",
          icon: "lock",
          selected: access === "me",
          onClick: () => setAccess("me"),
        },
        {
          label: "The team",
          description: "Everyone in the workspace",
          icon: "group",
          selected: access === "team",
          onClick: () => setAccess("team"),
        },
        {
          label: "Anyone with the link",
          description: "No sign-in needed",
          icon: "link",
          selected: access === "link",
          onClick: () => setAccess("link"),
        },
      ]}
    />
  );
}

function CheckboxItemsDemo() {
  const [shown, setShown] = React.useState<Record<string, boolean>>({ name: true, owner: true, due: false });
  const toggle = (key: string) => setShown((current) => ({ ...current, [key]: !current[key] }));
  return (
    <DropdownMenu
      trigger={<Button label="Columns" variant="secondary" />}
      items={[
        { label: "Name", checked: shown.name, onClick: () => toggle("name") },
        { label: "Owner", checked: shown.owner, onClick: () => toggle("owner") },
        { label: "Due date", checked: shown.due, onClick: () => toggle("due") },
      ]}
    />
  );
}

const simpleItems: DropdownMenuEntry[] = [
  { label: "New file", icon: "note_add", onClick: () => {} },
  { label: "Open", icon: "folder_open", onClick: () => {} },
  { label: "Save", icon: "save", onClick: () => {} },
  { type: "separator" },
  { label: "Delete", icon: "delete", destructive: true, onClick: () => {} },
];

const groupedItems: DropdownMenuEntry[] = [
  {
    type: "group",
    label: "My Account",
    items: [
      { label: "Profile", icon: "person", keys: "mod+shift+p", onClick: () => {} },
      { label: "Billing", icon: "credit_card", keys: "mod+b", onClick: () => {} },
      { label: "Settings", icon: "settings", keys: "mod+s", onClick: () => {} },
    ],
  },
  { type: "separator" },
  {
    type: "group",
    label: "Team",
    items: [
      { label: "Invite users", icon: "person_add", onClick: () => {} },
      { label: "New Team", icon: "group_add", keys: "mod+t", onClick: () => {} },
    ],
  },
  { type: "separator" },
  { label: "GitHub", icon: "code", onClick: () => {} },
  { label: "Support", icon: "help", onClick: () => {} },
  { label: "API", icon: "terminal", disabled: true },
  { type: "separator" },
  { label: "Log out", icon: "logout", keys: "mod+shift+q", destructive: true, onClick: () => {} },
];

const subMenuItems: DropdownMenuEntry[] = [
  { label: "Back", icon: "arrow_back", keys: "mod+[", onClick: () => {} },
  { label: "Forward", icon: "arrow_forward", keys: "mod+]", disabled: true },
  { type: "separator" },
  {
    label: "Invite users",
    icon: "person_add",
    children: [
      { label: "Email", icon: "mail", onClick: () => {} },
      { label: "Message", icon: "chat", onClick: () => {} },
      { type: "separator" },
      {
        label: "More…",
        icon: "more_horiz",
        children: [
          { label: "Slack", onClick: () => {} },
          { label: "Discord", onClick: () => {} },
          { label: "Teams", onClick: () => {} },
        ],
      },
    ],
  },
  { type: "separator" },
  { label: "New team", icon: "group_add", onClick: () => {} },
];

const shortcutItems: DropdownMenuEntry[] = [
  { label: "Undo", keys: "mod+z", onClick: () => {} },
  { label: "Redo", keys: "mod+shift+z", onClick: () => {} },
  { type: "separator" },
  { label: "Cut", keys: "mod+x", onClick: () => {} },
  { label: "Copy", keys: "mod+c", onClick: () => {} },
  { label: "Paste", keys: "mod+v", onClick: () => {} },
  { type: "separator" },
  { label: "Select all", keys: "mod+a", onClick: () => {} },
];

export default function DropdownMenuPage() {
  return (
    <div className={styles.dsContent}>
      <PageBreadcrumb />
      <div className={`${styles.pageHeader} animate-in`}>
        <h1 className={styles.pageTitle}>Dropdown menu</h1>
        <PageLinks
          storybookPath="/?path=/docs/components-dropdownmenu--docs"
        />
      </div>

      <div className={`${styles.introSection} animate-in animate-delay-1`}>
        <p className={styles.subDisplay}>
          A contextual menu for actions and navigation
        </p>
        <p className={styles.introBody}>
          Triggered by a button or element, the dropdown menu displays a floating panel with items, sections, keyboard shortcuts, a line of description under an item where the choice needs one, and nested sub-menus. Hover fills are inset from the panel edge for a refined look.
        </p>
      </div>

      {/* Default */}
      <section className={styles.section}>
        <SectionTitle title="Default" />
        <div className={styles.variantRow}>
          <div className={styles.variantItem}>
            <DropdownMenu
              trigger={<Button label="Open menu" variant="secondary" />}
              items={simpleItems}
            />
          </div>
        </div>
      </section>

      {/* Sections and groups */}
      <section className={styles.section}>
        <SectionTitle title="Sections and groups" />
        <div className={styles.variantRow}>
          <div className={styles.variantItem}>
            <DropdownMenu
              trigger={<Button label="My account" variant="secondary" />}
              items={groupedItems}
            />
          </div>
        </div>
      </section>

      {/* Sub-menus */}
      <section className={styles.section}>
        <SectionTitle title="Sub-menus" />
        <div className={styles.variantRow}>
          <div className={styles.variantItem}>
            <DropdownMenu
              trigger={<Button label="Actions" variant="secondary" />}
              items={subMenuItems}
            />
          </div>
        </div>
      </section>

      {/* With shortcuts */}
      <section className={styles.section}>
        <SectionTitle title="With shortcuts" />
        <div className={styles.variantRow}>
          <div className={styles.variantItem}>
            <DropdownMenu
              trigger={<Button label="Edit" variant="secondary" />}
              items={shortcutItems}
            />
          </div>
        </div>
      </section>

      {/* Compact */}
      <section className={styles.section}>
        <SectionTitle title="Compact" />
        <div className={styles.variantRow}>
          <div className={styles.variantItem}>
            <DropdownMenu
              trigger={<Button label="Compact" variant="secondary" size="compact" />}
              items={simpleItems}
              size="compact"
            />
          </div>
        </div>
      </section>

      {/* Selected state */}
      <section className={styles.section}>
        <SectionTitle title="Selected state" />
        <p className={styles.introBody}>
          When a menu picks one option from a set, give every member a selected value. The current choice holds a quiet fill and a check, and assistive technology hears the rows as radio items.
        </p>
        <div className={styles.variantRow}>
          <div className={styles.variantItem}>
            <SelectedStateDemo />
          </div>
        </div>
      </section>

      {/* With descriptions */}
      <section className={styles.section}>
        <SectionTitle title="With descriptions" />
        <p className={styles.introBody}>
          An item can carry a line of description under its label, for a choice a word alone does not settle. The row grows to two lines and keeps its icon centred on the pair; the rest of the menu is unchanged.
        </p>
        <div className={styles.variantRow}>
          <div className={styles.variantItem}>
            <WithDescriptionsDemo />
          </div>
        </div>
      </section>

      {/* Checkbox items */}
      <section className={styles.section}>
        <SectionTitle title="Checkbox items" />
        <p className={styles.introBody}>
          When each option is picked on its own, give it a checked value. The row leads with the checkbox&apos;s own box, assistive technology hears it as a checkbox item, and choosing it leaves the menu open so several can be toggled in one visit. closeOnSelect overrides that either way.
        </p>
        <div className={styles.variantRow}>
          <div className={styles.variantItem}>
            <CheckboxItemsDemo />
          </div>
        </div>
      </section>

      {/* Beside the trigger */}
      <section className={styles.section}>
        <SectionTitle title="Beside the trigger" />
        <p className={styles.introBody}>
          Set position to end and the panel opens beside the trigger rather than below it: to the right in English, to the left in a right-to-left language. A collapsed rail opens its menus this way. When that side has no room, the panel flips to the other. It lines up with the trigger element itself, so a trigger with margins of its own still meets the panel edge to edge, and align picks whether their top or bottom edges meet.
        </p>
        <div className={styles.variantRow}>
          <div className={styles.variantItem}>
            <DropdownMenu
              trigger={<Button label="Beside" variant="secondary" />}
              items={simpleItems}
              position="end"
            />
          </div>
        </div>
      </section>

      <ComponentInstallStrip slug="dropdown-menu" />
    </div>
  );
}
