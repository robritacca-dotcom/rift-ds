'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ChosenMark } from '../Dropdown/ChosenMark';
import { useLayer } from '../../behaviors/useLayer';
import { useTypeahead } from '../../behaviors/typeahead';
import { useAnchoredPosition } from '../../behaviors/useAnchoredPosition';
import { Field } from '../Field/Field';
import './RichDropdown.css';
import '../../fonts/material-symbols.css';

export interface RichDropdownOption {
  /** Display name of the option, rendered in its own heading face. */
  label: string;
  /** Stable identifier reported through `onValueChange`. */
  value: string;
  /**
   * CSS font-family stack this option's headings use — the option name
   * renders in it. Falls back to the theme's heading face when omitted.
   */
  headingFont?: string;
  /**
   * CSS font-family stack this option's body text uses — the detail line
   * renders in it. Falls back to the theme's body face when omitted.
   */
  bodyFont?: string;
  /** Key colour shown as the option's swatch dot — any valid CSS colour. */
  color?: string;
  /**
   * Corner radius for the swatch, so the dot can carry the option's corner
   * language too — a sharp-cornered look gets a square swatch. Any CSS
   * radius value (`'0px'`, `'4px'`); the default is a full circle.
   */
  swatchRadius?: string;
  /** One-line supporting text, typically the font pairing's names. */
  description?: string;
  /** Whether this option can be chosen. */
  disabled?: boolean;
}

/** Props owned by RichDropdown itself — everything else falls through to the wrapper. */
type RichDropdownOwnProps = {
  /** Field label text */
  label?: string;
  /** Placeholder when no value selected */
  placeholder?: string;
  /** Selected option value for controlled use. Pair with `onValueChange`. */
  value?: string;
  /** Initially selected option value for uncontrolled use. */
  defaultValue?: string;
  /** The options on offer, in display order. */
  options: RichDropdownOption[];
  /** Whether the picker is disabled */
  disabled?: boolean;
  /** Whether the picker is required */
  required?: boolean;
  /** Error state */
  error?: boolean;
  /** Helper or error message */
  helperText?: string;
  /** Fires with the newly selected option's value. */
  onValueChange?: (value: string) => void;
  /** Additional CSS classes */
  className?: string;
  /**
   * Form field name. When set, the selected option's `value` submits with an
   * enclosing form through a hidden input (nothing while no value is set,
   * nothing while disabled), as Combobox does. Also the fallback for the
   * element id (`id || name || label`).
   */
  name?: string;
};

export interface RichDropdownProps
  extends RichDropdownOwnProps,
    Omit<React.ComponentPropsWithoutRef<'div'>, keyof RichDropdownOwnProps> {}

const baseClass = 'ds-rich-dropdown';

/** The per-option fonts and colour are runtime data, not theme — they reach
    the stylesheet through custom properties, never inline declarations. */
const cellStyle = (option: RichDropdownOption): React.CSSProperties => {
  const style: Record<string, string> = {};
  if (option.headingFont) style['--ds-rich-dropdown-heading-font'] = option.headingFont;
  if (option.bodyFont) style['--ds-rich-dropdown-body-font'] = option.bodyFont;
  if (option.color) style['--ds-rich-dropdown-color'] = option.color;
  if (option.swatchRadius) style['--ds-rich-dropdown-swatch-radius'] = option.swatchRadius;
  return style as React.CSSProperties;
};

/** One rich cell — the same anatomy fills the options and the closed trigger. */
const OptionCell = ({ option }: { option: RichDropdownOption }) => (
  <span className={`${baseClass}__cell`} style={cellStyle(option)}>
    {option.color && <span className={`${baseClass}__swatch`} aria-hidden="true" />}
    <span className={`${baseClass}__text`}>
      <span className={`${baseClass}__name`}>{option.label}</span>
      {option.description && (
        <span className={`${baseClass}__detail`}>{option.description}</span>
      )}
    </span>
  </span>
);

/**
 * Dropdown's rich sibling: a select where every option is a self-portrait —
 * the name set in the option's own heading face, a detail line in its body
 * face, and a dot of its key colour. The closed trigger shows the selected
 * option the same way. Built for theme and style presets, brand kits —
 * anywhere the look being chosen can preview itself. When the label alone
 * is enough (even in its own face), use Dropdown and its per-option `font`.
 *
 * Same combobox + listbox pattern as Dropdown, with full keyboard
 * navigation. Forwards a ref to the wrapping element and spreads
 * unrecognised props onto it, except `aria-label`, `aria-labelledby` and
 * `aria-describedby`, which go to the trigger, the element that carries the
 * combobox role.
 */
export const RichDropdown = React.forwardRef<HTMLDivElement, RichDropdownProps>(
  (
    {
      label,
      placeholder = 'Select an option',
      value,
      defaultValue,
      options,
      disabled = false,
      required = false,
      error = false,
      helperText,
      onValueChange,
      className = '',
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
    const [isOpen, setIsOpen] = useState(false);
    const [focusedIndex, setFocusedIndex] = useState(-1);
    const rootRef = useRef<HTMLDivElement | null>(null);
    const listRef = useRef<HTMLUListElement>(null);
    const triggerRef = useRef<HTMLDivElement>(null);

    // Placed against the trigger by the shared anchored-position behaviour,
    // as Dropdown's list is.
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
    const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue);
    const currentValue = isControlled ? value : uncontrolledValue;

    /** Keep the internal ref (used for click-outside) while honouring a forwarded one. */
    const setRootRef = (node: HTMLDivElement | null) => {
      rootRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    };

    const classes = [
      baseClass,
      isOpen ? `${baseClass}--open` : '',
      error ? `${baseClass}--error` : '',
      disabled ? `${baseClass}--disabled` : '',
      className,
    ]
      .filter(Boolean)
      .join(' ');

    const selectedOption = options.find((opt) => opt.value === currentValue);
    const inputId = id || name || label?.toLowerCase().replace(/\s+/g, '-');

    const handleToggle = () => {
      if (!disabled) {
        setIsOpen((prev) => !prev);
        setFocusedIndex(-1);
      }
    };

    const handleSelect = (optionValue: string) => {
      if (!isControlled) setUncontrolledValue(optionValue);
      onValueChange?.(optionValue);
      setIsOpen(false);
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

    const handleKeyDown = (e: React.KeyboardEvent) => {
      if (disabled) return;

      // Type-to-find: with the list open, a letter moves to the next option named with it.
      const hit = typeahead(e, options.map((option) => (option.disabled ? null : option.label)), focusedIndex);
      if (hit !== null && isOpen) {
        e.preventDefault();
        setFocusedIndex(hit);
        return;
      }

      switch (e.key) {
        case 'Enter':
        case ' ':
          e.preventDefault();
          if (isOpen && focusedIndex >= 0 && !options[focusedIndex]?.disabled) {
            handleSelect(options[focusedIndex].value);
          } else {
            setIsOpen((prev) => !prev);
          }
          break;
        case 'ArrowDown':
          e.preventDefault();
          if (!isOpen) {
            setIsOpen(true);
          } else {
            setFocusedIndex((prev) => {
              let next = prev + 1;
              while (next < options.length && options[next].disabled) next++;
              return next < options.length ? next : prev;
            });
          }
          break;
        case 'ArrowUp':
          e.preventDefault();
          if (isOpen) {
            setFocusedIndex((prev) => {
              let next = prev - 1;
              while (next >= 0 && options[next].disabled) next--;
              return next >= 0 ? next : prev;
            });
          }
          break;
        case 'Home':
          if (isOpen) {
            e.preventDefault();
            const first = options.findIndex((opt) => !opt.disabled);
            if (first >= 0) setFocusedIndex(first);
          }
          break;
        case 'End':
          if (isOpen) {
            e.preventDefault();
            let last = options.length - 1;
            while (last >= 0 && options[last].disabled) last--;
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
      if (isOpen && focusedIndex >= 0 && listRef.current) {
        const focusedEl = document.getElementById(`${inputId}-option-${focusedIndex}`);
        focusedEl?.scrollIntoView({ block: 'nearest' });
      }
    }, [focusedIndex, isOpen, inputId]);

    const activeOptionId =
      isOpen && focusedIndex >= 0 && options[focusedIndex]
        ? `${inputId}-option-${focusedIndex}`
        : undefined;

    return (
      <Field
        {...rest}
        className={classes}
        ref={setRootRef}
        label={label}
        helperText={helperText}
        error={error}
        required={required}
        disabled={disabled}
        id={inputId}
      >
        <div
          ref={triggerRef}
          className={`${baseClass}__trigger`}
          role="combobox"
          aria-required={required || undefined}
          aria-expanded={isOpen}
          aria-haspopup="listbox"
          // A div is not a labelable element, so Field's htmlFor cannot reach
          // it — point at the label's id instead (Field renders `${id}-label`).
          aria-labelledby={ariaLabelledBy ?? (label ? `${inputId}-label` : undefined)}
          aria-label={ariaLabelAttr ?? (!label ? placeholder : undefined)}
          aria-controls={isOpen ? `${inputId}-listbox` : undefined}
          aria-activedescendant={activeOptionId}
          aria-describedby={
            [ariaDescribedBy, helperText ? `${inputId}-helper` : undefined]
              .filter(Boolean)
              .join(' ') || undefined
          }
          aria-invalid={error || undefined}
          tabIndex={disabled ? -1 : 0}
          onClick={handleToggle}
          onKeyDown={handleKeyDown}
        >
          {selectedOption ? (
            <OptionCell option={selectedOption} />
          ) : (
            <span className={`${baseClass}__placeholder`}>{placeholder}</span>
          )}
          <span className={`${baseClass}__chevron material-symbols-rounded`} aria-hidden="true">
            expand_more
          </span>
        </div>
        {/* The selection, not the trigger text, is what a form submits. */}
        {name && currentValue !== undefined && (
          <input type="hidden" name={name} value={currentValue} disabled={disabled} />
        )}
        {isOpen && (
          <ul
            className={`${baseClass}__menu`}
            role="listbox"
            id={`${inputId}-listbox`}
            ref={listRef}
            aria-labelledby={label ? `${inputId}-label` : undefined}
          >
            {options.map((option, index) => (
              <li
                key={option.value}
                id={`${inputId}-option-${index}`}
                className={[
                  `${baseClass}__option`,
                  option.value === currentValue ? `${baseClass}__option--selected` : '',
                  option.disabled ? `${baseClass}__option--disabled` : '',
                  index === focusedIndex ? `${baseClass}__option--focused` : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                role="option"
                aria-selected={option.value === currentValue}
                aria-disabled={option.disabled}
                onClick={() => !option.disabled && handleSelect(option.value)}
              >
                <OptionCell option={option} />
                {option.value === currentValue && (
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

RichDropdown.displayName = 'RichDropdown';
