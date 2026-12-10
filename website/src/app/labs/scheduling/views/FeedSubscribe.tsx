"use client";

/**
 * Adds a real calendar to the lab: paste a link (a Google, Outlook or
 * iCloud calendar link, any https or webcal .ics feed), choose an exported
 * .ics file, or try the fictional sample. The text is parsed in the
 * browser (engine/ical.ts) and handed up as one calendar's events.
 *
 * A link is fetched through the lab's feed route, which exists only in
 * development (feed/route.ts says why). A file never leaves the browser.
 * Nothing is kept: a reload forgets every calendar added here, and the
 * link is never written anywhere, since a secret iCal address is a key to
 * the calendar.
 */

import React, { useEffect, useRef, useState } from "react";
import type { BrandMarkData } from "@/data/brand-marks.generated";
import { Icon } from "rift-ds/components/Icon/Icon";
import { Button } from "rift-ds/components/Button/Button";
import { Input } from "rift-ds/components/Input/Input";
import { feedUrlFrom, parseICalendar } from "rift-ds/schedule";
import type { ScheduleEvent } from "rift-ds/schedule";
import { SAMPLE_FEED } from "@/app/labs/scheduling/feed/sample-feed";
import styles from "./CalendarSidebar.module.css";

export interface LoadedFeed {
  /** The name the feed gives itself, or the file's or link's. */
  name: string;
  events: ScheduleEvent[];
  /** True when the window cap dropped occurrences. */
  truncated: boolean;
}

export interface FeedSubscribeProps {
  /** A fresh calendar id for each feed added. */
  nextId: () => string;
  /** The display zone every time is converted into. */
  displayZone: string;
  /** The window occurrences are kept in, as UTC milliseconds. */
  window: { from: number; to: number };
  onLoad: (calendarId: string, feed: LoadedFeed) => void;
}

/* The services a link can come from, shown under the field so the reader
   recognises theirs at a glance. Google and Apple wear their marks, from the
   site's mark set (loaded on demand: the set is large, and the sidebar must
   not wait for it); Outlook has no mark there, so it gets a calendar glyph. */
const PROVIDERS: { label: string; mark?: string }[] = [
  { label: "Google", mark: "google" },
  { label: "Apple", mark: "apple" },
  { label: "Outlook" },
];

function useProviderMarks() {
  const [marks, setMarks] = useState<Map<string, BrandMarkData> | null>(null);
  useEffect(() => {
    let live = true;
    void import("@/data/brand-marks.generated").then(({ BRAND_MARKS }) => {
      if (live) setMarks(new Map(BRAND_MARKS.filter((m) => PROVIDERS.some((p) => p.mark === m.slug)).map((m) => [m.slug, m])));
    });
    return () => {
      live = false;
    };
  }, []);
  return marks;
}

export function FeedSubscribe({ nextId, displayZone, window, onLoad }: FeedSubscribeProps) {
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const read = (text: string, fallbackName: string) => {
    const id = nextId();
    const parsed = parseICalendar(text, { calendarId: id, displayZone, from: window.from, to: window.to });
    const name = parsed.name || fallbackName;
    onLoad(id, { name, events: parsed.events, truncated: parsed.truncated });
    setNote(
      parsed.events.length === 0
        ? `${name} has no events in the months around today.`
        : `${name}: ${parsed.events.length} events${parsed.truncated ? " (the first 5,000)" : ""}.`,
    );
  };

  const subscribe = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setNote(null);
    const url = feedUrlFrom(link);
    if (!url) {
      setError("Paste a calendar link: https or webcal, or a Google Calendar share link.");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch("/labs/scheduling/feed", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url }),
      });
      if (response.status === 404 && !response.headers.get("content-type")?.includes("json")) {
        setError("Links load only in development. Choose an exported .ics file instead.");
        return;
      }
      const body = (await response.json()) as { text?: string; error?: string };
      if (!body.text) {
        setError(body.error ?? "That calendar didn't load.");
        return;
      }
      read(body.text, new URL(url).hostname);
      setLink("");
    } catch {
      setError("That calendar didn't load.");
    } finally {
      setBusy(false);
    }
  };

  const choose = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setError(null);
    setNote(null);
    const text = await file.text();
    if (!text.includes("BEGIN:VCALENDAR")) {
      setError("That file isn't a calendar. Export one as .ics and choose it.");
      return;
    }
    read(text, file.name.replace(/\.ics$/i, ""));
  };

  const marks = useProviderMarks();

  return (
    <section className={styles.group} aria-labelledby="cal-group-add">
      <h3 id="cal-group-add" className={styles.groupTitle}>
        Add a calendar
      </h3>
      <form className={styles.feed} onSubmit={subscribe}>
        <Input
          size="compact"
          type="url"
          aria-label="Calendar link"
          placeholder="Paste a calendar link"
          value={link}
          onValueChange={setLink}
          errorText={error ?? undefined}
          helperText={error ? undefined : (note ?? undefined)}
          action={
            <Button type="submit" variant="tertiary" size="compact" loading={busy} disabled={!link.trim()}>
              Add
            </Button>
          }
        />
        {!error && !note && (
          <ul className={styles.providers} aria-label="Works with">
            {PROVIDERS.map(({ label, mark }) => {
              const data = mark ? marks?.get(mark) : undefined;
              return (
                <li key={label} className={styles.provider}>
                  {mark ? (
                    <svg className={styles.providerMark} viewBox="0 0 24 24" aria-hidden="true">
                      {data && <path d={data.path} />}
                    </svg>
                  ) : (
                    <Icon name="calendar_month" className={styles.providerGlyph} aria-hidden="true" />
                  )}
                  {label}
                </li>
              );
            })}
          </ul>
        )}
        <div className={styles.feedActions}>
          <Button type="button" variant="tertiary" tone="neutral" size="compact" iconLeft="upload_file" onClick={() => fileRef.current?.click()}>
            Choose file
          </Button>
          <Button type="button" variant="tertiary" tone="neutral" size="compact" iconLeft="event_note" onClick={() => read(SAMPLE_FEED, "Sample feed")}>
            Try a sample
          </Button>
        </div>
        <input ref={fileRef} type="file" accept=".ics,text/calendar" hidden onChange={choose} />
      </form>
    </section>
  );
}
