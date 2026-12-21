'use client';

import React from 'react';
import { useLocale } from '../../behaviors/LocaleProvider';
import { DatePicker, type DatePickerProps } from '../DatePicker/DatePicker';
import { Field } from '../Field/Field';
import { Popover } from '../Popover/Popover';
import './DateInput.css';
import '../../fonts/material-symbols.css';

/** Props owned by DateInput itself — everything else falls through to the <input>. */
type DateInputOwnProps = {
  /** Input label text */
  label?: string;
  /** Current value (YYYY-MM-DD format) */
  value?: string;
  /** Component size (not the native character-width `size` attribute) */
  size?: 'default' | 'compact';
  /** Error state: marks the control invalid and, in the older form without `errorText`, recolours the helper text as the error message. */
  error?: boolean;
  /** Helper text displayed below the control. With the older `error` flag and no `errorText`, it doubles as the error message. */
  helperText?: string;
  /** The error message, shown under the control while the helper text keeps its place. Setting it marks the control invalid, so `error` is not needed alongside it; Field's spec owns the wiring. */
  errorText?: React.ReactNode;
  /** Minimum selectable date (YYYY-MM-DD) */
  min?: string;
  /** Maximum selectable date (YYYY-MM-DD) */
  max?: string;
  /**
   * Convenience callback receiving the value directly.
   * Fires alongside `onChange`, which keeps the standard React event signature
   * so form libraries work unmodified.
   */
  onValueChange?: (value: string) => void;
  /** Additional CSS classes — applied to the wrapper, not the <input> */
  className?: string;
  /**
   * Legacy accessible-name prop.
   *
   * @deprecated Pass the native `aria-label` attribute instead.
   */
  ariaLabel?: string;
  /**
   * Turns the calendar glyph into a button that opens the library's DatePicker
   * in a popover, held to `min` and `max`. Picking a day writes it to the
   * field as typing would, so `onChange` and `onValueChange` both fire and an
   * uncontrolled field shows it, then closes the calendar. The field still
   * takes a typed date, and a read-only field keeps the plain glyph.
   */
  calendar?: boolean;
  /** The calendar button's accessible name, with `calendar`. */
  calendarLabel?: string;
  /**
   * The calendar's own words, with `calendar`, merged over the DatePicker's
   * defaults: the previous and next month buttons' names ("Previous month",
   * "Next month"), which stay English until given, and the month heading, the
   * day names and the weekday headers, which follow `locale` unless given.
   */
  calendarLabels?: Pick<DatePickerProps, 'previousLabel' | 'nextLabel' | 'monthLabel' | 'dayLabel' | 'weekdayLabels' | 'weekdayNames'>;
  /** The locale the calendar's month and weekdays are written in. Defaults to the nearest LocaleProvider's, else `en-US`. */
  locale?: string;
};

export interface DateInputProps
  extends DateInputOwnProps,
    Omit<React.ComponentPropsWithoutRef<'input'>, keyof DateInputOwnProps | 'type'> {}

/**
 * Date input component with native date picker.
 * Uses the browser's built-in date input with custom styling,
 * calendar icon, label, and validation states.
 *
 * Forwards a ref to the underlying `<input type="date">` and spreads
 * unrecognised props onto it.
 */
export const DateInput = React.forwardRef<HTMLInputElement, DateInputProps>(
  (
    {
      label,
      value,
      placeholder,
      size = 'default',
      disabled = false,
      required = false,
      error = false,
      helperText,
      errorText,
      min,
      max,
      onChange,
      onValueChange,
      className = '',
      ariaLabel,
      name,
      id,
      calendar = false,
      calendarLabel = 'Choose a date',
      calendarLabels,
      locale: localeProp,
      ...rest
    },
    ref,
  ) => {
    const baseClass = 'ds-date-input';
    const locale = useLocale(localeProp);
    const [picking, setPicking] = React.useState(false);
    const inputRef = React.useRef<HTMLInputElement | null>(null);
    const setRefs = (node: HTMLInputElement | null) => {
      inputRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    };
    /* A picked day reaches the field as a typed one does: written through the
       native setter and announced with an input event, so React's onChange
       fires with it and an uncontrolled field keeps it. */
    const pick = (date: string) => {
      const input = inputRef.current;
      if (input) {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, date);
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }
      setPicking(false);
    };

    const hasErrorText = errorText != null && errorText !== false && errorText !== '';
    const invalid = error || hasErrorText;
    const classes = [
      baseClass,
      `${baseClass}--${size}`,
      invalid ? `${baseClass}--error` : '',
      disabled ? `${baseClass}--disabled` : '',
      calendar ? `${baseClass}--calendar` : '',
      className,
    ]
      .filter(Boolean)
      .join(' ');

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      onChange?.(e);
      onValueChange?.(e.target.value);
    };

    const inputId = id || name || label?.toLowerCase().replace(/\s+/g, '-');

    return (
      <Field
        className={classes}
        label={label}
        helperText={helperText}
        errorText={errorText}
        error={error}
        required={required}
        disabled={disabled}
        size={size}
        id={inputId}
      >
        <div className={`${baseClass}__field-wrapper`}>
          {calendar && !disabled && !rest.readOnly ? (
            <Popover
              open={picking}
              onOpenChange={setPicking}
              position="bottom"
              align="start"
              aria-label={calendarLabel}
              className={`${baseClass}__calendar`}
              content={
                <DatePicker
                  {...calendarLabels}
                  bare
                  size={size}
                  locale={locale}
                  value={(value === undefined ? inputRef.current?.value : value) || undefined}
                  min={min}
                  max={max}
                  onDateSelect={pick}
                />
              }
            >
              <button type="button" className={`${baseClass}__calendar-button`} aria-label={calendarLabel} aria-haspopup="dialog" aria-expanded={picking}>
                <span className="material-symbols-rounded" aria-hidden="true">
                  calendar_today
                </span>
              </button>
            </Popover>
          ) : (
            <span className={`${baseClass}__icon material-symbols-rounded`} aria-hidden="true">
              calendar_today
            </span>
          )}
          <input
            {...rest}
            ref={setRefs}
            className={`${baseClass}__field`}
            type="date"
            id={inputId}
            name={name}
            value={value}
            placeholder={placeholder}
            disabled={disabled}
            required={required}
            min={min}
            max={max}
            aria-label={rest['aria-label'] ?? ariaLabel ?? label}
            aria-invalid={invalid}
            aria-describedby={
              [rest['aria-describedby'], hasErrorText ? `${inputId}-error` : undefined, helperText ? `${inputId}-helper` : undefined]
                .filter(Boolean)
                .join(' ') || undefined
            }
            onChange={handleChange}
          />
        </div>
      </Field>
    );
  },
);

DateInput.displayName = 'DateInput';
