/**
 * iCalendar (RFC 5545) to schedule events: the format Google Calendar,
 * Outlook and Apple Calendar all publish, as a download and as a feed.
 *
 * What it reads, so a real calendar pulls realistically:
 *   - VEVENTs with DTSTART and DTEND or DURATION, timed or all-day
 *     (VALUE=DATE, whose DTEND is exclusive);
 *   - times in UTC (`…Z`), in a TZID (an IANA name, or the Windows names
 *     Outlook writes, mapped below), or floating (the feed's
 *     X-WR-TIMEZONE, else the display zone);
 *   - RRULE with FREQ DAILY, WEEKLY, MONTHLY and YEARLY, INTERVAL, COUNT,
 *     UNTIL, BYDAY (with ordinals: 2TU, -1FR), BYMONTHDAY (negative too),
 *     BYMONTH, BYSETPOS and WKST, expanded in the event's own zone so a
 *     9 AM meeting stays 9 AM across a daylight-saving change;
 *   - RDATE and EXDATE, and RECURRENCE-ID overrides (one occurrence moved
 *     or renamed), with STATUS:CANCELLED dropping an event or occurrence;
 *   - SUMMARY, LOCATION and DESCRIPTION (unescaped, HTML stripped), and
 *     STATUS:TENTATIVE as a tentative event.
 *
 * Every occurrence is written as wall-clock time in the display zone, the
 * shape the schedule model holds, and only those inside the window are
 * kept, so an endless daily rule costs the window, not forever.
 *
 * Pure: no React, no fetch. A host fetches the text (a feed URL needs a
 * server route, since calendar hosts send no CORS headers) and hands it here.
 */

import { DAY_MINUTES, dayString, formatStamp, type Stamp } from "./time";
import type { ScheduleEvent } from "./model";

export interface ParsedCalendar {
  /** X-WR-CALNAME, when the feed names itself. */
  name: string | null;
  events: ScheduleEvent[];
  /** Occurrences dropped because the window cap was reached. */
  truncated: boolean;
}

export interface ParseOptions {
  calendarId: string;
  /** The IANA zone the schedule is drawn in. */
  displayZone: string;
  /** Occurrences are kept when they overlap [from, to), as UTC milliseconds. */
  from: number;
  to: number;
  /** The most occurrences kept, a guard against a feed of thousands. */
  limit?: number;
}

/* ------------------------------------------------------------ lines */

interface Prop {
  name: string;
  params: Record<string, string>;
  value: string;
}

interface Component {
  type: string;
  props: Prop[];
  children: Component[];
}

/** Unfolds continuation lines (a line starting with a space or tab carries on the one before). */
function unfold(text: string): string[] {
  return text.replace(/\r\n?/g, "\n").replace(/\n[ \t]/g, "").split("\n");
}

/** `NAME;PARAM=a;PARAM="b:c":value`: the colon that ends the name is the first one outside quotes. */
function parseLine(line: string): Prop | null {
  let quoted = false;
  let split = -1;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') quoted = !quoted;
    else if (ch === ":" && !quoted) {
      split = i;
      break;
    }
  }
  if (split < 0) return null;
  const head = line.slice(0, split);
  const value = line.slice(split + 1);
  const parts = head.match(/(?:[^;"]|"[^"]*")+/g) ?? [];
  const name = (parts.shift() ?? "").toUpperCase();
  const params: Record<string, string> = {};
  for (const part of parts) {
    const eq = part.indexOf("=");
    if (eq > 0) params[part.slice(0, eq).toUpperCase()] = part.slice(eq + 1).replace(/^"|"$/g, "");
  }
  return { name, params, value };
}

function parseComponents(text: string): Component {
  const root: Component = { type: "ROOT", props: [], children: [] };
  const stack = [root];
  for (const line of unfold(text)) {
    if (!line.trim()) continue;
    const prop = parseLine(line);
    if (!prop) continue;
    const top = stack[stack.length - 1];
    if (prop.name === "BEGIN") {
      const child: Component = { type: prop.value.trim().toUpperCase(), props: [], children: [] };
      top.children.push(child);
      stack.push(child);
    } else if (prop.name === "END") {
      if (stack.length > 1) stack.pop();
    } else {
      top.props.push(prop);
    }
  }
  return root;
}

const first = (c: Component, name: string) => c.props.find((p) => p.name === name);
const all = (c: Component, name: string) => c.props.filter((p) => p.name === name);

function unescapeText(value: string): string {
  return value.replace(/\\([\\;,nN])/g, (_, ch: string) => (ch === "n" || ch === "N" ? "\n" : ch));
}

/** Google writes descriptions as HTML; the panel shows text. */
function plainText(value: string): string {
  return unescapeText(value)
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/* ------------------------------------------------------------ zones */

/** The Windows zone names Outlook writes as TZID, to IANA. The common ones; anything else falls back. */
const WINDOWS_ZONES: Record<string, string> = {
  "Eastern Standard Time": "America/New_York",
  "Central Standard Time": "America/Chicago",
  "Mountain Standard Time": "America/Denver",
  "US Mountain Standard Time": "America/Phoenix",
  "Pacific Standard Time": "America/Los_Angeles",
  "Alaskan Standard Time": "America/Anchorage",
  "Hawaiian Standard Time": "Pacific/Honolulu",
  "Atlantic Standard Time": "America/Halifax",
  "Newfoundland Standard Time": "America/St_Johns",
  "Canada Central Standard Time": "America/Regina",
  "GMT Standard Time": "Europe/London",
  "Greenwich Standard Time": "Atlantic/Reykjavik",
  "W. Europe Standard Time": "Europe/Berlin",
  "Romance Standard Time": "Europe/Paris",
  "Central Europe Standard Time": "Europe/Budapest",
  "Central European Standard Time": "Europe/Warsaw",
  "E. Europe Standard Time": "Europe/Chisinau",
  "FLE Standard Time": "Europe/Kiev",
  "GTB Standard Time": "Europe/Bucharest",
  "Russian Standard Time": "Europe/Moscow",
  "Israel Standard Time": "Asia/Jerusalem",
  "Arabian Standard Time": "Asia/Dubai",
  "India Standard Time": "Asia/Kolkata",
  "China Standard Time": "Asia/Shanghai",
  "Singapore Standard Time": "Asia/Singapore",
  "Tokyo Standard Time": "Asia/Tokyo",
  "Korea Standard Time": "Asia/Seoul",
  "AUS Eastern Standard Time": "Australia/Sydney",
  "New Zealand Standard Time": "Pacific/Auckland",
  "E. South America Standard Time": "America/Sao_Paulo",
  "SA Pacific Standard Time": "America/Bogota",
  "Central America Standard Time": "America/Guatemala",
  "UTC": "UTC",
};

function isZone(zone: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

/** A TZID as an IANA zone, or null when it names nothing known. */
function resolveZone(tzid: string | undefined): string | null {
  if (!tzid) return null;
  const name = tzid.replace(/^\//, "").trim();
  if (isZone(name)) return name;
  if (WINDOWS_ZONES[name]) return WINDOWS_ZONES[name];
  // Outlook sometimes writes "(UTC-05:00) Eastern Time (US & Canada)".
  const named = Object.keys(WINDOWS_ZONES).find((w) => name.includes(w.replace(" Standard Time", "")));
  return named ? WINDOWS_ZONES[named] : null;
}

const formatters = new Map<string, Intl.DateTimeFormat>();

/** The zone's offset from UTC at an instant, in minutes. */
function offsetAt(zone: string, utcMs: number): number {
  let f = formatters.get(zone);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone: zone,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
    });
    formatters.set(zone, f);
  }
  const parts: Record<string, number> = {};
  for (const p of f.formatToParts(new Date(utcMs))) if (p.type !== "literal") parts[p.type] = Number(p.value);
  const wall = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour % 24, parts.minute);
  return Math.round((wall - Math.floor(utcMs / 60_000) * 60_000) / 60_000);
}

/** A wall-clock stamp in a zone as a UTC instant. A time skipped by a spring-forward lands after the gap. */
function wallToUtc(wall: Stamp, zone: string): number {
  const asUtc = wall * 60_000;
  let utc = asUtc - offsetAt(zone, asUtc) * 60_000;
  utc = asUtc - offsetAt(zone, utc) * 60_000;
  return utc;
}

/** A UTC instant as a wall-clock stamp in a zone. */
function utcToWall(utcMs: number, zone: string): Stamp {
  return Math.floor(utcMs / 60_000) + offsetAt(zone, utcMs);
}

/* ------------------------------------------------------------ values */

interface When {
  /** Wall-clock stamp in `zone` (for a date, its midnight). */
  wall: Stamp;
  zone: string;
  date: boolean;
}

/** `20261208`, `20261208T091500` or `20261208T091500Z`. */
function parseWhen(value: string, params: Record<string, string>, fallbackZone: string): When | null {
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/.exec(value.trim());
  if (!m) return null;
  const day = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / 60_000;
  if (m[4] === undefined) return { wall: day, zone: fallbackZone, date: true };
  const wall = day + Number(m[4]) * 60 + Number(m[5]);
  if (m[7]) return { wall, zone: "UTC", date: false };
  return { wall, zone: resolveZone(params.TZID) ?? fallbackZone, date: false };
}

/** An ISO 8601 duration (P1DT2H30M, P1W, -PT15M) in minutes. */
function parseDuration(value: string): number | null {
  const m = /^([+-])?P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(value.trim());
  if (!m) return null;
  const minutes =
    Number(m[2] ?? 0) * 7 * DAY_MINUTES +
    Number(m[3] ?? 0) * DAY_MINUTES +
    Number(m[4] ?? 0) * 60 +
    Number(m[5] ?? 0) +
    Math.floor(Number(m[6] ?? 0) / 60);
  return m[1] === "-" ? -minutes : minutes;
}

/* ------------------------------------------------------------ recurrence */

interface Rule {
  freq: "DAILY" | "WEEKLY" | "MONTHLY" | "YEARLY";
  interval: number;
  count: number | null;
  /** UTC milliseconds, or for a date-only UNTIL its wall day's end. */
  until: { utc: number } | { wallDay: number } | null;
  byDay: { weekday: number; nth: number }[];
  byMonthDay: number[];
  byMonth: number[];
  bySetPos: number[];
  weekStart: number;
}

const WEEKDAYS = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];

function parseRule(value: string): Rule | null {
  const parts: Record<string, string> = {};
  for (const pair of value.split(";")) {
    const [k, v] = pair.split("=");
    if (k && v !== undefined) parts[k.toUpperCase()] = v;
  }
  const freq = parts.FREQ as Rule["freq"];
  if (!["DAILY", "WEEKLY", "MONTHLY", "YEARLY"].includes(freq)) return null;
  const nums = (s: string | undefined) => (s ? s.split(",").map(Number).filter((n) => Number.isFinite(n) && n !== 0) : []);
  let until: Rule["until"] = null;
  if (parts.UNTIL) {
    const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/.exec(parts.UNTIL);
    if (m) {
      const day = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
      until =
        m[4] === undefined
          ? { wallDay: day / 60_000 / DAY_MINUTES }
          : { utc: day + (Number(m[4]) * 60 + Number(m[5])) * 60_000 };
    }
  }
  return {
    freq,
    interval: Math.max(1, Number(parts.INTERVAL) || 1),
    count: parts.COUNT ? Math.max(0, Number(parts.COUNT)) : null,
    until,
    byDay: (parts.BYDAY ? parts.BYDAY.split(",") : [])
      .map((d) => /^([+-]?\d+)?(SU|MO|TU|WE|TH|FR|SA)$/.exec(d.trim().toUpperCase()))
      .filter((m): m is RegExpExecArray => m !== null)
      .map((m) => ({ weekday: WEEKDAYS.indexOf(m[2]), nth: m[1] ? Number(m[1]) : 0 })),
    byMonthDay: nums(parts.BYMONTHDAY),
    byMonth: nums(parts.BYMONTH),
    bySetPos: nums(parts.BYSETPOS),
    weekStart: parts.WKST ? Math.max(0, WEEKDAYS.indexOf(parts.WKST.toUpperCase())) : 1,
  };
}

const weekdayOfDay = (day: number) => (day + 4) % 7;
const ymd = (day: number) => {
  const d = new Date(day * 86_400_000);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() };
};
const dayOf = (y: number, m: number, d: number) => Date.UTC(y, m - 1, d) / 86_400_000;
const monthLength = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();

/** The days of one month that a rule's BYDAY or BYMONTHDAY pick, or the anchor day of the month. */
function monthDays(y: number, m: number, rule: Rule, anchorDate: number): number[] {
  const length = monthLength(y, m);
  const firstDay = dayOf(y, m, 1);
  if (rule.byMonthDay.length) {
    let days = rule.byMonthDay
      .map((n) => (n > 0 ? n : length + n + 1))
      .filter((n) => n >= 1 && n <= length)
      .map((n) => firstDay + n - 1);
    if (rule.byDay.length) days = days.filter((d) => rule.byDay.some((b) => b.weekday === weekdayOfDay(d)));
    return days;
  }
  if (rule.byDay.length) {
    const out: number[] = [];
    for (const b of rule.byDay) {
      const matches: number[] = [];
      for (let i = 0; i < length; i++) if (weekdayOfDay(firstDay + i) === b.weekday) matches.push(firstDay + i);
      if (b.nth === 0) out.push(...matches);
      else {
        const pick = b.nth > 0 ? matches[b.nth - 1] : matches[matches.length + b.nth];
        if (pick !== undefined) out.push(pick);
      }
    }
    return out;
  }
  return anchorDate <= length ? [firstDay + anchorDate - 1] : [];
}

function applySetPos(days: number[], rule: Rule): number[] {
  const sorted = [...new Set(days)].sort((a, b) => a - b);
  if (!rule.bySetPos.length) return sorted;
  return rule.bySetPos
    .map((p) => (p > 0 ? sorted[p - 1] : sorted[sorted.length + p]))
    .filter((d): d is number => d !== undefined)
    .sort((a, b) => a - b);
}

/**
 * The start days of a rule's occurrences, in order, from the anchor day,
 * as wall days in the event's zone. `stop(day)` ends the walk (the window's
 * end); COUNT and UNTIL are applied by the caller, which knows the time.
 */
function* ruleDays(rule: Rule, anchor: number): Generator<number> {
  const a = ymd(anchor);
  const monthOk = (d: number) => !rule.byMonth.length || rule.byMonth.includes(ymd(d).m);
  const MAX_PERIODS = 20_000;
  if (rule.freq === "DAILY") {
    for (let i = 0; i < MAX_PERIODS * 10; i++) {
      const d = anchor + i * rule.interval;
      if (!monthOk(d)) continue;
      if (rule.byMonthDay.length && !rule.byMonthDay.some((n) => n === ymd(d).d)) continue;
      if (rule.byDay.length && !rule.byDay.some((b) => b.weekday === weekdayOfDay(d))) continue;
      yield d;
    }
  } else if (rule.freq === "WEEKLY") {
    const weekdays = rule.byDay.length ? rule.byDay.map((b) => b.weekday) : [weekdayOfDay(anchor)];
    const weekStartDay = anchor - ((weekdayOfDay(anchor) - rule.weekStart + 7) % 7);
    for (let w = 0; w < MAX_PERIODS; w++) {
      const start = weekStartDay + w * 7 * rule.interval;
      const days: number[] = [];
      for (let i = 0; i < 7; i++) if (weekdays.includes(weekdayOfDay(start + i)) && monthOk(start + i)) days.push(start + i);
      for (const d of applySetPos(days, rule)) yield d;
    }
  } else if (rule.freq === "MONTHLY") {
    for (let i = 0; i < MAX_PERIODS; i++) {
      const total = a.m - 1 + i * rule.interval;
      const y = a.y + Math.floor(total / 12);
      const m = (total % 12) + 1;
      if (rule.byMonth.length && !rule.byMonth.includes(m)) continue;
      for (const d of applySetPos(monthDays(y, m, rule, a.d), rule)) yield d;
    }
  } else {
    for (let i = 0; i < MAX_PERIODS; i++) {
      const y = a.y + i * rule.interval;
      const months = rule.byMonth.length ? rule.byMonth : [a.m];
      const days: number[] = [];
      for (const m of months) days.push(...monthDays(y, m, rule, a.d));
      for (const d of applySetPos(days, rule)) yield d;
    }
  }
}

/* ------------------------------------------------------------ events */

interface Occurrence {
  /** The occurrence's start as a UTC instant (timed) or a wall day (all-day): its RECURRENCE-ID key. */
  key: string;
  startUtc: number;
  endUtc: number;
  allDay: boolean;
  /** For an all-day occurrence: its first day and its exclusive end day. */
  days?: { from: number; to: number };
}

const keyOf = (w: When) => (w.date ? `d${Math.floor(w.wall / DAY_MINUTES)}` : `t${wallToUtc(w.wall, w.zone)}`);

function occurrencesOf(event: Component, defaultZone: string, opts: ParseOptions): Occurrence[] {
  const dtstart = first(event, "DTSTART");
  if (!dtstart) return [];
  const start = parseWhen(dtstart.value, dtstart.params, defaultZone);
  if (!start) return [];
  const dtend = first(event, "DTEND");
  const end = dtend ? parseWhen(dtend.value, dtend.params, start.zone) : null;
  const durationProp = first(event, "DURATION");
  let length: number;
  if (end) length = start.date ? end.wall - start.wall : wallToUtc(end.wall, end.zone) / 60_000 - wallToUtc(start.wall, start.zone) / 60_000;
  else if (durationProp) length = parseDuration(durationProp.value) ?? (start.date ? DAY_MINUTES : 0);
  else length = start.date ? DAY_MINUTES : 0;
  if (start.date) length = Math.max(DAY_MINUTES, Math.round(length / DAY_MINUTES) * DAY_MINUTES);
  // A zero-length timed event (a reminder) still needs a box: a quarter hour.
  if (!start.date && length <= 0) length = 15;

  const make = (wallStart: Stamp): Occurrence => {
    if (start.date) {
      const from = Math.floor(wallStart / DAY_MINUTES);
      const to = from + length / DAY_MINUTES;
      return {
        key: `d${from}`,
        startUtc: wallToUtc(from * DAY_MINUTES, opts.displayZone),
        endUtc: wallToUtc(to * DAY_MINUTES, opts.displayZone),
        allDay: true,
        days: { from, to },
      };
    }
    const startUtc = wallToUtc(wallStart, start.zone);
    return { key: `t${startUtc}`, startUtc, endUtc: startUtc + length * 60_000, allDay: false };
  };

  const excluded = new Set<string>();
  for (const ex of all(event, "EXDATE"))
    for (const v of ex.value.split(",")) {
      const w = parseWhen(v, ex.params, start.zone);
      if (w) excluded.add(keyOf(w));
    }

  const out = new Map<string, Occurrence>();
  const rruleProp = first(event, "RRULE");
  const rule = rruleProp ? parseRule(rruleProp.value) : null;
  const timeOfDay = start.wall - Math.floor(start.wall / DAY_MINUTES) * DAY_MINUTES;
  if (rule) {
    let count = 0;
    for (const day of ruleDays(rule, Math.floor(start.wall / DAY_MINUTES))) {
      const wallStart = day * DAY_MINUTES + timeOfDay;
      if (wallStart < start.wall) continue;
      const occ = make(wallStart);
      if (rule.until) {
        if ("utc" in rule.until ? occ.startUtc > rule.until.utc : day > rule.until.wallDay) break;
      }
      count++;
      if (rule.count !== null && count > rule.count) break;
      if (occ.startUtc >= opts.to) break;
      if (!excluded.has(occ.key) && occ.endUtc > opts.from) out.set(occ.key, occ);
    }
  } else {
    const occ = make(start.wall);
    if (!excluded.has(occ.key)) out.set(occ.key, occ);
  }
  // RRULE's first instance is DTSTART itself, even when the rule would not pick that day.
  if (rule) {
    const occ = make(start.wall);
    if (!excluded.has(occ.key) && occ.endUtc > opts.from && occ.startUtc < opts.to) out.set(occ.key, occ);
  }
  for (const rd of all(event, "RDATE"))
    for (const v of rd.value.split(",")) {
      const w = parseWhen(v.split("/")[0], rd.params, start.zone);
      if (!w) continue;
      const occ = make(w.date ? w.wall : utcToWall(wallToUtc(w.wall, w.zone), start.zone));
      if (!excluded.has(occ.key)) out.set(occ.key, occ);
    }
  return [...out.values()];
}

function toScheduleEvent(
  event: Component,
  occ: Occurrence,
  id: string,
  opts: ParseOptions,
): ScheduleEvent | null {
  if (occ.endUtc <= opts.from || occ.startUtc >= opts.to) return null;
  const title = unescapeText(first(event, "SUMMARY")?.value ?? "").trim() || "(No title)";
  const location = first(event, "LOCATION")?.value;
  const description = first(event, "DESCRIPTION")?.value;
  const status = first(event, "STATUS")?.value.trim().toUpperCase();
  const base = {
    id,
    title,
    calendarId: opts.calendarId,
    location: location ? unescapeText(location).trim() || undefined : undefined,
    description: description ? plainText(description) || undefined : undefined,
    tentative: status === "TENTATIVE" || undefined,
  };
  if (occ.allDay && occ.days) {
    return {
      ...base,
      allDay: true,
      start: dayString(occ.days.from * DAY_MINUTES),
      end: dayString((occ.days.to - 1) * DAY_MINUTES),
    };
  }
  const startWall = utcToWall(occ.startUtc, opts.displayZone);
  const endWall = utcToWall(occ.endUtc, opts.displayZone);
  return { ...base, start: formatStamp(startWall), end: formatStamp(Math.max(endWall, startWall + 15)) };
}

/** Reads an iCalendar text into the schedule's events, inside the window. */
export function parseICalendar(text: string, opts: ParseOptions): ParsedCalendar {
  const root = parseComponents(text);
  const calendar = root.children.find((c) => c.type === "VCALENDAR") ?? root;
  const name = first(calendar, "X-WR-CALNAME")?.value;
  const defaultZone = resolveZone(first(calendar, "X-WR-TIMEZONE")?.value) ?? opts.displayZone;
  const vevents = calendar.children.filter((c) => c.type === "VEVENT");
  const limit = opts.limit ?? 5000;

  // Overrides by UID and the occurrence they replace.
  const overrides = new Map<string, Map<string, Component>>();
  const masters: Component[] = [];
  for (const ev of vevents) {
    const rid = first(ev, "RECURRENCE-ID");
    const uid = first(ev, "UID")?.value ?? "";
    if (rid) {
      const w = parseWhen(rid.value, rid.params, defaultZone);
      if (!w) continue;
      if (!overrides.has(uid)) overrides.set(uid, new Map());
      overrides.get(uid)!.set(keyOf(w), ev);
    } else masters.push(ev);
  }

  const events: ScheduleEvent[] = [];
  let truncated = false;
  const push = (e: ScheduleEvent | null) => {
    if (!e) return;
    if (events.length >= limit) truncated = true;
    else events.push(e);
  };
  let serial = 0;
  for (const master of masters) {
    if (first(master, "STATUS")?.value.trim().toUpperCase() === "CANCELLED") continue;
    const uid = first(master, "UID")?.value ?? `anon${serial++}`;
    const replaced = overrides.get(uid);
    for (const occ of occurrencesOf(master, defaultZone, opts)) {
      if (replaced?.has(occ.key)) continue;
      push(toScheduleEvent(master, occ, `${opts.calendarId}:${uid}:${occ.key}`, opts));
    }
    // Each override is its own single occurrence, at its own time.
    for (const [key, ov] of replaced ?? []) {
      if (first(ov, "STATUS")?.value.trim().toUpperCase() === "CANCELLED") continue;
      const [occ] = occurrencesOf(
        { ...ov, props: ov.props.filter((p) => p.name !== "RRULE" && p.name !== "RDATE" && p.name !== "EXDATE") },
        defaultZone,
        opts,
      );
      if (occ) push(toScheduleEvent({ ...master, props: [...ov.props, ...master.props] }, occ, `${opts.calendarId}:${uid}:${key}`, opts));
    }
    overrides.delete(uid);
  }
  // Overrides whose master is not in the feed (Google sends these for invitations to one occurrence).
  for (const [uid, byKey] of overrides)
    for (const [key, ov] of byKey) {
      if (first(ov, "STATUS")?.value.trim().toUpperCase() === "CANCELLED") continue;
      const [occ] = occurrencesOf(ov, defaultZone, opts);
      if (occ) push(toScheduleEvent(ov, occ, `${opts.calendarId}:${uid}:${key}`, opts));
    }
  return { name: name ? unescapeText(name).trim() : null, events, truncated };
}

/* ------------------------------------------------------------ links */

/**
 * A pasted calendar link as the feed address to fetch, or null when it
 * cannot be one. Accepts:
 *   - any https or webcal .ics address (Google's secret or public iCal
 *     address, Outlook's published ICS link, iCloud's public link);
 *   - a Google Calendar share or embed link (`?cid=` base64, `?src=`),
 *     read as that calendar's public feed, which works only when the
 *     calendar is public;
 *   - an Outlook published HTML link, whose ICS sits beside it.
 */
export function feedUrlFrom(input: string): string | null {
  let text = input.trim();
  if (!text) return null;
  if (/^webcals?:\/\//i.test(text)) text = text.replace(/^webcals?:\/\//i, "https://");
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  if (url.hostname === "calendar.google.com" && !url.pathname.includes("/ical/")) {
    const cid = url.searchParams.get("cid");
    let id = url.searchParams.get("src");
    if (!id && cid) {
      try {
        id = atob(cid.replace(/-/g, "+").replace(/_/g, "/"));
      } catch {
        id = null;
      }
    }
    if (!id) return null;
    return `https://calendar.google.com/calendar/ical/${encodeURIComponent(id)}/public/basic.ics`;
  }
  if (/outlook\.(office365|live)\.com$/.test(url.hostname) && url.pathname.endsWith("/calendar.html")) {
    url.pathname = url.pathname.replace(/calendar\.html$/, "calendar.ics");
  }
  return url.toString();
}
