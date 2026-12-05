'use client';

import { useSyncExternalStore, type ReactNode } from 'react';
import {
  DEFAULT_GREETING_COPY,
  greetingFor,
  serverGreeting,
  subscribeClock,
  type GreetingCopy,
} from './greeting';

/**
 * The welcome screen's heading: an optional mark, the time-of-day greeting,
 * the large tagline and an optional paragraph, each one the host's to keep
 * or drop, aligned to the composer's leading edge or centred over it.
 * ChatWidget seats it over the empty thread and passes its own welcome props
 * through; a host that builds its own empty state can seat it anywhere the
 * widget's stylesheet is loaded.
 *
 * The greeting is read from the visitor's clock as a store, so prerendered
 * HTML never bakes in the build machine's hour: both lines that can carry it
 * reserve their height in CSS for the first paint, when it is still empty.
 */
export interface ChatWelcomeProps {
  /** A mark over the greeting: an image src, or a node drawn as given, such as an inline SVG that reads the theme's tokens. Null (the default) shows none. */
  logo?: string | ReactNode | null;
  /** Show the time-of-day greeting over the tagline. On by default. */
  showGreeting?: boolean;
  /** The greeting for each part of the visitor's day; a key left out keeps its English. Defaults to "Good morning", "Good afternoon" and "Good evening". */
  greetings?: Partial<GreetingCopy>;
  /** The large line under the greeting. An empty string leaves the line out. A function is handed the time-of-day greeting and returns the line, so the greeting can be the large line (`(greeting) => greeting`) or part of it; pair it with `showGreeting={false}` so the greeting is not said twice. Defaults to "How can I help you today?". */
  tagline?: string | ((greeting: string) => string);
  /** A paragraph under the tagline, in the body face: what the assistant can do, in a sentence or two. None by default. */
  description?: ReactNode;
  /** How the mark, greeting, tagline and paragraph align: `start` (the default) holds them to the leading edge, `center` centres them. */
  align?: 'start' | 'center';
}

export function ChatWelcome({
  logo = null,
  showGreeting = true,
  greetings,
  tagline = 'How can I help you today?',
  description,
  align = 'start',
}: ChatWelcomeProps) {
  /* The snapshot is a string, so a fresh closure per render is safe: the
     store compares what it returns, not the function. */
  const copy: GreetingCopy = { ...DEFAULT_GREETING_COPY, ...greetings };
  const greeting = useSyncExternalStore(
    subscribeClock,
    () => greetingFor(new Date().getHours(), copy),
    serverGreeting,
  );
  const hasLogo = logo != null && logo !== false;
  const hasDescription = description != null && description !== false && description !== '';

  return (
    <div
      className={`ds-chat-widget__greeting${align === 'center' ? ' ds-chat-widget__greeting--center' : ''}`}
    >
      {hasLogo && (
        <span className="ds-chat-widget__welcome-logo">
          {typeof logo === 'string' ? <img src={logo} alt="" /> : logo}
        </span>
      )}
      {/* Nameless by design: the widget cannot know who it is greeting,
          only when. */}
      {showGreeting && <p className="ds-chat-widget__hello">{greeting}</p>}
      {tagline && (
        <p className="ds-chat-widget__ask">
          {typeof tagline === 'function' ? (greeting ? tagline(greeting) : '') : tagline}
        </p>
      )}
      {hasDescription && <p className="ds-chat-widget__welcome-description">{description}</p>}
    </div>
  );
}
