"use client";

/**
 * What an event's Popover holds: its details, the reader's reply and every
 * action on it (Edit, Duplicate, Colour, Delete, Close; a right-click on the
 * event opens this same panel, EventMenu), or, for a draft drawn on empty
 * time, the quick-create form. Edit and the draft's "More options" swap the
 * panel's content for the full form (EventEditor) in the same Popover, so
 * focus stays inside it and Escape still closes it. Composed from the
 * library alone; the lab's own CSS only lays the pieces out.
 *
 * The panel is a fixed width, every row a minimum of one control height
 * where it holds a control, and long text wraps (an address, a description)
 * rather than running past the edge.
 */

import React, { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Avatar } from "rift-ds/components/Avatar/Avatar";
import { Button } from "rift-ds/components/Button/Button";
import { DropdownMenu } from "rift-ds/components/DropdownMenu/DropdownMenu";
import { Icon } from "rift-ds/components/Icon/Icon";
import { IconButton } from "rift-ds/components/IconButton/IconButton";
import { Input } from "rift-ds/components/Input/Input";
import { SegmentedControl } from "rift-ds/components/SegmentedControl/SegmentedControl";
import type { ScheduleFormat } from "rift-ds/schedule";
import {
  ACCENT_TOKEN,
  SCHEDULE_COLORS,
  type ScheduleColor,
  type ResolvedEvent,
  type ScheduleCalendar,
  type SchedulePerson,
  type ScheduleResponse,
} from "rift-ds/schedule";
import { startOfDay } from "rift-ds/schedule";
import { EventEditor, fieldsOf, type EventFields } from "./EventEditor";
import { useFocusOnShow } from "./useFocusOnShow";
import { useScrollCue } from "./useScrollCue";
import styles from "./EventPanel.module.css";

const RESPONSE_WORD: Record<ScheduleResponse, string> = {
  yes: "Going",
  no: "Declined",
  maybe: "Maybe",
  awaiting: "Awaiting reply",
};

interface EventPanelProps {
  r: ResolvedEvent;
  format: ScheduleFormat;
  people: SchedulePerson[];
  calendars: ScheduleCalendar[];
  /** The person reading, whose reply the panel sets. */
  viewerId: string;
  locale: string;
  onClose: () => void;
  onDelete: () => void;
  onDuplicate: () => void;
  /** Recolours the event, from the colour menu in the panel's bar. */
  onColor: (color: ScheduleColor) => void;
  onSave: (fields: EventFields) => void;
  onRespond: (response: ScheduleResponse) => void;
  /** Opens on the full form (the menu's Edit asked for it), not the details. */
  startEditing?: boolean;
  /**
   * In a sheet (a phone), the sheet's header row, which already holds its
   * Close: the panel puts Edit, Duplicate and Delete there and leaves the
   * scrolling to the sheet.
   */
  barSlot?: HTMLElement | null;
}

function When({ r, format }: { r: ResolvedEvent; format: ScheduleFormat }) {
  return (
    <p className={styles.when}>
      {r.spansDays
        ? format.span(startOfDay(r.start), r.end)
        : `${format.dayFull(r.start)} · ${format.range(r.start, r.end)}`}
    </p>
  );
}

/** The colours' names, in the colour menu. */
const COLOR_WORD: Record<ScheduleColor, string> = {
  neutral: "Grey",
  coral: "Coral",
  violet: "Violet",
  cobalt: "Cobalt",
  amber: "Amber",
  gold: "Gold",
  mint: "Mint",
};

export function EventPanel({
  r,
  format,
  people,
  calendars,
  viewerId,
  locale,
  onClose,
  onDelete,
  onDuplicate,
  onColor,
  onSave,
  onRespond,
  startEditing,
  barSlot,
}: EventPanelProps) {
  const [editing, setEditing] = useState(Boolean(startEditing));
  const scrollCue = useScrollCue<HTMLDivElement>();
  const { event } = r;
  if (editing)
    return (
      <EventEditor
        initial={fieldsOf(event, r.start, r.end, Boolean(event.allDay))}
        calendars={calendars}
        locale={locale}
        onCancel={() => setEditing(false)}
        onSave={(fields) => {
          setEditing(false);
          onSave(fields);
        }}
      />
    );
  const actions = (withClose: boolean) => (
    <div className={styles.bar}>
      <IconButton icon="edit" label="Edit event" variant="tertiary" tone="neutral" size="compact" onClick={() => setEditing(true)} />
      <IconButton icon="content_copy" label="Duplicate event" variant="tertiary" tone="neutral" size="compact" onClick={onDuplicate} />
      <DropdownMenu
        size="compact"
        align="end"
        trigger={<IconButton icon="palette" label="Colour" variant="tertiary" tone="neutral" size="compact" />}
        items={SCHEDULE_COLORS.map((c) => ({
          label: COLOR_WORD[c],
          selected: c === r.color,
          icon: <span className={styles.optionSwatch} style={{ ["--lab-accent" as string]: ACCENT_TOKEN[c] }} />,
          onClick: () => onColor(c),
        }))}
      />
      <IconButton icon="delete" label="Delete event" variant="tertiary" tone="neutral" size="compact" onClick={onDelete} />
      {withClose && <IconButton icon="close" label="Close" variant="tertiary" tone="neutral" size="compact" onClick={onClose} />}
    </div>
  );
  const calendar = calendars.find((c) => c.id === event.calendarId);
  const byId = new Map(people.map((p) => [p.id, p]));
  const guests = event.guests ?? [];
  const mine = guests.find((g) => g.personId === viewerId);
  const counts = guests.reduce<Record<string, number>>((acc, g) => {
    acc[g.response] = (acc[g.response] ?? 0) + 1;
    return acc;
  }, {});
  const tally = (["yes", "maybe", "no", "awaiting"] as const)
    .filter((k) => counts[k])
    .map((k) => `${counts[k]} ${k === "awaiting" ? "awaiting" : k}`)
    .join(", ");

  return (
    <div
      className={styles.panel}
      data-no-drag=""
      data-sheet={barSlot ? "" : undefined}
      style={{ ["--lab-accent" as string]: ACCENT_TOKEN[r.color] }}
    >
      {barSlot ? createPortal(actions(false), barSlot) : actions(true)}

      <div className={styles.heading}>
        <span className={styles.swatch} aria-hidden="true" />
        <div className={styles.headingText}>
          <h3 className={styles.title}>{event.title}</h3>
          <When r={r} format={format} />
          {event.tentative && <p className={styles.meta}>Tentative</p>}
        </div>
      </div>

      {/* The heading and the reply stay put; only what sits between them scrolls. */}
      <div ref={scrollCue} className={styles.body}>
        {event.location && (
          <div className={styles.row}>
            <Icon name="location_on" size="500" tone="neutral" className={styles.icon} />
            <span className={styles.rowText}>{event.location}</span>
          </div>
        )}

        {guests.length > 0 && (
          <div className={styles.row}>
            <Icon name="group" size="500" tone="neutral" className={styles.icon} />
            <div className={styles.rowText}>
              <p className={styles.strong}>
                {guests.length} {guests.length === 1 ? "guest" : "guests"}
              </p>
              <p className={styles.meta}>{tally}</p>
              <ul className={styles.guests}>
                {guests.map((g) => {
                  const person = byId.get(g.personId);
                  return (
                    <li key={g.personId} className={styles.guest}>
                      <Avatar src={person?.avatar} name={person?.name ?? g.personId} alt="" size="sm" />
                      <span className={styles.guestName}>
                        {person?.name ?? g.personId}
                        {g.organizer && <span className={styles.meta}> · Organizer</span>}
                      </span>
                      <span className={styles.response}>{RESPONSE_WORD[g.response]}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        )}

        {event.description && (
          <div className={styles.row}>
            <Icon name="notes" size="500" tone="neutral" className={styles.icon} />
            <p className={styles.rowText}>{event.description}</p>
          </div>
        )}

        {calendar && (
          <div className={styles.row}>
            <Icon name="calendar_today" size="500" tone="neutral" className={styles.icon} />
            <span className={styles.rowText}>{calendar.label}</span>
          </div>
        )}
      </div>

      {mine && !mine.organizer && (
        <div className={styles.footer}>
          <span className={styles.footerLabel}>Going?</span>
          <SegmentedControl
            size="compact"
            aria-label="Your reply"
            value={mine.response === "awaiting" ? "" : mine.response}
            onValueChange={(v) => onRespond(v as ScheduleResponse)}
            segments={[
              { value: "yes", label: "Yes", icon: "check" },
              { value: "no", label: "No", icon: "close" },
              { value: "maybe", label: "Maybe", icon: "help" },
            ]}
          />
        </div>
      )}
    </div>
  );
}

interface DraftPanelProps {
  r: ResolvedEvent;
  format: ScheduleFormat;
  calendars: ScheduleCalendar[];
  locale: string;
  onSave: (fields: EventFields) => void;
  onCancel: () => void;
  /** Opens on the full form (Create asked for it), not the quick one. */
  startExpanded?: boolean;
}

/**
 * The quick-create form a draft opens with: a title, the time it was drawn
 * at, More options, Cancel and Save. More options carries the title typed so
 * far into the full form.
 */
export function DraftPanel({ r, format, calendars, locale, onSave, onCancel, startExpanded }: DraftPanelProps) {
  const [title, setTitle] = useState("");
  const [more, setMore] = useState(Boolean(startExpanded));
  const formRef = useRef<HTMLFormElement>(null);
  useFocusOnShow(formRef);
  const fields = (name: string) => fieldsOf({ ...r.event, title: name }, r.start, r.end, r.spansDays);
  if (more)
    return <EventEditor initial={fields(title)} calendars={calendars} locale={locale} onSave={onSave} onCancel={onCancel} />;
  return (
    <form
      ref={formRef}
      className={styles.panel}
      data-no-drag=""
      onSubmit={(e) => {
        e.preventDefault();
        onSave(fields(title.trim() || "(No title)"));
      }}
    >
      <div className={styles.headingText}>
        <Input
          label="Title"
          value={title}
          onValueChange={setTitle}
          placeholder="Add a title"
        />
        <When r={r} format={format} />
      </div>
      <div className={styles.actions}>
        <Button variant="tertiary" tone="neutral" size="compact" type="button" className={styles.more} onClick={() => setMore(true)}>
          More options
        </Button>
        <Button variant="tertiary" tone="neutral" size="compact" type="button" onClick={onCancel}>
          Cancel
        </Button>
        <Button variant="primary" size="compact" type="submit">
          Save
        </Button>
      </div>
    </form>
  );
}
