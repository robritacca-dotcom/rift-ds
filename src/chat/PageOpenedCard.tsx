'use client';

/**
 * The receipt for a page the assistant opened, the one drawing of it for
 * every chat, on the screen receipt's row (ScreenReceipt): a check,
 * "Navigated to" the page (its name a link to it, so it reads as somewhere
 * to go), and the way back at the row's end. AppReceiptCard draws it for an
 * app's assistant and for a chat with a `screen`, where the way back goes there
 * first and then says so (`useGoTo`); a host with a way back of its own
 * hands its button as `back` and keeps the rest.
 */

import type { ReactNode } from 'react';
import { Link } from '../components/Link/Link';
import { ScreenReceipt } from './ScreenReceipt';
import { DEFAULT_APP_CHANGE_COPY, type AppChangeCardCopy } from './changeCard';

export interface PageOpenedCardProps {
  /** The page they were taken to, as a person reads it. Replaces the native `title` attribute. */
  title: string;
  /** Its path, which the title links to through the app's own router (LinkProvider). */
  path: string;
  /** The way back, at the row's end: a compact tertiary Button reading the page they left, behind a back arrow (`back` in AppChangeCardCopy). Leave it out when there is nowhere to return to. */
  back?: ReactNode;
  /** Replacement words, over the English ones: `opened` is the line, and the page's name inside it becomes the link. */
  copy?: Partial<Pick<AppChangeCardCopy, 'opened'>>;
}

/** The receipt for a page the assistant opened: "Navigated to" the page, its name a link, and the way back at the row's end. */
export function PageOpenedCard({ title, path, back, copy }: PageOpenedCardProps) {
  const words = { ...DEFAULT_APP_CHANGE_COPY, ...copy };
  const line = words.opened(title);
  /* The page's name, wherever the line's language puts it, is the link; a line that leaves the name out links nothing. */
  const at = line.indexOf(title);
  const link = <Link href={path}>{title}</Link>;
  return <ScreenReceipt label={line} line={at < 0 ? line : [line.slice(0, at), <span key="page">{link}</span>, line.slice(at + title.length)]} action={back} />;
}
