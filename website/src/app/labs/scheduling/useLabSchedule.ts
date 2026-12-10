"use client";

/**
 * The lab's one schedule, as the bench and the app screen both hold it:
 * the fictional events, the clock pinned at NOW, and the calendars a reader
 * adds from a feed (kept for the visit only). Each page calls it once, so
 * every station on that page reads the same events.
 */

import { useMemo, useRef, useState } from "react";
import { CALENDARS, EVENTS, LOCALE, NOW } from "./data";
import { useNow } from "./engine/clock";
import { scheduleFormat } from "rift-ds/schedule";
import type { ScheduleCalendar, ScheduleColor } from "rift-ds/schedule";
import { useSchedule } from "./useSchedule";

/** The accents a feed's calendar takes, in turn. */
const FEED_COLORS: ScheduleColor[] = ["mint", "violet", "coral", "gold", "amber", "cobalt"];

/** The lab's formats, in its locale. */
export const LAB_FORMAT = scheduleFormat(LOCALE);

export function useLabSchedule() {
  const now = useNow(NOW);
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
  return { now, calendars, schedule, feed };
}
