"use client";

/**
 * The calendar station: every view of one calendar in one frame. The toolbar
 * (the sidebar's menu button, Today, previous and next, the range as its
 * title, the view, and Create, the main action, at its end; a floating
 * button on a phone), the sidebar (a small month, the calendars to show), the view, and the panels its events open. Day, 3 days and Week are
 * the time grid; Month, Year and Schedule are their own views, and a day
 * pressed in any of them opens that day. Changes go to the schedule the
 * bench owns, each with a toast offering Undo, and Mod+Z undoes the last one.
 *
 * Keys while focus is in the station: T today, J/N and K/P next and
 * previous, C create, and D, X, W, M, Y, A for the six views.
 */

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Button } from "rift-ds/components/Button/Button";
import { Drawer } from "rift-ds/components/Drawer/Drawer";
import { Dropdown } from "rift-ds/components/Dropdown/Dropdown";
import { DropdownMenu } from "rift-ds/components/DropdownMenu/DropdownMenu";
import { IconButton } from "rift-ds/components/IconButton/IconButton";
import { SegmentedControl } from "rift-ds/components/SegmentedControl/SegmentedControl";
import { useToast } from "rift-ds/components/Toast/Toast";
import { useShortcut } from "rift-ds/behaviors/shortcuts";
import { BREAKPOINT_MOBILE_PX, mediaBelow } from "rift-ds/tokens/breakpoints";
import { CALENDAR_GROUPS, CALENDARS, DISPLAY_ZONE, LOCALE, PEOPLE, TODAY, WEEK_STARTS_ON } from "./data";
import { FeedSubscribe } from "./views/FeedSubscribe";
import type { ScheduleFormat } from "./engine/format";
import type { ResolvedEvent, ScheduleCalendar, ScheduleEvent } from "./engine/model";
import {
  DAY_MINUTES,
  addDays,
  addMonths,
  dayString,
  daysFrom,
  formatStamp,
  monthStart,
  snap,
  toStamp,
  weekStart,
  type DayString,
  type Stamp,
} from "./engine/time";
import { newEventId as newId, type useSchedule } from "./useSchedule";
import { AgendaView } from "./views/AgendaView";
import { CalendarSidebar, type CalendarGroup } from "./views/CalendarSidebar";
import type { EventFields } from "./views/EventEditor";
import { EventMenu, openEmptyMenu } from "./views/EventMenu";
import { MiniMonth } from "./views/MiniMonth";
import { DraftPanel, EventPanel } from "./views/EventPanel";
import { MonthView } from "./views/MonthView";
import { ScheduleToolbar } from "./views/ScheduleToolbar";
import { DRAFT_ID, TimeGrid } from "./views/TimeGrid";
import { YearView, busyDays } from "./views/YearView";
import { useScrollCue } from "./views/useScrollCue";
import styles from "./bench.module.css";

type View = "day" | "3day" | "week" | "month" | "year" | "agenda";
const GRID_DAYS: Partial<Record<View, number>> = { day: 1, "3day": 3, week: 7 };
/** How many days the Schedule view lists, and steps by. */
const AGENDA_DAYS = 28;

const VIEWS: { value: View; label: string; key: string; unit: string }[] = [
  { value: "day", label: "Day", key: "d", unit: "day" },
  { value: "3day", label: "3 days", key: "x", unit: "3 days" },
  { value: "week", label: "Week", key: "w", unit: "week" },
  { value: "month", label: "Month", key: "m", unit: "month" },
  { value: "year", label: "Year", key: "y", unit: "year" },
  { value: "agenda", label: "Schedule", key: "a", unit: "4 weeks" },
];

/** The narrowest station, in rem, whose toolbar holds Today, the arrows and a two-year week's title on
    one row beside the view picker and Create; narrower, it folds to the phone's icon bar rather than wrap. */
const BAR_FULL_REM = 56;
/** The narrowest station, in rem, that holds the sidebar beside the calendar. */
const DOCK_MIN_REM = 64;

/** A month's name alone ("December"), for a phone's title in the current year. */
const MONTH_NAME = new Intl.DateTimeFormat(LOCALE, { month: "long", timeZone: "UTC" });

/** The person the lab is seen as: whose reply the panel sets, whose calendar a new event lands on. */
const VIEWER = "maya";

/** Whether the screen is a phone's or a small tablet's, where the sidebar starts hidden. */
const NARROW = mediaBelow(BREAKPOINT_MOBILE_PX);
const subscribeNarrow = (onChange: () => void) => {
  const query = matchMedia(NARROW);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

interface Draft {
  start: Stamp;
  end: Stamp;
  allDay?: boolean;
  /** Opens on the full form rather than the quick one (Create asked for it). */
  expanded?: boolean;
}

interface CalendarStationProps {
  schedule: ReturnType<typeof useSchedule>;
  now: Stamp | null;
  format: ScheduleFormat;
  /** Every calendar, the ones added from a feed included. */
  calendars: ScheduleCalendar[];
  /** Calendars added from a feed, and how to add and remove one. */
  feed: {
    calendars: ScheduleCalendar[];
    nextId: () => string;
    onLoad: (id: string, name: string, events: ScheduleEvent[]) => void;
    onRemove: (id: string) => void;
  };
  /** Fills its container's height, unframed, as an app screen's main area rather than a card on the bench. */
  fill?: boolean;
}

/** A feed's recurring events are expanded over six months back and a year ahead of today. */
const FEED_WINDOW = (() => {
  const [y, m, d] = TODAY.split("-").map(Number);
  return { from: Date.UTC(y, m - 7, d), to: Date.UTC(y + 1, m - 1, d) };
})();

/** The open event's panel in the phone's sheet, drawn as the views draw theirs: from the station's renderPanel. */
function SheetBody({
  r,
  barSlot,
  render,
}: {
  r: ResolvedEvent;
  barSlot: HTMLElement | null | undefined;
  render: (r: ResolvedEvent, barSlot?: HTMLElement | null) => React.ReactNode;
}) {
  return <>{render(r, barSlot)}</>;
}

/** Takes the entrance flag down once no entrance is still running (at once, for a range with nothing in it). */
function settleEntrance(station: HTMLElement) {
  const running = station
    .getAnimations({ subtree: true })
    .some((a) => a instanceof CSSAnimation && /labEnter/.test(a.animationName) && a.playState !== "finished");
  if (!running) delete station.dataset.entering;
}

export function CalendarStation({ schedule, now, format, calendars, feed, fill = false }: CalendarStationProps) {
  const { toast } = useToast();
  const stationRef = useRef<HTMLElement>(null);
  // A phone opens on 3 days, as the phone calendars do, until the reader picks a view.
  const [viewChoice, setView] = useState<View | null>(null);
  const [anchor, setAnchor] = useState(TODAY);
  const [openId, setOpenId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  /* A plain click on empty time opens the empty-time menu, and its New event
     makes the event where the click landed; a right-click there forgets it. */
  const [slot, setSlot] = useState<Draft | null>(null);
  const menuAt = (next: Draft, x: number, y: number) => {
    setSlot(next);
    openEmptyMenu(x, y);
  };
  // The event whose panel the menu's Edit opened, so it opens on the form.
  const [editId, setEditId] = useState<string | null>(null);
  // The sidebar shows by default on a wide screen and hides on a narrow one, where it would push the
  // calendar a screen down; once the reader toggles it, their choice holds at every width.
  const narrow = useSyncExternalStore(subscribeNarrow, () => matchMedia(NARROW).matches, () => false);
  const [sidebarChoice, setSidebarOpen] = useState<boolean | null>(null);
  const view: View = viewChoice ?? (narrow ? "3day" : "week");
  // The sidebar sits beside the calendar only where the station has room for both (DOCK_MIN_REM);
  // narrower, it is a drawer, rather than stacking above the calendar and pushing it a screen down.
  const [docked, setDocked] = useState(true);
  const [barFolds, setBarFolds] = useState(false);
  useEffect(() => {
    const station = stationRef.current;
    if (!station) return;
    const measure = () => {
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
      setDocked(station.clientWidth >= DOCK_MIN_REM * rem);
      setBarFolds(station.clientWidth < BAR_FULL_REM * rem);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(station);
    return () => observer.disconnect();
  }, []);
  const sidebarOpen = docked ? (sidebarChoice ?? true) : false;
  // A phone: the calendars are a drawer, the title opens a month to pick a day from, and an open
  // event is a sheet rather than a popover.
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [monthOpen, setMonthOpen] = useState(false);
  const [sheetBar, setSheetBar] = useState<HTMLElement | null>(null);
  const [hidden, setHidden] = useState<ReadonlySet<string>>(() => new Set());
  // The small month follows the calendar until the reader steps it on its own.
  const [miniMonth, setMiniMonth] = useState<DayString | null>(null);

  /* Month on a phone is stacked: the month locked at the top, its days
     marked with dots and no titles, and the picked day's schedule below. A
     cell is too narrow for an event's name, and a list of the day reads. */
  const stacked = narrow && view === "month";
  // The toolbar folds to icons on a phone, and on any station too narrow for its full row.
  const bar = narrow || barFolds;

  const go = (day: DayString) => {
    setAnchor(day);
    setMiniMonth(null);
  };

  const gridDays = GRID_DAYS[view];
  const days = useMemo(() => {
    const first = view === "week" ? weekStart(anchor, WEEK_STARTS_ON) : anchor;
    return daysFrom(first, gridDays ?? 1);
  }, [anchor, view, gridDays]);
  const first = toStamp(days[0])!;
  const at = toStamp(anchor)!;
  const title =
    view === "month"
      ? format.month(at)
      : view === "year"
        ? format.year(at)
        : view === "agenda"
          ? format.span(at, at + AGENDA_DAYS * DAY_MINUTES)
          : format.span(first, first + days.length * DAY_MINUTES);

  // The days in view, for the small month's band and for where Create lands.
  const range = useMemo(() => {
    if (gridDays !== undefined) return { from: days[0], to: days[days.length - 1] };
    if (view === "month") return { from: monthStart(anchor), to: addDays(addMonths(monthStart(anchor), 1), -1) };
    if (view === "agenda") return { from: anchor, to: addDays(anchor, AGENDA_DAYS - 1) };
    return null;
  }, [gridDays, days, view, anchor]);

  /* The entrance. When the range or the view changes, the station is
     flagged data-entering ("view" when the view itself changed) and its
     events rise in, each day's in order (bench.module.css). The flag comes
     down when the last entrance ends, so an event that remounts later (a
     drop on another day, a duplicate, a calendar shown again) appears in
     place rather than rising. Set on the DOM, so the entrance costs React
     nothing. */
  /* Filling a screen, the sidebar and the view's column scroll on their own:
     their bars stay hidden until the reader scrolls, and an edge fades while
     there is more past it (useScrollCue, the event panel's treatment). The
     column is EventMenu's root, so it is found rather than handed a ref. */
  const sidebarCue = useScrollCue<HTMLDivElement>();
  const mainCue = useScrollCue<HTMLElement>();
  useEffect(() => {
    if (!fill) return;
    const main = stationRef.current?.querySelector<HTMLElement>(`.${styles.calendarMain}`) ?? null;
    return main ? mainCue(main) ?? undefined : undefined;
  }, [fill, mainCue, view]);

  const enterKey = `${view}|${range?.from ?? anchor.slice(0, 4)}`;
  const lastView = useRef<View | null>(null);
  useLayoutEffect(() => {
    const station = stationRef.current;
    if (!station) return;
    station.dataset.entering = lastView.current !== null && lastView.current !== view ? "view" : "range";
    lastView.current = view;
    settleEntrance(station);
    // The key names the range and the view; `view` is read through it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enterKey]);

  const visible = useMemo(
    () => schedule.resolved.filter((r) => !hidden.has(r.event.calendarId)),
    [schedule.resolved, hidden],
  );
  const busy = useMemo(() => busyDays(visible), [visible]);

  // The draft joins the list while its panel is open, so the view draws it like any event.
  const events = useMemo<ResolvedEvent[]>(() => {
    if (!draft) return visible;
    const r: ResolvedEvent = {
      event: { id: DRAFT_ID, title: "", start: formatStamp(draft.start), end: formatStamp(draft.end), calendarId: VIEWER },
      start: draft.start,
      end: draft.end,
      color: CALENDARS.find((c) => c.id === VIEWER)!.color,
      spansDays: Boolean(draft.allDay),
    };
    return [...visible, r];
  }, [visible, draft]);

  const undoable = (title: string) =>
    toast({
      title,
      variant: "neutral",
      duration: 6000,
      action: (
        <Button variant="tertiary" tone="neutral" size="compact" onClick={() => schedule.undo()}>
          Undo
        </Button>
      ),
    });

  const step = (sign: -1 | 1) =>
    go(
      view === "month"
        ? addMonths(anchor, sign)
        : view === "year"
          ? addMonths(anchor, sign * 12)
          : addDays(anchor, sign * (view === "agenda" ? AGENDA_DAYS : gridDays!)),
    );

  /** Create: an hour on today if it is in view (from the next half hour), else on the first day in view at 9 AM. */
  const create = () => {
    const day = range && TODAY >= range.from && TODAY <= range.to ? TODAY : (range?.from ?? anchor);
    const start =
      day === TODAY && now !== null ? snap(now, 30, "ceil") : toStamp(day)! + 9 * 60;
    if (view === "year") {
      setView("day");
      go(day);
    }
    setDraft({ start, end: start + 60, expanded: true });
    setOpenId(DRAFT_ID);
  };

  /** Create on a given day: from the next half hour if it is today, else at 9 AM. */
  const createOn = (day: DayString) => {
    const start = day === TODAY && now !== null ? snap(now, 30, "ceil") : toStamp(day)! + 9 * 60;
    setDraft({ start, end: start + 60, expanded: true });
    setOpenId(DRAFT_ID);
  };

  useShortcut("mod+z", () => schedule.undo(), { description: "Undo the last change", group: "Calendar" });
  useShortcut(["mod+shift+z", "mod+y"], () => schedule.redo(), { description: "Redo the change undone", group: "Calendar" });
  useShortcut("c", create, { scope: stationRef, description: "Create an event", group: "Calendar" });
  useShortcut(
    VIEWS.map((v) => v.key),
    (event) => {
      const next = VIEWS.find((v) => v.key === event.key.toLowerCase());
      if (next) setView(next.value);
    },
    { scope: stationRef, description: "Change the view", group: "Calendar" },
  );

  // An event opened from outside its view (Create, Duplicate) is brought into view first: a Popover
  // stays hidden while its anchor is off screen, and the new event may be scrolled past.
  useEffect(() => {
    if (!openId) return;
    stationRef.current
      ?.querySelector<HTMLElement>(`[data-event-id="${CSS.escape(openId)}"]`)
      ?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [openId]);

  /** Focus goes to an event once it is drawn: a saved draft's new event, so focus never falls to the page. */
  const focusEvent = (id: string) =>
    requestAnimationFrame(() =>
      stationRef.current?.querySelector<HTMLElement>(`[data-event-id="${CSS.escape(id)}"]`)?.focus(),
    );

  const onOpenIdChange = (id: string | null) => {
    // Closing the draft's panel any way but Save throws the draft away.
    if (id !== DRAFT_ID && draft) setDraft(null);
    setEditId(null);
    setOpenId(id);
  };

  const onEventChange = (id: string, start: Stamp, end: Stamp, becomes?: "allday" | "timed") => {
    const r = schedule.resolved.find((e) => e.event.id === id);
    schedule.retime(id, start, end, becomes);
    if (!r) return;
    const allDay = becomes ? becomes === "allday" : r.spansDays;
    const when = allDay ? format.dayShort(start) : `${format.dayShort(start)}, ${format.time(start)}`;
    undoable(becomes === "allday" ? `Made ${r.event.title} all day, ${when}` : `Moved ${r.event.title} to ${when}`);
  };

  const onDelete = (id: string) => {
    const r = schedule.resolved.find((e) => e.event.id === id);
    if (openId === id) setOpenId(null);
    schedule.remove(id);
    if (r) undoable(`Deleted ${r.event.title}`);
  };

  const openDay = (day: string) => {
    go(day);
    setView("day");
  };

  /** A copy on the original, its panel open so the next move is the reader's. */
  const duplicate = (sourceId: string) => {
    const source = schedule.events.find((e) => e.id === sourceId);
    if (!source) return;
    const id = newId();
    schedule.add({ ...source, id });
    setEditId(null);
    setOpenId(id);
    undoable(`Duplicated ${source.title}`);
  };

  const renderPanel = (r: ResolvedEvent, barSlot?: HTMLElement | null) =>
    r.event.id === DRAFT_ID ? (
      <DraftPanel
        r={r}
        format={format}
        calendars={calendars}
        locale={LOCALE}
        startExpanded={draft?.expanded}
        onCancel={() => {
          setDraft(null);
          setOpenId(null);
        }}
        onSave={(fields: EventFields) => {
          const id = newId();
          schedule.add({ id, ...fields });
          setDraft(null);
          setOpenId(null);
          focusEvent(id);
          undoable(`Added ${fields.title}`);
        }}
      />
    ) : (
      <EventPanel
        r={r}
        format={format}
        people={PEOPLE}
        calendars={calendars}
        viewerId={VIEWER}
        locale={LOCALE}
        barSlot={barSlot}
        startEditing={editId === r.event.id}
        onClose={() => setOpenId(null)}
        onDelete={() => {
          setOpenId(null);
          schedule.remove(r.event.id);
          undoable(`Deleted ${r.event.title}`);
        }}
        onDuplicate={() => duplicate(r.event.id)}
        onColor={(color) => {
          schedule.update(r.event.id, { color });
          undoable(`Recoloured ${r.event.title}`);
        }}
        onSave={(fields) => {
          schedule.update(r.event.id, { ...fields, allDay: fields.allDay });
          undoable(`Saved ${fields.title}`);
        }}
        onRespond={(response) => schedule.respond(r.event.id, VIEWER, response)}
      />
    );

  const unit = VIEWS.find((v) => v.value === view)!.unit;

  const sidebar = (
        <CalendarSidebar
          month={miniMonth ?? anchor}
          onMonthChange={(sign) => setMiniMonth(addMonths(miniMonth ?? anchor, sign))}
          weekStartsOn={WEEK_STARTS_ON}
          format={format}
          busy={busy}
          today={now === null ? null : dayString(now)}
          selected={anchor}
          range={range}
          onDayPick={(day) => {
        setDrawerOpen(false);
        go(day);
      }}
          groups={CALENDAR_GROUPS.map((g): CalendarGroup => ({
            id: g.id,
            label: g.label,
            calendars: g.calendarIds.map((id) => CALENDARS.find((c) => c.id === id)!),
          })).concat(
            feed.calendars.length
              ? [{ id: "feeds", label: "Added", calendars: feed.calendars, onRemove: feed.onRemove }]
              : [],
          )}
          footer={
            <FeedSubscribe
              nextId={feed.nextId}
              displayZone={DISPLAY_ZONE}
              window={FEED_WINDOW}
              onLoad={(id, loaded) => feed.onLoad(id, loaded.name, loaded.events)}
            />
          }
          hidden={hidden}
          onHiddenChange={(id, hide) => {
            setHidden((current) => {
              const next = new Set(current);
              if (hide) next.add(id);
              else next.delete(id);
              return next;
            });
            const open = schedule.resolved.find((r) => r.event.id === openId);
            if (hide && open?.event.calendarId === id) setOpenId(null);
          }}
        />
  );

  // The open event, when a phone shows it in a sheet.
  const sheetEvent = narrow && openId ? (events.find((e) => e.event.id === openId) ?? null) : null;
  const viewLabel = VIEWS.find((v) => v.value === view)!.label;

  return (
    <section
      ref={stationRef}
      className={styles.station}
      data-fill={fill || undefined}
      onAnimationEnd={(event) => {
        if (/labEnter/.test(event.animationName)) settleEntrance(event.currentTarget);
      }}
    >
      <ScheduleToolbar
        scope={stationRef}
        // A phone names the month, as the phone calendars do (with its year only outside this one);
        // the days in view are under it.
        title={bar && view !== "year" ? (anchor.slice(0, 4) === TODAY.slice(0, 4) ? MONTH_NAME.format(new Date(at * 60_000)) : format.month(at)) : title}
        onToday={() => go(TODAY)}
        onStep={step}
        previousLabel={`Previous ${unit}`}
        nextLabel={`Next ${unit}`}
        sidebarOpen={docked ? sidebarOpen : drawerOpen}
        onSidebarOpenChange={docked ? setSidebarOpen : setDrawerOpen}
        sidebarLabel="Calendars"
        compact={bar}
        onTitlePress={view === "year" || stacked ? undefined : () => setMonthOpen((open) => !open)}
        titleExpanded={monthOpen}
      >
        {/* Six segments at a wide station, a dropdown at a narrow one: the container chooses, never both. */}
        {!bar && (
        <span className={styles.viewWide}>
          <SegmentedControl
            size="compact"
            aria-label="View"
            value={view}
            onValueChange={(v) => setView(v as View)}
            segments={VIEWS.map(({ value, label }) => ({ value, label }))}
          />
        </span>
        )}
        {bar ? (
          <DropdownMenu
            align="end"
            trigger={<IconButton icon="calendar_view_week" label={`View: ${viewLabel}`} variant="secondary" tone="neutral" />}
            items={VIEWS.map(({ value, label }) => ({ label, selected: value === view, onClick: () => setView(value) }))}
          />
        ) : (
        <span className={styles.viewNarrow}>
          <Dropdown
            size="compact"
            aria-label="View"
            value={view}
            onValueChange={(v) => setView(v as View)}
            options={VIEWS.map(({ value, label }) => ({ value, label }))}
          />
        </span>
        )}
        {/* The main action ends the bar, after the views; a phone folds it to its icon, as TableToolbar does. */}
        {bar ? (
          <IconButton icon="add" label="Create" variant="primary" onClick={create} />
        ) : (
          <Button variant="primary" size="compact" iconLeft="add" onClick={create}>
            Create
          </Button>
        )}
      </ScheduleToolbar>

      {bar && monthOpen && view !== "year" && !stacked && (
        <div className={styles.monthDrop}>
          <MiniMonth
            month={miniMonth ?? anchor}
            weekStartsOn={WEEK_STARTS_ON}
            format={format}
            busy={busy}
            today={now === null ? null : dayString(now)}
            selected={anchor}
            range={range}
            onDayOpen={(day) => {
              setMonthOpen(false);
              go(day);
            }}
            onStep={(sign) => setMiniMonth(addMonths(miniMonth ?? anchor, sign))}
          />
        </div>
      )}

      {/* Docked, the sidebar stays mounted and its column slides between its width and none (inert
          while closed); undocked, it lives in the drawer and the body is one column. */}
      <div className={styles.calendarBody} data-sidebar={!docked ? "none" : sidebarOpen ? "open" : "closed"}>
        {docked && (
          <div ref={sidebarCue} className={styles.sidebarSlot} inert={!sidebarOpen}>
            {sidebar}
          </div>
        )}

        <EventMenu
          className={styles.calendarMain}
          opens={(id) => id !== DRAFT_ID}
          onOpen={({ id }) => onOpenIdChange(id)}
          onEmptyMenu={(fromClick) => {
            if (!fromClick) setSlot(null);
          }}
          emptyItems={[
            slot
              ? {
                  label: slot.allDay ? `New event, ${format.weekdayShort(slot.start)} ${format.dayNumber(slot.start)}` : `New event, ${format.time(slot.start)}`,
                  icon: "add",
                  onClick: () => {
                    setDraft(slot);
                    setOpenId(DRAFT_ID);
                  },
                }
              : { label: "New event", icon: "add", shortcut: "C", onClick: create },
            { label: "Go to today", icon: "today", shortcut: "T", onClick: () => go(TODAY) },
          ]}
        >
          {gridDays !== undefined && (
            <TimeGrid
              sheet={narrow}
              label={`Calendar, ${title}`}
              days={days}
              events={events}
              now={now}
              format={format}
              zoneLabel="ET"
              openId={openId}
              onOpenIdChange={onOpenIdChange}
              onEventChange={onEventChange}
              onCreate={(start, end) => {
                setDraft({ start, end });
                setOpenId(DRAFT_ID);
              }}
              onEmptyPress={(start, end, x, y) => menuAt({ start, end }, x, y)}
              onDelete={onDelete}
              renderPanel={renderPanel}
            />
          )}
          {stacked && (
            <div className={styles.stackedMonth}>
              <div className={styles.stackedMonthTop}>
                <MiniMonth
                  month={anchor}
                  weekStartsOn={WEEK_STARTS_ON}
                  format={format}
                  busy={busy}
                  today={now === null ? null : dayString(now)}
                  selected={anchor}
                  onDayOpen={go}
                  onStep={(sign) => go(addMonths(anchor, sign))}
                />
              </div>
              <AgendaView
                sheet
                plain
                label={`Schedule, ${format.dayFull(toStamp(anchor)!)}`}
                from={anchor}
                days={1}
                events={events}
                now={now}
                format={format}
                openId={openId}
                onOpenIdChange={onOpenIdChange}
                onEventChange={onEventChange}
                onDelete={onDelete}
                renderPanel={renderPanel}
                onDayOpen={openDay}
                weekStartsOn={WEEK_STARTS_ON}
                onCreateDay={createOn}
              />
            </div>
          )}
          {view === "month" && !stacked && (
            <MonthView
              fit={fill}
              sheet={narrow}
              label={`Calendar, ${title}`}
              month={anchor}
              weekStartsOn={WEEK_STARTS_ON}
              events={events}
              now={now}
              format={format}
              openId={openId}
              onOpenIdChange={onOpenIdChange}
              onEventChange={onEventChange}
              onDelete={onDelete}
              renderPanel={renderPanel}
              onCreate={(start, end) => {
                setDraft({ start, end, allDay: true });
                setOpenId(DRAFT_ID);
              }}
              onEmptyPress={(start, end, x, y) => menuAt({ start, end, allDay: true }, x, y)}
              onDayOpen={openDay}
            />
          )}
          {view === "year" && (
            <YearView
              label={`Calendar, ${title}`}
              year={anchor}
              weekStartsOn={WEEK_STARTS_ON}
              events={visible}
              now={now}
              format={format}
              selected={anchor}
              onDayOpen={openDay}
              onMonthOpen={(day) => {
                go(day);
                setView("month");
              }}
            />
          )}
          {view === "agenda" && (
            <AgendaView
              sheet={narrow}
              label={`Schedule, ${title}`}
              from={anchor}
              days={AGENDA_DAYS}
              events={events}
              now={now}
              format={format}
              openId={openId}
              onOpenIdChange={onOpenIdChange}
              onEventChange={onEventChange}
              onDelete={onDelete}
              renderPanel={renderPanel}
              onDayOpen={openDay}
              weekStartsOn={WEEK_STARTS_ON}
              onCreateDay={createOn}
            />
          )}
        </EventMenu>
      </div>

      {!docked && (
        <Drawer
          open={drawerOpen}
          onOpenChange={setDrawerOpen}
          side="start"
          className={styles.calendarsDrawer}
          title="Calendars"
          closeLabel="Close calendars"
        >
          {sidebar}
        </Drawer>
      )}

      {narrow && (
        <>
          <Drawer
            open={sheetEvent !== null}
            onOpenChange={(open) => {
              if (!open) onOpenIdChange(null);
            }}
            side="bottom"
            size="lg"
            className={styles.sheet}
            title={sheetEvent?.event.title || "New event"}
            heading={<div ref={setSheetBar} className={styles.sheetActions} />}
          >
            {sheetEvent && (
              <SheetBody r={sheetEvent} barSlot={sheetEvent.event.id === DRAFT_ID ? undefined : sheetBar} render={renderPanel} />
            )}
          </Drawer>
        </>
      )}
      <p className={styles.note}>
        Drag an event to move it (onto the all-day lane to make it all day, or off it for an hour), its edge to change its time, or empty time to draw a new one; on a touch screen, hold before you drag; in Month, drag across
        days for an all-day event. Press an event to open it, then Edit or Duplicate it, or right-click it (on a touch screen, hold it, then let go) for its menu; a day’s number or “+N more”
        opens that day. With an event focused: Alt+arrows move it, Alt+Shift+Up and Down change its end, Delete
        removes it. With focus in the calendar: T today, J and K next and previous, C create, and D, X, W, M, Y, A
        for the views. Escape cancels a drag; Ctrl+Z or ⌘Z undoes, Ctrl+Shift+Z or ⌘⇧Z redoes.
      </p>
    </section>
  );
}
