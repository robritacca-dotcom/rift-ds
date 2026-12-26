'use client';

import React, { useState } from 'react';
import { TextSwap } from '../../behaviors/TextSwap';
import type { AgentStatusPattern, AgentStatusState } from './AgentStatusPatterns';
import './AgentStatus.css';

/** The dot grid — 12 cells, row-major. CSS owns which cell lights when. */
const DOT_COUNT = 12;

/** Fallback copy per state, used when no `label` is given. */
const DEFAULT_LABELS: Record<AgentStatusState, string> = {
  idle: 'Idle',
  thinking: 'Thinking',
  working: 'Working',
  waiting: 'Waiting for you',
  done: 'Done',
  error: 'Failed',
};

/**
 * Whether the state has changed since the indicator mounted. A glyph is
 * drawn in, dot by dot, only when the indicator arrives at its state while
 * on screen; one that mounts already finished shows its glyph standing, so
 * a reply scrolled back into view never replays the moment it ended.
 */
function useArrived(state: AgentStatusState): boolean {
  const [initial] = useState(state);
  const [arrived, setArrived] = useState(false);
  if (!arrived && state !== initial) setArrived(true);
  return arrived;
}

/** States where the matrix animates and the label may shimmer. */
const ACTIVE_STATES: readonly AgentStatusState[] = ['thinking', 'working', 'waiting'];

/** Props owned by AgentStatus itself — everything else falls through to the root element. */
type AgentStatusOwnProps = {
  /** What the agent is doing. Drives the colour, the default label, and whether the matrix animates. `waiting` takes the warning status colour, `done` the positive one (with a tick) and `error` the error one (with a cross); the other three stay monochrome. */
  state?: AgentStatusState;
  /** Status text. Falls back to a default for the state. Ignored when `children` are given. */
  label?: string;
  /** Which dot-matrix choreography to run while the agent is active. Defaults to `orbit`. `waiting` with no pattern draws its glyph instead, a prompt whose cursor breathes (the same as AgentStatusMark); `done` and `error` draw a tick and a cross whatever the pattern. */
  pattern?: AgentStatusPattern;
  /**
   * Sweep a highlight across the label while the agent is active. Defaults to
   * on for `thinking`, `working` and `waiting`, off for the resting states.
   */
  shimmer?: boolean;
  /**
   * Indicator and text scale, paired with ChatMessage's sizes: `default`
   * matches default message text, `compact` matches compact message text.
   * `sm` and `md` are legacy aliases for `compact` and `default`.
   */
  size?: 'default' | 'compact' | 'sm' | 'md';
  /**
   * `inline` sits in a line of content; `bar` is a full-width row for the
   * top of a panel; `pill` is a glass pill for a status that floats over
   * the page while a run goes on; once it ends the dots draw a tick or a
   * cross in the status colour, as in every variant. The pill does not
   * position itself.
   */
  variant?: 'inline' | 'bar' | 'pill';
  /**
   * Another agent's mark (its host's logo, an `<img>` or an `<svg>`) drawn in
   * the matrix's seat, for an agent the reader did not open here, such as one
   * connected over MCP. Everything else stays: the label, its shimmer and
   * colours, the size and the variant. The state moves to a ring round the
   * logo: `thinking` and `working` turn an arc, `waiting` and `error` fade the
   * logo and breathe it inside the warning or error ring, `done` closes the
   * positive ring, and `idle` shows the logo alone. `pattern` does not apply.
   * Hidden from assistive technology: the label carries the state.
   */
  logo?: React.ReactNode;
  /** A trailing control after the status text, such as a link that opens the run. Meant for the `pill` and `bar` variants. */
  action?: React.ReactNode;
  /** Additional CSS classes */
  className?: string;
  /** Status text, when it needs markup the `label` string cannot express. */
  children?: React.ReactNode;
};

export interface AgentStatusProps
  extends AgentStatusOwnProps,
    Omit<React.ComponentPropsWithoutRef<'div'>, keyof AgentStatusOwnProps> {}

/**
 * AgentStatus reports what an agent is doing right now: a dot-matrix indicator
 * beside a line of status text.
 *
 * Colour carries meaning rather than decoration — the three working states are
 * monochrome, and only `waiting`, `done` and `error` take a status colour.
 * Those three also resolve the matrix into a glyph of their own (a prompt, a
 * tick, a cross), so the shape says which it is before the colour does.
 * The whole thing is one polite live region, so a screen reader hears the state
 * change without the caller wiring anything up.
 */
export const AgentStatus = React.forwardRef<HTMLDivElement, AgentStatusProps>(
  (
    {
      state = 'thinking',
      label,
      pattern,
      shimmer,
      size = 'default',
      variant = 'inline',
      action,
      logo,
      className = '',
      children,
      ...rest
    },
    ref,
  ) => {
    const baseClass = 'ds-agent-status';
    const hasLogo = logo != null && logo !== false;
    const arrived = useArrived(state);
    const isActive = ACTIVE_STATES.includes(state);
    const isShimmering = shimmer ?? isActive;
    // Legacy aliases: sm/md predate the chat set settling on ChatMessage's names.
    const resolvedSize = size === 'sm' ? 'compact' : size === 'md' ? 'default' : size;

    /* When the label string changes, the old text fades up and out while
       the new one fades up and in — a status that narrates progress should
       glide between steps, not snap. Only string labels transition;
       `children` are consumer-owned markup and render as-is. */
    const resolvedLabel = label ?? DEFAULT_LABELS[state];
    /* The swap is the library's one (TextSwap). The shimmer is drawn on the
       line that holds the words, never on the label around it: WebKit does
       not paint a descendant with a layer of its own (the swap's clipped
       line) into an ancestor's `background-clip: text`, which left the label
       invisible on iOS. It stands down while a swap runs, since the swap's
       lines carry an animation of their own. Markup passed as `children`
       has no such line, so there the label carries the clip itself. */
    const [isSwapping, setSwapping] = useState(false);
    const hasChildren = children != null;

    const classes = [
      baseClass,
      `${baseClass}--${state}`,
      `${baseClass}--${pattern ?? (state === 'waiting' ? 'breathe' : 'orbit')}`,
      `${baseClass}--${resolvedSize}`,
      `${baseClass}--${variant}`,
      isActive ? `${baseClass}--animated` : '',
      arrived ? `${baseClass}--arrived` : '',
      hasLogo ? `${baseClass}--logo` : '',
      className,
    ]
      .filter(Boolean)
      .join(' ');

    return (
      <div {...rest} ref={ref} className={classes} role="status">
        {hasLogo ? (
          /* The logo takes the matrix's seat, the same square, so the label never moves. */
          <span className={`${baseClass}__logo ${baseClass}__logo--${state}`} aria-hidden="true">
            <span className={`${baseClass}__logo-face`}>{logo}</span>
          </span>
        ) : (
          <span className={`${baseClass}__matrix`} aria-hidden="true">
            {Array.from({ length: DOT_COUNT }, (_, i) => (
              <span key={i} className={`${baseClass}__dot`} />
            ))}
          </span>
        )}
        <span
          className={`${baseClass}__label${
            isShimmering && hasChildren ? ` ${baseClass}__label--shimmer` : ''
          }`}
        >
          {children ?? (
            <TextSwap
              text={resolvedLabel}
              textClassName={`${baseClass}__label-text${
                isShimmering && !isSwapping ? ` ${baseClass}__label-text--shimmer` : ''
              }`}
              onSwappingChange={setSwapping}
            />
          )}
        </span>
        {action != null && <span className={`${baseClass}__action`}>{action}</span>}
      </div>
    );
  },
);

AgentStatus.displayName = 'AgentStatus';

/** The mark's square grid: 4x4, row-major. CSS owns which cell lights when. */
const MARK_DOT_COUNT = 16;

/** Props owned by AgentStatusMark itself — everything else falls through to the <span>. */
type AgentStatusMarkOwnProps = {
  /** What the agent is doing. Drives the colour and whether the dots animate, as on AgentStatus. Defaults to `working`, unlike AgentStatus's `thinking`: the mark stands in for an icon on a control (AiButton's, a pill's), where the commonest moment it is drawn is a run under way, while the labelled AgentStatus most often opens a reply. */
  state?: AgentStatusState;
  /** Another agent's mark (its host's logo, an `<img>` or an `<svg>`) in place of the dots, at the full icon size, with AgentStatus's `logo` ring round it carrying the state: `thinking` and `working` run the elastic arc, `waiting` and `error` close the warning or error ring and breathe logo and ring together, `done` closes the positive ring, `idle` shows the logo alone. `pattern` does not apply. */
  logo?: React.ReactNode;
  /** Which choreography to run while the agent is active: every AgentStatus pattern, redrawn for the square grid. Defaults to `orbit`. `waiting` with no pattern draws its glyph instead, a prompt whose cursor breathes; `done` and `error` draw a tick and a cross whatever the pattern. */
  pattern?: AgentStatusPattern;
  /** Additional CSS classes */
  className?: string;
};

export interface AgentStatusMarkProps
  extends AgentStatusMarkOwnProps,
    Omit<React.ComponentPropsWithoutRef<'span'>, keyof AgentStatusMarkOwnProps | 'children'> {}

/**
 * AgentStatus's dots at icon size, for an icon slot: a square 4x4 grid sized
 * by `--icon-size`, drawn inside a Material Symbol's live area, so it swaps
 * with a glyph without moving or outgrowing it. Every AgentStatus pattern
 * runs on it, redrawn for the square, in AgentStatus's cycle and colours;
 * orbit is the default, and waiting, done and error draw AgentStatus's
 * three glyphs. AiButton's status is the first host.
 * Hidden from assistive technology; the host announces the state.
 */
export const AgentStatusMark = React.forwardRef<HTMLSpanElement, AgentStatusMarkProps>(
  ({ state = 'working', pattern, logo, className = '', ...rest }, ref) => {
    const baseClass = 'ds-agent-status-mark';
    const arrived = useArrived(state);
    const hasLogo = logo != null && logo !== false;
    const classes = [
      baseClass,
      `${baseClass}--${state}`,
      `${baseClass}--${pattern ?? (state === 'waiting' ? 'breathe' : 'orbit')}`,
      ACTIVE_STATES.includes(state) && !hasLogo ? `${baseClass}--animated` : '',
      arrived ? `${baseClass}--arrived` : '',
      hasLogo ? `${baseClass}--logo` : '',
      className,
    ]
      .filter(Boolean)
      .join(' ');
    return (
      <span aria-hidden="true" {...rest} ref={ref} className={classes}>
        {hasLogo ? (
          /* AgentStatus's logo seat, shared so the ring is drawn by one set of rules. */
          <span className={`ds-agent-status__logo ds-agent-status__logo--${state}`}>
            <span className="ds-agent-status__logo-face">{logo}</span>
          </span>
        ) : (
          Array.from({ length: MARK_DOT_COUNT }, (_, i) => <span key={i} className={`${baseClass}__dot`} />)
        )}
      </span>
    );
  },
);

AgentStatusMark.displayName = 'AgentStatusMark';
