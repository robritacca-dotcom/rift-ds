"use client";

/**
 * The workspace template: Tally, a fictional team's whole app, built from
 * the design system alone. It is the template the others fold into, so it
 * starts with the schedule and grows by area; the calendar is the first.
 *
 * The shell is the family's (TemplateShell: the switchable rail, the app
 * bar, the docked mock assistant). The page is two panes: a calendar
 * sidebar that the template owns (a DatePicker as the small month, its
 * busy days marked and the days in view washed as one band, then the
 * calendars in groups, each a Checkbox showing or hiding its events) and
 * the library's Scheduler on the stage, every view of one schedule with
 * events that move, open, edit and answer. The rail's Calendar and People
 * rows pick the Scheduler's grid views or its people timeline, so both
 * read the same events and a change made in one shows in the other.
 * The Scheduler's sidebar button shows and hides the calendar pane, and
 * below the template's compact step the pane is a Drawer, so the stage
 * keeps the width (design.md's Template screens rule 3). Every change
 * offers Undo in a toast.
 *
 * Everything is fictional and pinned (./data.ts), so the prerendered HTML
 * and the client never disagree; the route is excluded from the chat
 * corpus (EXCLUDED_ROUTES in generate-site-corpus.mjs). The assistant is
 * the shared TemplateAssistant mock, answering over this week.
 */

import { PORTRAITS } from "@/lib/attachment-demo";
import React, { useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { AppSidebarSection } from "rift-ds/components/AppSidebar/AppSidebar";
import { Button } from "rift-ds/components/Button/Button";
import { Checkbox } from "rift-ds/components/Checkbox/Checkbox";
import { DatePicker } from "rift-ds/components/DatePicker/DatePicker";
import { Drawer } from "rift-ds/components/Drawer/Drawer";
import { Panel } from "rift-ds/components/Panel/Panel";
import { Scheduler, type SchedulerView } from "rift-ds/components/Scheduler/Scheduler";
import { ToastProvider, useToast } from "rift-ds/components/Toast/Toast";
import {
  ACCENT_TOKEN,
  addDays,
  addMonths,
  busyDays,
  formatStamp,
  monthStart,
  resolveEvents,
  weekStart,
  type ScheduleEvent,
  type Stamp,
} from "rift-ds/schedule";
import { BREAKPOINT_TEMPLATE_COMPACT_PX } from "@/config/breakpoints";
import TemplateAssistant from "../TemplateAssistant/TemplateAssistant";
import TemplateShell from "../TemplateShell/TemplateShell";
import { useTemplateDensity } from "../TemplateShell/useTemplateLayout";
import TemplateToolbar from "../TemplateShell/TemplateToolbar";
import { AppFrameTabBar } from "../AppFrame/AppFrame";
import { ProductMark } from "../ProductMark/ProductMark";
import { CALENDAR_GROUPS, CALENDARS, EVENTS, LOCALE, NOW, PEOPLE, TODAY, VIEWER, WEEK_STARTS_ON } from "./data";
import styles from "./Workspace.module.css";

/* ---------------------------------------------------------------- data */

type Screen = "calendar" | "people";

const NAV_SECTIONS: AppSidebarSection[] = [
  {
    category: "Schedule",
    items: [
      { key: "home", icon: "home", label: "Home" },
      { key: "calendar", icon: "calendar_month", label: "Calendar" },
      { key: "people", icon: "group", label: "People" },
    ],
  },
  {
    category: "Workspace",
    items: [
      {
        key: "settings",
        icon: "settings",
        label: "Settings",
        children: [
          { key: "settings-calendars", label: "Calendars" },
          { key: "settings-hours", label: "Working hours" },
          { key: "settings-notifications", label: "Notifications" },
        ],
      },
      {
        key: "help",
        icon: "help",
        label: "Help",
        children: [
          { key: "help-guides", label: "Guides" },
          { key: "help-shortcuts", label: "Keyboard shortcuts" },
          { key: "help-contact", label: "Contact support" },
        ],
      },
    ],
  },
];

/** The grid views the Calendar row offers; People is the timeline alone. */
const CALENDAR_VIEWS: SchedulerView[] = ["day", "3day", "week", "month", "year", "agenda"];
const PEOPLE_VIEWS: SchedulerView[] = ["timeline"];

const CHAT_SUGGESTIONS = [
  { id: "today", label: "What's on today?" },
  { id: "offsite", label: "When is the offsite?" },
  { id: "free", label: "When is everyone free?" },
];

const CHAT_REPLIES: Record<string, string> = {
  today:
    "Today has the stand-up at 9:30, your 1:1 with Jonah at 11, team lunch at Harbour Café at noon, and Priya's pairing session from 2 to 4. Tomás holds an on-call block from 11 to 7.",
  offsite:
    "The team offsite takes Tuesday the 15th and Wednesday the 16th at Lakeside lodge, held as one two-day event.",
  free:
    "Open People and the timeline lays out everyone's day side by side, with their working hours shaded, so a time all of them have free shows as a clear column. Press it to book it.",
};

const CHAT_FALLBACK =
  "This assistant is a mock, so only the suggested questions have answers. In a real product this reply would come from the calendar behind this screen.";

/* ------------------------------------------------------------- helpers */

const COMPACT_QUERY = `(max-width: ${BREAKPOINT_TEMPLATE_COMPACT_PX}px)`;
const subscribeCompact = (onChange: () => void) => {
  const query = window.matchMedia(COMPACT_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

/** The days a view shows, first and last inclusive, for the small month's band; none for a view wider than a month. */
function rangeOf(view: SchedulerView, date: string): { start: string; end: string } | undefined {
  if (view === "day") return { start: date, end: date };
  if (view === "3day") return { start: date, end: addDays(date, 2) };
  if (view === "week" || view === "timeline") {
    const first = weekStart(date, WEEK_STARTS_ON);
    return { start: first, end: addDays(first, 6) };
  }
  if (view === "month") {
    const first = monthStart(date);
    return { start: first, end: addDays(addMonths(first, 1), -1) };
  }
  return undefined;
}

/** An event moved to a new interval, an all-day event kept in days. */
function retimed(e: ScheduleEvent, start: Stamp, end: Stamp, becomes?: "allday" | "timed"): ScheduleEvent {
  const whole = becomes ? becomes === "allday" : e.allDay;
  return whole
    ? { ...e, allDay: true, start: formatStamp(start).slice(0, 10), end: formatStamp(end - 1).slice(0, 10) }
    : { ...e, allDay: undefined, start: formatStamp(start), end: formatStamp(end) };
}

/* ---------------------------------------------------------------- page */

export default function Workspace() {
  return (
    <ToastProvider position="bottom-center">
      <WorkspaceApp />
    </ToastProvider>
  );
}

function WorkspaceApp() {
  const [screen, setScreen] = useState<Screen>("calendar");
  const [chatOpen, setChatOpen] = useState(false);
  const { toast } = useToast();

  /* The schedule, with every change kept so Undo can step back. */
  const [events, setEvents] = useState(EVENTS);
  const history = useRef<ScheduleEvent[][]>([]);
  const nextId = useRef(0);
  const change = (title: string, next: (all: ScheduleEvent[]) => ScheduleEvent[]) => {
    history.current.push(events);
    setEvents(next(events));
    toast({
      title,
      variant: "neutral",
      action: (
        <Button
          /* density: compact by design, a toast's action */
          variant="tertiary"
          tone="neutral"
          size="compact"
          onClick={() => {
            const previous = history.current.pop();
            if (previous) setEvents(previous);
          }}
        >
          Undo
        </Button>
      ),
    });
  };

  /* Where the calendar is, and what it shows. */
  const [calendarView, setCalendarView] = useState<SchedulerView>("week");
  const [date, setDate] = useState(TODAY);
  const [month, setMonth] = useState(TODAY.slice(0, 7));
  const [hidden, setHidden] = useState<string[]>([]);
  const view = screen === "people" ? "timeline" : calendarView;
  const go = (day: string) => {
    setDate(day);
    setMonth(day.slice(0, 7));
  };

  /* The calendar pane: beside the stage, or a drawer on a narrow screen. */
  const compact = useSyncExternalStore(subscribeCompact, () => window.matchMedia(COMPACT_QUERY).matches, () => false);
  const [paneOpen, setPaneOpen] = useState(true);
  /* The rail's Density row sizes the calendar's toolbar as well as the shell. */
  const density = useTemplateDensity();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const sidebarOpen = compact ? drawerOpen : paneOpen;
  const setSidebarOpen = compact ? setDrawerOpen : setPaneOpen;

  const busy = useMemo(
    () => busyDays(resolveEvents(events, CALENDARS).filter((r) => !hidden.includes(r.event.calendarId))),
    [events, hidden],
  );
  const range = rangeOf(view, date);

  const sections = NAV_SECTIONS.map((section) => ({
    ...section,
    items: section.items.map((item) =>
      item.key === "calendar" || item.key === "people"
        ? { ...item, onClick: () => setScreen(item.key as Screen) }
        : item,
    ),
  }));

  /* The page's trail, which the shell draws at the start of the app bar:
     the product, the area, the page. */
  const pageTitle = screen === "calendar" ? "Calendar" : "People";
  const trail = [{ label: "Tally", href: "#" }, { label: "Schedule", href: "#" }, { label: pageTitle }];

  const calendarPane = (
    <div className={styles.calendars}>
      <DatePicker
        /* density: compact by design, the calendar side pane's month */
        size="compact"
        bare
        locale={LOCALE}
        weekStartsOn={WEEK_STARTS_ON}
        month={month}
        onMonthChange={setMonth}
        today={TODAY}
        value={date}
        onDateSelect={(day) => {
          go(day);
          if (compact) setDrawerOpen(false);
        }}
        isDateMarked={(day) => busy.has(day)}
        markedLabel="has events"
        highlightRange={range}
      />
      {CALENDAR_GROUPS.map((group) => (
        <section key={group.id} className={styles.group} aria-labelledby={`calendars-${group.id}`}>
          <h3 id={`calendars-${group.id}`} className={styles.groupTitle}>
            {group.label}
          </h3>
          <ul className={styles.list}>
            {group.calendarIds.map((id) => {
              const calendar = CALENDARS.find((c) => c.id === id)!;
              return (
                <li key={id} className={styles.item} style={{ ["--workspace-accent" as string]: ACCENT_TOKEN[calendar.color] }}>
                  <Checkbox
                    /* density: compact by design, a row of the calendar side pane */
                    size="compact"
                    label={calendar.label}
                    className={styles.check}
                    checked={!hidden.includes(id)}
                    onCheckedChange={(checked) =>
                      setHidden((current) => (checked ? current.filter((h) => h !== id) : [...current, id]))
                    }
                  />
                  <span className={styles.swatch} aria-hidden="true" />
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );

  const titled = (e: ScheduleEvent | undefined) => (e?.title ? `“${e.title}”` : "Event");

  return (
    <TemplateShell
      toolbar={<TemplateToolbar onChat={() => setChatOpen(true)} chatExpanded={chatOpen} />}
      containedWidth={1680}
      sidebar={{
        sections,
        profile: { name: "Maya Lindqvist", email: "maya@tally.example", avatarUrl: PORTRAITS.woman },
        activeKey: screen,
        logo: <ProductMark />,
        logoText: "Tally",
      }}
      frame={{ title: pageTitle, subtitle: "Tally · Schedule" }}
      breadcrumb={trail}
      height="viewport"
      contentClassName={styles.content}
      tabBar={
        <AppFrameTabBar sections={sections} activeKey={screen} productName="Tally" onAsk={() => setChatOpen(true)} />
      }
      assistant={
        <TemplateAssistant
          open={chatOpen}
          onClose={() => setChatOpen(false)}
          title="Tally AI"
          askLine="Ask about the schedule or when people are free"
          suggestions={CHAT_SUGGESTIONS}
          replies={CHAT_REPLIES}
          fallback={CHAT_FALLBACK}
          disclaimer="A mock assistant with canned answers over this week's schedule."
        />
      }
    >
      <div className={styles.board} data-pane={!compact && paneOpen ? "open" : "closed"}>
        {!compact && (
          <Panel className={styles.pane} aria-label="Calendars" inert={!paneOpen}>
            {calendarPane}
          </Panel>
        )}

        <Panel className={styles.stage} aria-label={pageTitle}>
          <Scheduler
            size={density}
            fit
            bare
            titleAs="h1"
            locale={LOCALE}
            weekStartsOn={WEEK_STARTS_ON}
            now={NOW}
            events={events}
            calendars={CALENDARS}
            people={PEOPLE}
            viewerId={VIEWER}
            defaultCalendarId={VIEWER}
            views={screen === "people" ? PEOPLE_VIEWS : CALENDAR_VIEWS}
            view={view}
            onViewChange={(next) => {
              if (next === "timeline") setScreen("people");
              else setCalendarView(next);
            }}
            date={date}
            onDateChange={go}
            hiddenCalendarIds={hidden}
            onHiddenCalendarIdsChange={setHidden}
            sidebarOpen={sidebarOpen}
            onSidebarOpenChange={setSidebarOpen}
            sidebarLabel="Calendars"
            onEventChange={(id, start, end, becomes) =>
              change(`${titled(events.find((e) => e.id === id))} moved`, (all) =>
                all.map((e) => (e.id === id ? retimed(e, start, end, becomes) : e)),
              )
            }
            onEventCreate={(fields) =>
              change(`${titled(fields as ScheduleEvent)} added`, (all) => [...all, { id: `new-${++nextId.current}`, ...fields }])
            }
            onEventUpdate={(id, changes) =>
              change(`${titled(events.find((e) => e.id === id))} saved`, (all) =>
                all.map((e) => (e.id === id ? { ...e, ...changes } : e)),
              )
            }
            onEventDuplicate={(id) =>
              change(`${titled(events.find((e) => e.id === id))} duplicated`, (all) => {
                const source = all.find((e) => e.id === id);
                return source ? [...all, { ...source, id: `new-${++nextId.current}` }] : all;
              })
            }
            onEventDelete={(id) =>
              change(`${titled(events.find((e) => e.id === id))} deleted`, (all) => all.filter((e) => e.id !== id))
            }
            onEventRespond={(id, response) =>
              change("Reply sent", (all) =>
                all.map((e) =>
                  e.id === id
                    ? { ...e, guests: e.guests?.map((g) => (g.personId === VIEWER ? { ...g, response } : g)) }
                    : e,
                ),
              )
            }
            onEventReassign={(id, start, end, personId) =>
              change(`${titled(events.find((e) => e.id === id))} handed over`, (all) =>
                all.map((e) => (e.id === id ? { ...retimed(e, start, end), calendarId: personId } : e)),
              )
            }
          />
        </Panel>
      </div>

      {compact && (
        <Drawer
          open={drawerOpen}
          onOpenChange={setDrawerOpen}
          side="start"
          title="Calendars"
          closeLabel="Close calendars"
        >
          {calendarPane}
        </Drawer>
      )}
    </TemplateShell>
  );
}
