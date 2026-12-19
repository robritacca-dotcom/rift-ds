"use client";

/**
 * Fernwork Studio's Permissions page: what Rift AI and an agent over MCP may do for
 * the person, together or apart (Sync permissions). The table is the permissions
 * block's own file (src/cli/templates/blocks/components/blocks/PermissionsTable.tsx),
 * and its rows come from the registry and the action rows
 * (lib/demos/permission-rows.ts), so a new action is listed the day it exists.
 *
 * Every action starts on Ask first. An answer pressed on a card in the chat lands
 * here, and is taken back here. These controls are the person's alone: they are not
 * registered for Rift AI or an agent, which must not widen what they may do (the one
 * exception to ai-layer.md's principle 9).
 *
 * The person themselves is the studio's owner, who sees everything. The engine
 * holds any person's own access too (lib/demos/access.ts, the registry's
 * `roles`), which a real app takes from its sign-in; the demo has no switch for it.
 */

import React from "react";
import { SegmentedControl } from "rift-ds/components/SegmentedControl/SegmentedControl";
import { ToggleSwitch } from "rift-ds/components/ToggleSwitch/ToggleSwitch";
import type { ActionPermission } from "rift-ds/chat/actions";
import { useTemplateDensity } from "@/components/templates/TemplateShell/useTemplateLayout";
import { demoById } from "@/data/demos";
import { settingsKey } from "@/lib/demos/access";
import { approvalKey, choose, type Actor } from "@/lib/demos/engine/permissions";
import { permissionRows } from "@/lib/demos/permission-rows";
import { STUDIO_ACTIONS } from "@/lib/demos/studio/actions";
import { PermissionsTable } from "../../../../../src/cli/templates/blocks/components/blocks/PermissionsTable";
import { useStudioRecords } from "./records";
import { StudioPageHeader } from "./StudioDemo";
import styles from "./StudioDemo.module.css";

const STUDIO = demoById("studio")!;
const CHOSEN = { blocked: "block", ask: "ask", always: "always" } as const satisfies Record<ActionPermission, string>;

export function StudioPermissions() {
  const size = useTemplateDensity();
  const { settings, setSettings } = useStudioRecords();
  const [picked, setActor] = React.useState<Actor>("assistant");
  /* Kept in step, both go by Rift AI's settings, so those are the ones shown. */
  const { synced } = settings;
  const actor = settingsKey(settings, picked);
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
      <PermissionsTable
        size={size}
        subject={synced ? "Rift AI and MCP" : actor === "assistant" ? "Rift AI" : "MCP"}
        rows={permissionRows(STUDIO, Object.values(STUDIO_ACTIONS), settings, actor)}
        onPermissionChange={(id, permission) => setSettings({ ...settings, [actor]: choose(settings[actor], approvalKey.act(id), CHOSEN[permission]) })}
      />
    </>
  );
}
