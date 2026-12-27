'use client';

/**
 * The receipt for something the assistant did on the person's screen that
 * changed no record and asked no permission: a page it opened, a control it
 * set (the theme, the shell's layout, a table's sort). One recipe for them
 * all, so only the words differ: a row the height of a settled tool call,
 * with a check, what was done, and one way back at the row's end (Return for
 * a page, Undo for a control), which is the person speaking. PageOpenedCard
 * and the control receipt are this row; a new kind of screen action draws it
 * too, never a card of its own.
 */

import type { ReactNode } from 'react';
import { ActionCard } from '../components/ActionCard/ActionCard';

export interface ScreenReceiptProps {
  /** What was done, on one line: "Navigated to Accounts", "Theme changed to Signal". It takes a second line when the row is short of room, so the name it ends on is never cut. */
  line: ReactNode;
  /** The same in plain words, the row's name for a screen reader. */
  label: string;
  /** A colour that stands for the value named, as a CSS colour: drawn as a swatch after the line. A theme's own, say. */
  swatch?: string;
  /** The one way back, at the row's end: a compact tertiary Button (Return, Undo) whose press is sent as the person's message. */
  action?: ReactNode;
}

export function ScreenReceipt({ line, label, swatch, action }: ScreenReceiptProps) {
  return (
    <ActionCard
      layout="row"
      status="confirmed"
      role="group"
      aria-label={label}
      title={
        swatch ? (
          <>
            {line}
            <span className="ds-chat-card-swatch" style={{ backgroundColor: swatch }} aria-hidden="true" />
          </>
        ) : (
          line
        )
      }
      actions={action}
    />
  );
}
