"use client";

/**
 * The live chat home: the site's own assistant, Rift AI, held full screen as
 * the chat home's takeover. The conversation is the docked site chat's,
 * through the same provider and route (/api/chat, its follow-ups and
 * feedback, its guardrails and its /privacy paragraph), and the widget
 * describes the same assistant (useSiteWidgetProps). What this screen adds,
 * all of it real:
 *
 *   - The board (RiftBoard) reads the system's own numbers from the
 *     registries and the release log, and every row asks about them.
 *   - Threads keep their conversations for the visit (the provider's
 *     `keepConversations`): switching back shows a thread's turns and the
 *     model is handed its history. Each is named from its first question.
 *     Nothing is stored, so a reload starts clean, as the site chat does.
 *   - Charts and reports: here, and only here (CHART_PAGES in
 *     lib/site-charts.ts), the route's make_chart draws a chart as a card in
 *     the conversation and make_report opens a report the model writes over
 *     the system's own data in the artifact panel (SiteReports.tsx).
 *   - The agent pane is Rift AI's (RiftAgentPanes): this visit's threads,
 *     what it reads, what it can do, and what it keeps (nothing).
 *
 * The frame is the demo form's (ChatHomeDemo.tsx), so the two forms share a
 * shell: a shader under the shaded-chat recipe, the rail's Appearance
 * section and its layout and backdrop levers. Here the shader is the site's
 * own background pick, with a Background row in the rail offering the same
 * list as the header's menu, None included (ChatHomeBackground.tsx). Text only, as the
 * site chat is: no attachments, and `@` mentions (riftMentions.ts) are words
 * in the message, so nothing but text reaches /api/chat.
 */

import { useEffect } from "react";
import { ChatWidget, SUGGESTION_MAX_CHARS, useChatWidget, useTakeoverViewport, type ThreadsOptions } from "rift-ds/chat";
import BrandMark from "@/components/BrandMark/BrandMark";
import { SiteChatProvider } from "@/components/SiteChat/SiteChatProvider";
import { useSiteWidgetProps } from "@/components/SiteChat/useSiteWidgetProps";
import shaded from "@/components/StagedShader/ShadedChat.module.css";
import { ASSISTANT_NAME } from "@/config/brand.generated";
import { AllTemplatesButton } from "../SidebarSwitchers/SidebarSwitchers";
import { useAppearanceRailSection } from "../TemplateShell/appearance-section";
import { useChatBackdrop, useTemplateLayout } from "../TemplateShell/useTemplateLayout";
import { ChatHomeShader, useBackgroundRailItem, useChatHomeBackground } from "./ChatHomeBackground";
import { RiftBoard } from "./RiftBoard";
import { RIFT_MENTIONS } from "./riftMentions";
import { RIFT_AGENT_TABS } from "./RiftAgentPanes";
import { SITE_CHART_CARDS, SITE_REPORT_RENDERERS } from "./SiteReports";
import styles from "./ChatHome.module.css";

/* A thread's name: its first question, cut at a word to fit a row. */
export function threadTitle(question: string): string {
  const text = question.replace(/\s+/g, " ").trim();
  if (!text) return "New conversation";
  if (text.length <= SUGGESTION_MAX_CHARS) return text;
  const cut = text.slice(0, SUGGESTION_MAX_CHARS - 1);
  const atWord = cut.slice(0, cut.lastIndexOf(" ")) || cut;
  return `${atWord.replace(/[\s,.;:!?]+$/, "")}…`;
}

const THREADS: ThreadsOptions = {
  keepConversations: true,
  pins: true,
  details: false,
  groups: [{ label: "This visit", threads: [] }],
  homeGroup: "This visit",
  nameThread: (_index, firstMessage) => threadTitle(firstMessage),
};

export default function ChatHomeLive() {
  return (
    <SiteChatProvider renderers={SITE_CHART_CARDS} artifactRenderers={SITE_REPORT_RENDERERS} threads={THREADS}>
      <ChatHomeLiveShell />
    </SiteChatProvider>
  );
}

function ChatHomeLiveShell() {
  const { setOpen, send, turns, live } = useChatWidget();
  const site = useSiteWidgetProps();
  const conversing = turns.length > 0 || Boolean(live);
  const takeover = useTakeoverViewport();
  const layout = useTemplateLayout("chat");
  const backdrop = useChatBackdrop();
  const appearance = useAppearanceRailSection({ scope: "chat" });
  /* The rail's Appearance section, with the site's background pick added. */
  const backgroundItem = useBackgroundRailItem();
  const { painted } = useChatHomeBackground();

  /* The chat is the page, so it is open for as long as the page is mounted. */
  useEffect(() => {
    setOpen(true);
  }, [setOpen]);

  return (
    <div className={styles.shell}>
      <div data-bg-hidden hidden />
      {/* With None picked there is no scene to show through, so the chat
          keeps its own surface rather than the shaded recipe's clear one. */}
      <div
        className={painted ? `${styles.ground} ${shaded.shaded}` : styles.ground}
        data-conversing={conversing ? "" : undefined}
      >
        {painted && (
          <div className={shaded.shader} aria-hidden="true">
            <div className={shaded.plate}>
              <div className={shaded.fill}>
                <ChatHomeShader />
              </div>
            </div>
            <div className={shaded.frost} />
          </div>
        )}
        <ChatWidget
          {...site}
          layout={layout}
          backdrop={backdrop}
          fullscreenEnabled={false}
          closeEnabled={false}
          compact={takeover}
          phone={takeover}
          tagline="Ask anything about the design system."
          showStarters={false}
          /* The page is the chat, so there is no page to name or highlight. */
          context={null}
          mentions={RIFT_MENTIONS}
          placeholder={`Ask ${ASSISTANT_NAME}`}
          composerGlass
          widgets={<RiftBoard onAsk={(prompt) => send(prompt)} />}
          widgetsLayout="scroll"
          widgetsWidth="wide"
          threads
          threadsProps={{
            logo: <BrandMark />,
            /* The chat's own name, so the header leaves the mark and name to
               the rail rather than drawing them twice. */
            logoText: ASSISTANT_NAME,
            defaultExpanded: true,
            collapsibleSections: true,
            sections: [{ ...appearance, items: [...appearance.items, backgroundItem] }],
            footerAction: <AllTemplatesButton />,
          }}
          agent={{
            defaultOpen: false,
            tabs: RIFT_AGENT_TABS,
            profile: { name: ASSISTANT_NAME, status: "Connected" },
          }}
          artifacts
        />
      </div>
    </div>
  );
}
