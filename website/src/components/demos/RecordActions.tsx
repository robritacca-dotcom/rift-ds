"use client";

/**
 * What a person can do to a product, a customer, a storefront or an account
 * of the Rift demo, from its table or its own page: the same actions Rift
 * AI and an agent have (lib/demos/rift-record-actions.ts), so nothing here says
 * what can be edited. The form is drawn from the action's own params
 * (ParamForm), checked by the same validator, and shows what will change before
 * the verb is pressed. A change that takes nothing lands with the toast every
 * change does; one that takes something away asks first (useOrderAction).
 */

import React from "react";
import { ActionReadout } from "rift-ds/components/ActionReadout/ActionReadout";
import { Button } from "rift-ds/components/Button/Button";
import { Dialog } from "rift-ds/components/Dialog/Dialog";
import { Dropdown } from "rift-ds/components/Dropdown/Dropdown";
import { DropdownMenu } from "rift-ds/components/DropdownMenu/DropdownMenu";
import { IconButton } from "rift-ds/components/IconButton/IconButton";
import { Stack } from "rift-ds/components/Stack/Stack";
import { Text } from "rift-ds/components/Text/Text";
import { useOrderEdits } from "@/components/templates/MerchantSales/orderEdits";
import { useOrderAction } from "@/components/templates/MerchantSales/useOrderAction";
import { useTemplateDensity } from "@/components/templates/TemplateShell/useTemplateLayout";
import { validateParams, type ParamSpec, type ParamValues } from "@/lib/demos/engine/params";
import { catalogueIds, type CatalogueKind } from "@/lib/demos/rift-catalogue";
import { KIND_WORDS, RECORD_ACTIONS, actionsOn, addActionOf, editActionOf, recordsNamed, type RecordActionId } from "@/lib/demos/rift-record-actions";
import { planAction, readoutFor } from "@/lib/order-actions";
import { Marked, withMark } from "./BusinessMark";
import { ConnectAccount } from "./ConnectAccount";
import { ParamForm } from "./ParamForm";
import { useDemo } from "./RiftDemo";

type Values = Record<string, unknown>;

/* A record's own fields as the form holds them: an amount as its decimal string. */
const asParams = (spec: ParamSpec, values: Values): ParamValues =>
  Object.fromEntries(Object.entries(spec).flatMap(([name, kind]) => (values[name] == null ? [] : [[name, kind.kind === "amount" ? Number(values[name]).toFixed(2) : values[name]]])));

/** The records of a kind that can be added: those the business has not got now, one it deleted among them. */
function useWaiting(kind: CatalogueKind) {
  const { valuesOf } = useOrderEdits();
  return catalogueIds(kind).flatMap((id) => {
    const values = valuesOf(id);
    return values && !values.listed && !values.direct ? [{ value: id, label: String(values.name) }] : [];
  });
}

function RecordActionDialog({ action, ids: given, act, onClose }: { action: RecordActionId; /** None for one that adds a record, which is picked here. */ ids: string[]; act: ReturnType<typeof useOrderAction>["act"]; onClose: () => void }) {
  const size = useTemplateDensity();
  const { valuesOf } = useOrderEdits();
  const row = RECORD_ACTIONS[action];
  const kind = row.entity;
  const adds = action === addActionOf(kind);
  const waiting = useWaiting(kind);
  const [picked, setPicked] = React.useState(waiting[0]?.value ?? "");
  const ids = adds && !given.length ? (picked ? [picked] : []) : given;
  const spec = React.useMemo<ParamSpec>(() => {
    const own = (row.params ?? {}) as ParamSpec;
    /* A storefront to sell on is one the business has. */
    /* An account sales can go into is one that is connected. */
    if (own.into?.kind === "choice") {
      const connected = new Set(catalogueIds("accounts").flatMap((id) => (valuesOf(id)?.listed ? [String(valuesOf(id)!.name)] : [])));
      return { ...own, into: { ...own.into, options: own.into.options.filter(({ value }) => connected.has(value)) } };
    }
    return own.storefront?.kind === "choice" ? { ...own, storefront: { ...own.storefront, options: own.storefront.options.filter(({ value }) => valuesOf(value)?.listed) } } : own;
  }, [row, valuesOf]);
  /* One record starts on what it holds now; several start empty, since a field left alone stays as it is on each. */
  const start = ids.length === 1 && (adds || action === editActionOf(kind) || action === "route-sales") ? asParams(spec, valuesOf(ids[0]) ?? {}) : {};
  const [typed, setTyped] = React.useState<ParamValues>({});
  const values = { ...start, ...typed };
  const changed = Object.fromEntries(Object.entries(typed).filter(([name, value]) => value !== "" && value !== null && value !== start[name]));
  const checked = validateParams(spec, changed);
  const problems = checked.ok ? [] : checked.problems;
  const records = ids.flatMap((id) => {
    const current = valuesOf(id);
    return current ? [{ id, values: current }] : [];
  });
  const plan = checked.ok && (adds || Object.keys(changed).length) ? planAction(action, records, checked.params) : null;
  const readout = plan?.ids.length ? readoutFor(plan, plan.ids.map((id) => valuesOf(id) ?? {}), "will") : null;
  /* A param not given yet is not a mistake to point out: only what was typed is. */
  const shown = problems.filter((problem) => Object.keys(changed).some((name) => problem.startsWith(`${spec[name]?.label} `)));
  return (
    <Dialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={given.length ? `${row.label}: ${recordsNamed(kind, records.map((record) => record.values))}` : row.label}
      description={row.effect?.(Math.max(ids.length, 1))}
      footer={
        <>
          <Button variant="secondary" tone="neutral" size={size} label="Cancel" onClick={onClose} />
          <Button
            variant="primary"
            size={size}
            label={action === "adjust-price" ? "Change prices" : (row.verb ?? row.label)}
            disabled={!readout}
            onClick={() => {
              act(action, ids, checked.ok ? checked.params : undefined);
              onClose();
            }}
          />
        </>
      }
    >
      <Stack gap="400">
        {adds && !given.length ? (
          waiting.length ? (
            <Dropdown
              size={size}
              label={KIND_WORDS[kind].one.replace(/^./, (letter) => letter.toUpperCase())}
              name="record"
              options={waiting.map(withMark)}
              value={picked}
              onValueChange={(next) => {
                setPicked(next);
                setTyped({});
              }}
            />
          ) : (
            <Text tier="paragraph-sm" tone="neutral">{`Every ${KIND_WORDS[kind].one} there is to add is already here.`}</Text>
          )
        ) : null}
        <ParamForm spec={spec} values={values} onValuesChange={(next) => setTyped(Object.fromEntries(Object.entries(next).filter(([name, value]) => value !== start[name])))} problems={shown} decorate={withMark} currency="USD" locale="en-US" size={size} />
        {readout && !adds ? <ActionReadout title={readout.title} facts={readout.facts.map(([label, value]) => ({ label, value: typeof value === "string" ? <Marked name={value} /> : value }))} /> : null}
      </Stack>
    </Dialog>
  );
}

/** The way every table, page and panel makes a change to a record: `start` opens the action's form, or makes the change when it takes nothing; `dialog` is drawn by the caller. */
export function useRecordActions() {
  const { showChange } = useDemo();
  const { act, dialog } = useOrderAction(showChange);
  const waiting = useWaiting("accounts");
  const [open, setOpen] = React.useState<{ action: RecordActionId; ids: string[]; key: number } | null>(null);
  const start = (action: RecordActionId, ids: string[] = []) => {
    if (RECORD_ACTIONS[action].params && !(ids.length && action === addActionOf(RECORD_ACTIONS[action].entity))) setOpen((was) => ({ action, ids, key: (was?.key ?? 0) + 1 }));
    else act(action, ids);
  };
  return {
    start,
    dialog: (
      <>
        {open?.action === "add-account" ? (
          <ConnectAccount
            key={open.key}
            waiting={waiting}
            onConnect={(id) => {
              act("add-account", [id]);
              setOpen(null);
            }}
            onClose={() => setOpen(null)}
          />
        ) : null}
        {open && open.action !== "add-account" ? <RecordActionDialog key={open.key} action={open.action} ids={open.ids} act={act} onClose={() => setOpen(null)} /> : null}
        {dialog}
      </>
    ),
  };
}

/** What can be done to records of a kind the business has, in the catalogue's order: editing first, deleting last. */
export const changesTo = (kind: CatalogueKind) => actionsOn(kind).filter((action) => action.id !== addActionOf(kind));

/** A record's actions on its page and in its panel: Edit as a button, the rest behind More; for one that is not in the business now, the way to add it. */
export function RecordActionButtons({ kind, id }: { kind: CatalogueKind; id: string }) {
  const size = useTemplateDensity();
  const { valuesOf } = useOrderEdits();
  const { start, dialog } = useRecordActions();
  if (!valuesOf(id)?.listed) {
    const add = RECORD_ACTIONS[addActionOf(kind)];
    return (
      <>
        <Button size={size} variant="primary" iconLeft={add.icon} label={add.label} onClick={() => start(add.id, [id])} />
        {dialog}
      </>
    );
  }
  const [edit, ...more] = changesTo(kind);
  return (
    <>
      <Button size={size} variant="secondary" tone="neutral" iconLeft={edit.icon} label={edit.label} onClick={() => start(edit.id, [id])} />
      {more.length ? (
        <DropdownMenu
          trigger={<IconButton icon="more_horiz" variant="secondary" tone="neutral" size={size} label="More actions" />}
          size={size}
          items={more.map((action) => ({ label: action.id === "adjust-price" ? "Change price by %" : action.label, icon: action.icon, destructive: action.destructive, onClick: () => start(action.id, [id]) }))}
        />
      ) : null}
      {dialog}
    </>
  );
}
