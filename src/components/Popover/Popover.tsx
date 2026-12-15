'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useLayer } from '../../behaviors/useLayer';
import { useAnchoredPosition } from '../../behaviors/useAnchoredPosition';
import { MOTION_HOVER_HIDE_DELAY_MS } from '../../tokens/motion';
import './Popover.css';

type PopoverOwnProps = {
  /** Trigger element */
  children: React.ReactNode;
  /**
   * Popover content. Replaces the native `content` attribute, which only
   * means something on a `<meta>` element.
   */
  content: React.ReactNode;
  /** Component size */
  size?: 'default' | 'compact';
  /**
   * The panel's surface. `panel` (the default) is the content panel: a
   * 16px inset and the container border. `menu` is DropdownMenu's own
   * surface (its 4px inset, input border and corner), for a popover that
   * sits among menus and should read as one of them, such as a table
   * toolbar's sort or column panel.
   */
  surface?: 'panel' | 'menu';
  /**
   * How wide the panel runs. `content` (the default) is as wide as what it
   * holds, up to the screen; `reading` holds it at a reading measure
   * (380px, or the screen less its margins), for a panel of prose and
   * controls, such as a connect or share panel, that would otherwise
   * stretch its paragraphs across the page.
   * @default 'content'
   */
  width?: 'content' | 'reading';
  /** Preferred position. `left` and `right` are screen sides; `start` and `end` follow the reading direction, so `end` opens to the right in English and to the left in Arabic. */
  position?: 'top' | 'bottom' | 'left' | 'right' | 'start' | 'end';
  /** Which edge of the trigger the panel lines up with, on the top and bottom sides. `start` and `end` follow the reading direction. Defaults to `start`. */
  align?: 'start' | 'end';
  /** Trigger mode */
  trigger?: 'click' | 'hover';
  /** Whether the popover is open (controlled mode) */
  open?: boolean;
  /** Whether the popover starts open when uncontrolled */
  defaultOpen?: boolean;
  /** Callback when open state changes */
  onOpenChange?: (open: boolean) => void;
  /**
   * Legacy accessible-name prop for the trigger and the panel. A native `aria-label` wins when both are passed, and names those two rather than the wrapper; a trigger whose own label, `aria-label` or text is not part of it keeps its own name, and the label names the panel alone. With neither, the panel is named "Popover".
   *
   * @deprecated Pass the native `aria-label` attribute instead.
   */
  ariaLabel?: string;
  /** Additional CSS classes for the popover's root wrapper, which holds the trigger and the panel */
  className?: string;
};

export interface PopoverProps
  extends PopoverOwnProps,
    Omit<React.ComponentPropsWithoutRef<'div'>, keyof PopoverOwnProps> {}

/**
 * Whether an element may legally carry aria-expanded / aria-haspopup.
 * Intrinsic tags are checked against the interactive set; a custom component
 * is assumed to render a real control (every component in this library
 * spreads unrecognised props onto its primary node).
 */
const INTERACTIVE_TAGS = new Set(['button', 'a', 'input', 'select', 'textarea', 'summary']);
const canCarryPopoverSemantics = (el: React.ReactElement): boolean =>
  typeof el.type === 'string' ? INTERACTIVE_TAGS.has(el.type) : true;

/**
 * Whether the trigger keeps its own name rather than taking the popover's.
 * It does when it has one (its label, its aria-label or the text inside it)
 * that the popover's label does not contain: written over a button reading a
 * date range, a label such as "Date range" would replace that text as the
 * control's accessible name (WCAG 2.5.3, label in name). A label that holds
 * the trigger's own words ("Sort, 1 on" over "Sort") still names it, so a
 * count or a state it adds is announced.
 */
const keepsOwnName = (el: React.ReactElement, popoverLabel: string): boolean => {
  const props = el.props as Record<string, unknown>;
  const own = [props.label, props['aria-label'], props.children].find(
    (value): value is string | number => (typeof value === 'string' && value.trim() !== '') || typeof value === 'number',
  );
  if (own === undefined) return false;
  return !popoverLabel.toLowerCase().includes(String(own).trim().toLowerCase());
};

/**
 * Popover component for contextual overlays.
 * Wraps a trigger element and displays content in a
 * positioned panel. Supports click and hover triggers.
 * Dismissal goes through the shared layer stack (src/behaviors/useLayer):
 * Escape closes it before anything beneath it, and in click mode a press
 * outside closes it without closing a Dialog it sits in.
 */
export const Popover = React.forwardRef<HTMLDivElement, PopoverProps>(
  (
    {
      children,
      content,
      size = 'default',
      surface = 'panel',
      width = 'content',
      position = 'bottom',
      align = 'start',
      trigger = 'click',
      open: controlledOpen,
      defaultOpen = false,
      onOpenChange,
      ariaLabel: legacyAriaLabel,
      'aria-label': nativeAriaLabel,
      className = '',
      onMouseEnter,
      onMouseLeave,
      ...rest
    },
    ref,
  ) => {
    const ariaLabel = nativeAriaLabel ?? legacyAriaLabel;
    const [internalOpen, setInternalOpen] = useState(defaultOpen);
    const containerRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLDivElement>(null);
    const panelRef = useRef<HTMLDivElement>(null);
    const hoverTimeoutRef = useRef<ReturnType<typeof setTimeout>>(undefined);

    const setContainerRef = (node: HTMLDivElement | null) => {
      containerRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    };

    const isControlled = controlledOpen !== undefined;
    const isOpen = isControlled ? controlledOpen : internalOpen;

    const setOpen = useCallback(
      (next: boolean) => {
        if (!isControlled) {
          setInternalOpen(next);
        }
        onOpenChange?.(next);
      },
      [isControlled, onOpenChange],
    );

    useEffect(() => {
      return () => clearTimeout(hoverTimeoutRef.current);
    }, []);

    useLayer({
      open: isOpen,
      onDismiss: () => setOpen(false),
      dismissOnOutsidePress: trigger === 'click',
      getElements: () => [containerRef.current],
      /* Focus inside the panel would fall to the page when it closes: the stack hands it back to the control that opened it. */
      returnFocus: () =>
        triggerRef.current?.contains(document.activeElement)
          ? null
          : triggerRef.current?.querySelector<HTMLElement>(
              'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
            ),
    });

    const handleClick = () => {
      if (trigger === 'click') {
        setOpen(!isOpen);
      }
    };

    const handleMouseEnter = (event: React.MouseEvent<HTMLDivElement>) => {
      onMouseEnter?.(event);
      if (trigger === 'hover') {
        clearTimeout(hoverTimeoutRef.current);
        setOpen(true);
      }
    };

    const handleMouseLeave = (event: React.MouseEvent<HTMLDivElement>) => {
      onMouseLeave?.(event);
      if (trigger === 'hover') {
        hoverTimeoutRef.current = setTimeout(() => setOpen(false), MOTION_HOVER_HIDE_DELAY_MS);
      }
    };

    // The panel is placed against the trigger by the shared anchored-position
    // behaviour: fixed, so a scroll container cannot clip it, on the preferred
    // side, flipped when that side has no room, and shifted to stay on screen.
    useAnchoredPosition({
      open: isOpen,
      anchorRef: triggerRef,
      panelRef,
      side: position,
      align,
      /* A hook, so a host can give its panels more room (AppToolbar's take --gap-200). */
      gapProperty: '--ds-popover-gap',
    });

    const baseClass = 'ds-popover';
    const sizeClass = `${baseClass}--${size}`;
    const positionClass = `${baseClass}__panel--${position}`;
    const openClass = isOpen ? `${baseClass}__panel--open` : '';

    const containerClasses = [baseClass, className].filter(Boolean).join(' ');
    const surfaceClass = surface === 'menu' ? `${baseClass}__panel--menu` : '';
    const widthClass = width === 'reading' ? `${baseClass}__panel--reading` : '';
    const panelClasses = [`${baseClass}__panel`, sizeClass, surfaceClass, widthClass, positionClass, openClass]
      .filter(Boolean)
      .join(' ');

    return (
      <div
        {...rest}
        className={containerClasses}
        ref={setContainerRef}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        {/*
          The trigger content is consumer-supplied and is normally already a
          control. Putting role="button" on the wrapper nested one interactive
          element inside another — instead, clone the popover semantics onto the
          real control, and only synthesise a button when there is nothing to
          clone onto.
        */}
        <div ref={triggerRef} className={`${baseClass}__trigger`} onClick={handleClick}>
          {React.isValidElement(children) && canCarryPopoverSemantics(children) ? (
            React.cloneElement(children as React.ReactElement<Record<string, unknown>>, {
              'aria-expanded': isOpen,
              'aria-haspopup': 'dialog',
              ...(ariaLabel && !keepsOwnName(children, ariaLabel) ? { 'aria-label': ariaLabel } : {}),
            })
          ) : trigger === 'click' ? (
            <button
              type="button"
              aria-expanded={isOpen}
              aria-haspopup="dialog"
              aria-label={ariaLabel}
            >
              {children}
            </button>
          ) : (
            children
          )}
        </div>

        <div
          ref={panelRef}
          className={panelClasses}
          role="dialog"
          // role="dialog" requires an accessible name.
          aria-label={ariaLabel || 'Popover'}
          aria-hidden={!isOpen}
        >
          {content}
        </div>
      </div>
    );
  },
);

Popover.displayName = 'Popover';
