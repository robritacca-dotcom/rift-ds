'use client';

/**
 * A page's own way to an action: name it and the records it acts on, and the
 * button asks for what the action needs, shows what will change from → to, makes
 * the change and logs it, all from the one declaration the chat and MCP read.
 *
 *   <AppActionButton action="edit-product" records={[product.id]} />
 *
 * The person is the one pressing, so no permission is asked: the dialog's own
 * button is the confirmation.
 */

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { getFocusable } from '../behaviors/focusable';
import { focusQuietly } from '../behaviors/quietFocus';
import { ActionReadout } from '../components/ActionReadout/ActionReadout';
import { Banner } from '../components/Banner/Banner';
import { Button, type ButtonProps } from '../components/Button/Button';
import { Dialog } from '../components/Dialog/Dialog';
import { Stack } from '../components/Stack/Stack';
import { ActionForm } from './ActionForm';
import { useAppConnection } from './AppProvider';
import type { AppActionForm, AppLogEntry, AppPreview } from './server';
import { validateParams, type ParamValues } from './params';

type AppActionButtonOwnProps = {
  /** The action's id: "edit-product". */
  action: string;
  /** The records it acts on, by id. Left out for an action that makes one. */
  records?: readonly string[];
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

export type AppActionButtonProps = AppActionButtonOwnProps & Omit<ButtonProps, keyof AppActionButtonOwnProps | 'onClick' | 'href' | 'loading'>;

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

/** A button that runs one of the app's actions: its form, what will change, and the change. */
export function AppActionButton({ action, records = [], label, currency, onMade, cancelLabel = 'Cancel', reviewLabel = 'Continue', confirmLabel = 'Confirm', backLabel = 'Back', previewLabel = 'What will change', nothingLabel = 'Nothing would change.', size, ...button }: AppActionButtonProps) {
  const connection = useAppConnection();
  const [open, setOpen] = useState(false);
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
      const made = await connection.preview(action, records, given);
      if (!current()) return;
      if ('nothing' in made) {
        setProblem([nothingLabel, ...Object.keys(made.skipped).map((reason) => `${reason.charAt(0).toUpperCase()}${reason.slice(1)}.`)].join(' '));
        landing.current = 'problem';
      } else {
        setPreview(made);
        landing.current = 'preview';
      }
    });
  const begin = () => {
    turn.current += 1;
    landing.current = null;
    setUsed(true);
    setOpen(true);
    setForm(null);
    setPreview(null);
    void run(async (current) => {
      const asked = await connection.form(action, records);
      if (!current()) return;
      setForm(asked);
      setValues(asked.values);
      /* Nothing to fill in: straight to what it would do. */
      if (!Object.keys(asked.params).length) await review({});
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
  return (
    <>
      <Button {...button} size={size} label={label} onClick={(event) => {
        opener.current = event.currentTarget;
        begin();
      }} />
      {used ? <Dialog
        open={open}
        onOpenChange={(next) => !next && close()}
        title={preview?.title ?? form?.label ?? label}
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
          {preview ? <ActionReadout title={previewLabel} facts={[...preview.facts]} /> : asks ? <ActionForm params={form.params} values={values} onValuesChange={setValues} problems={problems} currency={currency} /> : null}
        </Stack>
      </Dialog> : null}
    </>
  );
}
