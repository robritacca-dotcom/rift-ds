'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { Button } from '../Button/Button';
import { Checkbox } from '../Checkbox/Checkbox';
import { DateInput } from '../DateInput/DateInput';
import { Dropdown } from '../Dropdown/Dropdown';
import { Input } from '../Input/Input';
import { Textarea } from '../Textarea/Textarea';
import { TimePicker } from '../TimePicker/TimePicker';
import { useLocale } from '../../behaviors/LocaleProvider';
import { scheduleFormat } from '../../schedule/format';
import type { ScheduleCalendar, ScheduleEventFields } from '../../schedule/model';
import { DAY_MINUTES, addDays, toStamp } from '../../schedule/time';
import '../../behaviors/schedule-accent.css';
import './ScheduleEventForm.css';

const clockOf = (text: string) => text.slice(11, 16) || '09:00';

type ScheduleEventFormOwnProps = {
  /** Where the form starts: a new event's drawn interval, or `eventFields(event)` for an edit. Read once, on mount. */
  defaultValue: ScheduleEventFields;
  /** The calendars an event can sit on, for the Calendar field. */
  calendars: ScheduleCalendar[];
  /** Called with the fields on Save. An empty title is saved as `untitledLabel`. */
  onSave: (fields: ScheduleEventFields) => void;
  /** Called by Cancel. */
  onCancel: () => void;
  /** Opens on the quick form (a title, the time, More options, Cancel and Save) rather than every field. More options opens the rest. */
  quick?: boolean;
  /** Moves focus to the title once the form can take it, for a form opened by a press elsewhere. */
  autoFocus?: boolean;
  /** Minutes between the times the pickers offer. */
  step?: number;
  /** BCP 47 locale for the times. Defaults to the nearest LocaleProvider, then `en-US`. */
  locale?: string;
  /** The full form's heading for a new event (an empty `defaultValue.title`). */
  newHeadingLabel?: string;
  /** The full form's heading for an existing event. */
  editHeadingLabel?: string;
  /** The title field's label. */
  titleLabel?: string;
  /** The title field's placeholder. */
  titlePlaceholder?: string;
  /** The title an event is saved with when none is typed. */
  untitledLabel?: string;
  /** The all-day checkbox's label. */
  allDayLabel?: string;
  /** The date field's label, for a timed event. */
  dateLabel?: string;
  /** The start time's label. */
  fromLabel?: string;
  /** The end time's label. */
  toLabel?: string;
  /** Written under the end time when it is at or before the start, so the event ends the next day. */
  nextDayLabel?: string;
  /** The first day's label, for an all-day event. */
  startsLabel?: string;
  /** The last day's label, for an all-day event. */
  endsLabel?: string;
  /** The error under the last day when it comes before the first. */
  endsBeforeLabel?: string;
  /** The place field's label. */
  locationLabel?: string;
  /** The place field's placeholder. */
  locationPlaceholder?: string;
  /** The calendar field's label. */
  calendarLabel?: string;
  /** The notes field's label. */
  notesLabel?: string;
  /** The quick form's button that opens every field. */
  moreOptionsLabel?: string;
  /** The cancel button's text. */
  cancelLabel?: string;
  /** The save button's text. */
  saveLabel?: string;
  /** Additional CSS class names. */
  className?: string;
};

export interface ScheduleEventFormProps
  extends ScheduleEventFormOwnProps,
    Omit<React.ComponentPropsWithRef<'form'>, keyof ScheduleEventFormOwnProps | 'onSubmit'> {}

/**
 * The form an event is made and edited with, for a schedule view's Popover:
 * a title, all day, the date and times (or the first and last day), the
 * place, the calendar and the notes, then Cancel and Save. An end time at or
 * before the start means the next day, as a desk calendar reads "10 PM to
 * 1 AM"; an all-day event whose last day comes before its first is the one
 * error, and Save waits for it.
 */
export function ScheduleEventForm({
  defaultValue,
  calendars,
  onSave,
  onCancel,
  quick: quickProp = false,
  autoFocus = true,
  step = 15,
  locale: localeProp,
  newHeadingLabel = 'New event',
  editHeadingLabel = 'Edit event',
  titleLabel = 'Title',
  titlePlaceholder = 'Add a title',
  untitledLabel = '(No title)',
  allDayLabel = 'All day',
  dateLabel = 'Date',
  fromLabel = 'From',
  toLabel = 'To',
  nextDayLabel = 'The next day',
  startsLabel = 'Starts',
  endsLabel = 'Ends',
  endsBeforeLabel = 'Ends before it starts',
  locationLabel = 'Location',
  locationPlaceholder = 'Add a place',
  calendarLabel = 'Calendar',
  notesLabel = 'Notes',
  moreOptionsLabel = 'More options',
  cancelLabel = 'Cancel',
  saveLabel = 'Save',
  className = '',
  ref,
  ...rest
}: ScheduleEventFormProps) {
  const locale = useLocale(localeProp);
  const format = React.useMemo(() => scheduleFormat(locale), [locale]);
  const headingId = useId();
  const formRef = useRef<HTMLFormElement | null>(null);
  const setRef = (node: HTMLFormElement | null) => {
    formRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) ref.current = node;
  };

  const initial = defaultValue;
  const [quick, setQuick] = useState(quickProp);
  const [title, setTitle] = useState(initial.title);
  const [allDay, setAllDay] = useState(Boolean(initial.allDay));
  // Timed: one date and two clocks. All day: a first and a last day. Both kept, so toggling back loses nothing.
  const [date, setDate] = useState(initial.start.slice(0, 10));
  const [from, setFrom] = useState(initial.allDay ? '09:00' : clockOf(initial.start));
  const [to, setTo] = useState(initial.allDay ? '10:00' : clockOf(initial.end));
  const [firstDay, setFirstDay] = useState(initial.start.slice(0, 10));
  const [lastDay, setLastDay] = useState(initial.allDay ? initial.end.slice(0, 10) : initial.start.slice(0, 10));
  const [location, setLocation] = useState(initial.location ?? '');
  const [calendarId, setCalendarId] = useState(initial.calendarId);
  const [description, setDescription] = useState(initial.description ?? '');

  const nextDay = !allDay && to <= from;
  const backwards = allDay && lastDay < firstDay;

  /* A form opened by state (a draft drawn, Create pressed) mounts while its
     Popover is still fading in and cannot yet take focus, so autoFocus would
     land nowhere: try each frame until focus sticks, for at most a second,
     and stop if the reader focuses something else first. */
  useEffect(() => {
    if (!autoFocus) return;
    const before = document.activeElement;
    let frame = 0;
    let tries = 0;
    const attempt = () => {
      const field = formRef.current?.querySelector<HTMLElement>('input:not([type=checkbox])');
      if (!field || document.activeElement === field) return;
      if (document.activeElement !== before && document.activeElement !== document.body) return;
      field.focus();
      if (document.activeElement !== field && ++tries < 60) frame = requestAnimationFrame(attempt);
    };
    attempt();
    return () => cancelAnimationFrame(frame);
  }, [autoFocus, quick]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (backwards) return;
    onSave({
      title: title.trim() || untitledLabel,
      calendarId,
      location: location.trim() || undefined,
      description: description.trim() || undefined,
      guests: initial.guests,
      allDay: allDay || undefined,
      start: allDay ? firstDay : `${date}T${from}`,
      end: allDay ? lastDay : `${nextDay ? addDays(date, 1) : date}T${to}`,
    });
  };

  const classes = ['ds-schedule-event-form', quick && 'ds-schedule-event-form--quick', className]
    .filter(Boolean)
    .join(' ');

  const buttons = (
    <div className="ds-schedule-event-form__actions">
      {quick && (
        <Button
          variant="tertiary"
          tone="neutral"
          size="compact"
          type="button"
          className="ds-schedule-event-form__more"
          onClick={() => setQuick(false)}
        >
          {moreOptionsLabel}
        </Button>
      )}
      <Button variant="tertiary" tone="neutral" size="compact" type="button" onClick={onCancel}>
        {cancelLabel}
      </Button>
      <Button variant="primary" size="compact" type="submit">
        {saveLabel}
      </Button>
    </div>
  );

  if (quick) {
    const start = toStamp(initial.start);
    const endStamp = toStamp(initial.end);
    const when =
      start === null || endStamp === null
        ? ''
        : initial.allDay
          ? format.span(start, endStamp + DAY_MINUTES)
          : `${format.dayFull(start)} · ${format.range(start, endStamp)}`;
    return (
      <form {...rest} ref={setRef} className={classes} aria-label={newHeadingLabel} onSubmit={submit}>
        <div className="ds-schedule-event-form__quick">
          <Input label={titleLabel} value={title} onValueChange={setTitle} placeholder={titlePlaceholder} />
          <p className="ds-schedule-event-form__when">{when}</p>
        </div>
        {buttons}
      </form>
    );
  }

  return (
    <form {...rest} ref={setRef} className={classes} aria-labelledby={headingId} onSubmit={submit}>
      <h3 id={headingId} className="ds-schedule-event-form__heading">
        {initial.title ? editHeadingLabel : newHeadingLabel}
      </h3>
      <div className="ds-schedule-event-form__body">
        <Input label={titleLabel} value={title} onValueChange={setTitle} placeholder={titlePlaceholder} />
        <Checkbox
          size="compact"
          label={allDayLabel}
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
          <div className="ds-schedule-event-form__pair">
            <DateInput label={startsLabel} value={firstDay} onValueChange={setFirstDay} />
            <DateInput
              label={endsLabel}
              value={lastDay}
              min={firstDay}
              onValueChange={setLastDay}
              error={backwards}
              errorText={backwards ? endsBeforeLabel : undefined}
            />
          </div>
        ) : (
          <>
            <DateInput label={dateLabel} value={date} onValueChange={setDate} />
            <div className="ds-schedule-event-form__pair">
              <TimePicker label={fromLabel} value={from} onValueChange={setFrom} stepMinutes={step} locale={locale} />
              <TimePicker
                label={toLabel}
                value={to}
                onValueChange={setTo}
                stepMinutes={step}
                locale={locale}
                helperText={nextDay ? nextDayLabel : undefined}
              />
            </div>
          </>
        )}
        <Input label={locationLabel} value={location} onValueChange={setLocation} placeholder={locationPlaceholder} />
        {calendars.length > 0 && (
          <Dropdown
            label={calendarLabel}
            value={calendarId}
            onValueChange={setCalendarId}
            options={calendars.map((c) => ({
              value: c.id,
              label: c.label,
              icon: <span className="ds-schedule-event-form__swatch" data-schedule-color={c.color} aria-hidden="true" />,
            }))}
          />
        )}
        <Textarea label={notesLabel} value={description} onValueChange={setDescription} rows={3} resize="vertical" />
      </div>
      {buttons}
    </form>
  );
}
