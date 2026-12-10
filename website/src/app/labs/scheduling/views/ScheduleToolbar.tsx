"use client";

/**
 * The bar over every scheduling view: an optional menu button that shows and
 * hides the sidebar, Today, previous and next, the range as the title, and
 * the view's own controls at the end. Both stations wear it, so Today and
 * the arrows sit in the same place whatever is below.
 *
 * The bar is its own container: as it narrows the trailing controls drop to
 * a second line before the title is cut, and the title is the one thing that
 * truncates. Every control is a compact control height, so the bar is one
 * height on one line and two on two.
 *
 * Compact (a phone, after the phone calendars): one row. The menu, the
 * title as a button that opens a month to pick from (`onTitlePress`), and at
 * the end Today as an icon and the view's controls. The arrows go: the
 * month picks a day, Today comes back, and J and K still step.
 *
 * Keys, while focus is inside the station that owns the bar (`scope`): T
 * goes to today, J and K (or N and P) step forward and back, and the
 * station adds its own.
 */

import React from "react";
import { Button } from "rift-ds/components/Button/Button";
import { IconButton } from "rift-ds/components/IconButton/IconButton";
import { useShortcut } from "rift-ds/behaviors/shortcuts";
import styles from "./ScheduleToolbar.module.css";

export interface ScheduleToolbarProps {
  title: string;
  onToday: () => void;
  onStep: (sign: -1 | 1) => void;
  /** What the arrows say they do, for their names ("Previous week"). */
  previousLabel: string;
  nextLabel: string;
  todayLabel?: string;
  /** Present when the station has a sidebar: whether it shows, and the button that toggles it. */
  sidebarOpen?: boolean;
  onSidebarOpenChange?: (open: boolean) => void;
  sidebarLabel?: string;
  /** The element the keys listen inside: the station. */
  scope: React.RefObject<HTMLElement | null>;
  /** The view's own controls, at the bar's end. */
  children?: React.ReactNode;
  /** One row for a phone: no arrows, Today as an icon, the title a button when `onTitlePress` is set. */
  compact?: boolean;
  /** Makes the title a button that shows and hides a month to pick a day from (compact only). */
  onTitlePress?: () => void;
  /** Whether the month the title opens is showing. */
  titleExpanded?: boolean;
  /** The title button's name while the month is hidden and showing is the title itself; this says what it does. */
  titlePressLabel?: string;
}

export function ScheduleToolbar({
  title,
  onToday,
  onStep,
  previousLabel,
  nextLabel,
  todayLabel = "Today",
  sidebarOpen,
  onSidebarOpenChange,
  sidebarLabel = "Sidebar",
  scope,
  children,
  compact = false,
  onTitlePress,
  titleExpanded = false,
  titlePressLabel = "Pick a day",
}: ScheduleToolbarProps) {
  useShortcut("t", onToday, { scope, description: "Go to today", group: "Calendar" });
  useShortcut(["j", "n"], () => onStep(1), { scope, description: nextLabel, group: "Calendar" });
  useShortcut(["k", "p"], () => onStep(-1), { scope, description: previousLabel, group: "Calendar" });

  /* Compact (a phone) draws its controls as TableToolbar folds its own:
     bordered icon buttons at the bar's full height, so the two bars match. */
  const menu = onSidebarOpenChange && (
    <IconButton
      /* A list of calendars, not a panel toggle: the app shell's own collapse button draws the panel
         glyph and the app's menu draws the bars, and this sits beside both. */
      icon="event_list"
      label={sidebarLabel}
      aria-expanded={sidebarOpen}
      variant={compact ? "secondary" : "tertiary"}
      tone="neutral"
      size={compact ? "default" : "compact"}
      onClick={() => onSidebarOpenChange(!sidebarOpen)}
    />
  );

  if (compact)
    return (
      <div className={styles.toolbar} data-compact="">
        <div className={styles.lead}>
          {menu}
          <h2 className={styles.title} aria-live="polite">
            {onTitlePress ? (
              <Button
                variant="tertiary"
                tone="neutral"
                iconRight={titleExpanded ? "arrow_drop_up" : "arrow_drop_down"}
                aria-expanded={titleExpanded}
                aria-label={`${title}, ${titlePressLabel}`}
                className={styles.titleButton}
                onClick={onTitlePress}
              >
                {title}
              </Button>
            ) : (
              title
            )}
          </h2>
        </div>
        <div className={styles.trail}>
          <IconButton icon="today" label={todayLabel} variant="secondary" tone="neutral" onClick={onToday} />
          {children}
        </div>
      </div>
    );

  return (
    <div className={styles.toolbar}>
      <div className={styles.lead}>
        {menu}
        <Button variant="secondary" tone="neutral" size="compact" onClick={onToday}>
          {todayLabel}
        </Button>
        <div className={styles.arrows}>
          <IconButton icon="chevron_left" label={previousLabel} variant="tertiary" tone="neutral" size="compact" onClick={() => onStep(-1)} />
          <IconButton icon="chevron_right" label={nextLabel} variant="tertiary" tone="neutral" size="compact" onClick={() => onStep(1)} />
        </div>
        <h2 className={styles.title} aria-live="polite">
          {title}
        </h2>
      </div>
      {children && <div className={styles.trail}>{children}</div>}
    </div>
  );
}
