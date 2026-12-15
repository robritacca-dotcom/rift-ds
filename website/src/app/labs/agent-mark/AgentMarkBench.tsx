"use client";

import { useEffect, useState, type ReactNode } from "react";
import { AgentStatus } from "rift-ds/components/AgentStatus/AgentStatus";
import type { AgentStatusState } from "rift-ds/components/AgentStatus/AgentStatusPatterns";
import { Button } from "rift-ds/components/Button/Button";
import { SegmentedControl } from "rift-ds/components/SegmentedControl/SegmentedControl";
import { Table } from "rift-ds/components/Table/Table";
import { ThemeToggle } from "rift-ds/components/ThemeToggle/ThemeToggle";
import { HiddenBackground } from "@/components/BlurBackground/BlurBackground";
import styles from "./AgentMarkBench.module.css";

const STATES: AgentStatusState[] = ["idle", "thinking", "working", "waiting", "done", "error"];

/** Whether the Rift demo can tell an MCP agent is in this state, and from what. */
const SEEN: Record<AgentStatusState, { can: "Yes" | "Partly" | "No"; how: string }> = {
  idle: { can: "Partly", how: "The store knows the page paired; it does not record the agent's own calls, so it cannot tell an agent that joined from one that never did. Recording a last-seen time on every tool call would settle it." },
  thinking: { can: "No", how: "The agent's reasoning happens in its own app, between tool calls. Nothing reaches the demo until it calls a tool." },
  working: { can: "Partly", how: "A tool call that writes (a preview, a view to show, an apply, an undo) lands in the store. Reads leave no trace today, and a call is an instant, so working would be the moments around a call." },
  waiting: { can: "Yes", how: "A preview waiting to be applied is held in the store: the agent proposed a change and is waiting for the person to agree in its chat." },
  done: { can: "Yes", how: "An apply or undo lands in the store's log, with the agent's name." },
  error: { can: "No", how: "A refused or failed call (a limit, an expired preview, a bad filter) returns to the agent and is not kept. Recording the last failure in the store would show it." },
};

/** Placeholder hosts: a monogram each until the real marks are in. */
function Monogram({ initial }: { initial: string }) {
  return (
    <svg viewBox="0 0 24 24" className={styles.monogram}>
      <rect width="24" height="24" />
      <text x="12" y="16.5" textAnchor="middle">
        {initial}
      </text>
    </svg>
  );
}

/** A host's app icon, from public/demos/agents; AgentStatus clips it to a circle. */
// eslint-disable-next-line @next/next/no-img-element -- a lab's fixed-size icon, not a content image
const HostIcon = ({ file }: { file: string }) => <img src={`/demos/agents/${file}`} alt="" />;

const HOSTS: { value: string; label: string; logo: ReactNode }[] = [
  { value: "first-party", label: "First party", logo: null },
  { value: "claude", label: "Claude", logo: <HostIcon file="claude.svg" /> },
  { value: "chatgpt", label: "ChatGPT", logo: <HostIcon file="chatgpt.svg" /> },
  { value: "cursor", label: "Cursor", logo: <HostIcon file="cursor.svg" /> },
  { value: "other", label: "Any agent", logo: <Monogram initial="A" /> },
];

/* A run as the bar would see it: waiting on the person between two bursts of work. */
const CYCLE: AgentStatusState[] = ["idle", "thinking", "working", "waiting", "working", "done", "idle", "working", "error"];

export function AgentMarkBench() {
  const [host, setHost] = useState("claude");
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(true);
  useEffect(() => {
    if (!playing) return;
    /* A lab's demo pace, not a product timing. */
    const timer = setInterval(() => setStep((current) => (current + 1) % CYCLE.length), 2400); // ds-allow(timing): a lab's demo cycle
    return () => clearInterval(timer);
  }, [playing]);
  const live = CYCLE[step];
  const logo = HOSTS.find((entry) => entry.value === host)?.logo;

  return (
    <main className={styles.page}>
      <HiddenBackground />
      <header className={styles.head}>
        <div className={styles.titleRow}>
          <h1>Agent mark</h1>
          <ThemeToggle />
        </div>
        <p>
          AgentStatus with one prop changed: <code>logo</code>. The host&apos;s mark takes the dot matrix&apos;s seat and
          a ring round it carries the state; the label, its shimmer, the size and the placement are the same component.
        </p>
        <SegmentedControl
          aria-label="Agent"
          segments={HOSTS.map(({ value, label }) => ({ value, label }))}
          value={host}
          onValueChange={setHost}
        />
      </header>

      <section className={styles.section} aria-label="Playing">
        <h2>Playing</h2>
        <div className={styles.bar}>
          <AgentStatus state={live} logo={logo} />
          <span className={styles.barSpacer} />
          <Button variant="secondary" size="compact" label={playing ? "Pause" : "Play"} iconLeft={playing ? "pause" : "play_arrow"} onClick={() => setPlaying(!playing)} />
        </div>
      </section>

      <section className={styles.section} aria-label="Every state">
        <h2>Every state, first party and connected</h2>
        <div className={styles.pairs}>
          {STATES.map((state) => (
            <div key={state} className={styles.pair}>
              <AgentStatus state={state} />
              <AgentStatus state={state} logo={logo ?? HOSTS[1].logo} />
            </div>
          ))}
        </div>
      </section>

      <section className={styles.section} aria-label="Every variant">
        <h2>Every variant and size</h2>
        <div className={styles.pairs}>
          {(["inline", "bar", "pill"] as const).map((variant) => (
            <div key={variant} className={styles.pair}>
              <AgentStatus state={live} variant={variant} />
              <AgentStatus state={live} variant={variant} logo={logo ?? HOSTS[1].logo} />
              <AgentStatus state={live} variant={variant} size="compact" />
              <AgentStatus state={live} variant={variant} size="compact" logo={logo ?? HOSTS[1].logo} />
            </div>
          ))}
        </div>
      </section>

      <section className={styles.section} aria-label="What the demo can see">
        <h2>What the demo can see from an MCP agent today</h2>
        <Table
          bordered
          columns={[
            { key: "state", header: "State" },
            { key: "can", header: "Seen" },
            { key: "how", header: "From what" },
          ]}
          rows={STATES.map((state) => ({ id: state, cells: { state, can: SEEN[state].can, how: SEEN[state].how } }))}
        />
      </section>
    </main>
  );
}
