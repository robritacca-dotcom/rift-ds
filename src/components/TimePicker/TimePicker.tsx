'use client';

import React, { useState, useRef, useEffect, useId, useMemo } from 'react';
import { ChosenMark } from '../Dropdown/ChosenMark';
import { useLayer } from '../../behaviors/useLayer';
import { useTypeahead } from '../../behaviors/typeahead';
import { useAnchoredPosition } from '../../behaviors/useAnchoredPosition';
import { Field } from '../Field/Field';
import { useLocale } from '../../behaviors/LocaleProvider';
import { uses12HourClock } from '../../behaviors/locale';
import './TimePicker.css';
import '../../fonts/material-symbols.css';

/** A single selectable time in the listbox. */
interface TimeOption {
  /** 24-hour "HH:MM" value */
  value: string;
  /** Display label formatted per `hourFormat` */
  label: string;
}

/** Props owned by TimePicker itself — everything else falls through to the trigger button. */
type TimePickerOwnProps = {
  /** Label text rendered above the trigger */
  label?: string;
  /** Placeholder shown when no time is selected */
  placeholder?: string;
  /** Currently selected time as a 24-hour "HH:MM" string (controlled) */
  value?: string;
  /** Initially selected time as a 24-hour "HH:MM" string (uncontrolled) */
  defaultValue?: string;
  /** Earliest generated option, as a 24-hour "HH:MM" string */
  minTime?: string;
  /** Latest generated option, as a 24-hour "HH:MM" string */
  maxTime?: string;
  /** Minutes between generated options */
  stepMinutes?: number;
  /**
   * Display format for the trigger and options — the value stays a 24-hour
   * "HH:MM" string either way. Defaults to the clock `locale` uses: `'12'` in
   * `en-US`, `'24'` in `en-GB` and `de-DE`.
   */
  hourFormat?: '12' | '24';
  /**
   * The BCP 47 locale the times are written in, such as `de-DE`: the clock
   * `hourFormat` defaults to, and the period words and their place when no
   * `periodLabels` are given. Defaults to the nearest LocaleProvider's, else
   * `en-US`.
   */
  locale?: string;
  /**
   * Form field name. When set, the selected 24-hour "HH:MM" value submits with
   * an enclosing form through a hidden input (nothing while no value is set,
   * nothing while disabled), as Dropdown does.
   */
  name?: string;
  /** Component size */
  size?: 'default' | 'compact';
  /** Whether the picker is disabled */
  disabled?: boolean;
  /** Whether the field is required */
  required?: boolean;
  /** Error state: marks the control invalid and, in the older form without `errorText`, recolours the helper text as the error message. */
  error?: boolean;
  /** Helper text displayed below the control. With the older `error` flag and no `errorText`, it doubles as the error message. */
  helperText?: string;
  /** The error message, shown under the control while the helper text keeps its place. Setting it marks the control invalid; Field's spec owns the wiring. */
  errorText?: React.ReactNode;
  /** Called with the newly selected 24-hour "HH:MM" value */
  onValueChange?: (value: string) => void;
  /**
   * The period suffixes a 12-hour time is written with, as "2:30 PM".
   * Without them a 12-hour time is written the way `locale` writes it,
   * period words included ("2:30 PM" in `en-US`). A partial set is merged
   * over the English `{ am: 'AM', pm: 'PM' }`. Only read when `hourFormat`
   * is `'12'`.
   */
  periodLabels?: { am?: string; pm?: string };
  /**
   * Additional CSS classes, applied to the Field wrapper around the label,
   * trigger and helper text, not to the trigger button the ref and the other
   * props reach.
   */
  className?: string;
};

export interface TimePickerProps
  extends TimePickerOwnProps,
    Omit<React.ComponentPropsWithoutRef<'button'>, keyof TimePickerOwnProps | 'type'> {}

/** Parse a 24-hour "HH:MM" string into minutes since midnight. */
function parseMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

/** Convert minutes since midnight back into a 24-hour "HH:MM" string. */
function toTimeValue(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** A 24-hour "HH:MM" value as `locale` writes it on the given clock ("2:30 PM" or "14:30" in en-US). */
function formatTimeIn(time: string, hourFormat: '12' | '24', locale: string): string {
  const [h, m] = time.split(':').map(Number);
  return new Intl.DateTimeFormat(locale, {
    hour: hourFormat === '12' ? 'numeric' : '2-digit',
    minute: '2-digit',
    hourCycle: hourFormat === '12' ? 'h12' : 'h23',
    timeZone: 'UTC',
  }).format(Date.UTC(2000, 0, 1, h, m))
    // Newer ICU puts a narrow no-break space before the period; one space
    // keeps the server and an older browser writing the same text.
    .replace(/\u202f/g, ' ');
}

/** Format a 24-hour "HH:MM" value for display with the consumer's own period words ("2:30 PM" or "14:30"). */
function formatTime(
  time: string,
  hourFormat: '12' | '24',
  period: { am: string; pm: string },
): string {
  if (hourFormat === '24') return time;
  const [h, m] = time.split(':').map(Number);
  const suffix = h < 12 ? period.am : period.pm;
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${suffix}`;
}

/**
 * Time-of-day form field. A button-shaped trigger opens a scrollable
 * `role="listbox"` of times generated from `minTime`/`maxTime`/`stepMinutes`,
 * with full keyboard navigation. The value is always a 24-hour "HH:MM"
 * string; `hourFormat` only changes the display.
 *
 * Forwards a ref to the trigger button and spreads unrecognised props onto it.
 */
export const TimePicker = React.forwardRef<HTMLButtonElement, TimePickerProps>(
  (
    {
      label,
      placeholder = 'Select time',
      value,
      defaultValue,
      minTime = '00:00',
      maxTime = '23:30',
      stepMinutes = 30,
      hourFormat: hourFormatProp,
      locale: localeProp,
      name,
      form,
      size = 'default',
      disabled = false,
      required = false,
      error = false,
      helperText,
      errorText,
      onValueChange,
      periodLabels,
      className = '',
      id,
      ...rest
    },
    ref,
  ) => {
    const [isOpen, setIsOpen] = useState(false);
    const [focusedIndex, setFocusedIndex] = useState(-1);
    const [internalValue, setInternalValue] = useState(defaultValue);
    const rootRef = useRef<HTMLDivElement | null>(null);
    const triggerRef = useRef<HTMLButtonElement | null>(null);
    const listRef = useRef<HTMLUListElement>(null);

    // The list is placed against the trigger by the shared anchored-position
    // behaviour, as Dropdown's list is.
    useAnchoredPosition({
      open: isOpen,
      anchorRef: triggerRef,
      panelRef: listRef,
      side: 'bottom',
      align: 'start',
      gapProperty: '--gap-050',
      fitHeight: true,
      matchWidth: true,
    });

    const isControlled = value !== undefined;
    const selectedValue = isControlled ? value : internalValue;

    /** Keep the internal trigger ref while honouring a forwarded one. */
    const setTriggerRef = (node: HTMLButtonElement | null) => {
      triggerRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    };

    const generatedId = useId();
    const inputId = id || generatedId;

    const baseClass = 'ds-timepicker';
    const hasErrorText = errorText != null && errorText !== false && errorText !== '';
    const invalid = error || hasErrorText;
    const classes = [
      baseClass,
      size === 'compact' ? `${baseClass}--compact` : '',
      isOpen ? `${baseClass}--open` : '',
      invalid ? `${baseClass}--error` : '',
      disabled ? `${baseClass}--disabled` : '',
      className,
    ]
      .filter(Boolean)
      .join(' ');

    const locale = useLocale(localeProp);
    const hourFormat = hourFormatProp ?? (uses12HourClock(locale) ? '12' : '24');
    // The consumer's own period words, when given, are written in after the
    // time; otherwise the locale writes the whole time, period and all.
    const hasPeriodLabels = periodLabels !== undefined;
    const amLabel = periodLabels?.am ?? 'AM';
    const pmLabel = periodLabels?.pm ?? 'PM';

    const timeOptions = useMemo<TimeOption[]>(() => {
      const step = Math.max(1, Math.floor(stepMinutes));
      const start = parseMinutes(minTime);
      const end = parseMinutes(maxTime);
      const period = { am: amLabel, pm: pmLabel };
      const opts: TimeOption[] = [];
      for (let mins = start; mins <= end; mins += step) {
        const v = toTimeValue(mins);
        opts.push({
          value: v,
          label: hasPeriodLabels ? formatTime(v, hourFormat, period) : formatTimeIn(v, hourFormat, locale),
        });
      }
      return opts;
    }, [minTime, maxTime, stepMinutes, hourFormat, amLabel, pmLabel, hasPeriodLabels, locale]);

    const selectedIndex = timeOptions.findIndex((opt) => opt.value === selectedValue);
    const selectedOption = selectedIndex >= 0 ? timeOptions[selectedIndex] : undefined;

    const openMenu = () => {
      setIsOpen(true);
      // Land on the selected option, or the first one, so the list opens in view.
      setFocusedIndex(selectedIndex >= 0 ? selectedIndex : timeOptions.length > 0 ? 0 : -1);
    };

    const closeMenu = () => {
      setIsOpen(false);
      setFocusedIndex(-1);
    };

    const handleToggle = () => {
      if (disabled) return;
      if (isOpen) closeMenu();
      else openMenu();
    };

    const handleSelect = (optionValue: string) => {
      if (!isControlled) setInternalValue(optionValue);
      onValueChange?.(optionValue);
      closeMenu();
    };

    // Light dismiss through the shared layer stack: a press outside closes the
    // list, and never also closes a Dialog it sits in.
    useLayer({
      open: isOpen,
      onDismiss: () => setIsOpen(false),
      dismissOnOutsidePress: true,
      getElements: () => [rootRef.current],
    });

    const typeahead = useTypeahead();

    const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
      if (disabled) return;

      // Type-to-find: with the list open, typing the start of a time moves to it.
      const hit = typeahead(e, timeOptions.map((option) => option.label), focusedIndex);
      if (hit !== null && isOpen) {
        e.preventDefault();
        setFocusedIndex(hit);
        return;
      }

      switch (e.key) {
        case 'Enter':
        case ' ':
          // preventDefault stops the button's native activation from firing
          // onClick a second time.
          e.preventDefault();
          if (isOpen && focusedIndex >= 0 && timeOptions[focusedIndex]) {
            handleSelect(timeOptions[focusedIndex].value);
          } else {
            handleToggle();
          }
          break;
        case 'ArrowDown':
          e.preventDefault();
          if (!isOpen) {
            openMenu();
          } else {
            setFocusedIndex((prev) => Math.min(prev + 1, timeOptions.length - 1));
          }
          break;
        case 'ArrowUp':
          e.preventDefault();
          if (!isOpen) {
            openMenu();
          } else {
            setFocusedIndex((prev) => Math.max(prev - 1, 0));
          }
          break;
        case 'Home':
          if (isOpen) {
            e.preventDefault();
            setFocusedIndex(0);
          }
          break;
        case 'End':
          if (isOpen) {
            e.preventDefault();
            setFocusedIndex(timeOptions.length - 1);
          }
          break;
        case 'Escape':
          // Handled: the layer stack leaves a prevented Escape alone, so
          // closing the list does not also close a Dialog around it.
          if (isOpen) {
            e.preventDefault();
            closeMenu();
          }
          break;
        case 'Tab':
          closeMenu();
          break;
      }
    };

    useEffect(() => {
      if (isOpen && focusedIndex >= 0 && listRef.current) {
        const focusedEl = listRef.current.children[focusedIndex] as HTMLElement;
        focusedEl?.scrollIntoView({ block: 'nearest' });
      }
    }, [focusedIndex, isOpen]);

    const activeOptionId =
      isOpen && focusedIndex >= 0 && timeOptions[focusedIndex]
        ? `${inputId}-option-${focusedIndex}`
        : undefined;

    return (
      <Field
        ref={rootRef}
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
        <button
          {...rest}
          type="button"
          form={form}
          id={inputId}
          ref={setTriggerRef}
          className={`${baseClass}__trigger`}
          // A select-only combobox, Dropdown's pattern: aria-activedescendant
          // is not allowed on a plain button, so the open list failed axe.
          role="combobox"
          aria-required={required || undefined}
          aria-expanded={isOpen}
          aria-haspopup="listbox"
          aria-controls={isOpen ? `${inputId}-listbox` : undefined}
          aria-activedescendant={activeOptionId}
          aria-describedby={
            [
              rest['aria-describedby'],
              hasErrorText ? `${inputId}-error` : undefined,
              helperText ? `${inputId}-helper` : undefined,
            ]
              .filter(Boolean)
              .join(' ') || undefined
          }
          aria-invalid={invalid || undefined}
          disabled={disabled}
          onClick={handleToggle}
          onKeyDown={handleKeyDown}
        >
          <span className={`${baseClass}__icon material-symbols-rounded`} aria-hidden="true">
            schedule
          </span>
          <span
            className={`${baseClass}__value ${!selectedOption ? `${baseClass}__value--placeholder` : ''}`}
          >
            {selectedOption ? selectedOption.label : placeholder}
          </span>
          <span className={`${baseClass}__chevron material-symbols-rounded`} aria-hidden="true">
            expand_more
          </span>
        </button>
        {/* The 24-hour value, not the trigger text, is what a form submits. */}
        {name && selectedValue !== undefined && (
          <input type="hidden" name={name} value={selectedValue} form={form} disabled={disabled} />
        )}
        {isOpen && (
          <ul
            className={`${baseClass}__menu`}
            role="listbox"
            id={`${inputId}-listbox`}
            ref={listRef}
            aria-labelledby={label ? `${inputId}-label` : undefined}
          >
            {timeOptions.map((option, index) => (
              <li
                key={option.value}
                id={`${inputId}-option-${index}`}
                className={[
                  `${baseClass}__option`,
                  option.value === selectedValue ? `${baseClass}__option--selected` : '',
                  index === focusedIndex ? `${baseClass}__option--focused` : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                role="option"
                aria-selected={option.value === selectedValue}
                onClick={() => handleSelect(option.value)}
              >
                {option.label}
                {option.value === selectedValue && (
                  <ChosenMark />
                )}
              </li>
            ))}
          </ul>
        )}
      </Field>
    );
  },
);

TimePicker.displayName = 'TimePicker';
