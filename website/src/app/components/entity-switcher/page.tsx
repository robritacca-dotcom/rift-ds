"use client";

import React from "react";
import PageBreadcrumb from "@/components/PageBreadcrumb/PageBreadcrumb";
import {
  EntitySwitcher,
  type EntitySwitcherAction,
  type EntitySwitcherItem,
} from "rift-ds/components/EntitySwitcher/EntitySwitcher";
import { SectionTitle } from "rift-ds/components/SectionTitle/SectionTitle";
import PageLinks from "../../../components/PageLinks/PageLinks";
import styles from "./page.module.css";
import ComponentInstallStrip from "@/components/ComponentInstallStrip/ComponentInstallStrip";

/** One level: every entity a leaf. */
const accounts: EntitySwitcherItem[] = [
  { id: "north", name: "North region", description: "Ad account", icon: "north" },
  { id: "south", name: "South region", description: "Ad account", icon: "south" },
  { id: "online", name: "Online store", description: "Ad account", icon: "storefront" },
];

/** Company, business unit, department, advertiser. */
const organisation: EntitySwitcherItem[] = [
  {
    id: "northwind",
    name: "Northwind Group",
    description: "Holding company",
    fill: 2,
    children: [
      {
        id: "consumer",
        name: "Consumer",
        description: "Business unit",
        fill: 4,
        children: [
          {
            id: "growth",
            name: "Growth marketing",
            description: "Department",
            fill: 1,
            children: [
              { id: "larkspur", name: "Larkspur Coffee", description: "Advertiser", fill: 3 },
              { id: "tidewater", name: "Tidewater Cycles", description: "Advertiser", fill: 5 },
              { id: "harbor", name: "Harbor Books", description: "Advertiser", fill: 1 },
            ],
          },
          { id: "brand", name: "Brand", description: "Department", fill: 6 },
          { id: "lifecycle", name: "Lifecycle", description: "Department", fill: 2 },
        ],
      },
      { id: "enterprise", name: "Enterprise", description: "Business unit", fill: 6 },
      { id: "labs", name: "Labs", description: "Business unit", fill: 3, disabled: true },
    ],
  },
  { id: "halcyon", name: "Halcyon Studio", description: "Agency client", fill: 4 },
];

const InlineMark = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 2 22 20H2Z" />
  </svg>
);

/** One entity per kind of mark. */
const marks: EntitySwitcherItem[] = [
  { id: "logo", name: "Design team", description: "A logo image", logo: "/logos/Figma.svg" },
  { id: "symbol", name: "Support desk", description: "A Material Symbol", icon: "support_agent" },
  { id: "element", name: "Peak Analytics", description: "An inline SVG", icon: <InlineMark /> },
  { id: "initials", name: "Quill and Co", description: "Initials" },
  { id: "filled", name: "Tidewater Supply", description: "Initials on a fill", fill: 4 },
];

/** Commands after a list of entities. */
const workspaceActions: EntitySwitcherAction[] = [
  { id: "new", label: "New ad account", icon: "add" },
  { id: "manage", label: "Manage accounts", icon: "settings", href: "#manage" },
];

/** An account's own menu: one entity, its commands below. */
const accountActions: EntitySwitcherAction[] = [
  { id: "settings", label: "Account settings", icon: "manage_accounts", href: "#settings" },
  { id: "billing", label: "Billing", icon: "credit_card", disabled: true },
  { id: "sign-out", label: "Log out", icon: "logout", destructive: true },
];

export default function EntitySwitcherPage() {
  const [entity, setEntity] = React.useState("growth");
  const picked = React.useMemo(() => {
    const find = (items: EntitySwitcherItem[]): EntitySwitcherItem | undefined =>
      items.reduce<EntitySwitcherItem | undefined>(
        (hit, item) => hit ?? (item.id === entity ? item : find(item.children ?? [])),
        undefined,
      );
    return find(organisation);
  }, [entity]);

  return (
    <div className={styles.dsContent}>
      <PageBreadcrumb />
      <div className={`${styles.pageHeader} animate-in`}>
        <h1 className={styles.pageTitle}>Entity switcher</h1>
        <PageLinks storybookPath="/?path=/docs/components-entityswitcher--docs" />
      </div>

      <div className={`${styles.introSection} animate-in animate-delay-1`}>
        <p className={styles.subDisplay}>Which one you are looking at, and a way to change it</p>
        <p className={styles.introBody}>
          A mark, a name and a description over a panel of the companies, teams or
          accounts a screen can be scoped to. The data decides the panel: a list of
          entities is one list, and nesting makes it step through levels.
        </p>
      </div>

      <section className={styles.section}>
        <SectionTitle title="One level" />
        <p className={styles.demoText}>
          When no entity has children, the panel is a single list. Picking one closes
          it, and the selected entity carries a check.
        </p>
        <div className={styles.demoStage}>
          <EntitySwitcher items={accounts} defaultValue="north" switcherLabel="Switch account" />
        </div>
      </section>

      <section className={styles.section}>
        <SectionTitle title="Many levels" />
        <p className={styles.demoText}>
          Any children make the list step in. A row with children opens its level,
          which starts with the parent itself so a whole branch can be picked, and a
          back row climbs out. The panel opens on the level that holds the selection,
          and past eight entities a search covers every level, each result showing
          its path.
        </p>
        <div className={styles.demoRow}>
          <div className={styles.demoStage}>
            <EntitySwitcher
              items={organisation}
              value={entity}
              onValueChange={setEntity}
              switcherLabel="Switch workspace"
            />
          </div>
          <span className={styles.demoReadout}>{picked?.name}</span>
        </div>
      </section>

      <section className={styles.section}>
        <SectionTitle title="Marks" />
        <p className={styles.demoText}>
          Each entity draws whatever it carries: a logo image fills the tile, an icon
          or any element sits inside it, and two initials stand in when there is
          neither. Initials can take one of Avatar’s six fills, through an
          entity’s <code>fill</code>, so entities read apart at a glance.
        </p>
        <div className={styles.demoStage}>
          <EntitySwitcher items={marks} defaultValue="logo" switcherLabel="Switch team" />
        </div>
      </section>

      <section className={styles.section}>
        <SectionTitle title="Collapsed" />
        <p className={styles.demoText}>
          For a collapsed rail, the mark stands alone and the panel opens beside it.
          Inside the app sidebar&apos;s top slot it follows the rail on its own, the
          mark holding still while the rest fades. Collapsed, hovering the mark names
          the selected item in a tooltip after a short delay, since its name is no
          longer shown.
        </p>
        <div className={styles.demoRow}>
          <EntitySwitcher
            items={organisation}
            defaultValue="growth"
            switcherLabel="Switch workspace"
            collapsed
          />
        </div>
      </section>

      <section className={styles.section}>
        <SectionTitle title="Compact" />
        <p className={styles.demoText}>
          At size compact the mark is 24px and the trigger shows the name alone, with no
          description under it, so the switcher sits in a compact rail&apos;s 32px rhythm.
          Inside an app sidebar or app layout it takes their size on its own, so it is
          never at a second density.
        </p>
        <div className={styles.demoStage}>
          <EntitySwitcher
            items={organisation}
            defaultValue="growth"
            switcherLabel="Switch workspace"
            size="compact"
          />
        </div>
      </section>

      <section className={styles.section}>
        <SectionTitle title="Long names" />
        <p className={styles.demoText}>
          Names and descriptions hold one line each and truncate, so the switcher keeps
          its height whatever the data says.
        </p>
        <div className={styles.demoStage}>
          <EntitySwitcher
            items={[
              {
                id: "long",
                name: "International Consumer Growth Marketing and Partnerships",
                description: "Department of Revenue Operations, Europe, Middle East and Africa",
              },
            ]}
            defaultValue="long"
            switcherLabel="Switch workspace"
          />
        </div>
      </section>

      <section className={styles.section}>
        <SectionTitle title="Actions" />
        <p className={styles.demoText}>
          Actions add commands after the entities, below a separator, such as
          adding an account. Picking one closes the panel and runs its onSelect.
          They stay in place on every level and through a search, and the arrow
          keys reach them like any row. An action with an href is a real link,
          drawn through linkComponent so it can use the app&apos;s router. A
          destructive action takes the destructive colour, and a disabled one is
          shown but skipped.
        </p>
        <p className={styles.demoText}>
          A single entity with actions is an account menu. The entity heads the
          panel as plain text rather than a choice, and the commands are the
          whole menu. The app sidebar draws its profile this way when the
          profile has actions.
        </p>
        <div className={styles.demoRow}>
          <div className={styles.demoStage}>
            <EntitySwitcher
              items={accounts}
              defaultValue="north"
              switcherLabel="Switch account"
              actions={workspaceActions}
            />
          </div>
          <div className={styles.demoStage}>
            <EntitySwitcher
              items={[{ id: "me", name: "Rowan Hale", description: "rowan@example.com" }]}
              defaultValue="me"
              switcherLabel="Account"
              actions={accountActions}
            />
          </div>
        </div>
      </section>

      <ComponentInstallStrip slug="entity-switcher" />
    </div>
  );
}
