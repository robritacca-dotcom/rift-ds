"use client";

/**
 * The top of a demo's Dashboard: the dashboard block's assistant greeting
 * (src/cli/templates/blocks/components/blocks/DashboardAssistant.tsx, the
 * recipe a consumer gets from `init block dashboard`) with what is the site's
 * own handed to it: the demo's mark, the demos' density, the merchant chat's
 * models with the day's locked ones, and one of the site's backgrounds as the
 * scene. The greeting, the composer, the starters and the stepping aside
 * while the chat is open beside the page are all the block's.
 *
 * Sending from here opens the chat full screen, as the demos always have.
 * The scene is one of the site's backgrounds by id, shown in dark mode only
 * and loaded on its own, so the page never waits for it. A page gives its
 * words, its starters and its scene; nothing else here is the page's.
 */

import { useChatWidget } from "rift-ds/chat";
import type { MentionSource } from "rift-ds/components/Mention/mentions";
import { useTemplateDensity } from "@/components/templates/TemplateShell/useTemplateLayout";
import { MERCHANT_CHAT_MODELS, MERCHANT_DEFAULT_MODEL } from "@/lib/chat-model";
import { backgroundEntry, NO_BACKGROUND, useBackgroundsShown, useSiteBackground } from "@/lib/shaders/background";
import { useShaderSceneModule } from "@/lib/shaders/lazy-scene";
import { DemoMark } from "./DemoMark";
import type { DemoRowId } from "./demoSwitcher";
import { DashboardAssistant } from "../../../../src/cli/templates/blocks/components/blocks/DashboardAssistant";
import styles from "./HomeAssistant.module.css";

export interface AssistantHomeProps {
  /** The page's name, kept for a screen reader in place of the header this stands in for. */
  title: string;
  /** Which demo this is, for its mark over the greeting. */
  demo: DemoRowId;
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

export function AssistantHome({ title, demo, tagline, description, assistant = "Rift AI", starters, mentions, scene, placeholder }: AssistantHomeProps) {
  const size = useTemplateDensity();
  const { modelPolicy } = useChatWidget();
  const backgroundsShown = useBackgroundsShown();
  const sceneOn = useSiteBackground() !== NO_BACKGROUND;
  /* The day's budget can lock a model; a locked pick falls back to the server's default, as in the panel. */
  const locked = modelPolicy?.locked ?? [];
  return (
    /* reach: control chat.message, control chat.model (the block's composer, starters and model picker) */
    <DashboardAssistant
      title={title}
      label={`Ask ${assistant}`}
      tagline={tagline}
      description={description}
      starters={starters}
      mentions={mentions}
      placeholder={placeholder}
      size={size}
      logo={<DemoMark demo={demo} />}
      models={MERCHANT_CHAT_MODELS.map(({ value, label, description: about }) => ({ value, label, description: about, disabled: locked.includes(value) }))}
      defaultModel={modelPolicy?.default ?? MERCHANT_DEFAULT_MODEL}
      scene={backgroundsShown && sceneOn && <Scene id={scene} />}
      fullScreen
    />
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
