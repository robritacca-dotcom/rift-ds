"use client";

/**
 * The scheduling bench. The schedule is state here, so every station reads
 * the same events and every change made in one shows in all of them.
 *
 * 1. The calendar: phase 1's time grid with its full interactions
 *    (CalendarStation).
 * 2. Free and busy: one strip per person across today's hours, off hours
 *    shaded, busy time solid, tentative holds dashed, and the band where
 *    everyone is free under them.
 * 3. The resolved events, as every view will read them.
 */

import { Avatar } from "rift-ds/components/Avatar/Avatar";
import { Badge } from "rift-ds/components/Badge/Badge";
import { ToastProvider } from "rift-ds/components/Toast/Toast";
import React, { useMemo, useRef, useState } from "react";
import { CalendarStation } from "./CalendarStation";
import { TimelineStation } from "./TimelineStation";
import { useSchedule } from "./useSchedule";
import { CALENDARS, EVENTS, LOCALE, NOW, PEOPLE, TODAY } from "./data";
import { busyFor, commonFree, workingFor } from "./engine/availability";
import { useNow } from "./engine/clock";
import { scheduleFormat } from "./engine/format";
import { ACCENT_TOKEN, eventsFor, type ResolvedEvent, type ScheduleCalendar, type ScheduleColor } from "./engine/model";
import {
  DAY_MINUTES,
  clockMinutes,
  fractionOf,
  gaps,
  toStamp,
  type Interval,
} from "./engine/time";
import styles from "./bench.module.css";

const fmt = scheduleFormat(LOCALE);
const pct = (n: number) => `${(n * 100).toFixed(3)}%`;

/** A window of hours on one day. */
function hoursOf(day: string, from: string, to: string): Interval {
  const base = toStamp(day)!;
  return { start: base + clockMinutes(from)!, end: base + clockMinutes(to)! };
}

function HourTicks({ window, vertical }: { window: Interval; vertical: boolean }) {
  const ticks: number[] = [];
  for (let t = Math.ceil(window.start / 60) * 60; t <= window.end; t += 60) ticks.push(t);
  return (
    <>
      {ticks.map((t) => (
        <span
          key={t}
          className={vertical ? styles.tickRow : styles.tickCol}
          style={{ [vertical ? "insetBlockStart" : "insetInlineStart"]: pct(fractionOf(t, window)) }}
        >
          <span className={styles.tickLabel}>{fmt.hour(t)}</span>
        </span>
      ))}
    </>
  );
}

function FreeBusy({ resolved, now }: { resolved: ResolvedEvent[]; now: number | null }) {
  const window = hoursOf(TODAY, "07:00", "20:00");
  const free = commonFree(PEOPLE, resolved, CALENDARS, window, 30);
  const nowAt = now !== null && now >= window.start && now < window.end ? pct(fractionOf(now, window)) : null;

  const strip = (children: React.ReactNode, label: string) => (
    <div className={styles.strip} role="img" aria-label={label}>
      {children}
      {nowAt && <span className={styles.nowCol} style={{ insetInlineStart: nowAt }} />}
    </div>
  );
  const span = (i: Interval) => ({
    insetInlineStart: pct(fractionOf(i.start, window)),
    inlineSize: pct(fractionOf(i.end, window) - fractionOf(i.start, window)),
  });

  return (
    <div className={styles.freeBusy}>
      <div className={styles.axisRow}>
        <span />
        <div className={styles.axis}>
          <HourTicks window={window} vertical={false} />
        </div>
      </div>
      {PEOPLE.map((person) => {
        const off = gaps(workingFor(person, window), window);
        const busy = busyFor(person, resolved, CALENDARS, window);
        const holds = eventsFor(person.id, resolved, CALENDARS).filter((r) => r.event.tentative && !r.spansDays);
        return (
          <div key={person.id} className={styles.personRow}>
            <span className={styles.person}>
              <Avatar src={person.avatar} name={person.name} alt="" size="sm" />
              <span className={styles.personName}>{person.name}</span>
            </span>
            {strip(
              <>
                {off.map((i) => (
                  <span key={`off${i.start}`} className={styles.off} style={span(i)} />
                ))}
                {holds.map((r) => (
                  <span key={r.event.id} className={styles.hold} style={span(r)} />
                ))}
                {busy.map((i) => (
                  <span key={`busy${i.start}`} className={styles.busy} style={span(i)} />
                ))}
              </>,
              `${person.name}: busy ${busy.map((i) => fmt.range(i.start, i.end)).join(", ") || "never"}`,
            )}
          </div>
        );
      })}
      <div className={styles.personRow}>
        <span className={styles.person}>
          <Badge variant="positive" label="Everyone free" />
        </span>
        {strip(
          free.map((i) => <span key={i.start} className={styles.free} style={span(i)} />),
          `Everyone is free ${free.map((i) => fmt.range(i.start, i.end)).join(", ") || "at no time"}`,
        )}
      </div>
    </div>
  );
}

export function SchedulingBench() {
  return (
    <ToastProvider position="bottom-center">
      <Bench />
    </ToastProvider>
  );
}

/** The accents a feed's calendar takes, in turn. */
const FEED_COLORS: ScheduleColor[] = ["mint", "violet", "coral", "gold", "amber", "cobalt"];

function Bench() {
  const now = useNow(NOW);
  // Calendars added from a feed (FeedSubscribe): kept for the visit only.
  const [feeds, setFeeds] = useState<ScheduleCalendar[]>([]);
  const feedCount = useRef(0);
  const calendars = useMemo(() => [...CALENDARS, ...feeds], [feeds]);
  const schedule = useSchedule(EVENTS, calendars);
  const feed = {
    calendars: feeds,
    nextId: () => `feed-${++feedCount.current}`,
    onLoad: (id: string, name: string, events: Parameters<typeof schedule.replaceCalendar>[1]) => {
      const color = FEED_COLORS[feeds.length % FEED_COLORS.length];
      setFeeds((current) => [...current, { id, label: name, color }]);
      schedule.replaceCalendar(id, events);
    },
    onRemove: (id: string) => {
      setFeeds((current) => current.filter((c) => c.id !== id));
      schedule.replaceCalendar(id, []);
    },
  };
  const resolved = schedule.resolved;

  return (
    <main className={styles.bench}>
      <header className={styles.top}>
        <h1 className={styles.title}>Scheduling</h1>
        <p className={styles.lede}>
          Phase 5: every calendar view with its toolbar, sidebar, event editor and menus, touch and keyboard included, and the people timeline, on one schedule and one drag engine. Now is pinned at{" "}
          {now !== null ? `${fmt.dayFull(now)}, ${fmt.time(now)}` : "…"}. Every name and event is fictional.
        </p>
      </header>

      <CalendarStation schedule={schedule} now={now} format={fmt} calendars={calendars} feed={feed} />

      <TimelineStation schedule={schedule} now={now} format={fmt} />

      <section className={styles.station}>
        <h2 className={styles.stationTitle}>Free and busy, {fmt.dayShort(toStamp(TODAY)!)}</h2>
        <p className={styles.note}>
          Shaded: outside working hours. Solid: busy. Dashed: a tentative hold, which never blocks.
          All-day events and declined invitations never block either.
        </p>
        <FreeBusy resolved={resolved} now={now} />
      </section>

      <section className={styles.station}>
        <h2 className={styles.stationTitle}>Resolved events</h2>
        <ul className={styles.list}>
          {resolved.map((r) => (
            <li
              key={r.event.id}
              className={styles.listItem}
              style={{ ["--lab-accent" as string]: ACCENT_TOKEN[r.color] }}
            >
              <span className={styles.dot} aria-hidden="true" />
              <span className={styles.listWhen}>
                {r.spansDays
                  ? `${fmt.span(r.start, r.end)} · ${Math.round((r.end - r.start) / DAY_MINUTES)}d`
                  : `${fmt.dayShort(r.start)} · ${fmt.range(r.start, r.end)}`}
              </span>
              <span>{r.event.title}</span>
              {r.event.tentative && <Badge variant="neutral" label="Tentative" />}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
