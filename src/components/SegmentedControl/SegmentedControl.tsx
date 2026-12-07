'use client';

import React, { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { useStableList } from '../../behaviors/useStableList';
import './SegmentedControl.css';
import '../../behaviors/visually-hidden.css';
import '../../fonts/material-symbols.css';
import { logicalArrowKey, mirrorClass } from '../../behaviors/direction';
import { useAnchoredPosition } from '../../behaviors/useAnchoredPosition';
import { useTopLayer } from '../../behaviors/useTopLayer';
import { IconButton } from '../IconButton/IconButton';
import { warnOnce } from '../../behaviors/devWarning';

/** The status roles a segment can mean (see `Segment.status`). */
export type SegmentStatus = 'positive' | 'warning' | 'error' | 'info';

export interface Segment {
  /** Unique value for this segment */
  value: string;
  /** Display label */
  label: string;
  /** Optional icon — Material Symbol name (string) or custom element (ReactNode) */
  icon?: string | React.ReactNode;
  /** Whether disabled */
  disabled?: boolean;
  /**
   * A status the choice itself means. When this segment is selected, the pill
   * takes that status's colours (`--color-status-*`) in place of the action
   * colour, for a set whose options are statuses (Present, Late, Absent).
   * Idle segments, hover and the focus ring are unchanged.
   */
  status?: SegmentStatus;
  /** The id of the `role="tabpanel"` element this segment shows, written as its `aria-controls`. The consumer renders the panels. */
  panelId?: string;
}

/** Props owned by SegmentedControl itself — everything else falls through to the strip. */
type SegmentedControlOwnProps = {
  /** Array of segments */
  segments: Segment[];
  /**
   * Value of the active segment, for a controlled control. Leave it undefined
   * to let the component keep its own selection, seeded from `defaultValue`.
   */
  value?: string;
  /**
   * Value of the segment active on first render when the control is
   * uncontrolled. Falls back to the first enabled segment.
   */
  defaultValue?: string;
  /** Called with the value of the segment the user selects */
  onValueChange?: (value: string) => void;
  /**
   * Legacy name for `value`.
   *
   * @deprecated Use `value` instead.
   */
  activeSegment?: string;
  /**
   * Legacy change callback; fires alongside `onValueChange`.
   *
   * @deprecated Use `onValueChange` instead.
   */
  onSegmentChange?: (value: string) => void;
  /** Component size */
  size?: 'default' | 'compact';
  /**
   * Colour of the active segment: `default` takes the action colour, `neutral`
   * fills it grey, for a set whose selection should not carry the action
   * colour's weight.
   */
  tone?: 'default' | 'neutral';
  /**
   * Legacy name for `tone`, from before colour moved onto its own prop:
   * `primary` is `tone="default"`.
   *
   * @deprecated Use `tone` instead.
   */
  variant?: 'primary' | 'neutral';
  /** Full width — segments fill container */
  fullWidth?: boolean;
  /**
   * Shed parts rather than overflow when the container is too narrow for the
   * strip. The control measures its own natural widths and drops to labels
   * alone, then to icons alone, in that order — the label carries the
   * meaning, so the icon goes first. It only falls to icons when every
   * segment has one, and hidden labels stay in the accessibility tree, so
   * nothing loses its name. Off by default; the control overflows as before.
   */
  collapse?: boolean;
  /**
   * Show each segment's label beside its icon. Set it to `false` for an
   * icon-only strip: each label becomes its segment's tooltip on hover and
   * keyboard focus and stays the segment's name in the accessibility tree,
   * and a segment without an icon keeps its label on screen. Defaults to
   * `true`.
   */
  showLabels?: boolean;
  /**
   * Legacy accessible-name prop for the strip.
   *
   * @deprecated Pass the native `aria-label` attribute instead.
   */
  ariaLabel?: string;
  /**
   * Draw one circle in place of the strip, for a seat with room for a single
   * control (a collapsed rail's foot, a condensed header's actions): it shows
   * the current segment's glyph (a segment without an icon shows its label's
   * first character), each press steps to the next enabled segment, round
   * again, and the current label is its tooltip. Its accessible name comes
   * from `cycleLabel`. ThemeToggle's `cycle` is this form.
   */
  cycle?: boolean;
  /** The cycle circle's accessible name, from the current segment's label and the next one's. Default: the control's `aria-label`, then both, as in "View: List. Switch to Grid". */
  cycleLabel?: (current: string, next: string) => string;
  /** Additional CSS classes */
  className?: string;
};

export interface SegmentedControlProps
  extends SegmentedControlOwnProps,
    Omit<React.ComponentPropsWithoutRef<'div'>, keyof SegmentedControlOwnProps | 'children'> {}

/**
 * Segmented control for toggling between related views.
 * A horizontal set of mutually exclusive options with a
 * pill-shaped active indicator. Supports icons and keyboard navigation.
 *
 * Forwards a ref to the `role="tablist"` strip, the component's only wrapper
 * (in the `cycle` form, the circle's wrapper), and spreads unrecognised props
 * onto it.
 */
export const SegmentedControl = React.forwardRef<HTMLDivElement, SegmentedControlProps>(
  (
    {
      segments,
      value,
      defaultValue,
      onValueChange,
      activeSegment: legacyActiveSegment,
      onSegmentChange,
      size = 'default',
      tone,
      variant,
      fullWidth = false,
      collapse = false,
      showLabels = true,
      ariaLabel,
      cycle = false,
      cycleLabel,
      className = '',
      'aria-label': nativeAriaLabel,
      ...rest
    },
    ref,
  ) => {
    // The strip's name: the native attribute, or the deprecated prop.
    const name = nativeAriaLabel ?? ariaLabel;
    // A tab list is announced by its name, and the component cannot guess one.
    if (!name && !rest['aria-labelledby']) {
      warnOnce(
        'SegmentedControl has no accessible name. Pass aria-label or aria-labelledby so a screen reader can announce what the set chooses.',
      );
    }
    // `activeSegment` is the deprecated spelling of `value`.
    const controlledValue = value ?? legacyActiveSegment;
    const isControlled = controlledValue !== undefined;
    const [internalValue, setInternalValue] = useState<string>(
      () => defaultValue ?? segments.find((s) => !s.disabled)?.value ?? '',
    );
    const activeSegment = isControlled ? controlledValue : internalValue;
    const select = (next: string) => {
      if (!isControlled) setInternalValue(next);
      onValueChange?.(next);
      onSegmentChange?.(next);
    };
    const baseClass = 'ds-segmented-control';
    const sizeClass = `${baseClass}--${size}`;
    // `variant` is the deprecated spelling of `tone`; the modifier class keeps
    // its original names (`--primary`, `--neutral`) so styles written against
    // them still apply.
    const resolvedTone = tone ?? (variant === 'neutral' ? 'neutral' : 'default');
    const variantClass = `${baseClass}--${resolvedTone === 'neutral' ? 'neutral' : 'primary'}`;
    const fullWidthClass = fullWidth ? `${baseClass}--full-width` : '';
    const containerRef = useRef<HTMLDivElement | null>(null);
    const setRef = (node: HTMLDivElement | null) => {
      containerRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    };
    const pillRef = useRef<HTMLSpanElement>(null);
    // False until the pill has been measured onto the active segment; before
    // that (SSR and the first client frame) the active segment paints its own
    // background so the control never renders selection-less.
    const [pillReady, setPillReady] = useState(false);
    const hasPositionedRef = useRef(false);
    // Pending double-rAF that arms animated moves — see positionPill.
    const armFrameRef = useRef(0);

    // ---- responsive collapse (opt-in via `collapse`) ----
    // The three widths the strip can take, measured once from the full render
    // and then only re-derived when the segments themselves change. Measuring
    // once is what keeps the ladder from oscillating: the natural widths are a
    // property of the labels and the type, not of the container, so a container
    // that grows back re-reads the same numbers rather than re-deriving them
    // from an already-collapsed strip.
    type CollapseMode = 'full' | 'labels' | 'icons';
    // The cache carries the signature it was taken from, so a stale set is
    // recognised inside the effect rather than cleared during render.
    const metricsRef = useRef<{
      key: string;
      full: number;
      labels: number;
      icons: number;
    } | null>(null);
    // Icons can only carry the strip alone when every segment has one.
    const everySegmentHasIcon = segments.every((segment) => Boolean(segment.icon));
    // Re-measure when the strip's content or metrics change, never on resize.
    const collapseKey = [
      size,
      fullWidth,
      ...segments.map((segment) => `${segment.value}:${segment.label}`),
    ].join('|');
    const [collapseState, setCollapseState] = useState<{ key: string; mode: CollapseMode }>({
      key: collapseKey,
      mode: 'full',
    });
    if (collapseState.key !== collapseKey) {
      // Adjusted during render rather than in an effect: the ladder describes
      // the strip we are about to draw, so a stale rung must not survive even
      // one frame of it.
      setCollapseState({ key: collapseKey, mode: 'full' });
    }
    // `showLabels={false}` asks for the icon rung outright; where an icon
    // stands in for a label, the label becomes the segment's tooltip (see the
    // icon strip below).
    const collapseMode: CollapseMode = !showLabels
      ? 'icons'
      : collapseState.key === collapseKey
        ? collapseState.mode
        : 'full';

    // A selected segment that means a status colours the pill with it.
    const activeStatus = segments.find((segment) => segment.value === activeSegment)?.status;

    const classes = [
      baseClass,
      sizeClass,
      variantClass,
      fullWidthClass,
      pillReady ? `${baseClass}--pill-ready` : '',
      activeStatus ? `${baseClass}--status` : '',
      !showLabels ? `${baseClass}--icons` : '',
      className,
    ]
      .filter(Boolean)
      .join(' ');

    // Writes the active segment's measured box onto the pill. Animated moves
    // tween transform/width via the CSS transition; un-animated ones (first
    // paint, resize, font swap) suspend it so the pill snaps into place.
    const positionPill = useCallback(
      (animate: boolean) => {
        const container = containerRef.current;
        const pill = pillRef.current;
        if (!container || !pill) return;
        const active = container.querySelector<HTMLButtonElement>(
          `[data-segment-value="${CSS.escape(activeSegment)}"]`
        );
        // A zero-width measurement means the control is hidden (or not laid
        // out yet) — keep the per-segment fallback and try again when the
        // resize observer reports a real size.
        if (!active || active.offsetWidth === 0) {
          if (armFrameRef.current) {
            cancelAnimationFrame(armFrameRef.current);
            armFrameRef.current = 0;
          }
          hasPositionedRef.current = false;
          setPillReady(false);
          return;
        }
        if (!animate) pill.style.transition = 'none';
        pill.style.width = `${active.offsetWidth}px`;
        pill.style.height = `${active.offsetHeight}px`;
        pill.style.transform = `translate(${active.offsetLeft}px, ${active.offsetTop}px)`;
        if (!animate) {
          // Flush the suspended write before restoring the transition.
          void pill.offsetWidth;
          pill.style.transition = '';
        }
        // Arm animated moves only once the browser has painted this box. A
        // position written before first paint must snap — hydration renders
        // with the server's segment, and the store correction that follows
        // re-positions before anything is painted; animating that correction
        // would slide the pill across the control on every page load (the
        // header theme toggle was the visible case). Two frames, because the
        // first rAF fires before the pending frame paints.
        if (!hasPositionedRef.current && armFrameRef.current === 0) {
          armFrameRef.current = requestAnimationFrame(() => {
            armFrameRef.current = requestAnimationFrame(() => {
              armFrameRef.current = 0;
              hasPositionedRef.current = true;
            });
          });
        }
        setPillReady(true);
      },
      [activeSegment]
    );

    // Keep the resize observer's callback pointed at the latest measurement
    // closure without recreating the observer per segment change.
    const latestPositionPill = useRef(positionPill);
    useLayoutEffect(() => {
      latestPositionPill.current = positionPill;
    }, [positionPill]);

    /* Keyed on what the segments draw, not the array: a caller that maps its
       segments inline hands over a new array every render, and placing the
       pill reads layout (useStableList owns why that matters). */
    const drawnSegments = useStableList(
      segments,
      (segment) => `${segment.value}:${segment.label}:${typeof segment.icon === 'string' ? segment.icon : segment.icon ? 1 : 0}:${segment.disabled ? 1 : 0}`
    );
    useLayoutEffect(() => {
      positionPill(hasPositionedRef.current);
    }, [positionPill, drawnSegments, size, fullWidth, collapseMode]);

    /* The collapse measurement. It runs from the full render (the only state
       that can be measured for all three widths at once) and then just picks
       against the container on every later resize, which is why the effect
       can be cheap enough to sit on a ResizeObserver. */
    useLayoutEffect(() => {
      if (!collapse) return;
      const container = containerRef.current;
      const host = container?.parentElement;
      if (!container || !host || typeof ResizeObserver === 'undefined') return;

      const measure = () => {
        if (metricsRef.current?.key !== collapseKey) {
          // Only the full render carries every part, so the numbers are taken
          // there; a collapsed strip has nothing to measure the missing parts from.
          if (collapseMode !== 'full') return;
          const segEls = Array.from(
            container.querySelectorAll<HTMLElement>('[data-segment-value]')
          );
          if (segEls.length === 0 || segEls[0].offsetWidth === 0) return;
          const trackStyle = getComputedStyle(container);
          const chrome =
            parseFloat(trackStyle.paddingLeft) +
            parseFloat(trackStyle.paddingRight) +
            parseFloat(trackStyle.borderLeftWidth) +
            parseFloat(trackStyle.borderRightWidth) +
            (parseFloat(trackStyle.columnGap) || 0) * (segEls.length - 1);
          let full = chrome;
          let iconCost = 0;
          let labelCost = 0;
          for (const seg of segEls) {
            full += seg.getBoundingClientRect().width;
            const segGap = parseFloat(getComputedStyle(seg).columnGap) || 0;
            const icon = seg.querySelector<HTMLElement>(`.${baseClass}__icon`);
            const label = seg.querySelector<HTMLElement>(`.${baseClass}__label`);
            if (icon) iconCost += icon.getBoundingClientRect().width + (label ? segGap : 0);
            if (label) labelCost += label.getBoundingClientRect().width + (icon ? segGap : 0);
          }
          metricsRef.current = {
            key: collapseKey,
            full: Math.ceil(full),
            labels: Math.ceil(full - iconCost),
            icons: Math.ceil(full - labelCost),
          };
        }
        const metrics = metricsRef.current;
        if (!metrics) return;
        // The host's content box: clientWidth counts its padding, which the
        // strip cannot use.
        const hostStyle = getComputedStyle(host);
        const available =
          host.clientWidth - parseFloat(hostStyle.paddingInlineStart) - parseFloat(hostStyle.paddingInlineEnd);
        // Zero means the host is not laid out yet; keep what we have rather
        // than collapsing to icons on a measurement that means nothing.
        if (host.clientWidth === 0) return;
        const next: CollapseMode =
          available >= metrics.full
            ? 'full'
            : available >= metrics.labels || !everySegmentHasIcon
              ? 'labels'
              : 'icons';
        setCollapseState((current) =>
          current.key === collapseKey && current.mode === next
            ? current
            : { key: collapseKey, mode: next }
        );
      };

      measure();
      const observer = new ResizeObserver(measure);
      observer.observe(host);
      return () => observer.disconnect();
    }, [collapse, collapseMode, everySegmentHasIcon, collapseKey]);

    useLayoutEffect(() => {
      const container = containerRef.current;
      if (!container || typeof ResizeObserver === 'undefined') return;
      // The observer fires once on observe(); when the layout effect above
      // already positioned the pill for that frame, skip it — otherwise the
      // initial callback would cut an in-flight slide short. When it didn't
      // (the control mounted hidden or unsized), the fire is a real chance
      // to measure. Later fires are real resizes and always reposition.
      let initialFire = true;
      const observer = new ResizeObserver(() => {
        if (initialFire) {
          initialFire = false;
          if (hasPositionedRef.current) return;
        }
        latestPositionPill.current(false);
      });
      observer.observe(container);
      return () => {
        observer.disconnect();
        if (armFrameRef.current) {
          cancelAnimationFrame(armFrameRef.current);
          armFrameRef.current = 0;
        }
      };
    }, []);

    // The icon strip's tooltips: the label of the segment under the pointer
    // or keyboard focus is placed against its segment by the shared
    // anchored-position behaviour, so a seat that clips (a sidebar's floor)
    // cannot cut it off, and it flips above when there is no room below.
    // Only an explicit `showLabels={false}` strip shows them; a strip the
    // collapse ladder squeezed to icons keeps its labels visually hidden.
    const tipSegmentRef = useRef<HTMLElement | null>(null);
    const tipLabelRef = useRef<HTMLElement | null>(null);
    const [tip, setTip] = useState<number | null>(null);
    const showTip = (target: EventTarget | null) => {
      if (showLabels) return;
      const segment = (target as HTMLElement | null)?.closest<HTMLElement>(`.${baseClass}__segment`);
      const strip = containerRef.current;
      const label = segment?.querySelector<HTMLElement>(`.${baseClass}__label--tip`);
      if (!segment || !strip || !label) return;
      tipSegmentRef.current = segment;
      tipLabelRef.current = label;
      setTip([...strip.querySelectorAll(`.${baseClass}__segment`)].indexOf(segment));
    };
    // Tooltips always paint in the top layer, above every z-index and
    // stacking context (src/behaviors/useTopLayer). Before placement.
    useTopLayer({ open: tip !== null, panelRef: tipLabelRef, target: tip });
    useAnchoredPosition({
      open: tip !== null,
      target: tip,
      anchorRef: tipSegmentRef,
      panelRef: tipLabelRef,
      side: 'bottom',
      align: 'center',
      gapProperty: '--gap-100',
    });

    const handleKeyDown = (e: React.KeyboardEvent, idx: number) => {
      const enabledSegments = segments.filter((s) => !s.disabled);
      const currentEnabledIdx = enabledSegments.findIndex((s) => s.value === segments[idx].value);

      let nextIdx = -1;
      const key = logicalArrowKey(e.key, e.currentTarget);

      if (key === 'ArrowRight') {
        e.preventDefault();
        nextIdx = (currentEnabledIdx + 1) % enabledSegments.length;
      } else if (key === 'ArrowLeft') {
        e.preventDefault();
        nextIdx = (currentEnabledIdx - 1 + enabledSegments.length) % enabledSegments.length;
      } else if (e.key === 'Home') {
        e.preventDefault();
        nextIdx = 0;
      } else if (e.key === 'End') {
        e.preventDefault();
        nextIdx = enabledSegments.length - 1;
      }

      if (nextIdx >= 0) {
        const nextSegment = enabledSegments[nextIdx];
        select(nextSegment.value);

        // Focus the button
        const buttons = containerRef.current?.querySelectorAll(
          `[data-segment-value]`
        ) as NodeListOf<HTMLButtonElement>;
        buttons?.forEach((btn) => {
          if (btn.dataset.segmentValue === nextSegment.value) {
            btn.focus();
          }
        });
      }
    };

    /* The cycle form: one circle, the current segment's glyph, stepping
       through the enabled segments. After every hook, so the two forms
       share one hook order; the pill and tooltip effects find no segment
       and stand down. */
    if (cycle) {
      const enabled = segments.filter((segment) => !segment.disabled);
      // The active segment shows even while disabled, as the strip shows it;
      // the next press still lands on an enabled one, walking on from there.
      const current = segments.find((segment) => segment.value === activeSegment) ?? enabled[0] ?? segments[0];
      const currentIndex = segments.indexOf(current);
      const next =
        [...segments.slice(currentIndex + 1), ...segments.slice(0, currentIndex + 1)].find(
          (segment) => !segment.disabled,
        ) ?? current;
      const label = current && (cycleLabel
        ? cycleLabel(current.label, next.label)
        : `${name ? `${name}: ` : ''}${current.label}. Switch to ${next.label}`);
      return (
        <div
          {...rest}
          ref={setRef}
          className={[baseClass, sizeClass, variantClass, `${baseClass}--cycle`, className]
            .filter(Boolean)
            .join(' ')}
        >
          {current && (
            <IconButton
              icon={
                current.icon ?? (
                  <span aria-hidden="true">{current.label.charAt(0)}</span>
                )
              }
              size={size}
              variant="secondary"
              tone="neutral"
              label={label}
              tooltip={current.label}
              disabled={next === current}
              onClick={() => select(next.value)}
            />
          )}
        </div>
      );
    }

    return (
      <div
        aria-label={name}
        {...rest}
        ref={setRef}
        className={classes}
        role="tablist"
        onPointerOver={(event) => {
          rest.onPointerOver?.(event);
          showTip(event.target);
        }}
        onFocus={(event) => {
          rest.onFocus?.(event);
          showTip(event.target);
        }}
      >
        <span
          className={`${baseClass}__pill${activeStatus ? ` ${baseClass}__pill--${activeStatus}` : ''}`}
          aria-hidden="true"
          ref={pillRef}
        />
        {segments.map((segment, idx) => {
          const isActive = segment.value === activeSegment;
          const btnClasses = [
            `${baseClass}__segment`,
            isActive ? `${baseClass}__segment--active` : '',
            isActive && segment.status ? `${baseClass}__segment--${segment.status}` : '',
            segment.disabled ? `${baseClass}__segment--disabled` : '',
            // Icon and label both on screen: the icon's edge takes a step
            // less padding (design.md, SegmentedControl).
            segment.icon && showLabels && collapseMode === 'full'
              ? `${baseClass}__segment--icon-start`
              : '',
          ]
            .filter(Boolean)
            .join(' ');

          return (
            <button
              key={segment.value}
              type="button"
              role="tab"
              className={btnClasses}
              aria-selected={isActive}
              aria-disabled={segment.disabled || undefined}
              aria-controls={segment.panelId}
              disabled={segment.disabled}
              tabIndex={isActive ? 0 : -1}
              data-segment-value={segment.value}
              onClick={() => {
                if (!segment.disabled) {
                  select(segment.value);
                }
              }}
              onKeyDown={(e) => handleKeyDown(e, idx)}
            >
              {segment.icon && collapseMode !== 'labels' && (
                <span
                  className={`${baseClass}__icon${typeof segment.icon === 'string' ? ` material-symbols-rounded ${mirrorClass(segment.icon)}` : ''}`}
                  aria-hidden="true"
                >
                  {segment.icon}
                </span>
              )}
              {/* A hidden label is still the segment's name: the strip loses
                  the word on screen, never in the accessibility tree. */}
              <span
                className={`${baseClass}__label${
                  !segment.icon
                    ? ''
                    : !showLabels
                      ? ` ${baseClass}__label--tip`
                      : collapseMode === 'icons'
                        ? ` ${baseClass}__label--hidden ds-visually-hidden`
                        : ''
                }`}
              >
                {segment.label}
              </span>
            </button>
          );
        })}
      </div>
    );
  },
);

SegmentedControl.displayName = 'SegmentedControl';
