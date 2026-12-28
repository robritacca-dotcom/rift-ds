'use client';

/**
 * App controls: every control on an app's screen, registered by the thing
 * that draws it, so an assistant (an app's own, or an agent over MCP) can
 * read and set anything a person can, with nothing catalogued afterwards.
 *
 * A control calls `useAppControl` while it is mounted: its id, its label,
 * what it does, its values (`appControlValues.ts`), its value now, and its
 * setter (none for a reading, such as a count). The library's own controls
 * register themselves (design.md's App controls paragraph lists them), so an app built from them is ready
 * with no code of its own, and an app registers its own controls the same
 * way. Outside an `AppControlsProvider` the hook does nothing, so every
 * component registers in any host at no cost. DataTable takes a name for its
 * controls (`appControlsId`); AppSidebar's (`rail.*`), the chat's (`chat.*`)
 * and AppToolbar's (`toolbar.*`) are one per app.
 *
 * `useAppControls()` reads what is registered now (`list`) and sets one by id
 * (`set`), checked against its values and applied through its own setter;
 * the result carries the value before, for an Undo that is `set(id, before)`.
 * A control marked `confirm` opens its own confirmation when set, and the
 * person presses it. Its snapshot is plain data: ids, labels and values, so a
 * host sends it to its assistant as data, never instructions.
 */

import React, { createContext, useContext, useEffect, useMemo, useRef } from 'react';
import { checkControlValue, describeControlValues, type AppControlValues } from './appControlValues';
import { warnOnce } from './devWarning';

/** One control as the thing that draws it registers it. */
export interface AppControl {
  /** Unique on the screen, dotted from its owner: `orders.page`, `chat.model`, `appearance.density`. */
  id: string;
  /** Its name, written for an assistant and read back to a person in a receipt or a toast: "Orders table: page". The library's own are English for now. */
  label: string;
  /** What it is a part of, where several controls together are one view of one thing: "Orders table". Several of one group set together are one receipt with one Undo, each named by what its label says after the group's name. */
  group?: string;
  /** What setting it does, in a sentence, for a model. */
  does: string;
  /** What it accepts. */
  values: AppControlValues;
  /** Its value now, as text. */
  value: string;
  /** Applies a value through the control's own setter. Absent for a reading. A value of the right shape the app cannot apply (an id it does not hold) returns why, in a sentence, and the assistant is told it did not take. */
  set?: (value: string) => string | void;
  /** Setting it only opens its confirmation, which the person presses. */
  confirm?: boolean;
  /** How a value reads to a person ("compact" as "Compact"); the value itself by default. */
  valueLabel?: (value: string) => string;
  /** A colour that stands for a value, as a CSS colour: a theme's own, say. The receipt of a change draws it as a swatch beside the value's name. */
  valueSwatch?: (value: string) => string | undefined;
}

/** A control as a reader sees it: plain data. */
export interface AppControlSnapshot {
  id: string;
  label: string;
  /** What it is a part of (`group` on the control). */
  group?: string;
  does: string;
  values: AppControlValues;
  /** The values in a line, for a model, each choice with the name the screen gives it when that differs. */
  accepts: string;
  value: string;
  /** Whether it can be set, or only read. */
  settable: boolean;
  confirm: boolean;
}

/** What setting a control did. */
export type AppControlResult =
  | { ok: true; control: AppControlSnapshot; before: string; beforeLabel: string; afterLabel: string; /** The colour that stands for the new value, where the control gives one. */ afterSwatch?: string; confirm: boolean }
  | { ok: false; problem: string };

/* Every registration of an id, latest last: the last mounted one answers, and an unmount takes away only its own. */
type Registry = Map<string, React.RefObject<AppControl | null>[]>;

const AppControlsContext = createContext<Registry | null>(null);

/** AppControlsProvider's props. */
export interface AppControlsProviderProps {
  /** The app, whose controls register here. */
  children?: React.ReactNode;
}

/** Holds the screen's controls. Mount it once, around the app. */
export function AppControlsProvider({ children }: AppControlsProviderProps) {
  const registry = useMemo<Registry>(() => new Map(), []);
  return <AppControlsContext.Provider value={registry}>{children}</AppControlsContext.Provider>;
}

/** Registers a control while the calling component is mounted, its latest props always read. Pass null to register nothing. */
// The hook shares the provider's private context, so the two live in one module.
// eslint-disable-next-line react-refresh/only-export-components
export function useAppControl(control: AppControl | null) {
  const registry = useContext(AppControlsContext);
  const latest = useRef<AppControl | null>(control);
  useEffect(() => {
    latest.current = control;
  });
  const id = control?.id ?? null;
  useEffect(() => {
    if (!registry || !id) return;
    const refs = registry.get(id) ?? [];
    if (refs.length) warnOnce(`useAppControl: the control id "${id}" is registered twice; the one mounted last answers. Give each its own id (DataTable's appControlsId, say).`);
    registry.set(id, [...refs, latest]);
    return () => {
      const left = (registry.get(id) ?? []).filter((ref) => ref !== latest);
      if (left.length) registry.set(id, left);
      else registry.delete(id);
    };
  }, [registry, id]);
}

const snapshotOf = (control: AppControl): AppControlSnapshot => ({
  id: control.id,
  label: control.label,
  ...(control.group ? { group: control.group } : {}),
  does: control.does,
  values: control.values,
  accepts: describeControlValues(control.values, control.valueLabel),
  value: control.value,
  settable: Boolean(control.set),
  confirm: Boolean(control.confirm),
});

/** The screen's controls, to read and to set; null outside a provider. */
// eslint-disable-next-line react-refresh/only-export-components
export function useAppControls(): { list: () => AppControlSnapshot[]; set: (id: string, value: string) => AppControlResult } | null {
  const registry = useContext(AppControlsContext);
  return useMemo(() => {
    if (!registry) return null;
    const controlOf = (id: string) => registry.get(id)?.at(-1)?.current ?? null;
    return {
      list: () =>
        [...registry.values()]
          .map((refs) => refs.at(-1)?.current)
          .filter((control): control is AppControl => Boolean(control))
          .map(snapshotOf)
          .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)),
      set: (id: string, value: string): AppControlResult => {
        const control = controlOf(id);
        if (!control) return { ok: false, problem: `No control ${id} is on the screen now.` };
        if (!control.set) return { ok: false, problem: `${control.label} can only be read.` };
        const problem = checkControlValue(control.values, value);
        if (problem) return { ok: false, problem: `${control.label}: ${problem}` };
        const before = control.value;
        const label = control.valueLabel ?? ((text: string) => text);
        const refused = control.set(value);
        if (typeof refused === 'string') return { ok: false, problem: `${control.label}: ${refused}` };
        const afterSwatch = control.valueSwatch?.(value);
        return { ok: true, control: snapshotOf(control), before, beforeLabel: label(before), afterLabel: label(value), ...(afterSwatch ? { afterSwatch } : {}), confirm: Boolean(control.confirm) };
      },
    };
  }, [registry]);
}
