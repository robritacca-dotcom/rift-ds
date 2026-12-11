"use client";

/**
 * The team calendar template: the planning screen for Cadence, a fictional
 * team planner, built from the design system alone. The shell is the
 * family's (TemplateShell's switchable rail and surface, slim top bar, docked mock
 * assistant); the page is a two-pane spread. The Scheduler holds the stage
 * (a month, a week or the agenda, with events that move, open and edit),
 * and a rail beside it carries the sprint's to-dos and the chosen day's
 * schedule: pressing a day or opening an event on the calendar moves the
 * rail's day view, so the two panes stay one screen rather than two widgets.
 * Every colour, radius, space, and type style is a semantic token; every
 * control is a library component.
 *
 * The month is pinned (the event-calendar showcase's pattern), so the data
 * and the prerendered HTML can never disagree. All of it is fictional, so
 * the route is excluded from the chat corpus (see EXCLUDED_ROUTES in
 * generate-site-corpus.mjs). The assistant is the shared TemplateAssistant
 * mock, answering over this month's schedule.
 */

import React from "react";
import type { AppSidebarSection } from "rift-ds/components/AppSidebar/AppSidebar";
import { Checklist } from "rift-ds/components/Checklist/Checklist";
import { Divider } from "rift-ds/components/Divider/Divider";
import { Panel } from "rift-ds/components/Panel/Panel";
import { Scheduler } from "rift-ds/components/Scheduler/Scheduler";
import {
  formatStamp,
  resolveEvents,
  type ScheduleCalendar,
  type ScheduleColor,
  type ScheduleEvent,
  type Stamp,
} from "rift-ds/schedule";
import TemplateAssistant from "../TemplateAssistant/TemplateAssistant";
import styles from "./TeamCalendar.module.css";
import { AppFrameTabBar, useAppFrame } from "../AppFrame/AppFrame";
import TemplateShell from "../TemplateShell/TemplateShell";
import TemplateToolbar from "../TemplateShell/TemplateToolbar";
import { ProductMark } from "../ProductMark/ProductMark";

/* ---------------------------------------------------------------- data */

const NAV_SECTIONS: AppSidebarSection[] = [
  {
    category: "Workspace",
    items: [
      { key: "home", icon: "home", label: "Home" },
      { key: "tasks", icon: "task_alt", label: "Tasks" },
      { key: "calendar", icon: "calendar_month", label: "Calendar" },
      {
        key: "team",
        icon: "group",
        label: "Team",
        children: [
          { key: "team-members", label: "Members" },
          { key: "team-schedules", label: "Schedules" },
          { key: "team-time-off", label: "Time off" },
        ],
      },
      {
        key: "reports",
        icon: "monitoring",
        label: "Reports",
        children: [
          { key: "reports-utilisation", label: "Utilisation" },
          { key: "reports-meetings", label: "Meeting load" },
          { key: "reports-exports", label: "Exports" },
        ],
      },
    ],
  },
  {
    category: "Account",
    items: [
      { key: "support", icon: "headset_mic", label: "Support" },
      { key: "settings", icon: "settings", label: "Settings" },
    ],
  },
];

/* Now is pinned, mid-September, so the grid, the canned answers, and the
   prerendered HTML all describe the same month. */
const NOW = "2026-09-15T10:00";
const FIRST_DAY = "2026-09-15";

/* One calendar per kind of event, which gives each its colour. */
const CALENDARS: ScheduleCalendar[] = [
  { id: "rituals", label: "Sprint rituals", color: "cobalt" },
  { id: "design", label: "Design", color: "violet" },
  { id: "social", label: "Social", color: "amber" },
  { id: "milestones", label: "Milestones", color: "gold" },
  { id: "deadlines", label: "Deadlines", color: "coral" },
  { id: "wellbeing", label: "Wellbeing", color: "mint" },
];

const timed = (id: string, day: string, title: string, from: string, to: string, calendarId: string): ScheduleEvent => ({
  id,
  title,
  start: `${day}T${from}`,
  end: `${day}T${to}`,
  calendarId,
});
const allDay = (id: string, from: string, to: string, title: string, calendarId: string): ScheduleEvent => ({
  id,
  title,
  start: from,
  end: to,
  allDay: true,
  calendarId,
});

const EVENTS: ScheduleEvent[] = [
  timed("e1", "2026-09-01", "Sprint planning", "10:00", "11:00", "rituals"),
  timed("e2", "2026-09-03", "Design review", "14:00", "15:00", "design"),
  timed("e3", "2026-09-04", "Team lunch", "12:30", "13:30", "social"),
  allDay("e4", "2026-09-07", "2026-09-07", "Release 1.4", "milestones"),
  timed("e5", "2026-09-08", "Stand-up", "09:30", "09:45", "rituals"),
  timed("e6", "2026-09-09", "User interviews", "11:00", "12:30", "design"),
  timed("e7", "2026-09-10", "1:1 with Sam", "15:30", "16:00", "rituals"),
  timed("e8", "2026-09-11", "Yoga", "07:30", "08:30", "wellbeing"),
  timed("e9", "2026-09-14", "Sprint planning", "10:00", "11:00", "rituals"),
  timed("e10", "2026-09-15", "Roadmap review", "13:00", "14:30", "design"),
  timed("e11", "2026-09-15", "Portfolio crit", "15:00", "16:00", "design"),
  timed("e12", "2026-09-17", "Copy review", "11:00", "12:00", "deadlines"),
  timed("e13", "2026-09-18", "Demo day", "16:00", "17:30", "social"),
  allDay("e14", "2026-09-21", "2026-09-22", "Offsite", "milestones"),
  timed("e16", "2026-09-23", "Stand-up", "09:30", "09:45", "rituals"),
  timed("e17", "2026-09-24", "Retro", "15:00", "16:00", "rituals"),
  timed("e18", "2026-09-25", "Game night", "19:00", "21:00", "social"),
  timed("e19", "2026-09-28", "Sprint planning", "10:00", "11:00", "rituals"),
  allDay("e20", "2026-09-29", "2026-09-29", "Beta cut-off", "deadlines"),
  timed("e21", "2026-09-30", "Monthly report due", "17:00", "17:30", "deadlines"),
];

type Todo = { id: string; label: string };
type TodoGroup = { label: string; items: Todo[] };

const TODO_GROUPS: TodoGroup[] = [
  {
    label: "This week",
    items: [
      { id: "t1", label: "Send the offsite agenda" },
      { id: "t2", label: "Book user interviews" },
      { id: "t3", label: "Draft the release notes" },
      { id: "t4", label: "Review onboarding copy" },
    ],
  },
  {
    label: "This month",
    items: [
      { id: "t5", label: "Plan the October sprint themes" },
      { id: "t6", label: "Close out the beta feedback" },
      { id: "t7", label: "Archive shipped projects" },
    ],
  },
];

const TODO_COUNT = TODO_GROUPS.reduce((sum, g) => sum + g.items.length, 0);
const INITIAL_DONE: Record<string, boolean> = { t2: true, t7: true };

/* The rail's schedule dots reuse the calendar pills' accent roles, mapped to
   module classes so the colour stays a token. */
const DOT_CLASS: Record<ScheduleColor, string> = {
  neutral: styles.dotNeutral,
  coral: styles.dotCoral,
  violet: styles.dotViolet,
  cobalt: styles.dotCobalt,
  amber: styles.dotAmber,
  gold: styles.dotGold,
  mint: styles.dotMint,
};

const CHAT_SUGGESTIONS = [
  { id: "week", label: "What's on this week?" },
  { id: "offsite", label: "When is the offsite?" },
  { id: "month", label: "How full is Sep?" },
];

const CHAT_REPLIES: Record<string, string> = {
  week: "The week of the 14th holds sprint planning on Monday at 10:00, the roadmap review and portfolio crit back to back on Tuesday, a copy review on Thursday, and demo day on Friday at 16:00. Wednesday is clear. Five of the seven to-dos are still open; the offsite agenda is the oldest.",
  offsite: "The offsite takes the 21st and 22nd, held as one all-day block with nothing booked around it. The agenda still needs sending: it sits at the top of this week's to-dos.",
  month: `September carries ${EVENTS.length} events. The sprint rituals anchor it: planning on the 1st, 14th and 28th, the retro on the 24th, and a stand-up either side of the offsite, which takes the 21st and 22nd. The month closes hard: beta cut-off on the 29th, and the monthly report due on the 30th.`,
};

const CHAT_FALLBACK =
  "This assistant is a mock, so only the suggested questions have real answers. In the live product this reply would come from the calendar behind this screen.";

/* ------------------------------------------------------------- helpers */

const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/** "2026-09-15" → its display parts, formatted by hand so the server and
 *  the client can never disagree over a locale. */
function dayParts(date: string): {
  day: number;
  weekday: string;
  month: string;
} {
  const [y, m, d] = date.split("-").map(Number);
  return {
    day: d,
    weekday: WEEKDAYS[new Date(y, m - 1, d).getDay()],
    month: `${MONTH_NAMES[m - 1]} ${y}`,
  };
}

/** The events on a day, all-day ones first, then by time. */
function eventsOn(events: ScheduleEvent[], date: string) {
  return resolveEvents(events, CALENDARS)
    .filter((r) => r.event.start.slice(0, 10) <= date && (r.event.allDay ? r.event.end : r.event.end.slice(0, 10)) >= date)
    .sort((a, b) => Number(b.spansDays) - Number(a.spansDays) || a.start - b.start);
}

/** "13:00" → "1:00 PM", formatted by hand like the day parts above. */
function clockTime(start: string): string {
  const [h, m] = start.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

/* ---------------------------------------------------------------- page */

export default function TeamCalendar() {
  const [chatOpen, setChatOpen] = React.useState(false);
  /* The templates carousel's Mobile mode: previewed as a phone app. */
  const appFrame = useAppFrame();
  const [done, setDone] = React.useState<Record<string, boolean>>(INITIAL_DONE);
  const [events, setEvents] = React.useState(EVENTS);
  const [selectedDay, setSelectedDay] = React.useState(FIRST_DAY);
  const nextId = React.useRef(EVENTS.length);

  const doneCount = Object.values(done).filter(Boolean).length;
  const dayEvents = eventsOn(events, selectedDay);
  const retime = (id: string, start: Stamp, end: Stamp, becomes?: "allday" | "timed") =>
    setEvents((all) =>
      all.map((e) => {
        if (e.id !== id) return e;
        const whole = becomes ? becomes === "allday" : e.allDay;
        return whole
          ? { ...e, allDay: true, start: formatStamp(start).slice(0, 10), end: formatStamp(end - 1).slice(0, 10) }
          : { ...e, allDay: undefined, start: formatStamp(start), end: formatStamp(end) };
      }),
    );
  const day = dayParts(selectedDay);

  return (
    <TemplateShell
      sidebar={{
        sections: NAV_SECTIONS,
        profile: { name: "Priya Chandra", email: "priya@cadence.example" },
        activeKey: "calendar",
        logo: <ProductMark />,
        logoText: "Cadence",
      }}
      chatOpen={chatOpen}
      frame={{ title: "Calendar" }}
      fill="viewport"
      contentClassName={styles.content}
      tabBar={
        <AppFrameTabBar
          sections={NAV_SECTIONS}
          activeKey="calendar"
          productName="Cadence"
          onAsk={() => setChatOpen(true)}
        />
      }
      assistant={
        <TemplateAssistant
          open={chatOpen}
          onClose={() => setChatOpen(false)}
          title="Cadence AI"
          askLine="Ask about the schedule, the sprint, or the open to-dos"
          suggestions={CHAT_SUGGESTIONS}
          replies={CHAT_REPLIES}
          fallback={CHAT_FALLBACK}
          disclaimer="A mock assistant with canned answers over this month's schedule."
        />
      }
    >
          {!appFrame && (
          <TemplateToolbar onChat={() => setChatOpen(true)} />
          )}

          <div className={styles.board}>
            {/* ------------------------------------------------ the rail */}
            <Panel className={styles.rail} aria-label="To-dos and day view">
              <div className={styles.railHeader}>
                <h1 className={styles.railTitle}>To-dos</h1>
                <span className={styles.railCount}>
                  {doneCount} of {TODO_COUNT} done
                </span>
              </div>

              {TODO_GROUPS.map((group) => (
                <div key={group.label} className={styles.group}>
                  <span className={styles.groupLabel}>{group.label}</span>
                  {/* The rail's header counts both groups, so each list leaves its own progress off. */}
                  <Checklist
                    size="compact"
                    showProgress={false}
                    aria-label={group.label}
                    items={group.items}
                    values={group.items.filter((todo) => done[todo.id]).map((todo) => todo.id)}
                    onValuesChange={(values) =>
                      setDone((current) => {
                        const next = { ...current };
                        for (const todo of group.items) next[todo.id] = values.includes(todo.id);
                        return next;
                      })
                    }
                  />
                </div>
              ))}

              <Divider />

              {/* The selected day's schedule; clicking a day or a pill on
                  the grid moves it. */}
              <div className={styles.group}>
                <span className={styles.groupLabel}>On the day</span>
                <h2
                  className={styles.dayHeading}
                  aria-label={`${day.weekday} ${day.day} ${day.month}`}
                >
                  <span className={styles.dayNumber} aria-hidden="true">
                    {day.day}
                  </span>
                  <span className={styles.dayMeta} aria-hidden="true">
                    <span className={styles.dayWeekday}>{day.weekday}</span>
                    <span className={styles.dayMonth}>{day.month}</span>
                  </span>
                </h2>
                {dayEvents.length > 0 ? (
                  <ul className={styles.schedule}>
                    {dayEvents.map(({ event, color, spansDays }) => (
                      <li key={event.id} className={styles.scheduleRow}>
                        <span
                          className={`${styles.scheduleDot} ${DOT_CLASS[color]}`}
                          aria-hidden="true"
                        />
                        <span className={styles.scheduleTitle}>
                          {event.title}
                        </span>
                        <span className={styles.scheduleTime}>
                          {spansDays ? "All day" : clockTime(event.start.slice(11, 16))}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className={styles.scheduleEmpty}>
                    Nothing booked. The day is free.
                  </p>
                )}
              </div>
            </Panel>

            {/* --------------------------------------------- the calendar */}
            <Panel className={styles.calendar} aria-label="Calendar">
              <Scheduler
                fit
                bare
                titleAs="h2"
                events={events}
                calendars={CALENDARS}
                now={NOW}
                views={["month", "week", "agenda"]}
                defaultView="month"
                date={selectedDay}
                onDateChange={setSelectedDay}
                onOpenEventIdChange={(id) => {
                  const opened = id ? events.find((e) => e.id === id) : undefined;
                  if (opened) setSelectedDay(opened.start.slice(0, 10));
                }}
                createLabel="New event"
                onEventChange={retime}
                onEventCreate={(fields) =>
                  setEvents((all) => [...all, { id: `new-${++nextId.current}`, ...fields }])
                }
                onEventUpdate={(id, changes) =>
                  setEvents((all) => all.map((e) => (e.id === id ? { ...e, ...changes } : e)))
                }
                onEventDelete={(id) => setEvents((all) => all.filter((e) => e.id !== id))}
              />
            </Panel>
          </div>
    </TemplateShell>
  );
}
