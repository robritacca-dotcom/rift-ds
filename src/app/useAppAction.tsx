'use client';

/**
 * A page's own way to an action: name it and the records it acts on, and it
 * asks for what the action needs, shows what will change from → to, makes
 * the change and logs it, all from the one declaration the chat and MCP read.
 *
 *   <AppActionButton action="edit-product" records={[product.id]} />
 *
 * The person is the one pressing, so no permission is asked: the dialog's own
 * button is the confirmation.
 *
 * `useAppAction` is the same thing without the button, for what opens an
 * action some other way: a row's menu, a toolbar's primary action, a key.
 *
 *   const rename = useAppAction('rename-account');
 *   <DataTable rowActions={(row) => [{ id: 'rename', label: 'Rename', onSelect: () => rename.run({ records: [row.id] }) }]} />
 *   {rename.dialog}
 */

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { getFocusable } from '../behaviors/focusable';
import { focusQuietly } from '../behaviors/quietFocus';
import { ActionReadout } from '../components/ActionReadout/ActionReadout';
import { Banner } from '../components/Banner/Banner';
import { Button } from '../components/Button/Button';
import { Dialog } from '../components/Dialog/Dialog';
import { Dropdown } from '../components/Dropdown/Dropdown';
import { Stack } from '../components/Stack/Stack';
import { ActionForm } from './ActionForm';
import { useAppConnection } from './AppProvider';
import type { AppActionForm, AppLogEntry, AppPreview } from './server';
import { validateParams, type ParamValues } from './params';

/** What `useAppAction` takes beside the action's id: everything of the button's that is about the action and its dialog. */
export interface UseAppActionOptions extends Omit<AppActionButtonOwnProps, 'action' | 'label'> {
  /** The dialog's title until the app has answered with the action's own name. */
  label?: string;
}

/** An action a page can open from anywhere. */
export interface AppActionHandle {
  /** Opens the action: its form when it asks for something, else what it would change. `records` and `startWith` are this run's, over the hook's own (a row's id, the bill a payment is for); `from` is the element a change that removes its opener moves focus on from. */
  run: (this_?: { records?: readonly string[]; startWith?: ParamValues; from?: HTMLElement | null }) => void;
  /** The action's dialog. Render it once, anywhere in the page. Null until the action is first run. */
  dialog: ReactNode;
  /** The dialog is open. */
  open: boolean;
}

export type AppActionButtonOwnProps = {
  /** The action's id: "edit-product". */
  action: string;
  /** The records it acts on, by id. Left out for an action that makes one. */
  records?: readonly string[];
  /**
   * Lets the person pick which record the action acts on, in the dialog's first field: the account money leaves, say. `records` names the one picked
   * at first. For an action on one record; the form is asked again for each pick, since what it starts with is the record's own.
   */
  recordChoice?: { /** The field's label: "From". */ label: string; /** The records to pick from, by id. */ options: readonly { value: string; label: string; /** Drawn before the label, in the list and on the field: a bank's mark, an avatar. */ icon?: React.ReactNode }[] };
  /** What the form starts with, by param name, over the action's own defaults: the account a payment is for, when the button sits on that account. The person can still change it. */
  startWith?: ParamValues;
  /** The button's words. The action's own name when its dialog opens; give one here, since the button is drawn before the app has answered. */
  label: string;
  /** The currency amounts are typed in, as "CAD". */
  currency?: string;
  /** Called with the change's line in the log, once it is made. */
  onMade?: (entry: AppLogEntry) => void;
  /** The way out of the dialog. */
  cancelLabel?: string;
  /** The dialog's button while the inputs are being filled. */
  reviewLabel?: string;
  /** The dialog's button that makes the change. */
  confirmLabel?: string;
  /** Back to the inputs from the change as it would be made. */
  backLabel?: string;
  /** Over what will change, before it is made. */
  previewLabel?: string;
  /** What is said when the change would alter nothing. */
  nothingLabel?: string;
};

/** What the page can already see is wrong, in the server's own words, so a form with a box left empty asks nothing of it. What a record's own value fills is left to the server. */
function problemsIn(form: AppActionForm, given: ParamValues): string[] {
  const set = ([name]: [string, unknown]) => given[name] !== undefined;
  const checked = validateParams(form.standalone ? form.params : Object.fromEntries(Object.entries(form.params).filter(set)), Object.fromEntries(Object.entries(given).filter(set)));
  return checked.ok ? [] : checked.problems;
}

/** Where the dialog's next step puts the reader: its button goes, or is held while the app answers, so focus is placed rather than dropped. */
type Landing = 'problem' | 'form' | 'preview';

/**
 * A change can take away the row its button was in. Focus then goes to the first
 * control in the nearest part of the page that is still there, never to the body.
 */
function useFocusOutlivesButton(opener: React.RefObject<HTMLElement | null>, open: boolean) {
  const asking = useRef(open);
  useLayoutEffect(() => {
    asking.current = open;
  }, [open]);
  useLayoutEffect(
    () => () => {
      const button = opener.current;
      /* The dialog's focus goes with it, whether it was on a control or on a button held while the change was made. */
      if (!button || (document.activeElement !== button && !asking.current)) return;
      const around: HTMLElement[] = [];
      for (let el = button.parentElement; el && el !== document.body; el = el.parentElement) around.push(el);
      /* Two frames on: a dialog that went with the button has let the page behind it take focus again by then. */
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          for (const el of around) {
            if (document.activeElement && document.activeElement !== document.body) return;
            const next = el.isConnected ? getFocusable(el)[0] : undefined;
            if (next) focusQuietly(next);
          }
        })
      );
    },
    [opener]
  );
}

/** One of the app's actions, opened by whatever the page likes: its form, what will change, and the change, in a dialog the page renders once. */
export function useAppAction(action: string, { records: own = [], recordChoice, startWith, label, currency, onMade, cancelLabel = 'Cancel', reviewLabel = 'Continue', confirmLabel = 'Confirm', backLabel = 'Back', previewLabel = 'What will change', nothingLabel = 'Nothing would change.' }: UseAppActionOptions = {}): AppActionHandle {
  const connection = useAppConnection();
  const [open, setOpen] = useState(false);
  /* The records this run acts on: the ones it was run with, else the hook's own. */
  const [ran, setRan] = useState<readonly string[] | null>(null);
  const records = ran ?? own;
  /* The record picked in the dialog, where the page offers a choice of them. */
  const [picked, setPicked] = useState<string | null>(null);
  const acting = recordChoice ? [picked ?? records[0] ?? recordChoice.options[0]?.value].filter((id): id is string => Boolean(id)) : records;
  /* A table has a button on every row: none of them mounts a dialog until it is pressed. */
  const [used, setUsed] = useState(false);
  const [form, setForm] = useState<AppActionForm | null>(null);
  const [values, setValues] = useState<ParamValues>({});
  const [preview, setPreview] = useState<AppPreview | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  /* An answer that comes back after the dialog closed or opened on something else is dropped. */
  const turn = useRef(0);
  const opener = useRef<HTMLElement | null>(null);
  const shown = useRef<HTMLDivElement>(null);
  const forward = useRef<HTMLButtonElement>(null);
  const landing = useRef<Landing | null>(null);
  useFocusOutlivesButton(opener, open);
  useEffect(() => {
    const at = landing.current;
    if (!at || busy || !open) return;
    landing.current = null;
    const step = shown.current;
    if (!step) return;
    /* A field in error shows it by `aria-invalid`, whichever field it is. */
    const wrong = at === 'problem' ? step.querySelector<HTMLElement>('[aria-invalid="true"]') : null;
    const next = at === 'preview' ? step : at === 'form' ? getFocusable(step)[0] : (wrong ?? forward.current);
    focusQuietly(next ?? step);
  });

  const run = async (work: (current: () => boolean) => Promise<void>) => {
    const mine = turn.current;
    const current = () => mine === turn.current;
    setBusy(true);
    setProblem(null);
    try {
      await work(current);
    } catch (error) {
      if (current()) {
        setProblem(error instanceof Error ? error.message : String(error));
        landing.current = 'problem';
      }
    } finally {
      if (current()) setBusy(false);
    }
  };
  const review = (given: ParamValues) =>
    run(async (current) => {
      const wrong = form ? problemsIn(form, given) : [];
      if (wrong.length) throw new Error(wrong.join(' '));
      const made = await connection.preview(action, acting, given);
      if (!current()) return;
      if ('nothing' in made) {
        setProblem([nothingLabel, ...Object.keys(made.skipped).map((reason) => `${reason.charAt(0).toUpperCase()}${reason.slice(1)}.`)].join(' '));
        landing.current = 'problem';
      } else {
        setPreview(made);
        landing.current = 'preview';
      }
    });
  const begin = ({ records: given, startWith: first, from }: { records?: readonly string[]; startWith?: ParamValues; from?: HTMLElement | null } = {}) => {
    const records = given ?? own;
    opener.current = from ?? null;
    setRan(given ?? null);
    turn.current += 1;
    landing.current = null;
    setUsed(true);
    setOpen(true);
    setForm(null);
    setPreview(null);
    setPicked(null);
    void run(async (current) => {
      const asked = await connection.form(action, recordChoice ? [records[0] ?? recordChoice.options[0]?.value].filter((id): id is string => Boolean(id)) : records);
      if (!current()) return;
      setForm(asked);
      setValues({ ...asked.values, ...startWith, ...first });
      /* Nothing to fill in: straight to what it would do. */
      if (!Object.keys(asked.params).length) await review({});
    });
  };
  /* Another record picked: what the form allows and starts with is that record's, so it is asked again, and what was typed is kept where it still fits. */
  const pick = (id: string) => {
    turn.current += 1;
    setPicked(id);
    void run(async (current) => {
      const asked = await connection.form(action, [id]);
      if (!current()) return;
      setForm(asked);
      setValues((typed) => ({ ...asked.values, ...Object.fromEntries(Object.entries(typed).filter(([name, value]) => name in asked.params && value !== undefined && value !== '')) }));
    });
  };
  const close = () => {
    turn.current += 1;
    setOpen(false);
    setBusy(false);
  };
  const confirm = () =>
    preview &&
    run(async (current) => {
      const made = await connection.confirm(preview.id);
      if (made.entry) onMade?.(made.entry);
      if (current()) close();
    });

  const asks = form !== null && Object.keys(form.params).length > 0;
  const problems = problem?.split(/(?<=\.)\s+(?=[A-Z])/) ?? [];
  const labels = Object.values(form?.params ?? {}).map((kind) => kind.label);
  /* A problem a field can show sits under it; the rest is said over the form. */
  const loose = problems.filter((line) => !labels.some((name) => line.startsWith(`${name} `) || line.startsWith(`${name}, `)));
  const dialog = used ? (
      <Dialog
        open={open}
        onOpenChange={(next) => !next && close()}
        title={preview?.title ?? form?.label ?? label ?? ''}
        description={preview?.effect ?? form?.effect}
        footer={
          <>
            {preview && asks ? (
              <Button variant="secondary" tone="neutral" label={backLabel} onClick={() => {
                setPreview(null);
                setProblem(null);
                landing.current = 'form';
              }} />
            ) : (
              <Button variant="secondary" tone="neutral" label={cancelLabel} onClick={close} />
            )}
            {preview ? (
              <Button ref={forward} variant="primary" tone={preview.destructive ? 'destructive' : 'default'} label={confirmLabel} loading={busy} onClick={() => void confirm()} />
            ) : (
              <Button ref={forward} variant="primary" label={reviewLabel} loading={busy} disabled={!asks} onClick={() => void review(values)} />
            )}
          </>
        }
      >
        <Stack ref={shown} gap="400" tabIndex={-1} role={preview ? 'group' : undefined} aria-label={preview ? previewLabel : undefined}>
          {(preview ? problems : loose).length ? <Banner variant="error" title={(preview ? problems : loose).join(' ')} /> : null}
          {!preview && asks && recordChoice ? <Dropdown label={recordChoice.label} required options={recordChoice.options.map((option) => ({ ...option }))} value={acting[0]} onValueChange={pick} /> : null}
          {preview ? <ActionReadout title={previewLabel} facts={[...preview.facts]} /> : asks ? <ActionForm params={form.params} values={values} onValuesChange={setValues} problems={problems} currency={currency} /> : null}
        </Stack>
      </Dialog>
  ) : null;
  return { run: begin, dialog, open };
}
