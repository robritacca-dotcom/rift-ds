'use client';

/**
 * ScheduleToolbar: the bar over a schedule. Today, previous and next, the
 * range in view as the title, the view picker and the primary action, with
 * an optional button that shows and hides a sidebar.
 *
 * It folds as TableToolbar does, by its own width, never the viewport's, so
 * a bar in a narrow panel folds too. Three steps, each taken only when the
 * one before would no longer hold the row on one line:
 *   - full: the views as a SegmentedControl, the primary action labelled;
 *   - select: the views as a Dropdown;
 *   - folded: the phone bar. Bordered icon buttons at the bar's height, as
 *     TableToolbar folds its own: the sidebar toggle, the title (a button
 *     when `onTitlePress` is set), then Today, the views as a menu and the
 *     primary action as an icon. The arrows go; the title's picker, Today
 *     and the keys still move through time.
 * A step is remembered at the width it was taken, and the bar unfolds once
 * it is wider than that again. Narrower than a phone it is always folded.
 */

import React, { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { Button } from '../Button/Button';
import { Dropdown } from '../Dropdown/Dropdown';
import { DropdownMenu } from '../DropdownMenu/DropdownMenu';
import { IconButton } from '../IconButton/IconButton';
import { SegmentedControl } from '../SegmentedControl/SegmentedControl';
import { useShortcut } from '../../behaviors/shortcuts';
import { BREAKPOINT_PHONE_PX } from '../../tokens/breakpoints';
import './ScheduleToolbar.css';

/** One view the bar offers: Day, Week, Month. */
export interface ScheduleToolbarView {
  /** The view's value, handed to `onViewChange`. */
  value: string;
  /** Its name in the picker. */
  label: string;
}

/** The bar's primary action: TableToolbar's action, less the id and menu a single action does not need. */
export interface ScheduleToolbarAction {
  /** What the action does: the button's label, and its name and tooltip when the bar folds it to an icon. */
  label: string;
  /** Material Symbol name (string) or custom element, beside the label and alone when folded. Defaults to `add`. */
  icon?: React.ReactNode;
  /** Runs the action. */
  onSelect: () => void;
  /** Whether the action is unavailable. */
  disabled?: boolean;
}

/** How much room the bar has: the full row, the views as a dropdown, or the folded phone bar. */
export type ScheduleToolbarFold = 'full' | 'select' | 'folded';

type ScheduleToolbarOwnProps = {
  /** The range in view, as the bar's heading: "Dec 6 – 12, 2026". Announced politely when it changes. Replaces the native `title` attribute. */
  title: React.ReactNode;
  /** The title the folded bar shows instead, shorter (the month alone: "December"). Defaults to `title`. */
  foldedTitle?: React.ReactNode;
  /**
   * The heading level the title takes.
   * @default 'h2'
   */
  titleAs?: 'h1' | 'h2' | 'h3';
  /** Goes to today. */
  onToday: () => void;
  /** Steps the range back (-1) or forward (1). */
  onStep: (direction: -1 | 1) => void;
  /** Today's label, and the folded icon's name and tooltip. */
  todayLabel?: string;
  /** The back arrow's name, saying what it steps by ("Previous week"). */
  previousLabel?: string;
  /** The forward arrow's name, saying what it steps by ("Next week"). */
  nextLabel?: string;
  /** The views the picker offers. With none, the bar draws no picker. */
  views?: ScheduleToolbarView[];
  /** The view in force (controlled). */
  view?: string;
  /** The view first in force when uncontrolled. Defaults to the first of `views`. */
  defaultView?: string;
  /** Called with the view's value when the reader picks one. */
  onViewChange?: (view: string) => void;
  /** The picker's accessible name. */
  viewLabel?: string;
  /** The folded picker's name, from the current view's label. Defaults to "View: Week". */
  viewMenuLabel?: (label: string) => string;
  /** The primary action, at the bar's end: labelled at full width, its icon alone when folded. */
  primaryAction?: ScheduleToolbarAction;
  /** Any other controls at the bar's end, before the primary action. Give them the bar's size. */
  actions?: React.ReactNode;
  /** Whether the sidebar the toggle shows and hides is showing. With `onSidebarOpenChange`, the bar draws the toggle. */
  sidebarOpen?: boolean;
  /** Called when the reader shows or hides the sidebar. */
  onSidebarOpenChange?: (open: boolean) => void;
  /** The sidebar toggle's name and tooltip. */
  sidebarLabel?: string;
  /** Makes the folded title a button, for a month to pick a day from (the host shows and hides it). */
  onTitlePress?: () => void;
  /** Whether what the title button opens is showing. */
  titleExpanded?: boolean;
  /** What the title button does, after the title in its name ("December, Pick a day"). */
  titlePressLabel?: string;
  /**
   * Where the bar's keys listen: T goes to today, J or N steps forward and K or P back, while focus is
   * inside this element (the schedule the bar drives). Without it the bar binds no keys.
   */
  shortcutScope?: React.RefObject<HTMLElement | null>;
  /** The group the keys are listed under in the shortcut help. */
  shortcutGroup?: string;
  /**
   * The size of every control in the bar, as TableToolbar's.
   * @default 'default'
   */
  size?: 'default' | 'compact';
  /**
   * Holds the bar at one step rather than measuring (a story, a bar whose room is known). Unset, the bar measures its width.
   * @default undefined
   */
  fold?: ScheduleToolbarFold;
  /** Called when the bar folds or unfolds a step, so a host can follow it (draw a month picker only when folded). */
  onFoldChange?: (fold: ScheduleToolbarFold) => void;
};

export interface ScheduleToolbarProps
  extends ScheduleToolbarOwnProps,
    Omit<React.ComponentPropsWithRef<'div'>, keyof ScheduleToolbarOwnProps> {}

const STEPS: ScheduleToolbarFold[] = ['full', 'select', 'folded'];

export function ScheduleToolbar({
  title,
  foldedTitle,
  titleAs: Title = 'h2',
  onToday,
  onStep,
  todayLabel = 'Today',
  previousLabel = 'Previous',
  nextLabel = 'Next',
  views = [],
  view: viewProp,
  defaultView,
  onViewChange,
  viewLabel = 'View',
  viewMenuLabel = (label) => `View: ${label}`,
  primaryAction,
  actions,
  sidebarOpen = false,
  onSidebarOpenChange,
  sidebarLabel = 'Sidebar',
  onTitlePress,
  titleExpanded = false,
  titlePressLabel = 'Pick a day',
  shortcutScope,
  shortcutGroup = 'Calendar',
  size = 'default',
  fold: foldProp,
  onFoldChange,
  className = '',
  ref,
  ...rest
}: ScheduleToolbarProps) {
  const [viewState, setViewState] = useState(defaultView ?? views[0]?.value);
  const view = viewProp ?? viewState;
  const pickView = (next: string) => {
    if (viewProp === undefined) setViewState(next);
    onViewChange?.(next);
  };
  const viewName = views.find((v) => v.value === view)?.label ?? '';

  const keys = { scope: shortcutScope, enabled: shortcutScope !== undefined, group: shortcutGroup };
  useShortcut('t', onToday, { ...keys, description: todayLabel });
  useShortcut(['j', 'n'], () => onStep(1), { ...keys, description: nextLabel });
  useShortcut(['k', 'p'], () => onStep(-1), { ...keys, description: previousLabel });

  /* The fold. The bar's own width decides: each step down is taken when
     the row overflows at the current step, and remembered at that width;
     a step up is tried once the bar is wider than it was when it folded. */
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [measured, setMeasured] = useState<ScheduleToolbarFold>('full');
  const foldedAt = useRef<Record<ScheduleToolbarFold, number>>({ full: 0, select: 0, folded: 0 });
  const fold = foldProp ?? measured;
  const announce = useRef(onFoldChange);
  useLayoutEffect(() => {
    announce.current = onFoldChange;
  });
  useLayoutEffect(() => {
    announce.current?.(fold);
  }, [fold]);

  const setRootRef = useCallback(
    (node: HTMLDivElement | null) => {
      rootRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [ref],
  );

  // At a measured step, step down while the row overflows: on a step, and when the title (what changes the row's width) does.
  useLayoutEffect(() => {
    const node = rootRef.current;
    if (!node || foldProp || measured === 'folded') return;
    if (node.scrollWidth > node.clientWidth + 1) {
      foldedAt.current[measured] = node.clientWidth;
      setMeasured(STEPS[STEPS.indexOf(measured) + 1]);
    }
  }, [foldProp, measured, title, views.length, primaryAction?.label]);

  // As the bar's width changes: fold at a phone's width or when the row overflows, unfold past the width each step was taken at.
  useLayoutEffect(() => {
    const node = rootRef.current;
    if (!node || foldProp) return;
    const observer = new ResizeObserver(([entry]) => {
      const width = entry.contentRect.width;
      // The row as drawn at the current step: wider than the bar, step down (the render after re-checks).
      const overflows = node.scrollWidth > node.clientWidth + 1;
      setMeasured((current) => {
        if (width < BREAKPOINT_PHONE_PX) return 'folded';
        if (overflows && current !== 'folded') {
          foldedAt.current[current] = width;
          return STEPS[STEPS.indexOf(current) + 1];
        }
        let step = current;
        while (step !== 'full') {
          const up = STEPS[STEPS.indexOf(step) - 1];
          if (width > foldedAt.current[up]) step = up;
          else break;
        }
        return step;
      });
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [foldProp]);

  const folded = fold === 'folded';

  const sidebarToggle = onSidebarOpenChange && (
    <IconButton
      /* A list of calendars, not a panel toggle: an app shell's own collapse button draws the panel glyph. */
      icon="event_list"
      label={sidebarLabel}
      aria-expanded={sidebarOpen}
      variant={folded ? 'secondary' : 'tertiary'}
      tone="neutral"
      size={size}
      onClick={() => onSidebarOpenChange(!sidebarOpen)}
    />
  );

  const picker =
    views.length === 0 ? null : fold === 'full' ? (
      <SegmentedControl
        size={size}
        aria-label={viewLabel}
        value={view}
        onValueChange={pickView}
        segments={views.map(({ value, label }) => ({ value, label }))}
      />
    ) : fold === 'select' ? (
      <Dropdown
        className="ds-schedule-toolbar__select"
        size={size}
        aria-label={viewLabel}
        value={view}
        onValueChange={pickView}
        options={views.map(({ value, label }) => ({ value, label }))}
      />
    ) : (
      <DropdownMenu
        size={size}
        align="end"
        trigger={<IconButton icon="calendar_view_week" label={viewMenuLabel(viewName)} variant="secondary" tone="neutral" size={size} />}
        items={views.map(({ value, label }) => ({ label, selected: value === view, onClick: () => pickView(value) }))}
      />
    );

  const primary =
    primaryAction &&
    (folded ? (
      <IconButton
        icon={primaryAction.icon ?? 'add'}
        label={primaryAction.label}
        variant="primary"
        size={size}
        disabled={primaryAction.disabled}
        onClick={primaryAction.onSelect}
      />
    ) : (
      <Button variant="primary" size={size} iconLeft={primaryAction.icon ?? 'add'} disabled={primaryAction.disabled} onClick={primaryAction.onSelect}>
        {primaryAction.label}
      </Button>
    ));

  const classes = ['ds-schedule-toolbar', `ds-schedule-toolbar--${fold}`, size === 'compact' ? 'ds-schedule-toolbar--compact' : '', className]
    .filter(Boolean)
    .join(' ');

  if (folded) {
    const shown = foldedTitle ?? title;
    return (
      <div {...rest} ref={setRootRef} className={classes}>
        <div className="ds-schedule-toolbar__lead">
          {sidebarToggle}
          <Title className="ds-schedule-toolbar__title" aria-live="polite">
            {onTitlePress ? (
              <Button
                variant="tertiary"
                tone="neutral"
                size={size}
                iconRight={titleExpanded ? 'arrow_drop_up' : 'arrow_drop_down'}
                aria-expanded={titleExpanded}
                aria-label={typeof shown === 'string' ? `${shown}, ${titlePressLabel}` : titlePressLabel}
                className="ds-schedule-toolbar__title-button"
                onClick={onTitlePress}
              >
                {shown}
              </Button>
            ) : (
              shown
            )}
          </Title>
        </div>
        <div className="ds-schedule-toolbar__trail">
          <IconButton icon="today" label={todayLabel} variant="secondary" tone="neutral" size={size} onClick={onToday} />
          {picker}
          {actions}
          {primary}
        </div>
      </div>
    );
  }

  return (
    <div {...rest} ref={setRootRef} className={classes}>
      <div className="ds-schedule-toolbar__lead">
        {sidebarToggle}
        <Button variant="secondary" tone="neutral" size={size} onClick={onToday}>
          {todayLabel}
        </Button>
        <div className="ds-schedule-toolbar__arrows">
          <IconButton icon="chevron_left" label={previousLabel} variant="tertiary" tone="neutral" size={size} onClick={() => onStep(-1)} />
          <IconButton icon="chevron_right" label={nextLabel} variant="tertiary" tone="neutral" size={size} onClick={() => onStep(1)} />
        </div>
        <Title className="ds-schedule-toolbar__title" aria-live="polite">
          {title}
        </Title>
      </div>
      {(picker || actions || primary) && (
        <div className="ds-schedule-toolbar__trail">
          {picker}
          {actions}
          {primary}
        </div>
      )}
    </div>
  );
}
