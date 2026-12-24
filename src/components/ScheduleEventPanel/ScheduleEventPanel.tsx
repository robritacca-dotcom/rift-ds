'use client';

import React from 'react';
import { Avatar } from '../Avatar/Avatar';
import { DropdownMenu } from '../DropdownMenu/DropdownMenu';
import { Icon } from '../Icon/Icon';
import { IconButton } from '../IconButton/IconButton';
import { SegmentedControl } from '../SegmentedControl/SegmentedControl';
import { useLocale } from '../../behaviors/LocaleProvider';
import { scheduleFormat } from '../../schedule/format';
import {
  SCHEDULE_COLORS,
  type ResolvedEvent,
  type ScheduleCalendar,
  type ScheduleColor,
  type SchedulePerson,
  type ScheduleResponse,
} from '../../schedule/model';
import { startOfDay } from '../../schedule/time';
import '../../behaviors/schedule-accent.css';
import './ScheduleEventPanel.css';

const RESPONSE_LABEL: Record<ScheduleResponse, string> = {
  yes: 'Going',
  no: 'Declined',
  maybe: 'Maybe',
  awaiting: 'Awaiting reply',
};

const COLOR_NAME: Record<ScheduleColor, string> = {
  neutral: 'Grey',
  coral: 'Coral',
  violet: 'Violet',
  cobalt: 'Cobalt',
  amber: 'Amber',
  gold: 'Gold',
  mint: 'Mint',
};

type ScheduleEventPanelOwnProps = {
  /** The event, as a view hands it to `renderEventPanel`. */
  event: ResolvedEvent;
  /** Everyone who can be a guest, so a guest row shows a name and portrait rather than an id. */
  people?: SchedulePerson[];
  /** The calendars, so the panel can name the one the event sits on. */
  calendars?: ScheduleCalendar[];
  /** The person reading. When they are a guest and not the organizer, the panel asks for their reply. */
  viewerId?: string;
  /** BCP 47 locale for the event's date and time. Defaults to the nearest LocaleProvider, then `en-US`. */
  locale?: string;
  /** Called by the Edit button. Left out, the panel draws no Edit. */
  onEdit?: () => void;
  /** Called by the Duplicate button. Left out, the panel draws no Duplicate. */
  onDuplicate?: () => void;
  /** Called with the colour picked from the Colour menu. Left out, the panel draws no Colour menu. */
  onColorChange?: (color: ScheduleColor) => void;
  /** Called by the Delete button. Left out, the panel draws no Delete. */
  onDelete?: () => void;
  /** Called by the Close button. Left out, the panel draws no Close (a Popover still closes on Escape and outside presses). */
  onClose?: () => void;
  /** Called with the viewer's reply. Left out, the reply row shows nothing to press. */
  onRespond?: (response: ScheduleResponse) => void;
  /** Drawn under the details, past a rule: where the event leads, as a link or a button. */
  footer?: React.ReactNode;
  /** The Edit button's name and tooltip. */
  editLabel?: string;
  /** The Duplicate button's name and tooltip. */
  duplicateLabel?: string;
  /** The Colour menu's name and tooltip. */
  colorLabel?: string;
  /** A colour's name in the Colour menu. */
  colorNameLabel?: (color: ScheduleColor) => string;
  /** The Delete button's name and tooltip. */
  deleteLabel?: string;
  /** The Close button's name and tooltip. */
  closeLabel?: string;
  /** The line under a tentative event's time. */
  tentativeLabel?: string;
  /** The guests' heading, from their count. */
  guestCountLabel?: (count: number) => string;
  /** A guest's reply, as written beside their name and in the tally. */
  responseLabel?: (response: ScheduleResponse) => string;
  /** Written after the organizer's name. */
  organizerLabel?: string;
  /** The reply row's prompt. */
  replyLabel?: string;
  /** A reply's word on its segment. */
  replyOptionLabel?: (response: Exclude<ScheduleResponse, 'awaiting'>) => string;
  /** Additional CSS class names. */
  className?: string;
};

export interface ScheduleEventPanelProps
  extends ScheduleEventPanelOwnProps,
    Omit<React.ComponentPropsWithRef<'div'>, keyof ScheduleEventPanelOwnProps> {}

/**
 * One event's details, for a schedule view's Popover: its colour, title and
 * time, its place, guests and their replies, its notes and calendar, the
 * viewer's own reply, and a bar of the actions the host passes handlers for.
 * With no handlers it is a read-only card.
 */
export function ScheduleEventPanel({
  event: r,
  people = [],
  calendars = [],
  viewerId,
  locale: localeProp,
  onEdit,
  onDuplicate,
  onColorChange,
  onDelete,
  onClose,
  onRespond,
  footer,
  editLabel = 'Edit event',
  duplicateLabel = 'Duplicate event',
  colorLabel = 'Colour',
  colorNameLabel = (color) => COLOR_NAME[color],
  deleteLabel = 'Delete event',
  closeLabel = 'Close',
  tentativeLabel = 'Tentative',
  guestCountLabel = (count) => (count === 1 ? '1 guest' : `${count} guests`),
  responseLabel = (response) => RESPONSE_LABEL[response],
  organizerLabel = 'Organizer',
  replyLabel = 'Going?',
  replyOptionLabel = (response) => ({ yes: 'Yes', no: 'No', maybe: 'Maybe' })[response],
  className = '',
  ref,
  ...rest
}: ScheduleEventPanelProps) {
  const locale = useLocale(localeProp);
  const format = React.useMemo(() => scheduleFormat(locale), [locale]);
  const { event } = r;
  const calendar = calendars.find((c) => c.id === event.calendarId);
  const byId = new Map(people.map((p) => [p.id, p]));
  const guests = event.guests ?? [];
  const mine = viewerId === undefined ? undefined : guests.find((g) => g.personId === viewerId);
  const counts = guests.reduce<Partial<Record<ScheduleResponse, number>>>((acc, g) => {
    acc[g.response] = (acc[g.response] ?? 0) + 1;
    return acc;
  }, {});
  const tally = (['yes', 'maybe', 'no', 'awaiting'] as const)
    .filter((k) => counts[k])
    .map((k) => `${counts[k]} ${responseLabel(k).toLowerCase()}`)
    .join(', ');
  const when = r.spansDays
    ? format.span(startOfDay(r.start), r.end)
    : `${format.dayFull(r.start)} · ${format.range(r.start, r.end)}`;
  const actions = onEdit || onDuplicate || onColorChange || onDelete || onClose;

  return (
    <div
      {...rest}
      ref={ref}
      className={['ds-schedule-event-panel', className].filter(Boolean).join(' ')}
      data-schedule-color={r.color}
    >
      {actions && (
        <div className="ds-schedule-event-panel__bar">
          {onEdit && (
            <IconButton icon="edit" label={editLabel} variant="tertiary" tone="neutral" size="compact" onClick={onEdit} />
          )}
          {onDuplicate && (
            <IconButton
              icon="content_copy"
              label={duplicateLabel}
              variant="tertiary"
              tone="neutral"
              size="compact"
              onClick={onDuplicate}
            />
          )}
          {onColorChange && (
            <DropdownMenu
              size="compact"
              align="end"
              trigger={<IconButton icon="palette" label={colorLabel} variant="tertiary" tone="neutral" size="compact" />}
              items={SCHEDULE_COLORS.map((color) => ({
                label: colorNameLabel(color),
                selected: color === r.color,
                icon: <span className="ds-schedule-event-panel__option-swatch" data-schedule-color={color} aria-hidden="true" />,
                onClick: () => onColorChange(color),
              }))}
            />
          )}
          {onDelete && (
            <IconButton icon="delete" label={deleteLabel} variant="tertiary" tone="neutral" size="compact" onClick={onDelete} />
          )}
          {onClose && (
            <IconButton icon="close" label={closeLabel} variant="tertiary" tone="neutral" size="compact" onClick={onClose} />
          )}
        </div>
      )}

      <div className="ds-schedule-event-panel__heading">
        <span className="ds-schedule-event-panel__swatch" aria-hidden="true" />
        <div className="ds-schedule-event-panel__heading-text">
          <h3 className="ds-schedule-event-panel__title">{event.title}</h3>
          <p className="ds-schedule-event-panel__when">{when}</p>
          {event.tentative && <p className="ds-schedule-event-panel__meta">{tentativeLabel}</p>}
        </div>
      </div>

      <div className="ds-schedule-event-panel__body">
        {event.location && (
          <div className="ds-schedule-event-panel__row">
            <Icon name="location_on" size="500" tone="neutral" className="ds-schedule-event-panel__icon" />
            <span className="ds-schedule-event-panel__text">{event.location}</span>
          </div>
        )}
        {guests.length > 0 && (
          <div className="ds-schedule-event-panel__row">
            <Icon name="group" size="500" tone="neutral" className="ds-schedule-event-panel__icon" />
            <div className="ds-schedule-event-panel__text">
              <p className="ds-schedule-event-panel__strong">{guestCountLabel(guests.length)}</p>
              <p className="ds-schedule-event-panel__meta">{tally}</p>
              <ul className="ds-schedule-event-panel__guests">
                {guests.map((g) => {
                  const person = byId.get(g.personId);
                  const name = person?.name ?? g.personId;
                  return (
                    <li key={g.personId} className="ds-schedule-event-panel__guest">
                      <Avatar src={person?.avatar} name={name} alt="" size="sm" />
                      <span className="ds-schedule-event-panel__guest-name">
                        {name}
                        {g.organizer && <span className="ds-schedule-event-panel__meta"> · {organizerLabel}</span>}
                      </span>
                      <span className="ds-schedule-event-panel__response">{responseLabel(g.response)}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        )}
        {event.description && (
          <div className="ds-schedule-event-panel__row">
            <Icon name="notes" size="500" tone="neutral" className="ds-schedule-event-panel__icon" />
            <p className="ds-schedule-event-panel__text">{event.description}</p>
          </div>
        )}
        {calendar && (
          <div className="ds-schedule-event-panel__row">
            <Icon name="calendar_today" size="500" tone="neutral" className="ds-schedule-event-panel__icon" />
            <span className="ds-schedule-event-panel__text">{calendar.label}</span>
          </div>
        )}
      </div>

      {mine && !mine.organizer && onRespond && (
        <div className="ds-schedule-event-panel__footer">
          <span className="ds-schedule-event-panel__strong">{replyLabel}</span>
          <SegmentedControl
            size="compact"
            aria-label={replyLabel}
            value={mine.response === 'awaiting' ? '' : mine.response}
            onValueChange={(v) => onRespond(v as ScheduleResponse)}
            segments={[
              { value: 'yes', label: replyOptionLabel('yes'), icon: 'check' },
              { value: 'no', label: replyOptionLabel('no'), icon: 'close' },
              { value: 'maybe', label: replyOptionLabel('maybe'), icon: 'help' },
            ]}
          />
        </div>
      )}
      {footer && <div className="ds-schedule-event-panel__footer">{footer}</div>}
    </div>
  );
}
