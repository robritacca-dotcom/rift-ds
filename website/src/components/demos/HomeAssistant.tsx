"use client";

/**
 * The top of the Rift demo's Home: Rift AI's greeting over a composer and the
 * page's starters, centred, in place of a page header. It is a second door to the one conversation, not a
 * second chat: the draft, the model and the starters drawn are
 * the panel's own (ChatProvider and MerchantChat hold them), and sending, or
 * picking a starter, opens the panel full screen with the message in it.
 *
 * The visitor's background lies behind it (PageBackdrop), the one the rail's
 * Background row picks: it dissolves into the page on every side and leaves more
 * slowly than the figures that pass over it. In dark mode only, the site's rule
 * for its backgrounds, and loaded on its own, so the page never waits for it.
 *
 * While the panel is open beside the page this steps aside, so there is never
 * more than one composer in view: it fades, the page rises into its room and the
 * background drifts off behind (the stylesheet times it, and the way back). It is
 * hidden rather than unmounted, so closing
 * the chat can hand focus back to the field the message was sent from.
 */

import { useRef, useState } from "react";
import { ChatWelcome, isBlockingQuestion, pickStarters, useChatWidget, type Starter } from "rift-ds/chat";
import { VisuallyHidden } from "rift-ds/behaviors/VisuallyHidden";
import { Composer } from "rift-ds/components/Composer/Composer";
import { ModelPicker } from "rift-ds/components/ModelPicker/ModelPicker";
import { PageBackdrop } from "rift-ds/components/PageBackdrop/PageBackdrop";
import { PromptSuggestions } from "rift-ds/components/PromptSuggestions/PromptSuggestions";
import { ShaderField } from "rift-ds/components/ShaderField/ShaderField";
import BrandMark from "@/components/BrandMark/BrandMark";
import { MERCHANT_WELCOME, useMerchantChatContext } from "@/components/templates/MerchantSales/MerchantChat";
import { useTemplateDensity } from "@/components/templates/TemplateShell/useTemplateLayout";
import { shaderBackground } from "@/data/shader-background";
import { backgroundEntry, useBackgroundsShown, useSiteBackground, type SiteBackgroundEntry } from "@/lib/shaders/background";
import { useShaderSceneModule } from "@/lib/shaders/lazy-scene";
import styles from "./HomeAssistant.module.css";

/** The longest a message waits for the panel, in ms: one whose code is still loading gets it sent regardless. */
const PANEL_WAIT_MS = 1000;

/** Settles once the panel's composer is laid out; the panel is a deferred component, so it mounts a beat after it opens. */
function chatComposerReady(): Promise<void> {
  /* Measured, so the welcome's layout is where the composer's own glide starts from. */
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

export function HomeAssistant({ title, pool, poolKey }: { title: string; /** The page's starters, and the key the panel draws them by. */ pool: Starter[]; poolKey: string }) {
  const { open, setOpen, view, setView, draft, setDraft, send, stop, streaming, turns, live, chosenModel, setChosenModel, modelPolicy, returnFocusRef, starterSeed } = useChatWidget();
  /* Sent with the message but not named on this composer: it stands on the page it would name. The chat's own composer keeps the note. */
  const context = useMerchantChatContext(title);
  /* The rail's Density row sizes it, as it does the panel's composer. */
  const density = useTemplateDensity();
  const field = useRef<HTMLTextAreaElement | null>(null);

  /* The day's budget can lock a model; a locked pick falls back to the server's default, as in the panel. */
  const locked = modelPolicy?.locked ?? [];
  const model = chosenModel && !locked.includes(chosenModel) ? chosenModel : (modelPolicy?.default ?? MERCHANT_WELCOME.defaultModel);

  const backgroundsShown = useBackgroundsShown();
  const background = backgroundEntry(useSiteBackground());
  const starters = pickStarters(pool, starterSeed, poolKey);

  /* Opens the chat full screen, then sends: a new chat opens on its welcome, so the message plays the chat's own first-send motion
     as the panel fades in, the composer settling from the middle to the foot. A typed message empties the field once it has gone, a
     starter leaves what was typed. */
  const ask = async (value: string, typed = false) => {
    returnFocusRef.current = field.current;
    const content = context.sent ? context.sent() : undefined;
    setView("full");
    setOpen(true);
    /* A question waiting in the chat is answered on its card, so the message waits as the draft and the chat opens on the question. */
    if (isBlockingQuestion(turns[turns.length - 1], live !== null)) return;
    await chatComposerReady();
    if (send(value, { content, keepContext: true }) && typed) setDraft("");
  };

  const away = open && view === "panel";
  /* It eases back in only after it has left: the page itself opens with it in place. */
  const [hasLeft, setHasLeft] = useState(away);
  if (away && !hasLeft) setHasLeft(true);

  return (
    <>
      {/* The page keeps its name for a screen reader, whichever form the top takes. */}
      <VisuallyHidden as="div">
        <h1>{title}</h1>
      </VisuallyHidden>
      <section className={styles.assistant} aria-label="Ask Rift AI" hidden={away} inert={away} data-returning={hasLeft || undefined}>
        <PageBackdrop className={styles.backdrop} parallax scene={backgroundsShown && background && !background.off && <HomeScene key={background.id} entry={background} />}>
          <div className={styles.greeting}>
            <ChatWelcome align="center" logo={<BrandMark />} showGreeting={false} tagline={MERCHANT_WELCOME.tagline} description={MERCHANT_WELCOME.description} />
            <Composer
              ref={field}
              size={density}
              className={styles.column}
              placeholder={MERCHANT_WELCOME.placeholder}
              value={draft}
              onValueChange={setDraft}
              onSubmit={(value) => void ask(value, true)}
              streaming={streaming}
              onStop={stop}
              actions={
                <ModelPicker
                  size={density}
                  models={MERCHANT_WELCOME.models.map(({ value, label, description }) => ({ value, label, description, disabled: locked.includes(value) }))}
                  value={model}
                  onValueChange={setChosenModel}
                />
              }
            />
            <PromptSuggestions
              className={styles.starters}
              size={density}
              /* One line of chips, not the panel's numbered list, so the figures start higher on the page. */
              layout="wrap"
              aria-label="Conversation starters"
              suggestions={starters}
              onValueChange={(label) => void ask(label)}
            />
          </div>
        </PageBackdrop>
      </section>
    </>
  );
}

/**
 * The picked background, tuned as the site tunes it behind a page's title: a
 * library scene once its module has arrived, or the site's field. PageBackdrop's
 * mask is the only fade, so the scene's own are off.
 */
function HomeScene({ entry }: { entry: SiteBackgroundEntry }) {
  const { module } = useShaderSceneModule(entry.scene !== undefined);
  if (!entry.scene) return <ShaderField className={styles.scene} params={shaderBackground.params} blobs={shaderBackground.blobs} />;
  return (
    module && (
      <module.ShaderScene
        className={styles.scene}
        scene={entry.scene}
        params={entry.page?.params}
        passes={{ ...entry.page?.passes, fadeTop: { on: false }, fadeBottom: { on: false } }}
        aria-hidden="true"
      />
    )
  );
}
