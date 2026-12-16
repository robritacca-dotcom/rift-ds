"use client";

import { useEffect, useState, type ReactNode } from "react";
import { AiButton } from "rift-ds/components/AiButton/AiButton";
import { Button } from "rift-ds/components/Button/Button";
import { IconButton } from "rift-ds/components/IconButton/IconButton";
import { StatusDot } from "rift-ds/components/StatusDot/StatusDot";
import { SegmentedControl } from "rift-ds/components/SegmentedControl/SegmentedControl";
import { ThemeToggle } from "rift-ds/components/ThemeToggle/ThemeToggle";
import { HiddenBackground } from "@/components/BlurBackground/BlurBackground";
import BrandMark from "@/components/BrandMark/BrandMark";
import styles from "./McpButtonBench.module.css";

/** Every state the demo can see an MCP agent in. Thinking never reaches it. */
type McpState = "idle" | "working" | "waiting" | "done" | "error";
const STATES: McpState[] = ["idle", "working", "waiting", "done", "error"];

type Size = "default" | "compact";
type Mode = "light" | "dark";

type Host = { id: string; label: string; client: string | null; file?: string; hostClass: string };
const HOSTS: Host[] = [
  { id: "claude", label: "Claude", client: "Claude", file: "claude.svg", hostClass: styles.hostClaude },
  { id: "chatgpt", label: "ChatGPT", client: "ChatGPT", file: "chatgpt.svg", hostClass: styles.hostMono },
  { id: "cursor", label: "Cursor", client: "Cursor", file: "cursor.svg", hostClass: styles.hostMono },
  { id: "unnamed", label: "Unnamed", client: null, hostClass: styles.hostNone },
];
/* The matrix shows the three the owner named; the player offers Cursor too. */
const MATRIX_HOSTS = HOSTS.filter((host) => host.id !== "cursor");

type Option = { id: string; name: string; line: string; cost: string; className: string };
const OPTIONS: Option[] = [
  {
    id: "graphite",
    name: "A. Graphite",
    line: "The AI ring's shape and motion, in the page's own neutrals: a grey band with one bright highlight sweeping round. Reads as an agent, never as Rift's colour.",
    cost: "Smallest. A ring modifier on AiButton mapped to existing text and border tokens; no new tokens, one design.md paragraph.",
    className: styles.graphite,
  },
  {
    id: "host",
    name: "B. Host colour",
    line: "The ring in the host's brand colour: Claude's clay. ChatGPT and Cursor are black-and-white brands, so theirs falls back to the page's ink; an unnamed agent takes the neutral.",
    cost: "Low in the library (the existing ring hook, set per host), but the colours are off-token data the site keeps beside the host icons, one per mode. Only Claude gets a colour today.",
    className: styles.host,
  },
  {
    id: "status",
    name: "C. Status",
    line: "The ring speaks the status roles: neutral at rest, info while working, warning while waiting. Done and error are already status tones on every option.",
    cost: "Low: all status tokens exist. Risk: a resting ring in a status colour reads as an alert, and the info blue sits close to some themes' action colour.",
    className: styles.status,
  },
  {
    id: "orbit",
    name: "D. Orbit",
    line: "One lit arc circling a faint track, in the host's colour or the page's ink: something from outside orbiting the button, a different motion from Rift's full gradient.",
    cost: "Medium: a second ring recipe in AiButton (transparent stops, its own track), worth a design.md rule so it stays reserved for outside agents.",
    className: styles.orbit,
  },
];

/** The Connect panel's dot colour for each state (DOT in website/src/components/demos/ConnectPanel.tsx). */
const DOT = { idle: "positive", working: "info", waiting: "warning", done: "positive", error: "error" } as const;

/**
 * The agent's mark at the full icon size: its host's logo, a true circle so it
 * keeps a glyph's footprint, or, for an agent with no host logo, the Connect
 * panel's own StatusDot, in the same colour, pulsing only while the agent works or waits.
 */
function Logo({ host, state, size }: { host: Host; state: McpState; size: Size }) {
  if (!host.file)
    return (
      <span className={styles.dotSeat}>
        <StatusDot variant={DOT[state]} pulse={state === "working" || state === "waiting"} size={size === "compact" ? "sm" : "md"} decorative />
      </span>
    );
  return (
    <span className={styles.logo}>
      {/* eslint-disable-next-line @next/next/no-img-element -- a lab's fixed-size icon, not a content image */}
      <img src={`/demos/agents/${host.file}`} alt="" />
    </span>
  );
}

const WORDS: Record<McpState, string> = {
  idle: "is connected",
  working: "is working",
  waiting: "is waiting for you",
  done: "made a change",
  error: "hit a problem",
};

/** The MCP button: the real AiButton, its icon the logo, its ring the option's, its state named as a modifier. */
function McpButton({ option, host, state, size, iconOnly = false }: { option: Option; host: Host; state: McpState; size: Size; iconOnly?: boolean }) {
  const modifier =
    state === "working" ? "ds-ai-button--busy" : state === "done" ? "ds-ai-button--done" : state === "error" ? "ds-ai-button--error" : state === "waiting" ? styles.waiting : styles.idle;
  /* Done and error keep the library's own status tones on every option. */
  const ring = state === "done" || state === "error" ? "" : option.className;
  return (
    <AiButton
      label="MCP"
      aria-label={`${host.client ?? "An agent"} ${WORDS[state]} over MCP`}
      icon={<Logo host={host} state={state} size={size} />}
      size={size}
      iconOnly={iconOnly}
      tooltip={false}
      className={[styles.mcp, host.hostClass, ring, modifier].filter(Boolean).join(" ")}
    />
  );
}

/** The bar as the demo draws it: two icon neighbours, the MCP button, then the first-party Agent button. */
function Bar({ option, host, state, size, narrow = false }: { option: Option; host: Host; state: McpState; size: Size; narrow?: boolean }) {
  return (
    <div className={styles.bar}>
      <IconButton icon="search" label="Search" variant="tertiary" size={size} tooltip={false} />
      <IconButton icon="notifications" label="Activity" variant="tertiary" size={size} tooltip={false} />
      <span className={styles.spacer} />
      <McpButton option={option} host={host} state={state} size={size} iconOnly={narrow} />
      <AiButton label="Agent" icon={<BrandMark />} size={size} iconOnly={narrow} tooltip={false} state="idle" />
    </div>
  );
}

/* A run as the bar would see it: waiting on the person between two bursts of work. */
const CYCLE: McpState[] = ["idle", "working", "waiting", "working", "done", "idle", "working", "error"];

export function McpButtonBench() {
  const [hostId, setHostId] = useState("claude");
  const [size, setSize] = useState<Size>("default");
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(true);
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => setStep((current) => (current + 1) % CYCLE.length), 2400); // ds-allow(timing): a lab's demo cycle
    return () => clearInterval(timer);
  }, [playing]);
  const live = CYCLE[step];
  const host = HOSTS.find((entry) => entry.id === hostId) ?? HOSTS[0];

  return (
    <main className={styles.page}>
      <HiddenBackground />
      <header className={styles.head}>
        <div className={styles.titleRow}>
          <h1>MCP button</h1>
          <span className={styles.scrollX}>
            <ThemeToggle />
          </span>
        </div>
        <p>
          The demo&apos;s MCP button drawn as the real AiButton: the outside agent&apos;s logo at the full icon size in every
          state, and the state on the button itself, as the first-party Agent button carries its own. Four ring styles, so
          an outside agent at work never reads as Rift&apos;s own AI. The owner picked B, Host colour, with the status dot fallback and a still idle; it is
          now AiButton&apos;s own <code>logo</code> and <code>ringColor</code>, and this page keeps the comparison.
        </p>
      </header>

      <section className={styles.section} aria-label="Playing">
        <div className={styles.titleRow}>
          <h2>Playing: {live}</h2>
          <Button
            variant="secondary"
            size="compact"
            label={playing ? "Pause" : "Play"}
            iconLeft={playing ? "pause" : "play_arrow"}
            onClick={() => setPlaying(!playing)}
          />
        </div>
        <div className={styles.controls}>
          <span className={styles.scrollX}>
            <SegmentedControl aria-label="Agent" segments={HOSTS.map(({ id, label }) => ({ value: id, label }))} value={hostId} onValueChange={setHostId} />
          </span>
          <SegmentedControl
            aria-label="Size"
            segments={[
              { value: "default", label: "Default" },
              { value: "compact", label: "Compact" },
            ]}
            value={size}
            onValueChange={(value) => setSize(value as Size)}
          />
        </div>
        <div className={styles.players}>
          {OPTIONS.map((option) => (
            <div key={option.id} className={styles.player}>
              <h3>{option.name}</h3>
              <Bar option={option} host={host} state={live} size={size} />
              <Bar option={option} host={host} state={live} size={size} narrow />
            </div>
          ))}
        </div>
      </section>

      {OPTIONS.map((option) => (
        <section key={option.id} className={styles.section} aria-label={option.name}>
          <h2>{option.name}</h2>
          <p className={styles.line}>{option.line}</p>
          <p>
            <strong>To make real:</strong> {option.cost}
          </p>
          <div className={styles.matrix}>
            <span />
            {(["light", "dark"] as Mode[]).map((mode) => (
              <span key={mode} className={styles.colHead}>
                {mode}: Claude, ChatGPT, unnamed, then the narrow form beside Agent; default above compact
              </span>
            ))}
            {STATES.map((state) => (
              <Row key={state} state={state}>
                {(["light", "dark"] as Mode[]).map((mode) => (
                  <div key={mode} className={styles.cell} data-theme={mode}>
                    {(["default", "compact"] as Size[]).map((cellSize) => (
                      <div key={cellSize} className={styles.cellLine}>
                        {MATRIX_HOSTS.map((matrixHost) => (
                          <McpButton key={matrixHost.id} option={option} host={matrixHost} state={state} size={cellSize} />
                        ))}
                        <span className={styles.gap} />
                        {MATRIX_HOSTS.map((matrixHost) => (
                          <McpButton key={matrixHost.id} option={option} host={matrixHost} state={state} size={cellSize} iconOnly />
                        ))}
                        <AiButton label="Agent" icon={<BrandMark />} size={cellSize} iconOnly tooltip={false} />
                      </div>
                    ))}
                  </div>
                ))}
              </Row>
            ))}
          </div>
        </section>
      ))}

      <section className={styles.section} aria-label="What shipped">
        <h2>What shipping the host colour took</h2>
        <ul className={styles.list}>
          <li>
            <strong>AiButton:</strong> <code>logo</code> stopped drawing AgentStatusMark: the
            logo stays at the full icon size in every state and the state moves to the ring, as here. Waiting got a ring
            treatment of its own (held still, glow breathing) instead of the prompt glyph, the ring&apos;s colour became
            <code>ringColor</code>, and <code>state</code> keeps its announcer and <code>aria-busy</code>, which this lab skips by
            naming the modifiers itself.
          </li>
          <li>
            <strong>AppToolbar:</strong> the secondary action draws as an AiButton through its <code>agent</code> field (the
            logo, the state and the ring colour), keeping its Popover and its wide and narrow forms.
          </li>
          <li>
            <strong>The demo:</strong> <code>useConnectAction</code> passes the logo and state there, and AgentLogo
            dropped its PixelAvatar: an agent with no host logo wears the Connect panel&apos;s StatusDot, so the button and
            the panel show one mark. StatusDot is a true circle in every
            theme, so the dot here and the panel&apos;s are the same circle.
          </li>
          <li>
            <strong>design.md:</strong> the AiButton spec says which ring is first party and which is an outside agent&apos;s,
            and that neither is decorative.
          </li>
        </ul>
      </section>
    </main>
  );
}

function Row({ state, children }: { state: McpState; children: ReactNode }) {
  return (
    <>
      <span className={styles.rowHead}>{state}</span>
      {children}
    </>
  );
}
