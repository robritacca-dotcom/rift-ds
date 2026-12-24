'use client';

import React from 'react';
import { CheckboxIndicator } from '../Checkbox/CheckboxIndicator';
import { RadioIndicator } from '../RadioButton/RadioButton';
import { SwitchIndicator } from '../ToggleSwitch/ToggleSwitch';
import { logicalArrowKey, mirrorClass } from '../../behaviors/direction';
import './SelectionCard.css';

/* ============================================
   TYPES
   ============================================ */

export interface SelectionCardOption {
  /** Unique value for this option */
  value: string;
  /** Primary label */
  label: string;
  /** Optional description text below the label */
  description?: string;
  /** A mark at the card's start: a Material Symbol by name, or a node such as an `Icon`, an `Avatar`, a company's logo. Decorative: the label names it. */
  icon?: string | React.ReactNode;
  /** A picture of the choice across the top of the card, above its words: a drawing of a layout, a photograph, an `<img>`. Its corners are clipped to `--radius-200`, one step inside the card's. Decorative: the label names it. */
  media?: React.ReactNode;
  /**
   * Content at the end of the label's line, set apart from it: a price, a
   * plan's seat count, a figure. Read as part of the card's name.
   */
  meta?: React.ReactNode;
  /** A mark beside the label, such as a `Badge` saying "Current". Read as part of the card's name. */
  badge?: React.ReactNode;
  /** Whether this option is disabled */
  disabled?: boolean;
}

/** Props owned by SelectionCard itself — everything else falls through to the group. */
type SelectionCardOwnProps = {
  /** Selection mode — radio (single), checkbox (multi), or toggle (each card is an on/off switch) */
  mode?: 'radio' | 'checkbox' | 'toggle';
  /** Available options */
  options: SelectionCardOption[];
  /**
   * How the cards are laid out: `list` stacks them, one to a row, and `grid`
   * puts as many side by side as fit, each at least 240px wide, which suits
   * cards with a picture (`media`).
   */
  layout?: 'list' | 'grid';
  /**
   * Currently selected value(s), controlled: a string for radio, a string[]
   * otherwise. Leave undefined to let the group keep its own selection,
   * seeded from `defaultValue`.
   */
  value?: string | string[];
  /** Selected value(s) on first render when uncontrolled (`value` undefined). */
  defaultValue?: string | string[];
  /** Called with the next selection — a string in radio mode, an array otherwise */
  onValueChange?: (value: string | string[]) => void;
  /**
   * Form field name, also the group's aria-label when none is given. When set,
   * each selected option's `value` submits with an enclosing form through a
   * hidden input, repeated in checkbox and toggle modes as a set of native
   * checkboxes does; a disabled option submits nothing. In a form, name the group
   * with `aria-label` too, so a field key is never what a screen reader announces.
   */
  name?: string;
  /** Additional CSS classes */
  className?: string;
  /**
   * Legacy change handler, kept for backwards compatibility.
   *
   * @deprecated Use `onValueChange` instead.
   */
  onChange?: (value: string | string[]) => void;
};

export interface SelectionCardProps
  extends SelectionCardOwnProps,
    Omit<React.ComponentPropsWithoutRef<'div'>, keyof SelectionCardOwnProps> {}

/* ============================================
   COMPONENT
   ============================================ */

export const SelectionCard = React.forwardRef<HTMLDivElement, SelectionCardProps>(
  (
    {
      mode = 'radio',
      options,
      layout = 'list',
      value: valueProp,
      defaultValue,
      onValueChange,
      onChange,
      name,
      className = '',
      ...rest
    },
    ref,
  ) => {
    const baseClass = 'ds-selection-card';
    const [internalValue, setInternalValue] = React.useState(defaultValue);
    const isControlled = valueProp !== undefined;
    const value = isControlled ? valueProp : internalValue;

    const selectedValues: string[] = Array.isArray(value)
      ? value
      : value !== undefined
        ? [value]
        : [];

    const isSelected = (optionValue: string) => selectedValues.includes(optionValue);

    const handleSelect = (option: SelectionCardOption) => {
      if (option.disabled) return;

      const next =
        mode === 'radio'
          ? option.value
          : isSelected(option.value)
            ? selectedValues.filter((v) => v !== option.value)
            : [...selectedValues, option.value];

      if (!isControlled) setInternalValue(next);
      onValueChange?.(next);
      onChange?.(next);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>, option: SelectionCardOption) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        handleSelect(option);
        return;
      }
      if (mode !== 'radio') return;
      // The radio group pattern: the arrows move to the next or previous
      // card that can be chosen and choose it; Home and End reach the ends.
      const group = e.currentTarget.parentElement;
      if (!group) return;
      const cards = Array.from(
        group.querySelectorAll<HTMLElement>(':scope > [role="radio"]:not([aria-disabled="true"])'),
      );
      const enabledOptions = options.filter((item) => !item.disabled);
      const at = cards.indexOf(e.currentTarget);
      if (at === -1 || cards.length !== enabledOptions.length) return;
      const key = logicalArrowKey(e.key, group);
      const to =
        key === 'ArrowRight' || key === 'ArrowDown'
          ? (at + 1) % cards.length
          : key === 'ArrowLeft' || key === 'ArrowUp'
            ? (at - 1 + cards.length) % cards.length
            : key === 'Home'
              ? 0
              : key === 'End'
                ? cards.length - 1
                : -1;
      if (to === -1) return;
      e.preventDefault();
      cards[to].focus();
      handleSelect(enabledOptions[to]);
    };

    // In radio mode the group is one tab stop: the chosen card, or the
    // first that can be chosen when none is.
    const firstEnabled = options.find((item) => !item.disabled);
    const radioTabStop =
      options.find((item) => !item.disabled && isSelected(item.value))?.value ?? firstEnabled?.value;

    const groupRole = mode === 'radio' ? 'radiogroup' : 'group';
    const itemRole = mode === 'radio' ? 'radio' : mode === 'toggle' ? 'switch' : 'checkbox';

    const groupClasses = [`${baseClass}-group`, layout === 'grid' ? `${baseClass}-group--grid` : '', className].filter(Boolean).join(' ');

    return (
      <div
        {...rest}
        ref={ref}
        className={groupClasses}
        role={groupRole}
        aria-label={rest['aria-label'] ?? name}
      >
        {options.map((option) => {
          const selected = isSelected(option.value);
          const cardClasses = [
            baseClass,
            'ds-control-host',
            selected ? `${baseClass}--selected` : '',
            option.disabled ? `${baseClass}--disabled` : '',
            option.media ? `${baseClass}--media` : '',
          ]
            .filter(Boolean)
            .join(' ');

          return (
            <div
              key={option.value}
              className={cardClasses}
              role={itemRole}
              aria-checked={selected}
              aria-disabled={option.disabled}
              tabIndex={
                option.disabled || (mode === 'radio' && option.value !== radioTabStop) ? -1 : 0
              }
              onClick={() => handleSelect(option)}
              onKeyDown={(e) => handleKeyDown(e, option)}
            >
              {option.media && (
                <div className={`${baseClass}__media`} aria-hidden="true">
                  {option.media}
                </div>
              )}
              {option.icon && (
                <span className={`${baseClass}__icon`} aria-hidden="true">
                  {typeof option.icon === 'string' ? <span className={`material-symbols-rounded ${mirrorClass(option.icon)}`}>{option.icon}</span> : option.icon}
                </span>
              )}
              <div className={`${baseClass}__content`}>
                {option.meta || option.badge ? (
                  <span className={`${baseClass}__heading`}>
                    <span className={`${baseClass}__label`}>{option.label}</span>
                    {option.badge && <span className={`${baseClass}__badge`}>{option.badge}</span>}
                    {option.meta && <span className={`${baseClass}__meta`}>{option.meta}</span>}
                  </span>
                ) : (
                  <span className={`${baseClass}__label`}>{option.label}</span>
                )}
                {option.description && (
                  <span className={`${baseClass}__description`}>{option.description}</span>
                )}
              </div>

              {/* The real controls' own indicators, so a card's radio, box or
                  switch is the one the standalone control draws. */}
              <div className={`${baseClass}__indicator`}>
                {mode === 'radio' ? (
                  <RadioIndicator checked={selected} />
                ) : mode === 'toggle' ? (
                  <SwitchIndicator checked={selected} />
                ) : (
                  <CheckboxIndicator checked={selected} />
                )}
              </div>
              {/* The selection, not the indicator, is what a form submits. */}
              {name && selected && (
                <input type="hidden" name={name} value={option.value} disabled={option.disabled} />
              )}
            </div>
          );
        })}
      </div>
    );
  },
);

SelectionCard.displayName = 'SelectionCard';
