"use client";

/**
 * A time entry's details, and Edit, which turns them into controls in place:
 * the edit-time action's own params as a form (ParamForm), its readout of what
 * moves, from → to, and Save, which makes the change through the action with
 * its toast and Undo. Delete is the delete-time action, the same way. Rift AI
 * and an agent make both changes through the same rows, so nothing here is
 * the page's alone. Billed time is on an invoice, so it offers neither.
 */

import React from "react";
import { ActionReadout } from "rift-ds/components/ActionReadout/ActionReadout";
import { Button } from "rift-ds/components/Button/Button";
import { Stack } from "rift-ds/components/Stack/Stack";
import { STUDIO_CURRENCY, STUDIO_LOCALE, isActiveProject, type StudioTimeEntry } from "@/data/studio-ledger";
import { STUDIO_ACTIONS } from "@/lib/demos/studio/actions";
import { actionValues } from "@/lib/demos/studio/records";
import { allows } from "@/lib/demos/engine/permissions";
import type { ParamValues } from "@/lib/demos/engine/params";
import type { OpenPage } from "@/components/templates/MerchantSales/MerchantChat";
import { ParamForm } from "../ParamForm";
import { recordOptions, useStudioRun } from "./StudioActions";
import { useStudioRecords } from "./records";
import styles from "./StudioDemo.module.css";

const EDIT = STUDIO_ACTIONS["edit-time"];
const DELETE = STUDIO_ACTIONS["delete-time"];

export function TimeEntryDetails({
  entry,
  facts,
  size,
  openPage,
  onDeleted,
  startEditing = false,
}: {
  entry: StudioTimeEntry;
  /** The entry's facts as they read while it is not being edited. */
  facts: React.ReactNode;
  size: "default" | "compact";
  openPage?: OpenPage | null;
  /** The entry is gone: the host closes what showed it. */
  onDeleted?: () => void;
  /** Opens with its details as controls (Edit from the timeline's menu). */
  startEditing?: boolean;
}) {
  const { today, ledger, access, propose } = useStudioRecords();
  const change = useStudioRun(openPage);
  const [editing, setEditing] = React.useState(startEditing && !entry.billed);
  const opening = () => EDIT.defaults(actionValues(entry, today), today, ledger);
  const [values, setValues] = React.useState<ParamValues>(opening);
  const canEdit = !entry.billed && allows(access, EDIT.needs);
  const canDelete = !entry.billed && allows(access, DELETE.needs);

  if (!editing)
    return (
      <Stack gap="400">
        {facts}
        {canEdit || canDelete ? (
          <div className={styles.entryActions}>
            {canEdit ? (
              <Button
                size={size}
                variant="secondary"
                tone="neutral"
                iconLeft="edit"
                label="Edit"
                onClick={() => {
                  setValues(opening());
                  setEditing(true);
                }}
              />
            ) : null}
            {canDelete ? <Button size={size} variant="tertiary" tone="destructive" iconLeft={DELETE.icon} label={DELETE.label} onClick={() => change("delete-time", [entry.id], {}) && onDeleted?.()} /> : null}
          </div>
        ) : null}
      </Stack>
    );

  const proposal = propose("edit-time", [entry.id], values);
  const ready = proposal.ok && proposal.ids.length > 0;
  /* Time goes on an active project, or stays on its own. */
  const projects = recordOptions({ ...ledger, projects: ledger.projects.filter((project) => isActiveProject(project) || project.id === entry.project) }, "projects");
  return (
    <Stack gap="400">
      <ParamForm
        spec={EDIT.params ?? {}}
        values={values}
        onValuesChange={setValues}
        problems={proposal.ok ? [] : proposal.problems}
        records={(entity) => (entity === "projects" ? projects : recordOptions(ledger, entity))}
        currency={STUDIO_CURRENCY}
        locale={STUDIO_LOCALE}
        size={size}
      />
      {ready ? <ActionReadout title={proposal.readout.title} facts={proposal.readout.facts.map(([label, value]) => ({ label, value }))} /> : null}
      <div className={styles.entryActions}>
        <Button size={size} variant="primary" label={EDIT.verb ?? "Save"} disabled={!ready} onClick={() => change("edit-time", [entry.id], values) && setEditing(false)} />
        <Button size={size} variant="secondary" tone="neutral" label="Cancel" onClick={() => setEditing(false)} />
      </div>
    </Stack>
  );
}
