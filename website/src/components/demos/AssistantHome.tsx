"use client";

/**
 * The top of a demo's Dashboard, as one recipe: the assistant's greeting over
 * a composer and the page's starters, centred, in place of a page header, with
 * a scene behind it. It is a second door to the one conversation, not a second
 * chat: the draft and the model are the panel's own (ChatProvider holds them),
 * and sending, or picking a starter, opens the chat full screen with the
 * message in it.
 *
 * While the chat is open beside the page this steps aside, so there is never
 * more than one composer in view: it fades, the page's content rises into its
 * room and the scene drifts off behind (HomeAssistant.module.css times it, and
 * the way back). It is hidden rather than unmounted, so closing the chat hands
 * focus back to the field the message was sent from.
 *
 * The scene is one of the site's backgrounds by id, shown in dark mode only
 * and loaded on its own, so the page never waits for it. A page gives its
 * words, its starters and its scene; nothing else here is the page's.
 */

import { useRef, useState } from "react";
import { ChatWelcome, isBlockingQuestion, useChatWidget } from "rift-ds/chat";
import { VisuallyHidden } from "rift-ds/behaviors/VisuallyHidden";
import { Composer } from "rift-ds/components/Composer/Composer";
import type { MentionSource } from "rift-ds/components/Mention/mentions";
import { ModelPicker } from "rift-ds/components/ModelPicker/ModelPicker";
import { PageBackdrop } from "rift-ds/components/PageBackdrop/PageBackdrop";
import { PromptSuggestions } from "rift-ds/components/PromptSuggestions/PromptSuggestions";
import BrandMark from "@/components/BrandMark/BrandMark";
import { useTemplateDensity } from "@/components/templates/TemplateShell/useTemplateLayout";
import { MERCHANT_CHAT_MODELS, MERCHANT_DEFAULT_MODEL } from "@/lib/chat-model";
import { backgroundEntry, NO_BACKGROUND, useBackgroundsShown, useSiteBackground } from "@/lib/shaders/background";
import { useShaderSceneModule } from "@/lib/shaders/lazy-scene";
import styles from "./HomeAssistant.module.css";

/** The longest a message waits for the chat's panel, in ms: one whose code is still loading gets it sent regardless. */
const PANEL_WAIT_MS = 1000;

/** Settles once the chat's composer is laid out; the panel is a deferred component, so it mounts a beat after it opens. */
function chatComposerReady(): Promise<void> {
  const ready = () => document.querySelector(".ds-chat-widget__composer .ds-composer")?.getBoundingClientRect() !== undefined;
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

export interface AssistantHomeProps {
  /** The page's name, kept for a screen reader in place of the header this stands in for. */
  title: string;
  /** The greeting, and the line under it. */
  tagline: string;
  description: string;
  /** What the assistant is called, for the section's name. */
  assistant?: string;
  /** The page's starters, drawn as one line of chips: the same its chat panel lists. */
  starters: readonly { id: string; label: string }[];
  /** The app's records behind an @ in the composer. */
  mentions?: MentionSource[];
  /** One of the site's backgrounds, by id (lib/shaders/background). */
  scene: string;
  placeholder?: string;
}

export function AssistantHome({ title, tagline, description, assistant = "Rift AI", starters, mentions, scene, placeholder = "Ask anything" }: AssistantHomeProps) {
  const size = useTemplateDensity();
  const { open, view, setOpen, setView, send, draft, setDraft, streaming, stop, turns, live, chosenModel, setChosenModel, modelPolicy, returnFocusRef } = useChatWidget();
  const field = useRef<HTMLTextAreaElement | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const backgroundsShown = useBackgroundsShown();
  const sceneOn = useSiteBackground() !== NO_BACKGROUND;
  /* The day's budget can lock a model; a locked pick falls back to the server's default, as in the panel. */
  const locked = modelPolicy?.locked ?? [];
  const model = chosenModel && !locked.includes(chosenModel) ? chosenModel : (modelPolicy?.default ?? MERCHANT_DEFAULT_MODEL);
  /* Opens the chat full screen, then sends, so the message plays the chat's own first-send motion. A typed message empties the field once it has gone; a starter leaves what was typed. */
  const ask = async (value: string, typed = false) => {
    returnFocusRef.current = field.current;
    setView("full");
    setOpen(true);
    /* A question waiting in the chat is answered on its card, so the message waits as the draft and the chat opens on the question. */
    if (isBlockingQuestion(turns[turns.length - 1], live !== null)) return;
    await chatComposerReady();
    if (send(value) && typed) setDraft("");
  };
  const away = open && view === "panel";
  /* It eases back in only after it has left: the page itself opens with it in place. */
  const [hasLeft, setHasLeft] = useState(away);
  if (away && !hasLeft) setHasLeft(true);
  return (
    <>
      <VisuallyHidden as="div">
        <h1>{title}</h1>
      </VisuallyHidden>
      <section className={styles.assistant} aria-label={`Ask ${assistant}`} hidden={away} inert={away} data-returning={hasLeft || undefined}>
        <PageBackdrop className={styles.backdrop} parallax scene={backgroundsShown && sceneOn && <Scene id={scene} />}>
          <div className={styles.greeting}>
            <ChatWelcome align="center" logo={<BrandMark />} showGreeting={false} tagline={tagline} description={description} />
            <Composer /* reach: control chat.message */
              ref={field}
              /* On the scene (dark mode, with a background picked) the shell is glass, so the scene shows through it; on a plain page it is the solid shell. */
              glass={backgroundsShown && sceneOn}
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
              actions={<ModelPicker /* reach: control chat.model */ size={size} models={MERCHANT_CHAT_MODELS.map(({ value, label, description: about }) => ({ value, label, description: about, disabled: locked.includes(value) }))} value={model} onValueChange={setChosenModel} />}
            />
            <PromptSuggestions /* reach: control chat.message */ className={styles.starters} size={size} layout="scroll" aria-label="Conversation starters" suggestions={starters.slice(0, 3)} onValueChange={(id) => void ask(starters.find((starter) => starter.id === id)?.label ?? id)} onPreviewChange={(starter) => setPreview(starter?.label ?? null)} />
          </div>
        </PageBackdrop>
      </section>
    </>
  );
}

/* The scene, tuned as the site tunes it behind a page's title, once its module has arrived. PageBackdrop's mask is the only fade, so the scene's own are off. */
function Scene({ id }: { id: string }) {
  const entry = backgroundEntry(id);
  const { module } = useShaderSceneModule(true);
  if (!entry?.scene) return null;
  return (
    <>
      {module && <module.ShaderScene className={styles.scene} scene={entry.scene} params={entry.page?.params} passes={{ ...entry.page?.passes, fadeTop: { on: false }, fadeBottom: { on: false } }} aria-hidden="true" />}
      {/* The site's shader loader until the first frame: the scene's own status, read in the stylesheet, ends it. */}
      <span className={`blur-shimmer ${styles.loader}`} data-loading="true" aria-hidden="true" />
    </>
  );
}
