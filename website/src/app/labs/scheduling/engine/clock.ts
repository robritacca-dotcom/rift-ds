"use client";

/**
 * The device clock as a stamp, lifted out of EventCalendar's
 * `useDeviceClock` so every view in the lab (the time grid's now line, the
 * people timeline's, the agenda's "today") reads one clock.
 *
 * The same contract as the library's: the server snapshot is null, so a
 * server render and the hydrating client agree and the browser's time takes
 * over straight after; the snapshot is text at the precision asked for, so a
 * view renders again only when the minute (or the day) turns; the tick pauses
 * while the page is hidden. A pinned value (a demo, a test, a screenshot)
 * switches the clock off entirely.
 */

import { useSyncExternalStore } from "react";
import { toStamp, type Stamp } from "rift-ds/schedule";

/** How often the clock is read. The library's MOTION_DEADLINE_TICK_MS plays this role; the lab keeps its own until it moves into src. */
const TICK_MS = 15_000;

const pad = (n: number) => String(n).padStart(2, "0");
const readMinute = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
const readDay = () => readMinute().slice(0, 10);
const readNothing = () => null;

const subscribe = (onChange: () => void) => {
  let timer: number | undefined;
  const start = () => {
    window.clearInterval(timer);
    onChange();
    timer = window.setInterval(onChange, TICK_MS);
  };
  const onVisibility = () => {
    if (document.hidden) window.clearInterval(timer);
    else start();
  };
  start();
  document.addEventListener("visibilitychange", onVisibility);
  return () => {
    window.clearInterval(timer);
    document.removeEventListener("visibilitychange", onVisibility);
  };
};
const subscribeNothing = () => () => {};

/**
 * Now, as a stamp: `pinned` (`YYYY-MM-DDTHH:mm`, or a day) when given,
 * else the device's wall clock at `precision`, null until the browser has
 * read it.
 */
export function useNow(pinned?: string, precision: "minute" | "day" = "minute"): Stamp | null {
  const live = useSyncExternalStore(
    pinned ? subscribeNothing : subscribe,
    pinned ? readNothing : precision === "minute" ? readMinute : readDay,
    readNothing,
  );
  return toStamp(pinned ?? live ?? undefined);
}
