'use client';

/**
 * The chat, and the notices for every change. Until a key is set it plays the
 * features' own prompts as a script: only the model is missing, so permissions,
 * changes, undo and the activity log are all real. Set ANTHROPIC_API_KEY,
 * CHAT_ENABLED=true and NEXT_PUBLIC_CHAT_DEMO=false to go live.
 */
import { useMemo, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { AppLive, createAppScript, promptsOf, scriptOf, useAppChatContext, useAppConnection } from 'rift-ds/app/client';
import { ChatLauncher, ChatProvider } from 'rift-ds/chat';
import 'rift-ds/chat/chat.css';
import { app } from '../../features';
import { CHAT_MODELS, DEFAULT_CHAT_MODEL } from './models';

const SCRIPTED = process.env.NEXT_PUBLIC_CHAT_DEMO !== 'false';

/* A script plays only the prompts that name their action, so it offers only those. */
const SCRIPT = SCRIPTED ? scriptOf(app) : [];
const STARTERS = SCRIPTED ? SCRIPT.map(({ prompt }) => prompt) : promptsOf(app).map(({ say }) => say);

const WIDGET = {
  title: app.assistant,
  tagline: 'What should change?',
  /* Each is one chip, from a feature's `prompts`: one longer than 30 characters is dropped, with a warning in development. */
  starters: STARTERS.map((say) => ({ id: say, label: say })),
  ...(SCRIPTED ? {} : { models: CHAT_MODELS, defaultModel: DEFAULT_CHAT_MODEL }),
  disclaimer: SCRIPTED ? (SCRIPT.length ? 'Playing a script until a model is connected.' : 'Answers once a model is connected.') : 'Answers may be wrong. Changes that matter wait for you.',
};

/**
 * The chat's state: the conversation, whether the panel is open, the model
 * picked. It goes around the shell, not inside it, so changing the shell's
 * mode, which redraws what the shell holds, never closes the chat or drops
 * what was said. AppFrame mounts it.
 */
export function ChatRoot({ children }: { children: ReactNode }) {
  const connection = useAppConnection();
  const script = useMemo(() => (SCRIPTED ? createAppScript(connection, SCRIPT) : undefined), [connection]);
  return (
    <ChatProvider transport={script} followups={SCRIPTED ? false : '/api/chat/followups'} feedback={SCRIPTED ? false : '/api/chat/feedback'}>
      {children}
    </ChatProvider>
  );
}

/** The chat's panel and its launcher, and the notices for every change. Inside the shell, under ChatRoot. */
export function ChatMount() {
  /* The composer names the page the next message is about, from the pages the app declares (features/index.ts). */
  const context = useAppChatContext(usePathname());
  const widget = useMemo(() => ({ ...WIDGET, context }), [context]);
  return (
    <>
      <ChatLauncher reserveSpace label={`Ask ${app.assistant}`} widget={widget} />
      <AppLive />
    </>
  );
}
