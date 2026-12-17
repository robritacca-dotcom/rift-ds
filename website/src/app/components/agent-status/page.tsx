"use client";

import React, { useState } from "react";
import PageBreadcrumb from "@/components/PageBreadcrumb/PageBreadcrumb";
import { AgentStatus, AgentStatusMark } from "rift-ds/components/AgentStatus/AgentStatus";
import { agentStatusPatterns } from "rift-ds/components/AgentStatus/AgentStatusPatterns";
import type { AgentStatusState } from "rift-ds/components/AgentStatus/AgentStatusPatterns";
import { agentRingProps } from "rift-ds/components/AgentStatus/AgentRing";
import { Avatar } from "rift-ds/components/Avatar/Avatar";
import { PixelAvatar } from "rift-ds/components/PixelAvatar/PixelAvatar";
import { Button } from "rift-ds/components/Button/Button";
import { Reasoning } from "rift-ds/components/Reasoning/Reasoning";
import { Input } from "rift-ds/components/Input/Input";
import { SegmentedControl } from "rift-ds/components/SegmentedControl/SegmentedControl";
import { Table } from "rift-ds/components/Table/Table";
import { SectionTitle } from "rift-ds/components/SectionTitle/SectionTitle";
import PageLinks from "../../../components/PageLinks/PageLinks";
import styles from "./page.module.css";
import ComponentInstallStrip from "@/components/ComponentInstallStrip/ComponentInstallStrip";


/** "fill-sweep" → "Fill sweep" */
const prettyPattern = (pattern: string) =>
  pattern.charAt(0).toUpperCase() + pattern.slice(1).replace(/-/g, " ");

/** The core accent ramps, in the order design.md lists them. */
const accentRamps = [
  ["coral", "Coral"],
  ["amber", "Amber"],
  ["gold", "Gold"],
  ["mint", "Mint"],
  ["cobalt", "Cobalt"],
  ["violet", "Violet"],
] as const;

/* Each state has an icon, so the switch folds to icons where its words do not fit. */
const RING_STATES: { value: AgentStatusState; label: string; icon: string }[] = [
  { value: "idle", label: "Idle", icon: "radio_button_unchecked" },
  { value: "thinking", label: "Thinking", icon: "psychology" },
  { value: "working", label: "Working", icon: "autorenew" },
  { value: "waiting", label: "Waiting", icon: "front_hand" },
  { value: "done", label: "Done", icon: "check_circle" },
  { value: "error", label: "Error", icon: "error" },
];

/* The mark's states, in AgentStatus's order. */
/** A stand-in for a connected agent's own mark: a generic agent glyph on the inverse fill. */
/* A real host's mark, as an app shows the agent connected to it (the demo's
   own copies of the hosts' icons, each shown beside that host's name). */
function HostLogo({ file }: { file: "claude.svg" | "chatgpt.svg" }) {
  // eslint-disable-next-line @next/next/no-img-element -- a fixed-size icon in the mark's seat, not a content image
  return <img src={`/demos/agents/${file}`} alt="" />;
}

const MARK_STATES: { value: AgentStatusState; label: string }[] = [
  { value: "idle", label: "Idle" },
  { value: "thinking", label: "Thinking" },
  { value: "working", label: "Working" },
  { value: "waiting", label: "Waiting" },
  { value: "done", label: "Done" },
  { value: "error", label: "Error" },
];

const RING_COLUMNS = [
  { key: "invoice", header: "Invoice" },
  { key: "client", header: "Client" },
  { key: "amount", header: "Amount", align: "end" as const },
];

const RING_ROWS = [
  { id: "1", cells: { invoice: "INV-1042", client: "Northwind", amount: "$1,200" } },
  { id: "2", cells: { invoice: "INV-1043", client: "Halden & Co", amount: "$860" } },
];

/* The ring's demo: one state, three targets of different shapes. */
function RingDemo() {
  const [state, setState] = useState<AgentStatusState>("working");
  /* A re-pick of done or error replays its beat: the key remounts the targets. */
  const [run, setRun] = useState(0);
  const ring = agentRingProps(state === "idle" ? null : state);
  return (
    <>
      <SegmentedControl
        segments={RING_STATES}
        value={state}
        onValueChange={(v) => {
          setState(v as AgentStatusState);
          setRun((r) => r + 1);
        }}
        size="compact"
        aria-label="Ring state"
        collapse
      />
      <div key={run} className={styles.ringTargets}>
        <div {...ring} className={`${ring.className} ${styles.ringSection}`}>
          <p className={styles.ringSectionTitle}>A section</p>
          <p className={styles.demoText}>
            Any block the agent is rewriting, from a paragraph to a whole
            settings group.
          </p>
        </div>
        <div {...ring} className={`${ring.className} ${styles.ringField}`}>
          <Input aria-label="Billing email" defaultValue="accounts@northwind.test" />
        </div>
        <div {...ring} className={`${ring.className} ${styles.ringTable}`}>
          <Table columns={RING_COLUMNS} rows={RING_ROWS} size="compact" bordered />
        </div>
      </div>
    </>
  );
}

export default function AgentStatusPage() {
  return (
    <div className={styles.dsContent}>
      <PageBreadcrumb />
      <div className={`${styles.pageHeader} animate-in`}>
        <h1 className={styles.pageTitle}>Agent status</h1>
        <PageLinks storybookPath="/?path=/docs/components-agentstatus--docs" />
      </div>

      <div className={`${styles.introSection} animate-in animate-delay-1`}>
        <p className={styles.subDisplay}>What the agent is doing, right now</p>
        <p className={styles.introBody}>
          A dot-matrix indicator beside a line of status text. An agent
          spends most of its time in a state a person cannot see, so the
          indicator has one job: make the difference between working,
          waiting on you, and finished legible at a glance.
        </p>
      </div>

      {/* States */}
      <section className={styles.section}>
        <SectionTitle title="States" />
        <p className={styles.demoText}>
          Six states. The three working states are deliberately monochrome
          and colour is held back for the states where it means something:
          waiting on a person, finished, failed. Those three also draw a
          glyph of their own in the dots: a prompt with a breathing cursor,
          a tick and a cross, so the shape says which it is before the
          colour does. Waiting takes the warning status colour, done the
          positive one and error the error one.
        </p>
        <div className={styles.stack}>
          <AgentStatus state="idle" />
          <AgentStatus state="thinking" />
          <AgentStatus state="working" label="Reading 14 files" />
          <AgentStatus state="waiting" label="Waiting for approval" />
          <AgentStatus state="done" label="Finished in 4s" />
          <AgentStatus state="error" label="Tool call failed" />
        </div>
      </section>

      {/* In this site's chat */}
      <section className={styles.section}>
        <SectionTitle title="In this site&rsquo;s chat" />
        <p className={styles.demoText}>
          This site&rsquo;s own chat wears it on every reply. The line above
          each answer is a Reasoning summary drawn by an AgentStatus: while
          the model works the dots run and the label names the step, and
          when the answer lands the dots draw the tick in the positive
          colour and the label settles to how long it thought, such as
          &ldquo;Thought for 4s&rdquo;. A reply that fails draws the cross
          instead, and a reply holding a card that waits on your Confirm
          shows the waiting prompt until you answer it.
        </p>
        <div className={styles.stack}>
          <Reasoning
            streaming
            summaryOnly
            summary={<AgentStatus state="working" label="Reading the site" />}
          />
          <Reasoning
            summaryOnly
            summary={<AgentStatus state="waiting" label="Waiting for your approval" />}
          />
          <Reasoning
            summaryOnly
            summary={<AgentStatus state="done" label="Thought for 4s" />}
          />
        </div>
      </section>

      {/* Patterns */}
      <section className={styles.section}>
        <SectionTitle title="Patterns" />
        <p className={styles.demoText}>
          Named choreographies over one 4×3 grid. Each dot is told
          which of the cycle&apos;s twelve slots it lights in, and the dots a
          pattern never lights opt out entirely, so a pattern is a
          sequence of numbers rather than its own animation. One grid and
          one cycle length means switching pattern never changes the
          indicator&apos;s footprint or its rhythm.
        </p>
        <div className={styles.patternGrid}>
          {agentStatusPatterns.map((pattern) => (
            <AgentStatus key={pattern} pattern={pattern}>
              <span className={styles.patternPrefix}>Agent</span>{" "}
              {prettyPattern(pattern)}
            </AgentStatus>
          ))}
        </div>
      </section>

      {/* The square mark */}
      <section className={styles.section}>
        <SectionTitle title="The square mark" />
        <p className={styles.demoText}>
          AgentStatusMark is the same dots at icon size, for a slot where
          a glyph would sit: a button&rsquo;s icon, a tab, a list row. The
          grid is a 4×4 square sized by the icon scale and inset to a
          Material Symbol&rsquo;s live area, so it swaps with a glyph
          without moving or reading larger than it. Every pattern above is
          redrawn for the square on the same twelve-slot cycle, and the
          states and colours are AgentStatus&rsquo;s. Orbit is the default,
          and the one AI button shows while it works; waiting, done and
          error draw the same three glyphs here.
        </p>
        <div className={styles.patternGrid}>
          {agentStatusPatterns.map((pattern) => (
            <span key={pattern} className={styles.markItem}>
              <AgentStatusMark pattern={pattern} />
              <span>
                <span className={styles.patternPrefix}>Mark</span>{" "}
                {prettyPattern(pattern)}
              </span>
            </span>
          ))}
        </div>
        <div className={styles.markStates}>
          {MARK_STATES.map(({ value, label }) => (
            <span key={value} className={styles.markItem}>
              <AgentStatusMark state={value} />
              <span>{label}</span>
            </span>
          ))}
        </div>
      </section>

      {/* Another agent's logo */}
      <section className={styles.section}>
        <SectionTitle title="Another agent&rsquo;s logo" />
        <p className={styles.demoText}>
          When the agent at work is someone else&rsquo;s, one connected over
          MCP for instance, <code className={styles.code}>logo</code> puts its
          mark in the dots&rsquo; seat, drawn in a true circle, and the state
          moves to a ring round it. Nothing else changes: the row&rsquo;s
          height, the label&rsquo;s place, its colour and its sweep. Thinking
          and working run an arc that stretches as it turns, waiting and error
          close the ring and breathe the logo and ring together, and done
          closes it in the positive colour. AgentStatusMark takes the same
          prop at icon size, with the ring on the logo&rsquo;s rim inside
          the icon box, for an icon seat that shows a connected agent. A
          button that stands for one is an AI button with a{" "}
          <code className={styles.code}>logo</code> instead: the logo fills
          its seat and the state moves to the button&rsquo;s own ring. Show
          only the states you can see: an agent
          reached over MCP is seen when it calls, so a host may know it is
          working or waiting, but never that it is thinking.
        </p>
        <p className={styles.demoText}>
          An agent with no logo of its own wears a PixelAvatar tile in the
          seat, seeded by its name, so the same agent is always the same
          character; an Avatar works too. Either fills the seat at any size,
          compact included, so the ring and the footprint stay the same.
        </p>
        <div className={styles.stack}>
          {MARK_STATES.map(({ value, label }) => (
            <AgentStatus key={value} state={value} label={label} logo={<HostLogo file="claude.svg" />} />
          ))}
        </div>
        <div className={styles.markStates}>
          {MARK_STATES.map(({ value, label }) => (
            <span key={value} className={styles.markItem}>
              <AgentStatusMark state={value} logo={<HostLogo file="chatgpt.svg" />} />
              <span>{label}</span>
            </span>
          ))}
        </div>
        <div className={styles.markStates}>
          <span className={styles.markItem}>
            <AgentStatusMark state="working" logo={<PixelAvatar name="Scout" variant="tile" round />} />
            <span>A named agent, no logo</span>
          </span>
          <span className={styles.markItem}>
            <AgentStatusMark state="idle" logo={<Avatar name="Scout" size="sm" round />} />
            <span>As an Avatar</span>
          </span>
          <AgentStatus state="waiting" label="Scout is waiting for you" size="compact" logo={<PixelAvatar name="Scout" variant="tile" round />} />
        </div>
      </section>

      {/* Shimmer */}
      <section className={styles.section}>
        <SectionTitle title="The label sweep" />
        <p className={styles.demoText}>
          While the agent is active a highlight sweeps the label left to
          right. It is the same treatment Reasoning uses on its summary, so
          &ldquo;the model is working&rdquo; looks the same wherever it
          appears. Turn it off with <code className={styles.code}>shimmer</code>{" "}
          for a quieter row.
        </p>
        <div className={styles.stack}>
          <AgentStatus state="working" label="Sweeping" />
          <AgentStatus state="working" label="Not sweeping" shimmer={false} />
        </div>
      </section>

      {/* Sizes and variants */}
      <section className={styles.section}>
        <SectionTitle title="Sizes and variants" />
        <div className={styles.stack}>
          <AgentStatus label="Default, matching message text" />
          <AgentStatus size="compact" label="Compact, matching compact message text" />
        </div>
        <p className={styles.demoText}>
          The bar variant is a full-width row for the top of a panel, where
          the status belongs to the whole surface rather than to a line of
          content.
        </p>
        <AgentStatus
          variant="bar"
          state="working"
          label="Running the test suite"
          pattern="scan"
        />
      </section>

      {/* Pill */}
      <section className={styles.section}>
        <SectionTitle title="Pill" />
        <p className={styles.demoText}>
          The pill variant is a glass status for a run that goes on while
          the person keeps working: it floats over the page and reports
          each step. Once the run ends the dots draw a tick or a cross in
          the status colour, and the label says what happened. An action
          after the text opens the run. The pill does not position itself;
          the host seats it.
        </p>
        <div className={styles.stack}>
          <AgentStatus
            variant="pill"
            size="compact"
            state="working"
            label="Working · step 3 of 5"
            action={<Button label="Open" variant="tertiary" size="compact" />}
          />
          <AgentStatus
            variant="pill"
            size="compact"
            state="waiting"
            label="Waiting for your approval"
            action={<Button label="Review" variant="tertiary" size="compact" />}
          />
          <AgentStatus
            variant="pill"
            size="compact"
            state="done"
            label="Done, 4 changes"
            action={<Button label="Open" variant="tertiary" size="compact" />}
          />
          <AgentStatus variant="pill" size="compact" state="error" label="Stopped at step 2" />
        </div>
      </section>

      {/* Ring */}
      <section className={styles.section}>
        <SectionTitle title="The agent ring" />
        <p className={styles.demoText}>
          The agent ring marks whatever the agent is working on: a
          section, a whole table, a row, a card, a field. It is a class and
          an attribute rather than a component, so it goes on any element,
          and{" "}
          <code className={styles.code}>agentRingProps(state)</code> returns
          both. Working turns the AI gradient around the element, waiting
          breathes in the warning colour on the dots&rsquo; own cycle, and
          done and error show their status colour for a beat, then fade. It overlays the element&rsquo;s edge, so
          nothing moves, and it takes the element&rsquo;s corners.{" "}
          <code className={styles.code}>--ds-agent-ring-radius</code> gives
          a square surface corners and{" "}
          <code className={styles.code}>--ds-agent-ring-offset</code> stands
          the ring clear of a borderless one. A field takes it on its
          wrapper, since an input cannot draw one itself.
        </p>
        <RingDemo />
      </section>

      {/* Accents */}
      <section className={styles.section}>
        <SectionTitle title="Accents" />
        <p className={styles.demoText}>
          The working colours are deliberately quiet, and the status
          colours are spoken for. Every colour on the component routes
          through a custom property, though, so when several agents share
          a surface each row can take its identity from one of the core
          accent ramps: set{" "}
          <code className={styles.code}>--ds-agent-color</code> and its
          label and sweep companions on the row, and the dots, the label,
          and the sweep all follow the accent.
        </p>
        <div className={styles.stack}>
          {accentRamps.map(([name, label]) => (
            <AgentStatus
              key={name}
              className={`${styles.accent} ${styles[name]}`}
              state="working"
              label={label}
            />
          ))}
        </div>
      </section>

      {/* Accessibility */}
      <section className={styles.section}>
        <SectionTitle title="Accessibility" />
        <p className={styles.demoText}>
          The root is a polite live region and the matrix is hidden from
          assistive technology, so a state change is announced once as text
          rather than as twelve dots. Under reduced-motion preferences the
          matrix parks at a static, legible opacity and the sweep resolves
          to flat text. The meaning has to survive the animation being
          switched off, because for some readers it always is.
        </p>
      </section>

      <ComponentInstallStrip slug="agent-status" />
    </div>
  );
}
