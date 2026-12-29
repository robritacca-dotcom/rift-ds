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

/* reach-file: tool propose_change */
import React from "react";
import { ActionReadout } from "rift-ds/components/ActionReadout/ActionReadout";
import { Button } from "rift-ds/components/Button/Button";
import { Dialog } from "rift-ds/components/Dialog/Dialog";
import { DropdownMenu } from "rift-ds/components/DropdownMenu/DropdownMenu";
import { IconButton } from "rift-ds/components/IconButton/IconButton";
import { Stack } from "rift-ds/components/Stack/Stack";
import { Text } from "rift-ds/components/Text/Text";
import { useToast } from "rift-ds/components/Toast/Toast";
import { MOTION_ACTION_DISMISS_MS } from "rift-ds/tokens/motion";
import { useOrderEdits } from "@/components/demos/orders/orderEdits";
import { useOrderAction } from "@/components/demos/orders/useOrderAction";
import { useTemplateDensity } from "@/components/templates/TemplateShell/useTemplateLayout";
import { validateParams, type ParamSpec, type ParamValues } from "@/lib/demos/engine/params";
import { FIELD_MEANS, OWN, termsMean, USUAL_TERMS, isOwnKind, ownPlace, isMade, listedRecords, placeProblem, planSubject, waitingRecords, type CatalogueKind, type FlatEdits } from "@/lib/demos/rift-catalogue";
import { NO_PLAN_ROOM, planKind } from "@/lib/demos/rift-plans";
import { KIND_WORDS, RECORD_ACTIONS, actionsOn, addActionOf, addFields, editActionOf, paramsNow, recordsNamed, type RecordActionId } from "@/lib/demos/rift-record-actions";
import { planAction, readoutFor } from "@/lib/order-actions";
import { Marked, withMark } from "./BusinessMark";
import { ConnectAccount } from "./ConnectAccount";
import { ConnectStorefront } from "./ConnectStorefront";
import { ParamForm } from "./ParamForm";
import { useDemo } from "./RiftDemo";

type Values = Record<string, unknown>;

/* A record's own fields as the form holds them: an amount as its decimal string. */
const asParams = (spec: ParamSpec, values: Values): ParamValues =>
  Object.fromEntries(Object.entries(spec).flatMap(([name, kind]) => (values[name] == null ? [] : [[name, kind.kind === "amount" ? Number(values[name]).toFixed(2) : values[name]]])));

/** The records of a kind that can be added: those the business has not got now, one it deleted among them. */
function useWaiting(kind: CatalogueKind) {
  const { edits } = useOrderEdits();
  return waitingRecords(kind, edits);
}

/* Why an action can't be made as it is set: its params refused, or something else already in its place. */
const refusal = (action: RecordActionId, params: ParamValues, edits: FlatEdits, ids: readonly string[]) => {
  const checked = validateParams((RECORD_ACTIONS[action].params ?? {}) as ParamSpec, params);
  return checked.ok ? placeProblem(action, checked.params, edits, ids) : checked.problems.join(" ");
};

/* What a plan is about, by the name of what its kind is on: a follow-up's Customer, a promotion's Product. A plan of a person's own kind can be about either, or neither. */
const aboutNamed = (spec: ParamSpec, planned: unknown): ParamSpec => {
  const on = planKind(planned).on;
  return on && spec.about ? { ...spec, about: { ...spec.about, label: sentence(KIND_WORDS[on].one) } } : spec;
};

const sentence = (text: string) => text.replace(/^./, (letter) => letter.toUpperCase());

function RecordActionDialog({ action, ids: given, initial, act, onClose }: { action: RecordActionId; /** None for one that adds a record, which is picked here. */ ids: string[]; /** What the form starts on besides what the record holds. */ initial?: ParamValues; act: ReturnType<typeof useOrderAction>["act"]; onClose: () => void }) {
  const size = useTemplateDensity();
  const { valuesOf, edits } = useOrderEdits();
  const row = RECORD_ACTIONS[action];
  const kind = row.entity;
  const adds = action === addActionOf(kind);
  /* A plan is made here, not picked from the ones there are to add: it takes the first place that is free. */
  const makes = adds && isMade(kind);
  const waiting = useWaiting(kind);
  const [picked] = React.useState(waiting[0]?.value ?? "");
  const [typed, setTyped] = React.useState<ParamValues>({});
  /* A customer or a product is typed in, not picked: it takes the first place free, or, by the name of one that was deleted, that one's own. */
  const own = adds && isOwnKind(kind) ? kind : null;
  const names = own !== null;
  const place = own ? ownPlace(own, String(typed.name ?? "").trim() || OWN[own].fresh, edits) : picked;
  const ids = adds && !given.length ? (place ? [place] : []) : given;
  const spec = paramsNow(action, (id) => Boolean(valuesOf(id)?.listed), ids, edits);
  /* One record starts on what it holds now; several start empty, since a field left alone stays as it is on each. */
  /* A new customer starts blank but for the usual terms, in view to change. One that was deleted starts as it was. */
  const back = names && ids.length === 1 && String(valuesOf(ids[0])?.name).toLowerCase() === String(typed.name ?? "").trim().toLowerCase();
  const start: ParamValues = names && !back ? { ...(kind === "customers" ? { terms: USUAL_TERMS } : {}), ...initial } : ids.length === 1 && (adds || action === editActionOf(kind) || action === "route-sales") ? { ...asParams(spec, valuesOf(ids[0]) ?? {}), ...initial } : {};
  /* No name is there to start from: the person's own is asked for. */
  if (names) delete start.name;
  const values = { ...start, ...typed };
  const changed = Object.fromEntries(Object.entries(typed).filter(([name, value]) => value !== "" && value !== null && value !== start[name]));
  const checked = validateParams(spec, makes || names ? { ...start, ...changed } : changed);
  const problems = checked.ok ? [] : checked.problems;
  const records = ids.flatMap((id) => {
    const current = valuesOf(id);
    return current ? [{ id, values: current }] : [];
  });
  const plan = checked.ok && (adds || Object.keys(changed).length) ? planAction(action, records, checked.params) : null;
  /* Said once there is enough to judge: a name that is taken, or a record of the wrong kind. */
  const taken = checked.ok && (plan?.ids.length || names) ? placeProblem(action, checked.params, edits, ids) : null;
  const readout = plan?.ids.length && !taken ? readoutFor(plan, plan.ids.map((id) => valuesOf(id) ?? {}), "will") : null;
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
        {makes && !ids.length ? <Text tier="paragraph-sm" tone="neutral">{NO_PLAN_ROOM}</Text> : null}
        {own && !ids.length ? <Text tier="paragraph-sm" tone="neutral">{OWN[own].full}</Text> : null}
        <ParamForm
          spec={kind === "plans" ? aboutNamed(spec, values.kind) : names ? addFields(action, spec) : spec}
          values={values}
          /* A plan turned into another kind is about something else, so what it was about goes. */
          onValuesChange={(next) => setTyped(Object.fromEntries(Object.entries(planSubject(next.about) && planKind(next.kind).on && planSubject(next.about) !== planKind(next.kind).on ? { ...next, about: "" } : next).filter(([name, value]) => value !== start[name])))}
          records={(_, { kind: planned }) => (planKind(planned).on ? [planKind(planned).on!] : (["customers", "products"] as const)).flatMap((on) => listedRecords(on, edits)).map(({ id, values: held }) => ({ value: id, label: String(held.name) }))}
          hints={kind === "customers" ? {
            segment: sentence(FIELD_MEANS.segment),
            accountOwner: sentence(FIELD_MEANS.accountOwner),
            terms: `${names && !back && typed.terms === undefined ? "Suggested. " : ""}${termsMean(values.terms) ?? sentence(FIELD_MEANS.terms)}`,
            creditLimit: sentence(FIELD_MEANS.creditLimit),
          } : undefined}
          problems={shown} decorate={withMark} currency="USD" locale="en-US" size={size} columns={isOwnKind(kind) ? 2 : 1} autoFocus={names}
        />
        {taken ? <Text tier="paragraph-sm" tone="neutral" role="status">{taken}</Text> : null}
        {readout && !adds ? <ActionReadout title={readout.title} facts={readout.facts.map(([label, value]) => ({ label, value: typeof value === "string" ? <Marked name={value} /> : value }))} /> : null}
      </Stack>
    </Dialog>
  );
}

/** The way every table, page and panel makes a change to a record: `start` opens the action's form, or makes the change when it takes nothing; `make` makes one whose params are already set (a plan dragged to another day), or says why it can't; `dialog` is drawn by the caller. */
export function useRecordActions() {
  const { showChange } = useDemo();
  const { act, dialog } = useOrderAction(showChange);
  const { getEdits } = useOrderEdits();
  const { toast } = useToast();
  const waiting = useWaiting("accounts");
  const shops = useWaiting("storefronts");
  const [open, setOpen] = React.useState<{ action: RecordActionId; ids: string[]; initial?: ParamValues; key: number } | null>(null);
  const start = (action: RecordActionId, ids: string[] = [], initial?: ParamValues) => {
    if (RECORD_ACTIONS[action].params && !(ids.length && action === addActionOf(RECORD_ACTIONS[action].entity))) setOpen((was) => ({ action, ids, initial, key: (was?.key ?? 0) + 1 }));
    else act(action, ids);
  };
  const make = (action: RecordActionId, ids: string[], params: ParamValues) => {
    const refused = refusal(action, params, getEdits(), ids);
    if (refused) toast({ variant: "info", description: refused, duration: MOTION_ACTION_DISMISS_MS });
    else act(action, ids, params);
  };
  return {
    start,
    make,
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
        {open?.action === "add-storefront" ? (
          <ConnectStorefront
            key={open.key}
            waiting={shops}
            onConnect={(id, into) => {
              make("add-storefront", [id], { into });
              setOpen(null);
            }}
            onClose={() => setOpen(null)}
          />
        ) : null}
        {open && open.action !== "add-account" && open.action !== "add-storefront" ? <RecordActionDialog key={open.key} action={open.action} ids={open.ids} initial={open.initial} act={act} onClose={() => setOpen(null)} /> : null}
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
        <Button data-app-action={add.id} size={size} variant="primary" iconLeft={add.icon} label={add.label} onClick={() => start(add.id, [id])} />
        {dialog}
      </>
    );
  }
  const [edit, ...more] = changesTo(kind);
  return (
    <>
      <Button data-app-action={edit.id} size={size} variant="secondary" tone="neutral" iconLeft={edit.icon} label={edit.label} onClick={() => start(edit.id, [id])} />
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
