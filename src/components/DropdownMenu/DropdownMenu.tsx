'use client';

import React, { useState, useRef, useEffect, useCallback, useId } from 'react';
import { ChosenMark } from '../Dropdown/ChosenMark';
import { CheckboxIndicator } from '../Checkbox/CheckboxIndicator';
import { useLayer } from '../../behaviors/useLayer';
import { useTypeahead } from '../../behaviors/typeahead';
import { useAnchoredPosition } from '../../behaviors/useAnchoredPosition';
import { MOTION_HOVER_HIDE_DELAY_MS } from '../../tokens/motion';
import './DropdownMenu.css';
import '../../fonts/material-symbols.css';
import { MenuIconRight, MenuKeyLabelsContext, MenuShortcutHint } from './ShortcutHint';
import { shortcutAriaAnyPlatform, type Shortcut, type ShortcutKeyLabels } from '../../behaviors/shortcut-keys';
import { logicalArrowKey, mirrorClass } from '../../behaviors/direction';
import { insideSubMenu, menuKey, menuLevel, onMenuRow } from '../../behaviors/menuKeys';

/* ============================================
   TYPES
   ============================================ */

export interface DropdownMenuItem {
  type?: 'item';
  /** Display label */
  label: string;
  /** A line under the label, such as what the choice does or means. It wraps the row to two lines in the caption style; the icon stays centred on the pair. */
  description?: string;
  /** Keyboard shortcut hint as literal text (e.g. "⇧ ⌘ P"). `keys` writes it for the reader's platform instead. */
  shortcut?: string;
  /** Keyboard shortcut hint in the shortcut grammar (`mod+shift+p`), written for the reader's platform (⇧⌘P on a Mac, Ctrl+Shift+P elsewhere) and announced through `aria-keyshortcuts`. Display only: bind the action itself with `useShortcut`. Wins over `shortcut`. */
  keys?: Shortcut;
  /** Item icon — Material Symbol name (string) or custom element (ReactNode) */
  icon?: string | React.ReactNode;
  /** A trailing icon after the label, such as `open_in_new` on an item that opens another site. Decorative: say what the item does in its label. A Material Symbol name (string) or a custom element (ReactNode). Ignored on an item that opens a sub-menu. */
  iconRight?: string | React.ReactNode;
  /** Disabled state */
  disabled?: boolean;
  /** Marks a dangerous or irreversible item (delete, remove…): it takes the destructive colour, with the error tint on hover and focus */
  destructive?: boolean;
  /** Marks the item as the current choice of a set: it holds the passive wash and a trailing check, and is announced as a checked radio item. Leave undefined on plain action items; pass `false` on the unchosen members of a set so they are announced as radio items too. Ignored on an item that opens a sub-menu. */
  selected?: boolean;
  /** Marks the item as one of a set picked independently: it leads with the checkbox's box, ticked when true, and is announced as a checkbox item. Leave undefined on plain action items. The host toggles it in `onClick`. Ignored on an item that opens a sub-menu. */
  checked?: boolean;
  /** Whether choosing the item closes the menu. Defaults to false for a checkbox item, so several can be toggled in one visit, and true for every other item. */
  closeOnSelect?: boolean;
  /** Click handler */
  onClick?: () => void;
  /** Nested sub-menu items */
  children?: DropdownMenuEntry[];
}

export interface DropdownMenuSeparator {
  type: 'separator';
}

export interface DropdownMenuGroup {
  type: 'group';
  /** Section heading */
  label: string;
  /** Items within the group */
  items: DropdownMenuEntry[];
}

export type DropdownMenuEntry =
  | DropdownMenuItem
  | DropdownMenuSeparator
  | DropdownMenuGroup;

type DropdownMenuOwnProps = {
  /** Trigger element that opens the menu: a single element, which the panel lines up with */
  trigger: React.ReactNode;
  /** Menu entries (items, groups, separators) */
  items: DropdownMenuEntry[];
  /** Which edge of the trigger the panel lines up with along the side it opens on: its start or end edge below it, its top or bottom edge beside it */
  align?: 'start' | 'end';
  /** Which side of the trigger the panel opens on. `bottom` drops it below; `end` opens it beside the trigger, to the right in English and the left in Arabic, as a collapsed rail's menus do. It flips when that side has no room. @default 'bottom' */
  position?: 'bottom' | 'end';
  /** Component size */
  size?: 'default' | 'compact';
  /** Whether the menu is open (controlled mode) */
  open?: boolean;
  /** Whether the menu starts open when uncontrolled */
  defaultOpen?: boolean;
  /** Callback when the menu opens or closes */
  onOpenChange?: (open: boolean) => void;
  /** Replaces any legend an item's `keys` is written with, such as `{ ctrl: 'Strg' }` for a German keyboard. */
  keyLabels?: ShortcutKeyLabels;
  /** Additional CSS classes on the root wrapper, which holds the trigger and the panel */
  className?: string;
};

export interface DropdownMenuProps
  extends DropdownMenuOwnProps,
    Omit<React.ComponentPropsWithoutRef<'div'>, keyof DropdownMenuOwnProps | 'children'> {}

/* ============================================
   HELPERS
   ============================================ */

/** The role and checked state an item is announced with. */
function itemSemantics(item: DropdownMenuItem) {
  if (item.checked !== undefined) {
    return { role: 'menuitemcheckbox', 'aria-checked': item.checked } as const;
  }
  if (item.selected !== undefined) {
    return { role: 'menuitemradio', 'aria-checked': item.selected } as const;
  }
  return { role: 'menuitem' } as const;
}

/** Whether choosing an item closes the menu. */
const closesOnSelect = (item: DropdownMenuItem) => item.closeOnSelect ?? item.checked === undefined;

/** The row's text: the label alone, or the label over its description line. */
const MenuItemText = ({ baseClass, label, description }: { baseClass: string; label: string; description?: string }) =>
  description ? (
    <span className={`${baseClass}__item-text`}>
      <span className={`${baseClass}__item-title`}>{label}</span>
      <span className={`${baseClass}__item-description`}>{description}</span>
    </span>
  ) : (
    <>{label}</>
  );

/** The menu itself, above every row. */
const ROOT: readonly number[] = [];

/** A row's id, which `aria-activedescendant` points at. */
const rowId = (menuId: string, row: readonly number[]) => `${menuId}-item-${row.join('-')}`;

/* ============================================
   SUB-MENU ITEM
   ============================================ */

interface SubMenuItemProps {
  item: DropdownMenuItem;
  baseClass: string;
  menuId: string;
  /** This row's place in the menu, one index a level (menuKeys.ts). */
  row: readonly number[];
  /** Where the keyboard is. */
  path: readonly number[];
  size: 'default' | 'compact';
  onActivate: () => void;
}

const SubMenuItem = ({ item, baseClass, menuId, row, path, size, onActivate }: SubMenuItemProps) => {
  /* Open under the pointer, or while the keyboard is inside it. */
  const [hovered, setHovered] = useState(false);
  const subOpen = !item.disabled && (hovered || insideSubMenu(path, row));
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rowRef = useRef<HTMLLIElement>(null);
  const subPanelRef = useRef<HTMLUListElement>(null);

  // The sub-menu is placed beside its row by the shared anchored-position
  // behaviour, flipping to the left when there is no room on the right.
  useAnchoredPosition({
    open: subOpen,
    anchorRef: rowRef,
    panelRef: subPanelRef,
    side: 'right',
    align: 'start',
    gapProperty: '--gap-050',
    fitHeight: true,
  });

  const handleMouseEnter = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setHovered(true);
  };

  const handleMouseLeave = () => {
    timeoutRef.current = setTimeout(() => setHovered(false), MOTION_HOVER_HIDE_DELAY_MS);
  };

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  const classes = [
    `${baseClass}__item`,
    onMenuRow(path, row) ? `${baseClass}__item--focused` : '',
    item.disabled ? `${baseClass}__item--disabled` : '',
    item.destructive ? `${baseClass}__item--destructive` : '',
    `${baseClass}__item--has-submenu`,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <li
      ref={rowRef}
      id={rowId(menuId, row)}
      className={classes}
      role="menuitem"
      aria-haspopup="menu"
      aria-expanded={subOpen}
      aria-disabled={item.disabled || undefined}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onClick={(e) => {
        e.stopPropagation();
        /* Opens, never toggles: a tap is a hover and then a click, so a toggle would close what the hover opened. */
        setHovered(true);
      }}
    >
      <span className={`${baseClass}__item-label`}>
        {item.icon &&
          (typeof item.icon === 'string' ? (
            <span className={`${baseClass}__item-icon material-symbols-rounded ${mirrorClass(item.icon)}`} aria-hidden="true">
              {item.icon}
            </span>
          ) : (
            <span className={`${baseClass}__item-icon`} aria-hidden="true">
              {item.icon}
            </span>
          ))}
        <MenuItemText baseClass={baseClass} label={item.label} description={item.description} />
      </span>
      <span className={`${baseClass}__submenu-icon material-symbols-rounded ds-mirror-rtl`} aria-hidden="true">
        chevron_right
      </span>
      {subOpen && item.children && (
        <ul
          ref={subPanelRef}
          className={[`${baseClass}__panel`, `${baseClass}__submenu`, size === 'compact' ? `${baseClass}__panel--compact` : ''].filter(Boolean).join(' ')}
          role="menu"
          aria-label={item.label}
        >
          <MenuEntries entries={item.children} baseClass={baseClass} menuId={menuId} row={row} path={path} size={size} onActivate={onActivate} />
        </ul>
      )}
    </li>
  );
};

/* ============================================
   MENU ENTRIES (one renderer for the menu and its sub-menus)
   ============================================ */

interface MenuEntriesProps {
  entries: DropdownMenuEntry[];
  baseClass: string;
  menuId: string;
  /** The row whose sub-menu this is; empty for the menu itself. */
  row: readonly number[];
  /** Where the keyboard is. */
  path: readonly number[];
  size: 'default' | 'compact';
  onActivate: () => void;
}

const MenuEntries = ({ entries, baseClass, menuId, row, path, size, onActivate }: MenuEntriesProps) => {
  /* Rows are counted across groups, as the keys count them. */
  const counter = { count: 0 };

  const renderEntry = (entry: DropdownMenuEntry, index: number): React.ReactNode => {
    if (entry.type === 'separator') {
      return <li key={`sep-${index}`} className={`${baseClass}__separator`} role="separator" />;
    }

    if (entry.type === 'group') {
      return (
        <li key={`group-${index}`} className={`${baseClass}__group`} role="none">
          <span className={`${baseClass}__group-label`} role="presentation">{entry.label}</span>
          <ul className={`${baseClass}__group-list`} role="group" aria-label={entry.label}>
            {entry.items.map((subEntry, subIndex) => renderEntry(subEntry, subIndex))}
          </ul>
        </li>
      );
    }

    const myRow = [...row, counter.count++];

    // Item with children → sub-menu
    if (entry.children && entry.children.length > 0) {
      return (
        <SubMenuItem
          key={`submenu-${index}`}
          item={entry}
          baseClass={baseClass}
          menuId={menuId}
          row={myRow}
          path={path}
          size={size}
          onActivate={onActivate}
        />
      );
    }

    // Regular item
    const itemClasses = [
      `${baseClass}__item`,
      onMenuRow(path, myRow) ? `${baseClass}__item--focused` : '',
      entry.disabled ? `${baseClass}__item--disabled` : '',
      entry.destructive ? `${baseClass}__item--destructive` : '',
      entry.selected ? `${baseClass}__item--selected` : '',
      entry.checked !== undefined ? `${baseClass}__item--checkbox ds-control-host` : '',
    ]
      .filter(Boolean)
      .join(' ');

    return (
      <li
        key={`item-${index}`}
        id={rowId(menuId, myRow)}
        className={itemClasses}
        {...itemSemantics(entry)}
        aria-disabled={entry.disabled || undefined}
        aria-keyshortcuts={entry.keys ? shortcutAriaAnyPlatform(entry.keys) : undefined}
        onClick={(e) => {
          e.stopPropagation();
          if (!entry.disabled) {
            entry.onClick?.();
            if (closesOnSelect(entry)) onActivate();
          }
        }}
      >
        <span className={`${baseClass}__item-label`}>
          {/* Picked independently: the checkbox's own box leads the row,
              the convention every multi-select list shares. */}
          {entry.checked !== undefined && (
            <CheckboxIndicator
              className={`${baseClass}__item-check`}
              checked={entry.checked}
              size="compact"
            />
          )}
          {entry.icon &&
            (typeof entry.icon === 'string' ? (
              <span className={`${baseClass}__item-icon material-symbols-rounded ${mirrorClass(entry.icon)}`} aria-hidden="true">
                {entry.icon}
              </span>
            ) : (
              <span className={`${baseClass}__item-icon`} aria-hidden="true">
                {entry.icon}
              </span>
            ))}
          <MenuItemText baseClass={baseClass} label={entry.label} description={entry.description} />
        </span>
        <MenuShortcutHint item={entry} className={`${baseClass}__shortcut`} />
        <MenuIconRight item={entry} baseClass={baseClass} />
        {entry.selected && (
          <ChosenMark />
        )}
      </li>
    );
  };

  return <>{entries.map((entry, index) => renderEntry(entry, index))}</>;
};

/* ============================================
   DROPDOWN MENU — ROOT COMPONENT
   ============================================ */

export const DropdownMenu = React.forwardRef<HTMLDivElement, DropdownMenuProps>(({
  trigger,
  items,
  align = 'start',
  position = 'bottom',
  size = 'default',
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  keyLabels,
  className = '',
  ...rest
}, ref) => {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const isControlled = controlledOpen !== undefined;
  const isOpen = isControlled ? controlledOpen : internalOpen;
  // Reports every change, and stores the value only when uncontrolled.
  const setIsOpen = useCallback(
    (value: boolean) => {
      if (!isControlled) setInternalOpen(value);
      onOpenChange?.(value);
    },
    [isControlled, onOpenChange],
  );
  /* Where the keyboard is, one index a level (menuKeys.ts); empty before it has moved. */
  const [path, setPath] = useState<readonly number[]>(ROOT);
  const rootRef = useRef<HTMLDivElement>(null);
  const setRootRef = (node: HTMLDivElement | null) => {
    rootRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) ref.current = node;
  };
  const panelRef = useRef<HTMLUListElement | null>(null);
  const triggerRef = useRef<HTMLDivElement>(null);
  const generatedId = useId();

  // The panel is placed against the trigger by the shared anchored-position
  // behaviour: fixed, so a scroll container cannot clip it, flipped above
  // when there is no room below, and capped to the room it has.
  // Anchored to the trigger element itself, not its wrapper, so a trigger
  // carrying its own margins (a rail row) lines the panel up with its box.
  const anchorRef = React.useMemo(
    () => ({
      get current() {
        return (triggerRef.current?.firstElementChild as HTMLElement | null) ?? triggerRef.current;
      },
    }),
    [],
  );
  useAnchoredPosition({
    open: isOpen,
    anchorRef,
    panelRef,
    side: position,
    align,
    gapProperty: '--gap-050',
    fitHeight: true,
  });

  const baseClass = 'ds-dropdown-menu';
  const classes = [baseClass, className].filter(Boolean).join(' ');

  const menuId = `${generatedId}-menu`;
  const activeDescendantId =
    isOpen && path.length ? rowId(generatedId, path) : undefined;

  const handleToggle = () => {
    if (!isOpen) setPath(ROOT);
    setIsOpen(!isOpen);
  };

  const handleClose = useCallback(() => {
    setIsOpen(false);
    setPath(ROOT);
  }, [setIsOpen]);

  /* A press outside closes the menu, through the shared layer stack, so it
     never also closes a Dialog the menu sits in. */
  useLayer({
    open: isOpen,
    onDismiss: handleClose,
    dismissOnOutsidePress: true,
    getElements: () => [rootRef.current],
  });

  const typeahead = useTypeahead();

  /* Keyboard navigation */
  const handleKeyDown = (e: React.KeyboardEvent) => {
    // Type-to-find: a letter moves to the next item named with it, on the level the keyboard is on.
    const level = menuLevel<DropdownMenuItem>(items, path);
    const hit = typeahead(e, level.map((item) => (item.disabled ? null : item.label)), path.at(-1) ?? -1);
    if (hit !== null && isOpen) {
      e.preventDefault();
      setPath([...path.slice(0, -1), hit]);
      return;
    }
    if (!isOpen) {
      if (e.key !== 'Enter' && e.key !== ' ' && e.key !== 'ArrowDown') return;
      e.preventDefault();
      setIsOpen(true);
      setPath([0]);
      return;
    }
    const next = menuKey<DropdownMenuItem>(logicalArrowKey(e.key, rootRef.current), items, path);
    if (next) {
      // Handled: the layer stack leaves a prevented Escape alone, so stepping
      // out of a sub-menu does not also close the menu or a Dialog around it.
      e.preventDefault();
      if ('path' in next) setPath(next.path);
      else {
        next.activate.onClick?.();
        if (closesOnSelect(next.activate)) handleClose();
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      handleClose();
    } else if (e.key === 'Tab') {
      handleClose();
    }
  };

  /* Scroll focused item into view */
  useEffect(() => {
    if (activeDescendantId) document.getElementById(activeDescendantId)?.scrollIntoView({ block: 'nearest' });
  }, [activeDescendantId]);

  const panelClasses = [
    `${baseClass}__panel`,
    align === 'end' ? `${baseClass}__panel--align-end` : '',
    size === 'compact' ? `${baseClass}__panel--compact` : '',
  ]
    .filter(Boolean)
    .join(' ');

  // A consumer's own handlers on the trigger element must keep firing —
  // cloneElement replaces props, so compose rather than overwrite.
  const triggerProps = React.isValidElement(trigger)
    ? (trigger.props as {
        id?: string;
        onClick?: React.MouseEventHandler;
        onKeyDown?: React.KeyboardEventHandler;
      })
    : undefined;
  // The menu takes its name from the trigger, so the trigger needs an id:
  // the consumer's when it has one, a generated one otherwise.
  const triggerId = triggerProps?.id ?? `${generatedId}-trigger`;

  return (
    <MenuKeyLabelsContext.Provider value={keyLabels}>
      <div {...rest} className={classes} ref={setRootRef}>
        {/*
          The trigger is consumer-supplied and is virtually always already a
          control (a Button). Wrapping it in role="button" tabIndex=0 put an
          interactive element inside an interactive container. Put the menu
          semantics on the real control instead, and only synthesise a button
          when the trigger is not an element we can clone onto.
        */}
        <div ref={triggerRef} className={`${baseClass}__trigger`}>
          {React.isValidElement(trigger) ? (
            React.cloneElement(trigger as React.ReactElement<Record<string, unknown>>, {
              id: triggerId,
              'aria-haspopup': 'menu',
              'aria-expanded': isOpen,
              'aria-controls': isOpen ? menuId : undefined,
              'aria-activedescendant': activeDescendantId,
              onClick: (e: React.MouseEvent) => {
                triggerProps?.onClick?.(e);
                handleToggle();
              },
              onKeyDown: (e: React.KeyboardEvent) => {
                triggerProps?.onKeyDown?.(e);
                handleKeyDown(e);
              },
            })
          ) : (
            <button
              type="button"
              id={triggerId}
              aria-haspopup="menu"
              aria-expanded={isOpen}
              aria-controls={isOpen ? menuId : undefined}
              aria-activedescendant={activeDescendantId}
              onClick={handleToggle}
              onKeyDown={handleKeyDown}
            >
              {trigger}
            </button>
          )}
        </div>
        {isOpen && (
          <ul
            id={menuId}
            className={panelClasses}
            role="menu"
            aria-labelledby={triggerId}
            ref={(el) => {
              panelRef.current = el;
            }}
          >
            <MenuEntries entries={items} baseClass={baseClass} menuId={generatedId} row={ROOT} path={path} size={size} onActivate={handleClose} />
          </ul>
        )}
      </div>
    </MenuKeyLabelsContext.Provider>
  );
});

DropdownMenu.displayName = 'DropdownMenu';
