"use client";

/**
 * Fernwork Studio's Permissions page: the hub where what a person lets AI do for
 * them is seen and changed, for Rift AI and for an agent over MCP, together or
 * apart (Sync permissions). One table, a row for each action, with the section of
 * the rail it changes as its category, in the rail's order; one that changes more
 * than one is General. Which is which comes from each action's own `needs`, so a
 * new one sorts itself.
 *
 * Each action is blocked, asks first, or is always allowed. Every one starts on Ask
 * first, whatever its consequence, which is there to help the person decide. An Always
 * allow pressed on a card lands here, and is taken back here. One that does a
 * blocked action's work is blocked with it. Both can read everything
 * the person can, so reading has no row; the engine can hold it back, by feature,
 * for an app that needs to.
 *
 * The person themselves is the studio's owner, who sees everything. The engine
 * holds any person's own access too (lib/demos/access.ts, the registry's
 * `roles`), which a real app takes from its sign-in; the demo has no switch for it.
 *
 * Every row comes from the registry and the action catalogue, so a new feature
 * or action is listed the day it exists. These controls are the person's alone:
 * they are not registered for Rift AI or an agent, which must not widen what
 * they may do (the one exception to ai-layer.md's principle 9).
 */

import React from "react";
import { Badge } from "rift-ds/components/Badge/Badge";
import { SegmentedControl } from "rift-ds/components/SegmentedControl/SegmentedControl";
import { ToggleSwitch } from "rift-ds/components/ToggleSwitch/ToggleSwitch";
import { Table, type TableRow } from "rift-ds/components/Table/Table";
import { Text } from "rift-ds/components/Text/Text";
import { Dropdown, type DropdownOption } from "rift-ds/components/Dropdown/Dropdown";
import { useTemplateDensity } from "@/components/templates/TemplateShell/useTemplateLayout";
import { demoById } from "@/data/demos";
import { accessOf, settingsKey } from "@/lib/demos/access";
import { allows, approvalKey, blockedBy, choose, standingApproval, type Actor } from "@/lib/demos/engine/permissions";
import { STUDIO_ACTIONS, STUDIO_ACTION_IDS, type StudioActionId } from "@/lib/demos/studio/actions";
import { useStudioRecords } from "./records";
import { StudioPageHeader } from "./StudioDemo";
import styles from "./StudioDemo.module.css";

const STUDIO = demoById("studio")!;
type Choice = "block" | "ask" | "always";
const CHOICES: (DropdownOption & { value: Choice })[] = [
  { value: "block", label: "Blocked", icon: "block", variant: "error" },
  { value: "ask", label: "Ask first", icon: "front_hand", variant: "warning" },
  { value: "always", label: "Always allow", icon: "done_all", variant: "positive" },
];
const MAJOR = <Badge variant="warning" label="Major" />;
const MINOR = <Badge variant="neutral" label="Minor" />;

/** The features an action changes. */
const changes = (action: StudioActionId) => Object.entries(STUDIO_ACTIONS[action].needs).flatMap(([feature, level]) => (level === "write" ? [feature] : []));
/** Every section of the rail that holds a feature, in the rail's order, with the actions that change it alone. */
const CATEGORIES = STUDIO.pages.flatMap((page) => {
  const feature = STUDIO.features.find(({ id }) => id === page.feature);
  return feature ? [{ title: page.title, actions: STUDIO_ACTION_IDS.filter((id) => changes(id).length === 1 && changes(id)[0] === feature.id) }] : [];
});
/** The actions that change more than one section. */
const GENERAL = STUDIO_ACTION_IDS.filter((id) => changes(id).length > 1);

/** One row: what AI may do, the section it belongs to, how much it matters, its setting. On a phone the section and the consequence sit under the name, their columns gone. */
const rowOf = (id: string, name: string, category: string, matters: React.ReactNode, setting: React.ReactNode): TableRow => ({
  id,
  cells: {
    name: (
      <span className={styles.permissionName}>
        {name}
        <span className={styles.permissionUnder}>
          <Text as="span" tier="paragraph-sm" tone="neutral">
            {category}
          </Text>
          {matters}
        </span>
      </span>
    ),
    category,
    matters,
    setting,
  },
});

export function StudioPermissions() {
  const size = useTemplateDensity();
  const { settings, setSettings } = useStudioRecords();
  const [picked, setActor] = React.useState<Actor>("assistant");
  /* Kept in step, both go by Rift AI's settings, so those are the ones shown. */
  const { synced } = settings;
  const actor = settingsKey(settings, picked);
  const held = settings[actor];
  const has = accessOf(STUDIO.id, settings, actor);
  const name = synced ? "Rift AI and MCP" : actor === "assistant" ? "Rift AI" : "MCP";
  const pick = (key: string, choice: Choice) => setSettings({ ...settings, [actor]: choose(held, key, choice) });

  const words = (text: string) => (
    <Text as="span" tier="paragraph-sm" tone="neutral" className={styles.permissionWords}>
      {text}
    </Text>
  );
  const settingOf = (id: StudioActionId) => {
    const action = STUDIO_ACTIONS[id];
    if (!allows(has, action.needs)) return words("Not available");
    const by = blockedBy(held, action) as StudioActionId | null;
    /* Blocked with an action whose work it does: the same Blocked, with nothing else to pick until that one is unblocked. Its own choice is kept for then. */
    const options = by && by !== id ? CHOICES.map((option) => (option.value === "block" ? option : { ...option, disabled: true })) : CHOICES;
    const choice: Choice = by ? "block" : standingApproval(held, action) ? "always" : "ask";
    return <Dropdown size={size} aria-label={`${action.label}, for ${name}`} value={choice} onValueChange={(next) => pick(approvalKey.act(id), next as Choice)} options={options} />;
  };
  const actionRow = (id: StudioActionId, category: string) => rowOf(id, STUDIO_ACTIONS[id].label, category, STUDIO_ACTIONS[id].consequence === "major" ? MAJOR : MINOR, settingOf(id));

  const rows: TableRow[] = [...GENERAL.map((id) => actionRow(id, "General")), ...CATEGORIES.flatMap(({ title, actions }) => actions.map((id) => actionRow(id, title)))];

  return (
    <>
      <StudioPageHeader title="Permissions" />
      <div className={styles.permissionControls}>
        <SegmentedControl
          size={size}
          aria-label="Whose permissions"
          value={actor}
          onValueChange={(next) => setActor(next as Actor)}
          segments={[
            { value: "assistant", label: "Rift AI" },
            { value: "agent", label: "MCP", disabled: synced },
          ]}
        />
        <ToggleSwitch size={size} label="Sync permissions" checked={synced} onCheckedChange={(next) => setSettings({ ...settings, synced: next })} />
      </div>
      <Table
        className={styles.permissionTable}
        size={size}
        frameless
        caption={`What ${name} may do`}
        captionHidden
        columns={[
          { key: "name", header: "Action", rowHeader: true },
          { key: "category", header: "Category" },
          { key: "matters", header: "Consequence" },
          { key: "setting", header: "Permission", width: "14rem" },
        ]}
        rows={rows}
      />
    </>
  );
}
