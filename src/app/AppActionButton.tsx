'use client';

/**
 * A button that runs one of the app's actions:
 *
 *   <AppActionButton action="edit-product" records={[product.id]} />
 *
 * It is `useAppAction` with a button of its own; that module owns the form,
 * the preview and the change, and is what a row's menu or a toolbar opens.
 */

import { Button, type ButtonProps } from '../components/Button/Button';
import { useAppAction, type AppActionButtonOwnProps } from './useAppAction';

export type AppActionButtonProps = AppActionButtonOwnProps & Omit<ButtonProps, keyof AppActionButtonOwnProps | 'onClick' | 'href' | 'loading'>;

/** A button that runs one of the app's actions: its form, what will change, and the change. */
export function AppActionButton({ action, records, recordChoice, startWith, label, currency, onMade, cancelLabel, reviewLabel, confirmLabel, backLabel, previewLabel, nothingLabel, size, ...button }: AppActionButtonProps) {
  const { run, dialog } = useAppAction(action, { records, recordChoice, startWith, label, currency, onMade, cancelLabel, reviewLabel, confirmLabel, backLabel, previewLabel, nothingLabel });
  return (
    <>
      <Button {...button} size={size} label={label} onClick={(event) => run({ from: event.currentTarget })} />
      {dialog}
    </>
  );
}
