"use client";

/**
 * The agent pane's tabs on the live chat home, as Rift AI: what it did this
 * visit (the threads, read from the chat's own state), what it knows (the
 * published data behind its answers, counted from the registries), what it
 * can do (its tools, in plain words) and what it keeps about the visitor
 * (nothing). Every pane reads live state or published data; nothing here is
 * stored.
 */

import type { AgentRailTab } from "rift-ds/components/AgentRail/AgentRail";
import { EmptyState } from "rift-ds/components/EmptyState/EmptyState";
import { NotificationItem } from "rift-ds/components/NotificationCenter/NotificationCenter";
import { COMPONENT_COUNT } from "rift-ds/components/registry";
import { TOKEN_COUNT } from "rift-ds/tokens/registry";
import { useChatWidget } from "rift-ds/chat";
import { BLOCK_COUNT } from "@/data/blocks";
import { RELEASE_COUNT } from "@/data/release-log";
import { SKILL_COUNT } from "@/data/skills-registry";
import styles from "./ChatHome.module.css";

function ActivityPane() {
  const { threads } = useChatWidget();
  const rows = threads.groups.flatMap((group) => group.threads);
  if (rows.length === 0) {
    return (
      <EmptyState
        size="compact"
        icon="list"
        title="Nothing yet this visit"
        description="Each question you start shows here. Nothing is kept once you leave."
      />
    );
  }
  return (
    <div className={styles.paneGroup}>
      <p className={styles.paneHeading}>This visit</p>
      {rows.map((thread) => (
        <NotificationItem
          key={thread.id}
          title={thread.title}
          media={thread.id === threads.activeThreadId ? "chat_bubble" : "check_circle"}
          time={thread.id === threads.activeThreadId ? "Open" : undefined}
        >
          {thread.id === threads.activeThreadId ? "The conversation on screen" : "Answered"}
        </NotificationItem>
      ))}
    </div>
  );
}

function KnowledgePane() {
  return (
    <div className={styles.paneGroup}>
      <p className={styles.paneHeading}>Reads from</p>
      <NotificationItem title="Every page of the site" media="article">
        The docs, the foundations and the templates, as published
      </NotificationItem>
      <NotificationItem title={`${COMPONENT_COUNT} components`} media="widgets">
        Each one’s props, keys and look-alikes
      </NotificationItem>
      <NotificationItem title={`${TOKEN_COUNT} semantic tokens`} media="palette">
        Resolved in every theme and mode
      </NotificationItem>
      <NotificationItem title={`${RELEASE_COUNT} releases`} media="new_releases">
        The release log, newest first
      </NotificationItem>
      <NotificationItem title={`${SKILL_COUNT} skills and ${BLOCK_COUNT} blocks`} media="extension">
        What an agent or a new app starts from
      </NotificationItem>
    </div>
  );
}

function ToolsPane() {
  return (
    <div className={styles.paneGroup}>
      <p className={styles.paneHeading}>Can do</p>
      <NotificationItem title="Look up a component" media="data_object">
        Its exact props, types and defaults
      </NotificationItem>
      <NotificationItem title="Read the tokens" media="palette">
        Any category, in any theme
      </NotificationItem>
      <NotificationItem title="Chart the numbers" media="bar_chart">
        Opens beside the conversation
      </NotificationItem>
      <NotificationItem title="Ask you a question" media="help">
        When the answer depends on your pick
      </NotificationItem>
      <NotificationItem title="Draft feedback" media="edit_note">
        For you to read and send
      </NotificationItem>
    </div>
  );
}

function YouPane() {
  return (
    <EmptyState
      size="compact"
      icon="fingerprint"
      title="Nothing kept about you"
      description="Each exchange is kept for 30 days to improve answers, never under your name. A reload starts clean."
    />
  );
}

export const RIFT_AGENT_TABS: AgentRailTab[] = [
  { id: "activity", label: "Activity", icon: "list", content: <ActivityPane /> },
  { id: "knowledge", label: "Knowledge", icon: "menu_book", content: <KnowledgePane /> },
  { id: "tools", label: "Tools", icon: "build", content: <ToolsPane /> },
  { id: "you", label: "You", icon: "fingerprint", content: <YouPane /> },
];
