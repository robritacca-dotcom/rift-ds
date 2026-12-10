"use client";

/**
 * Phase 2's station: the people timeline in a calendar's frame. The shared
 * toolbar (Today, previous and next week, the week as its title, then how
 * long a meeting find-a-time looks for and the zoom), the timeline, and the
 * panels its events open. Changes go to the schedule the bench owns, so the time grid
 * above shows them too, each with a toast offering Undo.
 */

import React, { useMemo, useRef, useState } from "react";
import { Button } from "rift-ds/components/Button/Button";
import { SegmentedControl } from "rift-ds/components/SegmentedControl/SegmentedControl";
import { useToast } from "rift-ds/components/Toast/Toast";
import { CALENDARS, LOCALE, PEOPLE, TODAY, WEEK_STARTS_ON } from "./data";
import { commonFree } from "rift-ds/schedule";
import type { ScheduleFormat } from "rift-ds/schedule";
import type { ResolvedEvent, ScheduleGuest } from "rift-ds/schedule";
import { DAY_MINUTES, addDays, formatStamp, toStamp, weekStart, type Interval, type Stamp } from "rift-ds/schedule";
import { newEventId, type useSchedule } from "./useSchedule";
import { EventMenu, openEmptyMenu } from "./views/EventMenu";
import { DraftPanel, EventPanel } from "./views/EventPanel";
import { ScheduleToolbar } from "rift-ds/components/ScheduleToolbar/ScheduleToolbar";
import { PeopleTimeline, eventKey } from "./views/PeopleTimeline";
import { DRAFT_ID } from "./views/TimeGrid";
import styles from "./bench.module.css";

type Zoom = "hours" | "day" | "week";
const ZOOM_HOURS: Record<Zoom, number> = { hours: 12, day: 24, week: 7 * 24 };

/** The person the lab is seen as: whose reply the panel sets. */
const VIEWER = "maya";

interface Draft {
  personId: string;
  start: Stamp;
  end: Stamp;
  guests?: ScheduleGuest[];
}

interface TimelineStationProps {
  schedule: ReturnType<typeof useSchedule>;
  now: Stamp | null;
  format: ScheduleFormat;
  /** Fills its container's height, unframed, as an app screen's main area rather than a card on the bench. */
  fill?: boolean;
}

export function TimelineStation({ schedule, now, format, fill = false }: TimelineStationProps) {
  const { toast } = useToast();
  const [zoom, setZoom] = useState<Zoom>("day");
  const [anchor, setAnchor] = useState(TODAY);
  const stationRef = useRef<HTMLElement>(null);
  const [openKey, setOpenKey] = useState<string | null>(null);
  // The event (by its row key) whose panel the menu's Edit opened, so it opens on the form.
  const [editKey, setEditKey] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  /* A plain click on empty time opens the empty-time menu, and its New event
     makes the event where the click landed; a right-click there forgets it. */
  const [slot, setSlot] = useState<Draft | null>(null);
  const [chosen, setChosen] = useState<string[]>(["maya", "jonah", "daniel"]);
  const [minutes, setMinutes] = useState(60);

  const window = useMemo<Interval>(() => {
    const start = toStamp(weekStart(anchor, WEEK_STARTS_ON))!;
    return { start, end: start + 7 * DAY_MINUTES };
  }, [anchor]);
  const title = format.span(window.start, window.end);

  const events = useMemo<ResolvedEvent[]>(() => {
    if (!draft) return schedule.resolved;
    const calendar = CALENDARS.find((c) => c.ownerId === draft.personId)!;
    const r: ResolvedEvent = {
      event: {
        id: DRAFT_ID,
        title: "",
        start: formatStamp(draft.start),
        end: formatStamp(draft.end),
        calendarId: calendar.id,
        guests: draft.guests,
      },
      start: draft.start,
      end: draft.end,
      color: calendar.color,
      spansDays: false,
    };
    return [...schedule.resolved, r];
  }, [schedule.resolved, draft]);

  const chosenPeople = useMemo(() => PEOPLE.filter((p) => chosen.includes(p.id)), [chosen]);
  // Found on the schedule without the draft, so booking a band never hides the band.
  const free = useMemo(
    () => (chosenPeople.length < 2 ? [] : commonFree(chosenPeople, schedule.resolved, CALENDARS, window, minutes)),
    [chosenPeople, schedule.resolved, window, minutes],
  );

  const undoable = (text: string) =>
    toast({
      title: text,
      variant: "neutral",
      duration: 6000,
      action: (
        <Button variant="tertiary" tone="neutral" size="compact" onClick={() => schedule.undo()}>
          Undo
        </Button>
      ),
    });

  const openDraft = (next: Draft) => {
    setDraft(next);
    setOpenKey(eventKey(next.personId, DRAFT_ID));
  };

  const closeDraft = () => {
    setDraft(null);
    setOpenKey(null);
  };

  /** A copy on the original, opened on its owner's row; a calendar with no owner has no row of its own to open it on. */
  const duplicate = (sourceId: string) => {
    const source = schedule.events.find((e) => e.id === sourceId);
    if (!source) return;
    const id = newEventId();
    schedule.add({ ...source, id });
    const owner = CALENDARS.find((c) => c.id === source.calendarId)?.ownerId;
    setEditKey(null);
    setOpenKey(owner ? eventKey(owner, id) : null);
    undoable(`Duplicated ${source.title}`);
  };

  const renderPanel = (r: ResolvedEvent) =>
    r.event.id === DRAFT_ID ? (
      <DraftPanel
        r={r}
        format={format}
        calendars={CALENDARS}
        locale={LOCALE}
        onCancel={closeDraft}
        onSave={(fields) => {
          schedule.add({ id: newEventId(), ...fields, guests: r.event.guests });
          closeDraft();
          undoable(`Added ${fields.title}`);
        }}
      />
    ) : (
      <EventPanel
        r={r}
        format={format}
        people={PEOPLE}
        calendars={CALENDARS}
        viewerId={VIEWER}
        locale={LOCALE}
        startEditing={editKey !== null && editKey === openKey && openKey.endsWith(`|${r.event.id}`)}
        onDuplicate={() => duplicate(r.event.id)}
        onColor={(color) => {
          schedule.update(r.event.id, { color });
          undoable(`Recoloured ${r.event.title}`);
        }}
        onSave={(fields) => {
          schedule.update(r.event.id, fields);
          undoable(`Saved ${fields.title}`);
        }}
        onClose={() => setOpenKey(null)}
        onDelete={() => {
          setOpenKey(null);
          schedule.remove(r.event.id);
          undoable(`Deleted ${r.event.title}`);
        }}
        onRespond={(response) => schedule.respond(r.event.id, VIEWER, response)}
      />
    );

  const titleOf = (id: string) => schedule.resolved.find((e) => e.event.id === id)?.event.title ?? "event";
  const personName = (id: string) => PEOPLE.find((p) => p.id === id)?.name ?? id;

  return (
    <section ref={stationRef} className={styles.station} data-fill={fill || undefined}>
      <ScheduleToolbar
        shortcutScope={stationRef}
        size="compact"
        title={`People, ${title}`}
        onToday={() => setAnchor(TODAY)}
        onStep={(sign) => setAnchor((a) => addDays(a, sign * 7))}
        previousLabel="Previous week"
        nextLabel="Next week"
        actions={
          <>
        <SegmentedControl
          size="compact"
          aria-label="Meeting length"
          value={String(minutes)}
          onValueChange={(v) => setMinutes(Number(v))}
          segments={[
            { value: "30", label: "30 min" },
            { value: "60", label: "1 hour" },
          ]}
        />
        <SegmentedControl
          size="compact"
          aria-label="Zoom"
          value={zoom}
          onValueChange={(v) => setZoom(v as Zoom)}
          segments={[
            { value: "hours", label: "12 hours" },
            { value: "day", label: "Day" },
            { value: "week", label: "Week" },
          ]}
        />
          </>
        }
      />

      <EventMenu
        className={styles.timelineMain}
        opens={(id) => id !== DRAFT_ID}
        onOpen={({ key }) => {
          setEditKey(null);
          if (key) setOpenKey(key);
        }}
        onEmptyMenu={(fromClick) => {
          if (!fromClick) setSlot(null);
        }}
        emptyItems={[
          ...(slot
            ? [
                {
                  label: `New event, ${format.time(slot.start)}`,
                  icon: "add",
                  onClick: () => openDraft(slot),
                },
              ]
            : []),
          { label: "Go to this week", icon: "today", shortcut: "T", onClick: () => setAnchor(TODAY) },
        ]}
      >
      <PeopleTimeline
        label={`People, ${title}`}
        people={PEOPLE}
        calendars={CALENDARS}
        events={events}
        window={window}
        zoomHours={ZOOM_HOURS[zoom]}
        now={now}
        format={format}
        openKey={openKey}
        onOpenKeyChange={(key) => {
          // Closing the draft's panel any way but Save throws the draft away.
          if (draft && key !== eventKey(draft.personId, DRAFT_ID)) setDraft(null);
          setEditKey(null);
          setOpenKey(key);
        }}
        onEventChange={(id, start, end) => {
          schedule.retime(id, start, end);
          undoable(`Moved ${titleOf(id)} to ${format.dayShort(start)}, ${format.time(start)}`);
        }}
        onReassign={(id, personId, start, end) => {
          schedule.reassign(id, personId, start, end);
          undoable(`Gave ${titleOf(id)} to ${personName(personId)}`);
        }}
        onCreate={(personId, start, end) => openDraft({ personId, start, end })}
        onEmptyPress={(personId, start, end, x, y) => {
          setSlot({ personId, start, end });
          openEmptyMenu(x, y);
        }}
        onDelete={(id) => {
          if (openKey?.endsWith(`|${id}`)) setOpenKey(null);
          const name = titleOf(id);
          schedule.remove(id);
          undoable(`Deleted ${name}`);
        }}
        renderPanel={renderPanel}
        chosen={chosen}
        onChosenChange={setChosen}
        free={free}
        onPickFree={(slot) =>
          openDraft({
            personId: chosen.includes(VIEWER) ? VIEWER : chosen[0],
            start: slot.start,
            end: slot.start + minutes,
            guests: chosen.map((personId) => ({
              personId,
              response: "awaiting" as const,
              organizer: personId === (chosen.includes(VIEWER) ? VIEWER : chosen[0]),
            })),
          })
        }
      />
      </EventMenu>
      <p className={styles.note}>
        Drag an event to move it, its start or end edge to change its time, or empty time in a row to draw a new one.
        Drag an event on its owner’s row up or down to give it to someone else. Tick two or more people to see where
        they are all free, then press a free time to book it. With an event focused: Alt+Left and Right move it,
        Alt+Shift+Left and Right change its end, Alt+Up and Down hand it on, Delete removes it. Right-click an event, or hold it on a touch screen, for its menu.
      </p>
    </section>
  );
}
