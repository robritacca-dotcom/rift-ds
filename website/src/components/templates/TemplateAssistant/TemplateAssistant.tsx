"use client";

/**
 * The template screens' mock assistant: the library's chat, as a consumer
 * mounts it before there is a model. A ChatProvider over a scripted
 * transport (`scriptChat`, the package's canned conversation) and the
 * ChatLauncher panel, so a template's chat is the same component as the Rift
 * demo's and the site's: the same docked, overlay and takeover modes, the
 * same widen grip, the same room the shell recipe makes for it. Nothing here
 * restates the launcher.
 *
 * Each template passes its starters, a canned reply and its reasoning steps
 * for each, and the reply for anything typed. A starter routes by its label,
 * as a chip sends its label as the message. A screen with a live chat (merchant
 * sales, the Rift demo) mounts its own provider and ChatLauncher instead.
 *
 * The host owns the open state, as the toolbar's AI button toggles it; the
 * panel's own close hands it back through `onClose`.
 *
 * `placement="contained"` is for a host that seats the chat inside a frame of
 * its own (the mobile dashboard's phone): the widget alone, placed by the
 * host's `className`, with none of the launcher's viewport modes.
 */

import { APP_SHELL_CHAT_PLACEMENTS } from "@/lib/templateLayout";
import React from "react";
import { ChatLauncher, ChatProvider, scriptChat, useChatWidget, type ChatWidgetProps } from "rift-ds/chat";
import { deferComponent, usePreloadWhenIdle } from "rift-ds/behaviors/deferComponent";
import "rift-ds/chat/chat.css";
import { TemplateShellContext } from "../TemplateShell/context";

const noPreload = () => {};

export type TemplateAssistantSuggestion = { id: string; label: string };

/* A closed chat costs nothing: the contained widget loads once the page is
   idle or the chat opens, as ChatLauncher's does (design.md's Performance). */
const ContainedWidget = deferComponent<ChatWidgetProps>(() => import("rift-ds/chat").then((module) => module.ChatWidget));

/** The reasoning an answer shows when its template gives none. */
const DEFAULT_REASONING = ["Reading the question", "Checking the numbers on this page", "Drafting the answer"];

export interface TemplateAssistantProps {
  /** Whether the panel is open; the host owns the open state. */
  open: boolean;
  /** Fired when the panel closes itself (its close control, Escape, the scrim). */
  onClose: () => void;
  /** The conversation's name in the panel header, e.g. "Boardline AI". */
  title: string;
  /** The welcome invitation under the greeting, naming what to ask about. */
  askLine?: string;
  /** Conversation starters; each id keys into `replies` and `reasoning`. */
  suggestions?: TemplateAssistantSuggestion[];
  /** Canned answers by suggestion id. */
  replies?: Record<string, string>;
  /** The answer for anything typed rather than tapped. */
  fallback?: string;
  /** The reasoning steps an answer shows first, by suggestion id; a general three otherwise. */
  reasoning?: Record<string, string[]>;
  /** One caption line under the composer. */
  disclaimer?: string;
  /** With `placement="contained"`: the class that places the chat in the host's frame. */
  className?: string;
  /** `viewport` (the default) is the launcher's dock, overlay and takeover. `contained` seats the widget in the host's own frame. */
  placement?: "viewport" | "contained";
  /** ChatLauncher's `surface`. Defaults to the enclosing TemplateShell's layout: `flush` and `inset` for those, `raised` for floating. */
  surface?: "raised" | "inset" | "flush";
}

/** Keeps the provider's open state and the host's in step, both ways. */
function OpenSync({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { open: shown, setOpen } = useChatWidget();
  React.useEffect(() => {
    setOpen(open);
  }, [open, setOpen]);
  const wasShown = React.useRef(shown);
  React.useEffect(() => {
    if (wasShown.current && !shown && open) onClose();
    wasShown.current = shown;
  }, [shown, open, onClose]);
  return null;
}

export default function TemplateAssistant({
  open,
  onClose,
  title,
  askLine,
  suggestions = [],
  replies = {},
  fallback = "",
  reasoning,
  disclaimer,
  className,
  placement = "viewport",
  surface: surfaceProp,
}: TemplateAssistantProps) {
  const shellLayout = React.useContext(TemplateShellContext);
  usePreloadWhenIdle(placement === "contained" ? ContainedWidget.preload : noPreload);
  const surface = surfaceProp ?? (shellLayout === "inset" ? "inset" : shellLayout === "flush" ? "flush" : "raised");

  /* The canned conversation, routed by each starter's label. */
  const transport = React.useMemo(() => {
    const steps = (id?: string) => ((id && reasoning?.[id]) || DEFAULT_REASONING).map((status) => ({ status }));
    const script = scriptChat();
    for (const { id, label } of suggestions) script.user(label).assistant(replies[id] || fallback, { steps: steps(id) });
    if (fallback) script.fallback(fallback, { steps: steps() });
    return script.transport();
  }, [suggestions, replies, fallback, reasoning]);

  const widget = {
    title,
    starters: suggestions,
    welcomeDescription: askLine,
    disclaimer,
  };

  return (
    <ChatProvider transport={transport} followups={false} feedback={false} placements={APP_SHELL_CHAT_PLACEMENTS}>
      <OpenSync open={open} onClose={onClose} />
      {placement === "contained" ? (
        open && (
          <div className={className}>
            <ContainedWidget.Component {...widget} compact fullscreenEnabled={false} placementEnabled={false} />
          </div>
        )
      ) : (
        <ChatLauncher fab={false} label={title} widget={widget} surface={surface} />
      )}
    </ChatProvider>
  );
}
