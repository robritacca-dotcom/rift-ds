'use client';

/**
 * The top of a dashboard with an assistant: a greeting over a composer and
 * one line of starters, centred, in place of a page header, with an optional
 * scene behind it. It is a second door to the one conversation, never a
 * second chat: the draft, the model and the messages are the chat's own, so
 * render it inside the ChatProvider the page's ChatLauncher sits in
 * (app/dashboard/page.tsx does both). Sending, or picking a starter, opens
 * that chat with the message in it.
 *
 * While the chat is open beside the page this steps aside, so there is never
 * more than one composer in view: it fades, the page's content rises into
 * its room and the scene drifts off behind (DashboardAssistant.module.css
 * times it, and the way back). It is hidden rather than unmounted, so closing
 * the chat hands focus back to the field the message was sent from.
 *
 * It holds no words of its own beyond the defaults below, and no data. This
 * file is yours.
 */

import { useRef, useState, type ReactNode } from 'react';
import { ChatWelcome, isBlockingQuestion, useChatWidget } from 'rift-ds/chat';
import 'rift-ds/chat/chat.css';
import { VisuallyHidden } from 'rift-ds/behaviors/VisuallyHidden';
import { Composer } from 'rift-ds/components/Composer/Composer';
import type { MentionSource } from 'rift-ds/components/Mention/mentions';
import { ModelPicker } from 'rift-ds/components/ModelPicker/ModelPicker';
import { PageBackdrop } from 'rift-ds/components/PageBackdrop/PageBackdrop';
import { PromptSuggestions } from 'rift-ds/components/PromptSuggestions/PromptSuggestions';
import styles from './DashboardAssistant.module.css';

/** How many starters the line holds: more would scroll, and the chat lists them all. */
const STARTERS_SHOWN = 3;

/** The longest a message waits for the chat's panel, in ms: one whose code is still loading gets it sent regardless. */
const PANEL_WAIT_MS = 1000;

/** Settles once the chat's composer is laid out; the panel loads when it is first opened, so it mounts a beat after. */
function chatComposerReady(): Promise<void> {
  const ready = () => document.querySelector('.ds-chat-widget__composer .ds-composer') !== null;
  return new Promise((resolve) => {
    const settle = () => {
      observer.disconnect();
      window.clearTimeout(timer);
      resolve();
    };
    const observer = new MutationObserver(() => ready() && settle());
    observer.observe(document.body, { childList: true, subtree: true });
    const timer = window.setTimeout(settle, PANEL_WAIT_MS);
    if (ready()) settle();
  });
}

/** A model the composer's picker offers: the chat's own list, with any the reader cannot pick now marked `disabled`. */
export interface DashboardAssistantModel {
  value: string;
  label: string;
  description: string;
  disabled?: boolean;
}

export interface DashboardAssistantProps {
  /** The page's name, kept for a screen reader in place of the header this stands in for. */
  title: string;
  /** The greeting, the large line. */
  tagline?: string;
  /** The line under it. */
  description?: ReactNode;
  /** The section's name for a screen reader. */
  label?: string;
  /** The page's starters, the same its chat lists: the first three are drawn, as one line of chips. */
  starters?: readonly { id: string; label: string }[];
  /** The starters' name for a screen reader. */
  startersLabel?: string;
  /** The composer's placeholder. */
  placeholder?: string;
  /** What `@` and `/` find in the composer. */
  mentions?: MentionSource[];
  /** The models a reader can pick from. Left out, there is no picker. */
  models?: readonly DashboardAssistantModel[];
  /** The model picked until the reader picks one, and whenever their pick is `disabled`. */
  defaultModel?: string;
  /** The product's mark, over the greeting. */
  logo?: ReactNode;
  /** A scene behind the greeting, such as a ShaderScene or a picture. It fades into the page at its edges. */
  scene?: ReactNode;
  /** The size of the composer and the chips. */
  size?: 'default' | 'compact';
  /** Opens the chat over the whole page from here, rather than beside it. */
  fullScreen?: boolean;
}

export function DashboardAssistant({
  title,
  tagline = 'How can we help today?',
  description,
  label = 'Ask the assistant',
  starters = [],
  startersLabel = 'Conversation starters',
  placeholder = 'Ask anything',
  mentions,
  models,
  defaultModel,
  logo,
  scene,
  size,
  fullScreen = false,
}: DashboardAssistantProps) {
  const { open, view, setOpen, setView, send, draft, setDraft, streaming, stop, turns, live, chosenModel, setChosenModel, returnFocusRef } = useChatWidget();
  const field = useRef<HTMLTextAreaElement | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const model = (models?.some((option) => option.value === chosenModel && !option.disabled) ? chosenModel : null) ?? defaultModel;

  /* Opens the chat, then sends, so the message plays the chat's own first-send motion. A typed message empties the field once it has gone; a starter leaves what was typed. */
  const ask = async (value: string, typed = false) => {
    returnFocusRef.current = field.current;
    if (fullScreen) setView('full');
    setOpen(true);
    /* A question waiting in the chat is answered on its card, so the message waits as the draft and the chat opens on the question. */
    if (isBlockingQuestion(turns[turns.length - 1], live !== null)) return;
    await chatComposerReady();
    if (send(value) && typed) setDraft('');
  };

  /* Full screen, the chat covers this; beside the page (or over it on a small screen) it would be a second composer. */
  const away = open && view === 'panel';
  /* It eases back in only after it has left: the page itself opens with it in place. */
  const [hasLeft, setHasLeft] = useState(away);
  if (away && !hasLeft) setHasLeft(true);

  return (
    <>
      <VisuallyHidden as="div">
        <h1>{title}</h1>
      </VisuallyHidden>
      <section className={styles.assistant} aria-label={label} hidden={away} inert={away} data-returning={hasLeft || undefined}>
        <PageBackdrop className={styles.backdrop} parallax scene={scene}>
          <div className={styles.greeting}>
            <ChatWelcome align="center" logo={logo} showGreeting={false} tagline={tagline} description={description} />
            <Composer
              ref={field}
              /* Over a scene the shell is glass, so the scene shows through it; on a plain page it is the solid shell. */
              glass={Boolean(scene)}
              size={size}
              className={styles.column}
              placeholder={placeholder}
              placeholderPreview={preview}
              value={draft}
              onValueChange={setDraft}
              onSubmit={(value) => void ask(value, true)}
              streaming={streaming}
              onStop={stop}
              mentions={mentions}
              /* The composer opens the page, so the list has the page under it to open over. */
              mentionPlacement="bottom"
              actions={models && models.length > 0 ? <ModelPicker size={size} models={[...models]} value={model} onValueChange={setChosenModel} /> : undefined}
            />
            {starters.length > 0 && (
              <PromptSuggestions
                className={styles.starters}
                size={size}
                layout="scroll"
                aria-label={startersLabel}
                suggestions={starters.slice(0, STARTERS_SHOWN)}
                onValueChange={(id) => void ask(starters.find((starter) => starter.id === id)?.label ?? id)}
                onPreviewChange={(starter) => setPreview(starter?.label ?? null)}
              />
            )}
          </div>
        </PageBackdrop>
      </section>
    </>
  );
}
