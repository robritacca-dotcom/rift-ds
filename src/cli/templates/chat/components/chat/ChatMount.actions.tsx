'use client';

/**
 * The chat, mounted once, with the propose-and-confirm flow wired in.
 * Put your pages inside it in the root layout, <ChatMount>{children}</ChatMount>:
 * the panel sits last in the tab order and survives client-side navigation.
 * It posts to /api/chat: set ANTHROPIC_API_KEY and
 * CHAT_ENABLED=true in .env.local.
 *
 * Each request carries the page's path and, once, the confirmation a card's
 * Confirm marked (proposals/confirmation.ts), which the route rebuilds as untrusted
 * input. The cards are drawn by ACTION_RENDERERS.
 *
 * The chat follows the reader: text they highlight is what "this" means, and
 * with your pages inside, so are the rows
 * they tick in a DataTable. A tool reads it as `focus` in its second argument.
 */
import { Suspense, useCallback, useEffect, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { ChatLauncher, ChatProvider, ReaderFocusProvider } from 'rift-ds/chat';
import 'rift-ds/chat/chat.css';
import { CHAT_MODELS, DEFAULT_CHAT_MODEL } from './models';
import { confirmation } from './proposals/confirmation';
import { CardPresses } from './proposals/presses';
import { ACTION_RENDERERS } from './proposals/renderers';

/** What the widget says about itself. Edit freely. */
const WIDGET = {
  title: 'Assistant',
  tagline: 'What should change?',
  /* Each starter is one chip, and a chip never wraps: a label longer than 30
     characters (SUGGESTION_MAX_CHARS) is dropped, with a warning in
     development. Write a month or weekday short ("Oct", "Mon"). */
  starters: [
    { id: 'open', label: 'What is still open?' },
    { id: 'done', label: 'Mark the open items done' },
    { id: 'tidy', label: 'Archive what is done' },
  ],
  models: CHAT_MODELS,
  defaultModel: DEFAULT_CHAT_MODEL,
  disclaimer: 'Answers may be wrong. Changes wait for your Confirm.',
};

/* The address, read in a part of its own: Next knows it only once the page is
   asked for, and read any higher it would hold every page under the mount back
   from being built ahead. */
function PagePath({ onChange }: { onChange: (path: string) => void }) {
  const pathname = usePathname();
  useEffect(() => onChange(pathname), [onChange, pathname]);
  return null;
}

export function ChatMount({ children }: { children?: ReactNode }) {
  const [pathname, setPathname] = useState<string>();
  /* The note over the composer says what the chat is looking at. */
  const context = pathname ? { label: pathname === '/' ? 'Home' : pathname } : undefined;
  /* Read at each send, so the mark is taken by the one request it belongs
     to. A stable function: a new one would make a new transport. */
  const getContext = useCallback(
    () => JSON.stringify({ path: window.location.pathname, confirmation: confirmation.take() }),
    []
  );

  return (
    <ReaderFocusProvider page={pathname}>
      <Suspense>
        <PagePath onChange={setPathname} />
      </Suspense>
      {children}
      <ChatProvider getContext={getContext} renderers={ACTION_RENDERERS} followups="/api/chat/followups" feedback="/api/chat/feedback">
        <CardPresses>
          <ChatLauncher reserveSpace label={`Ask ${WIDGET.title}`} widget={{ ...WIDGET, context }} />
        </CardPresses>
      </ChatProvider>
    </ReaderFocusProvider>
  );
}
