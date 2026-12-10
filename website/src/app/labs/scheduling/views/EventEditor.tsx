"use client";

/**
 * The full event form, inside the same Popover as the event: what an event's
 * Edit and a draft's "More options" open. Title, all day, the date and
 * times (or the first and last day), the place, the calendar and the notes,
 * then Cancel and Save. Composed from the library's fields alone.
 *
 * Times are the wall-clock strings the model stores. An end time at or
 * before the start means the next day, as a desk calendar reads "10 PM to
 * 1 AM", and the form says so under the end; an all-day event whose last day
 * comes before its first is the one error, and Save waits for it.
 */

import React, { useId, useRef, useState } from "react";
import { Button } from "rift-ds/components/Button/Button";
import { Checkbox } from "rift-ds/components/Checkbox/Checkbox";
import { DateInput } from "rift-ds/components/DateInput/DateInput";
import { Dropdown } from "rift-ds/components/Dropdown/Dropdown";
import { Input } from "rift-ds/components/Input/Input";
import { Textarea } from "rift-ds/components/Textarea/Textarea";
import { TimePicker } from "rift-ds/components/TimePicker/TimePicker";
import { ACCENT_TOKEN, type ScheduleCalendar, type ScheduleEvent } from "rift-ds/schedule";
import { DAY_MINUTES, addDays, dayString, formatStamp, type Stamp } from "rift-ds/schedule";
import styles from "./EventPanel.module.css";
import { useFocusOnShow } from "./useFocusOnShow";
import { useScrollCue } from "./useScrollCue";

/** The fields the form writes: everything of an event but its id, guests and colour. */
export type EventFields = Pick<ScheduleEvent, "title" | "start" | "end" | "allDay" | "calendarId" | "location" | "description">;

/** The form's starting point from an event's worked-out interval. */
export function fieldsOf(event: Pick<ScheduleEvent, "title" | "calendarId" | "location" | "description">, start: Stamp, end: Stamp, allDay: boolean): EventFields {
  return {
    title: event.title,
    calendarId: event.calendarId,
    location: event.location,
    description: event.description,
    allDay,
    start: allDay ? dayString(start) : formatStamp(start),
    end: allDay ? dayString(end - DAY_MINUTES) : formatStamp(end),
  };
}

interface EventEditorProps {
  initial: EventFields;
  calendars: ScheduleCalendar[];
  locale: string;
  onSave: (fields: EventFields) => void;
  onCancel: () => void;
  saveLabel?: string;
}

const clockOf = (text: string) => text.slice(11, 16) || "09:00";

export function EventEditor({ initial, calendars, locale, onSave, onCancel, saveLabel = "Save" }: EventEditorProps) {
  const titleId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const scrollCue = useScrollCue<HTMLDivElement>();
  useFocusOnShow(formRef);
  const [title, setTitle] = useState(initial.title);
  const [allDay, setAllDay] = useState(Boolean(initial.allDay));
  // Timed: one date and two clocks. All day: a first and a last day. Both kept, so toggling back loses nothing.
  const [date, setDate] = useState(initial.start.slice(0, 10));
  const [from, setFrom] = useState(initial.allDay ? "09:00" : clockOf(initial.start));
  const [to, setTo] = useState(initial.allDay ? "10:00" : clockOf(initial.end));
  const [firstDay, setFirstDay] = useState(initial.start.slice(0, 10));
  const [lastDay, setLastDay] = useState(initial.allDay ? initial.end.slice(0, 10) : initial.start.slice(0, 10));
  const [location, setLocation] = useState(initial.location ?? "");
  const [calendarId, setCalendarId] = useState(initial.calendarId);
  const [description, setDescription] = useState(initial.description ?? "");

  const nextDay = !allDay && to <= from;
  const backwards = allDay && lastDay < firstDay;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (backwards) return;
    onSave({
      title: title.trim() || "(No title)",
      calendarId,
      location: location.trim() || undefined,
      description: description.trim() || undefined,
      allDay: allDay || undefined,
      start: allDay ? firstDay : `${date}T${from}`,
      end: allDay ? lastDay : `${nextDay ? addDays(date, 1) : date}T${to}`,
    });
  };

  return (
    <form ref={formRef} className={styles.panel} data-no-drag="" aria-labelledby={titleId} onSubmit={submit}>
      <h3 id={titleId} className={styles.formTitle}>
        {initial.title ? "Edit event" : "New event"}
      </h3>
      {/* The heading and Cancel and Save stay put; only the fields scroll. */}
      <div ref={scrollCue} className={styles.body}>
        <Input label="Title" value={title} onValueChange={setTitle} placeholder="Add a title" />
        <Checkbox
          size="compact"
          label="All day"
          checked={allDay}
          onCheckedChange={(on) => {
            setAllDay(on);
            // The day the reader was on carries across.
            if (on) {
              setFirstDay(date);
              if (lastDay < date) setLastDay(date);
            } else setDate(firstDay);
          }}
        />
        {allDay ? (
          <div className={styles.pair}>
            <DateInput label="Starts" value={firstDay} onValueChange={setFirstDay} />
            <DateInput
              label="Ends"
              value={lastDay}
              min={firstDay}
              onValueChange={setLastDay}
              error={backwards}
              errorText={backwards ? "Ends before it starts" : undefined}
            />
          </div>
        ) : (
          <>
            <DateInput label="Date" value={date} onValueChange={setDate} />
            <div className={styles.pair}>
              <TimePicker label="From" value={from} onValueChange={setFrom} stepMinutes={15} locale={locale} />
              <TimePicker
                label="To"
                value={to}
                onValueChange={setTo}
                stepMinutes={15}
                locale={locale}
                helperText={nextDay ? "The next day" : undefined}
              />
            </div>
          </>
        )}
        <Input label="Location" value={location} onValueChange={setLocation} placeholder="Add a place" />
        <Dropdown
          label="Calendar"
          value={calendarId}
          onValueChange={setCalendarId}
          options={calendars.map((c) => ({
            value: c.id,
            label: c.label,
            icon: <span className={styles.optionSwatch} style={{ ["--lab-accent" as string]: ACCENT_TOKEN[c.color] }} />,
          }))}
        />
        <Textarea label="Notes" value={description} onValueChange={setDescription} rows={3} resize="vertical" />
      </div>
      <div className={styles.actions}>
        <Button variant="tertiary" tone="neutral" size="compact" type="button" onClick={onCancel}>
          Cancel
        </Button>
        <Button variant="primary" size="compact" type="submit">
          {saveLabel}
        </Button>
      </div>
    </form>
  );
}
