'use client';

/**
 * The chat as a whole page: the history rail with its projects, a tab for
 * each open conversation, a first screen of tiles over the composer, and the
 * side panels for the agent and the documents it makes. It holds no
 * conversations and calls no model. Render it inside a ChatProvider, which
 * brings both; its page (app/chat/page.tsx) does that with a scripted
 * conversation. This file is yours.
 *
 * The chat is the screen here, so it has no close and no full screen button.
 * For a chat that opens over another page, use ChatLauncher.
 */

import { useEffect, type ReactNode } from 'react';
import { ChatWidget, useChatWidget, useTakeoverViewport, type ChatWidgetProps } from 'rift-ds/chat';
import 'rift-ds/chat/chat.css';
import { Avatar } from 'rift-ds/components/Avatar/Avatar';
import styles from './ChatScreen.module.css';

export interface ChatScreenProps {
  /** The product's name, over the history and on the first screen. */
  name: string;
  /** The line under it on the first screen. */
  tagline: string;
  /** The person signed in, at the foot of the history. */
  person: { name: string; email: string };
  /** The tiles on the first screen. Call `ask` to send a message from one. */
  tiles?: (ask: (message: string) => void) => ReactNode;
  /** What `@` and `/` find in the composer. */
  mentions?: ChatWidgetProps['mentions'];
  /** The models a reader can pick from. Left out, there is no picker. */
  models?: ChatWidgetProps['models'];
  /** The agent's side panel. Left out, there is none. */
  agent?: ChatWidgetProps['agent'];
}

export function ChatScreen({ name, tagline, person, tiles, mentions, models, agent }: ChatScreenProps) {
  const { setOpen, send } = useChatWidget();
  // At a phone's width the history is a drawer and the tabs give way to the header.
  const phone = useTakeoverViewport();

  // The chat is the page, so it is open for as long as the page is.
  useEffect(() => setOpen(true), [setOpen]);

  return (
    <main className={styles.screen}>
      <ChatWidget
        layout="flush"
        backdrop="solid"
        fullscreenEnabled={false}
        closeEnabled={false}
        compact={phone}
        phone={phone}
        title={name}
        tagline={tagline}
        showStarters={false}
        fileAttachments
        mentions={mentions}
        models={models}
        widgets={tiles?.((message) => send(message))}
        widgetsLayout="scroll"
        widgetsWidth="wide"
        threads
        tabs={!phone}
        threadsProps={{
          logoText: name,
          defaultExpanded: true,
          collapsibleSections: true,
          profile: { name: person.name, meta: person.email, avatar: <Avatar name={person.name} size="md" /> },
        }}
        agent={agent}
        artifacts
      />
    </main>
  );
}
