'use client';

import React, { useState, useRef, useEffect, useId } from 'react';
import { useAnchoredPosition } from '../../behaviors/useAnchoredPosition';
import { useLayer } from '../../behaviors/useLayer';
import { useTypeahead } from '../../behaviors/typeahead';
import { Field } from '../Field/Field';
import { ChosenMark } from './ChosenMark';
import { CheckboxIndicator } from '../Checkbox/CheckboxIndicator';
import './Dropdown.css';
import '../../fonts/material-symbols.css';
import { mirrorClass } from '../../behaviors/direction';

export interface DropdownOption {
  /** Display label */
  label: string;
  /** Option value */
  value: string;
  /**
   * CSS font-family stack to render this option's label in, so a typeface
   * can preview itself in a font picker. Applies to the option row and to
   * the closed trigger while the option is selected; omitted, the label
   * keeps the theme's own face.
   */
  font?: string;
  /**
   * Icon drawn before the label, in the option row and on the closed
   * trigger while the option is selected — Material Symbol name (string)
   * or custom element (ReactNode).
   */
  icon?: string | React.ReactNode;
  /**
   * The status this option stands for, when the choice itself is one
   * (Blocked, Ask first, Always allow). Its icon takes the status colour in
   * the list, and the closed trigger takes it while the option is selected.
   * The label still has to say the status: colour never carries it alone.
   */
  variant?: 'info' | 'positive' | 'warning' | 'error' | 'neutral';
  /** A second line under the label, in the option row only: an account number, a person's email. */
  description?: string;
  /**
   * Content at the end of the option row, before the chosen mark: a balance,
   * a count, a Badge. Shown in the row only, never on the closed trigger.
   */
  trailing?: React.ReactNode;
  /** Whether this option is disabled */
  disabled?: boolean;
  /** With `multiple`, an option that stands alone, such as "Every region": picking it lets the others go, picking another lets it go, and it comes back when the last one is let go */
  exclusive?: boolean;
}

export interface DropdownOptionGroup {
  /** Group heading */
  label: string;
  /** Options within the group */
  options: DropdownOption[];
}

/** Props owned by Dropdown itself — everything else falls through to the wrapper. */
type DropdownOwnProps = {
  /** Dropdown label text */
  label?: string;
  /** Placeholder when no value selected */
  placeholder?: string;
  /**
   * Currently selected value, controlled. Leave undefined to let the
   * dropdown keep its own selection, seeded from `defaultValue`.
   */
  value?: string;
  /** Selected value on first render when uncontrolled (`value` undefined). */
  defaultValue?: string;
  /** Lets several options be chosen: each row leads with a checkbox, the list stays open while they are ticked, and the closed field names them all. Use `values`, `defaultValues` and `onValuesChange` in place of the single trio */
  multiple?: boolean;
  /** With `multiple`, the chosen values, controlled */
  values?: string[];
  /** With `multiple`, the chosen values on first render when uncontrolled */
  defaultValues?: string[];
  /** With `multiple`, fires with every chosen value, in the options' order, as one is ticked or let go */
  onValuesChange?: (values: string[]) => void;
  /** Available options (flat list) */
  options: DropdownOption[];
  /** Optional grouped options — when provided, renders groups with labels and separators */
  groups?: DropdownOptionGroup[];
  /** Component size */
  size?: 'default' | 'compact';
  /** Whether the dropdown is disabled */
  disabled?: boolean;
  /** Whether the dropdown is required */
  required?: boolean;
  /** Error state: marks the control invalid and, in the older form without `errorText`, recolours the helper text as the error message. */
  error?: boolean;
  /** Helper text displayed below the control. With the older `error` flag and no `errorText`, it doubles as the error message. */
  helperText?: string;
  /** The error message, shown under the control while the helper text keeps its place. Setting it marks the control invalid, so `error` is not needed alongside it; Field's spec owns the wiring. */
  errorText?: React.ReactNode;
  /** Called with the newly selected value */
  onValueChange?: (value: string) => void;
  /** Whether the list is open, controlled. Leave undefined to let the dropdown open and close itself. */
  open?: boolean;
  /** Whether the list starts open when uncontrolled (`open` undefined). */
  defaultOpen?: boolean;
  /** Fires when the list opens or closes, with the new state. */
  onOpenChange?: (open: boolean) => void;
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
   * Form field name. When set, the selected option's `value` submits with an
   * enclosing form through a hidden input, one for each when `multiple` (nothing while no value is set,
   * nothing while disabled), as Combobox does. Also the fallback for the
   * element id (`id || name || label`).
   */
  name?: string;
};

export interface DropdownProps
  extends DropdownOwnProps,
    Omit<React.ComponentPropsWithoutRef<'div'>, keyof DropdownOwnProps> {}

/** An option's preview face is runtime data, not theme — it reaches the
    stylesheet through a custom property, never an inline declaration. */
const fontStyle = (font?: string) =>
  font ? ({ '--ds-dropdown-font': font } as React.CSSProperties) : undefined;

/**
 * Static dropdown for one choice, or several with `multiple`. Renders a `<div role="combobox">` paired with a
 * `role="listbox"` menu; supports flat and grouped options with full keyboard
 * navigation.
 *
 * Forwards a ref to the wrapping element and spreads unrecognised props onto
 * it, except `aria-label`, `aria-labelledby` and `aria-describedby`, which go
 * to the trigger, the element that carries the combobox role.
 */
export const Dropdown = React.forwardRef<HTMLDivElement, DropdownProps>(
  (
    {
      label,
      placeholder = 'Select an option',
      value: valueProp,
      defaultValue,
      multiple = false,
      values: valuesProp,
      defaultValues,
      onValuesChange,
      options,
      groups,
      size = 'default',
      disabled = false,
      required = false,
      error = false,
      helperText,
      errorText,
      onValueChange,
      open: openProp,
      defaultOpen = false,
      onOpenChange,
      onChange,
      className = '',
      ariaLabel,
      name,
      id,
      // The naming and description attributes belong on the combobox
      // trigger, not the role-less wrapper the other rest props land on.
      'aria-label': ariaLabelAttr,
      'aria-labelledby': ariaLabelledBy,
      'aria-describedby': ariaDescribedBy,
      ...rest
    },
    ref,
  ) => {
    const [ownOpen, setOwnOpen] = useState(defaultOpen);
    const isOpen = openProp ?? ownOpen;
    const setIsOpen = (next: boolean) => {
      if (next === isOpen) return;
      if (openProp === undefined) setOwnOpen(next);
      onOpenChange?.(next);
    };
    // A list opened with `defaultOpen` starts on the chosen option, as one
    // opened from the trigger does.
    const [focusedIndex, setFocusedIndex] = useState(() => {
      if (!defaultOpen) return -1;
      const flat = groups && groups.length > 0 ? groups.flatMap((g) => g.options) : options;
      return flat.findIndex((opt) => multiple ? (valuesProp ?? defaultValues ?? []).includes(opt.value) : opt.value === (valueProp ?? defaultValue));
    });
    const autoId = useId();
    const [internalValue, setInternalValue] = useState(defaultValue);
    const isControlled = valueProp !== undefined;
    const value = isControlled ? valueProp : internalValue;
    const [internalValues, setInternalValues] = useState<string[]>(defaultValues ?? []);
    const values = valuesProp ?? internalValues;
    const isChosen = (optionValue: string) => (multiple ? values.includes(optionValue) : optionValue === value);
    const dropdownRef = useRef<HTMLDivElement | null>(null);
    const listRef = useRef<HTMLUListElement>(null);
    const triggerRef = useRef<HTMLDivElement>(null);

    // The list is placed against the trigger by the shared anchored-position
    // behaviour: fixed, so a scroll container cannot clip it, flipped above
    // when there is no room below, capped to the room it has, and never
    // narrower than the trigger.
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

    /** Keep the internal ref (used for click-outside) while honouring a forwarded one. */
    const setRootRef = (node: HTMLDivElement | null) => {
      dropdownRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    };

    const baseClass = 'ds-dropdown';
    const isGrouped = groups && groups.length > 0;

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

    // Flatten all options for keyboard navigation (groups or flat)
    const flatOptions: DropdownOption[] = isGrouped ? groups.flatMap((g) => g.options) : options;

    const chosen = flatOptions.filter((opt) => isChosen(opt.value));
    /* The one option the closed field wears the mark and colour of; several are named in words alone. */
    const selectedOption = chosen.length === 1 || !multiple ? chosen[0] : undefined;
    const inputId = id || name || label?.toLowerCase().replace(/\s+/g, '-') || autoId;
    /* Opening the list puts the keyboard on the chosen option (the select
       pattern), so ArrowDown moves on from the current value. */
    const selectedIndex = flatOptions.findIndex((opt) => isChosen(opt.value));

    const handleToggle = () => {
      if (!disabled) {
        setIsOpen(!isOpen);
        setFocusedIndex(isOpen ? -1 : selectedIndex);
      }
    };

    const toggle = (option: DropdownOption) => {
      const alone = flatOptions.find((opt) => opt.exclusive);
      const kept = isChosen(option.value)
        ? values.filter((each) => each !== option.value)
        : option.exclusive
          ? [option.value]
          : [...values.filter((each) => each !== alone?.value), option.value];
      const next = kept.length || !alone ? flatOptions.map((opt) => opt.value).filter((each) => kept.includes(each)) : [alone.value];
      if (valuesProp === undefined) setInternalValues(next);
      onValuesChange?.(next);
    };

    const handleSelect = (optionValue: string) => {
      if (multiple) {
        toggle(flatOptions.find((opt) => opt.value === optionValue)!);
        setFocusedIndex(flatOptions.findIndex((opt) => opt.value === optionValue));
        return;
      }
      if (!isControlled) setInternalValue(optionValue);
      onValueChange?.(optionValue);
      onChange?.(optionValue);
      setIsOpen(false);
    };

    // Light dismiss through the shared layer stack: a press outside closes the
    // list, and never also closes a Dialog the dropdown sits in.
    useLayer({
      open: isOpen,
      onDismiss: () => setIsOpen(false),
      dismissOnOutsidePress: true,
      getElements: () => [dropdownRef.current],
    });

    const typeahead = useTypeahead();

    const handleKeyDown = (e: React.KeyboardEvent) => {
      if (disabled) return;

      // Type-to-find, as a native select has it: a letter moves to the next
      // option named with it. Open, it moves the highlight; closed, it
      // chooses the option, or with several to choose opens on it.
      const hit = typeahead(
        e,
        flatOptions.map((option) => (option.disabled ? null : option.label)),
        isOpen ? focusedIndex : selectedIndex,
      );
      if (hit !== null) {
        e.preventDefault();
        if (isOpen || multiple) {
          setFocusedIndex(hit);
          setIsOpen(true);
        }
        else if (flatOptions[hit].value !== value) handleSelect(flatOptions[hit].value);
        return;
      }

      switch (e.key) {
        case 'Enter':
        case ' ':
          e.preventDefault();
          if (isOpen && focusedIndex >= 0 && !flatOptions[focusedIndex]?.disabled) {
            handleSelect(flatOptions[focusedIndex].value);
          } else {
            if (!isOpen) setFocusedIndex(selectedIndex);
            setIsOpen(!isOpen);
          }
          break;
        case 'ArrowDown':
          e.preventDefault();
          if (!isOpen) {
            setFocusedIndex(selectedIndex);
            setIsOpen(true);
          } else {
            setFocusedIndex((prev) => {
              let next = prev + 1;
              while (next < flatOptions.length && flatOptions[next].disabled) next++;
              return next < flatOptions.length ? next : prev;
            });
          }
          break;
        case 'ArrowUp':
          e.preventDefault();
          if (isOpen) {
            setFocusedIndex((prev) => {
              let next = prev - 1;
              while (next >= 0 && flatOptions[next].disabled) next--;
              return next >= 0 ? next : prev;
            });
          }
          break;
        case 'Home':
          if (isOpen) {
            e.preventDefault();
            const first = flatOptions.findIndex((opt) => !opt.disabled);
            if (first >= 0) setFocusedIndex(first);
          }
          break;
        case 'End':
          if (isOpen) {
            e.preventDefault();
            let last = flatOptions.length - 1;
            while (last >= 0 && flatOptions[last].disabled) last--;
            if (last >= 0) setFocusedIndex(last);
          }
          break;
        case 'Escape':
          // Handled: the layer stack leaves a prevented Escape alone, so
          // closing the list does not also close a Dialog around it.
          if (isOpen) {
            e.preventDefault();
            setIsOpen(false);
          }
          break;
        case 'Tab':
          setIsOpen(false);
          break;
      }
    };

    useEffect(() => {
      // Look the option up by id — in the grouped variant the list's direct
      // children are group lis, so children[focusedIndex] is the wrong element.
      if (isOpen && focusedIndex >= 0 && listRef.current) {
        const focusedEl = document.getElementById(`${inputId}-option-${focusedIndex}`);
        focusedEl?.scrollIntoView({ block: 'nearest' });
      }
    }, [focusedIndex, isOpen, inputId]);

    /** What an option row holds: the leading mark, the label over its
        optional second line, the trailing value, and the chosen mark. */
    const renderOptionBody = (option: DropdownOption) => (
      <>
        <span className={`${baseClass}__option-content`}>
          {multiple && <CheckboxIndicator className={`${baseClass}__option-box`} checked={isChosen(option.value)} size="compact" />}
          {option.icon &&
            (typeof option.icon === 'string' ? (
              <span
                className={`${baseClass}__option-icon material-symbols-rounded ${mirrorClass(option.icon)}`}
                aria-hidden="true"
              >
                {option.icon}
              </span>
            ) : (
              <span className={`${baseClass}__option-icon`} aria-hidden="true">
                {option.icon}
              </span>
            ))}
          {option.description ? (
            <span className={`${baseClass}__option-text`}>
              <span>{option.label}</span>
              <span className={`${baseClass}__option-description`}>{option.description}</span>
            </span>
          ) : (
            option.label
          )}
        </span>
        {option.trailing != null && option.trailing !== false && (
          <span className={`${baseClass}__option-trailing`}>{option.trailing}</span>
        )}
        {!multiple && option.value === value && <ChosenMark />}
      </>
    );

    const activeOptionId =
      isOpen && focusedIndex >= 0 && flatOptions[focusedIndex]
        ? `${inputId}-option-${focusedIndex}`
        : undefined;

    return (
      <Field
        {...rest}
        className={classes}
        ref={setRootRef}
        label={label}
        helperText={helperText}
        errorText={errorText}
        error={error}
        required={required}
        disabled={disabled}
        size={size}
        id={inputId}
        // A div is not a labelable element, so a press on the label does not
        // reach the trigger by itself: move focus there, as a native field's
        // label would.
        onClick={(event) => {
          rest.onClick?.(event);
          if (disabled || event.defaultPrevented) return;
          if (event.target instanceof Element && event.target.closest(`#${CSS.escape(`${inputId}-label`)}`)) {
            triggerRef.current?.focus();
          }
        }}
      >
        <div
          ref={triggerRef}
          // The trigger carries the field's id, so the label's htmlFor and an
          // ErrorSummary link to the field both find a node to land on.
          id={inputId}
          className={[
            `${baseClass}__trigger`,
            // An inert field wears the disabled colours, as every field does.
            selectedOption?.variant && !disabled ? `${baseClass}__trigger--status ${baseClass}__status--${selectedOption.variant}` : '',
          ]
            .filter(Boolean)
            .join(' ')}
          role="combobox"
          aria-required={required || undefined}
          aria-expanded={isOpen}
          aria-haspopup="listbox"
          // The name comes from the label's id (Field renders `${id}-label`),
          // since htmlFor names only a labelable element.
          aria-labelledby={ariaLabelledBy ?? (label ? `${inputId}-label` : undefined)}
          aria-label={ariaLabelAttr ?? ariaLabel ?? (!label ? placeholder : undefined)}
          aria-controls={isOpen ? `${inputId}-listbox` : undefined}
          aria-activedescendant={activeOptionId}
          // The helper/error message is announced, joined to any description
          // the consumer passes rather than replacing it.
          aria-describedby={
            [ariaDescribedBy, hasErrorText ? `${inputId}-error` : undefined, helperText ? `${inputId}-helper` : undefined]
              .filter(Boolean)
              .join(' ') || undefined
          }
          aria-invalid={invalid || undefined}
          tabIndex={disabled ? -1 : 0}
          onClick={handleToggle}
          onKeyDown={handleKeyDown}
        >
          <span
            className={`${baseClass}__value ${!chosen.length ? `${baseClass}__value--placeholder` : ''}`}
            style={fontStyle(selectedOption?.font)}
          >
            {selectedOption?.icon &&
              (typeof selectedOption.icon === 'string' ? (
                <span
                  className={`${baseClass}__value-icon material-symbols-rounded ${mirrorClass(selectedOption.icon)}`}
                  aria-hidden="true"
                >
                  {selectedOption.icon}
                </span>
              ) : (
                <span className={`${baseClass}__value-icon`} aria-hidden="true">
                  {selectedOption.icon}
                </span>
              ))}
            {chosen.length ? chosen.map((option) => option.label).join(', ') : placeholder}
          </span>
          <span className={`${baseClass}__chevron material-symbols-rounded`} aria-hidden="true">
            expand_more
          </span>
        </div>
        {/* The selection, not the trigger text, is what a form submits. */}
        {name && multiple && values.map((each) => <input key={each} type="hidden" name={name} value={each} disabled={disabled} />)}
        {name && !multiple && value !== undefined && (
          <input type="hidden" name={name} value={value} disabled={disabled} />
        )}
        {isOpen && (
          <ul
            className={[`${baseClass}__menu`, isGrouped ? `${baseClass}__menu--grouped` : '']
              .filter(Boolean)
              .join(' ')}
            role="listbox"
            id={`${inputId}-listbox`}
            ref={listRef}
            // A press on an option leaves focus on the trigger, which owns the keys.
            onMouseDown={(event) => event.preventDefault()}
            aria-multiselectable={multiple || undefined}
            aria-labelledby={label ? `${inputId}-label` : undefined}
          >
            {isGrouped
              ? (() => {
                  let flatIndex = 0;
                  return groups.map((group, groupIdx) => (
                    <li key={`group-${groupIdx}`} className={`${baseClass}__group`} role="none">
                      <span className={`${baseClass}__group-label`} role="presentation">
                        {group.label}
                      </span>
                      <ul
                        className={`${baseClass}__group-list`}
                        role="group"
                        aria-label={group.label}
                      >
                        {group.options.map((option) => {
                          const myIndex = flatIndex++;
                          return (
                            <li
                              key={option.value}
                              id={`${inputId}-option-${myIndex}`}
                              className={[
                                `${baseClass}__option`,
                                isChosen(option.value) ? `${baseClass}__option--selected` : '',
                                option.variant ? `${baseClass}__option--status ${baseClass}__status--${option.variant}` : '',
                                option.disabled ? `${baseClass}__option--disabled` : '',
                                myIndex === focusedIndex ? `${baseClass}__option--focused` : '',
                              ]
                                .filter(Boolean)
                                .join(' ')}
                              style={fontStyle(option.font)}
                              role="option"
                              aria-selected={isChosen(option.value)}
                              aria-disabled={option.disabled}
                              onClick={() => !option.disabled && handleSelect(option.value)}
                            >
                              {renderOptionBody(option)}
                            </li>
                          );
                        })}
                      </ul>
                      {groupIdx < groups.length - 1 && (
                        <li className={`${baseClass}__separator`} role="separator" />
                      )}
                    </li>
                  ));
                })()
              : options.map((option, index) => (
                  <li
                    key={option.value}
                    id={`${inputId}-option-${index}`}
                    className={[
                      `${baseClass}__option`,
                      isChosen(option.value) ? `${baseClass}__option--selected` : '',
                                option.variant ? `${baseClass}__option--status ${baseClass}__status--${option.variant}` : '',
                      option.disabled ? `${baseClass}__option--disabled` : '',
                      index === focusedIndex ? `${baseClass}__option--focused` : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    style={fontStyle(option.font)}
                    role="option"
                    aria-selected={isChosen(option.value)}
                    aria-disabled={option.disabled}
                    onClick={() => !option.disabled && handleSelect(option.value)}
                  >
                    {renderOptionBody(option)}
                  </li>
                ))}
          </ul>
        )}
      </Field>
    );
  },
);

Dropdown.displayName = 'Dropdown';

/* The selected row's check, in a module of its own so a menu that only draws it does not carry this field. */
export { ChosenMark } from './ChosenMark';
export type { ChosenMarkProps } from './ChosenMark';
