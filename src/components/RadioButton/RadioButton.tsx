'use client';

import React, { useId, useState } from 'react';
import { Field } from '../Field/Field';
import { logicalArrowKey } from '../../behaviors/direction';
import './RadioButton.css';

/** Props owned by RadioButton itself — everything else falls through to the wrapper. */
type RadioButtonOwnProps = {
  /** Label text */
  label?: string;
  /** Helper or error message rendered under the label text */
  helperText?: string;
  /**
   * Error state — recolours the helper text. Deliberately no `aria-invalid`:
   * ARIA does not allow it on `role="radio"`; group-level errors carry it on
   * the radiogroup via RadioGroup's `error`.
   */
  error?: boolean;
  /** Whether this radio is selected */
  checked?: boolean;
  /** Whether the radio is disabled */
  disabled?: boolean;
  /** Value for this radio option, passed to the callbacks and submitted under `name`. A form reads "on", the native radio's, when it is omitted. */
  value?: string;
  /** Called with this radio's value when selected */
  onValueChange?: (value: string) => void;
  /** Additional CSS classes */
  className?: string;
  /**
   * Legacy change handler, kept for backwards compatibility.
   *
   * @deprecated Use `onValueChange` instead.
   */
  onChange?: (value: string) => void;
  /**
   * Legacy accessible-name prop.
   *
   * @deprecated Pass the native `aria-label` attribute instead.
   */
  ariaLabel?: string;
  /**
   * Form field name. When set, the radio submits its `value` with an
   * enclosing form through a hidden input while checked, nothing otherwise
   * or while disabled, as a native radio does. Grouping stays React state
   * (`RadioGroup` passes its own `name` to every option, so exactly one
   * entry submits).
   */
  name?: string;
};

export interface RadioButtonProps
  extends RadioButtonOwnProps,
    Omit<React.ComponentPropsWithoutRef<'div'>, keyof RadioButtonOwnProps> {}

export const RadioButton = React.forwardRef<HTMLDivElement, RadioButtonProps>(
  (
    {
      label,
      helperText,
      error = false,
      checked = false,
      disabled = false,
      value,
      onValueChange,
      onChange,
      className = '',
      ariaLabel,
      name,
      onClick,
      onKeyDown,
      ...rest
    },
    ref,
  ) => {
    const baseClass = 'ds-radio';
    const generatedId = useId();
    const helperId = helperText ? `${generatedId}-helper` : undefined;
    const describedBy = helperId ?? rest['aria-describedby'];

    const classes = [
      baseClass,
      'ds-control-host',
      checked ? `${baseClass}--checked` : '',
      disabled ? `${baseClass}--disabled` : '',
      helperText ? `${baseClass}--has-helper` : '',
      error ? `${baseClass}--error` : '',
      className,
    ]
      .filter(Boolean)
      .join(' ');

    const select = () => {
      if (disabled) return;
      onValueChange?.(value ?? '');
      onChange?.(value ?? '');
    };

    const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
      onClick?.(e);
      select();
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
      onKeyDown?.(e);
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        select();
      }
    };

    return (
      <div
        {...rest}
        ref={ref}
        className={classes}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        role="radio"
        aria-checked={checked}
        aria-disabled={disabled}
        aria-label={rest['aria-label'] || ariaLabel || label}
        aria-describedby={describedBy}
        // A group makes its radios one tab stop by handing each its tabIndex.
        tabIndex={disabled ? -1 : (rest.tabIndex ?? 0)}
      >
        <RadioIndicator checked={checked} />
        {/* Without a helper the label stays a bare span, so existing markup
            (and layout) is untouched; with one, label and helper stack in a
            text column beside the circle. */}
        {helperText ? (
          <span className={`${baseClass}__text`}>
            {label && <span className={`${baseClass}__label`}>{label}</span>}
            <span className={`${baseClass}__helper`} id={helperId}>
              {helperText}
            </span>
          </span>
        ) : (
          label && <span className={`${baseClass}__label`}>{label}</span>
        )}
        {/* The checked state, not the indicator, is what a form submits. */}
        {name && checked && (
          <input type="hidden" name={name} value={value ?? 'on'} disabled={disabled} />
        )}
      </div>
    );
  },
);

RadioButton.displayName = 'RadioButton';

/* ============================================
   RADIO GROUP — Wraps multiple RadioButtons
   ============================================ */

type RadioGroupOwnProps = {
  /** Group label */
  label?: string;
  /** Helper text rendered below the group. With the older `error` flag and no `errorText`, it doubles as the error message. */
  helperText?: string;
  /** Error state: marks the group invalid and, in the older form without `errorText`, recolours the helper text as the error message. */
  error?: boolean;
  /** The error message, shown under the group while the helper text keeps its place. Setting it marks the group invalid; Field's spec owns the wiring. */
  errorText?: React.ReactNode;
  /** Marks the group required and renders the required marker on its label */
  required?: boolean;
  /**
   * Currently selected value, controlled. Leave undefined to let the group
   * keep its own selection, seeded from `defaultValue`.
   */
  value?: string;
  /** Selected value on first render when uncontrolled (`value` undefined). */
  defaultValue?: string;
  /**
   * Form field name. When set, the checked option's `value` submits with an
   * enclosing form through one hidden input, as a native radio set does; a
   * disabled option submits nothing.
   * Grouping itself stays React state (`value`/`onValueChange`).
   */
  name?: string;
  /** Radio options. A `description` is a line under the option's label, drawn as its helper text. */
  options: { label: string; value: string; disabled?: boolean; description?: string }[];
  /** Layout direction */
  direction?: 'vertical' | 'horizontal';
  /** Called with the newly selected value */
  onValueChange?: (value: string) => void;
  /** Additional CSS classes */
  className?: string;
  /**
   * Legacy change handler, kept for backwards compatibility.
   *
   * @deprecated Use `onValueChange` instead.
   */
  onChange?: (value: string) => void;
};

export interface RadioGroupProps
  extends RadioGroupOwnProps,
    Omit<React.ComponentPropsWithoutRef<'div'>, keyof RadioGroupOwnProps> {}

export const RadioGroup = React.forwardRef<HTMLDivElement, RadioGroupProps>(
  (
    {
      label,
      helperText,
      error = false,
      errorText,
      required = false,
      value: valueProp,
      defaultValue,
      name,
      options,
      direction = 'vertical',
      onValueChange,
      onChange,
      className = '',
      id,
      ...rest
    },
    ref,
  ) => {
    const baseClass = 'ds-radio-group';
    const [internalValue, setInternalValue] = useState(defaultValue);
    const isControlled = valueProp !== undefined;
    const value = isControlled ? valueProp : internalValue;
    const classes = [baseClass, `${baseClass}--${direction}`, className]
      .filter(Boolean)
      .join(' ');

    /* Same derivation Field applies internally to the same id, so the
       aria-labelledby / aria-describedby pointers below land on the label
       and helper Field renders. */
    const generatedId = useId();
    const groupId = id || generatedId;
    const labelId = label ? `${groupId}-label` : undefined;
    const hasErrorText = errorText != null && errorText !== false && errorText !== '';
    const describedBy =
      [hasErrorText ? `${groupId}-error` : undefined, helperText ? `${groupId}-helper` : undefined]
        .filter(Boolean)
        .join(' ') || rest['aria-describedby'];

    const handleSelect = (next: string) => {
      if (!isControlled) setInternalValue(next);
      onValueChange?.(next);
      onChange?.(next);
    };

    // The radio group pattern: the group is one tab stop (the checked
    // option, or the first that can be chosen), and the arrow keys move to
    // the next or previous option and choose it. Home and End reach the ends.
    const enabledOptions = options.filter((option) => !option.disabled);
    const tabStop = enabledOptions.some((option) => option.value === value) ? value : enabledOptions[0]?.value;
    const handleOptionsKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
      const radios = Array.from(
        event.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]:not([aria-disabled="true"])'),
      );
      const at = radios.indexOf(document.activeElement as HTMLElement);
      if (at === -1 || radios.length !== enabledOptions.length) return;
      const key = logicalArrowKey(event.key, event.currentTarget);
      const to =
        key === 'ArrowRight' || key === 'ArrowDown'
          ? (at + 1) % radios.length
          : key === 'ArrowLeft' || key === 'ArrowUp'
            ? (at - 1 + radios.length) % radios.length
            : key === 'Home'
              ? 0
              : key === 'End'
                ? radios.length - 1
                : -1;
      if (to === -1) return;
      event.preventDefault();
      radios[to].focus();
      handleSelect(enabledOptions[to].value);
    };

    return (
      <Field
        {...rest}
        ref={ref}
        className={classes}
        group
        label={label}
        helperText={helperText}
        errorText={errorText}
        error={error}
        required={required}
        id={groupId}
        role="radiogroup"
        aria-required={required || undefined}
        aria-labelledby={labelId}
        aria-describedby={describedBy}
        aria-invalid={error || hasErrorText || undefined}
      >
        <div className={`${baseClass}__options`} onKeyDown={handleOptionsKeyDown}>
          {options.map((option) => (
            <RadioButton
              key={option.value}
              name={name}
              label={option.label}
              helperText={option.description}
              value={option.value}
              checked={value === option.value}
              disabled={option.disabled}
              tabIndex={option.value === tabStop ? 0 : -1}
              onValueChange={handleSelect}
            />
          ))}
        </div>
      </Field>
    );
  },
);

RadioGroup.displayName = 'RadioGroup';

/* ============================================
   RADIO INDICATOR — the circle on its own
   ============================================ */

/** Props owned by RadioIndicator itself — everything else falls through to the <span>. */
type RadioIndicatorOwnProps = {
  /** Whether the circle shows its dot. */
  checked?: boolean;
  /** Additional CSS classes */
  className?: string;
};

export interface RadioIndicatorProps
  extends RadioIndicatorOwnProps,
    Omit<React.ComponentPropsWithoutRef<'span'>, keyof RadioIndicatorOwnProps | 'children'> {}

/**
 * The radio's circle, as a presentational piece for a host that is itself
 * the control: SelectionCard's radio mode and QuestionCard's single rows
 * draw it, so a single choice looks the same wherever it is offered. Hidden
 * from assistive technology; the host carries `role="radio"` and the state.
 * A host that adds the `ds-control-host` class to its interactive root
 * lights the circle on hover, the way RadioButton does.
 */
export const RadioIndicator = React.forwardRef<HTMLSpanElement, RadioIndicatorProps>(
  ({ checked = false, className = '', ...rest }, ref) => {
    const base = 'ds-radio__circle';
    const classes = [base, checked ? `${base}--checked` : '', className].filter(Boolean).join(' ');
    return (
      <span aria-hidden="true" {...rest} ref={ref} className={classes}>
        <span className="ds-radio__dot" />
      </span>
    );
  },
);

RadioIndicator.displayName = 'RadioIndicator';
