'use client';

/**
 * Every change made to the app's records, newest first: a year on a graph,
 * filters, then a timeline under the filter's own words (Today, Yesterday, This
 * week, Last week, and a month's name before those). A line opens with who made the change: a person's initials for one
 * made on the page, the assistant's mark, or an outside agent's own logo. Opening
 * a line lists its facts as the change's own card listed them.
 *
 * It is read only and holds nothing but the filters: give it the log, one
 * `ActionLogEntry` (rift-ds/chat/actions) for each change and each undo. A log is
 * added to and never edited, so an undo is a line of its own. This file is yours.
 */

import { Fragment, useState, type ReactNode } from 'react';
import { Avatar } from 'rift-ds/components/Avatar/Avatar';
import { Badge } from 'rift-ds/components/Badge/Badge';
import { Button } from 'rift-ds/components/Button/Button';
import { ContributionGraph } from 'rift-ds/components/ContributionGraph/ContributionGraph';
import { Dialog } from 'rift-ds/components/Dialog/Dialog';
import { EmptyState } from 'rift-ds/components/EmptyState/EmptyState';
import { FilterBar, type FilterBarFilter } from 'rift-ds/components/FilterBar/FilterBar';
import { Timeline } from 'rift-ds/components/Timeline/Timeline';
import type { ActionLogEntry } from 'rift-ds/chat/actions';
import { formatRelative } from 'rift-ds/format';
import { PERIODS, addDays, groupOf, inPeriod, type Period } from './periods';
import styles from './ActivityLog.module.css';

/** A log line, with the part of the app it changed for the Category filter. */
export interface ActivityLogEntry extends ActionLogEntry {
  categories?: readonly string[];
}

/** The days the graph covers: 52 weeks. */
const GRAPH_DAYS = 364;
/** The fewest changes a day needs for the graph's brightest square, so one change is not a busy day. */
const BUSY_DAY = 8;
/** Days shown before the reader asks for more. */
const DAYS_AT_FIRST = 7;
const DAYS_MORE = 7;

const dayOf = (entry: ActionLogEntry) => entry.at.slice(0, 10);
/* What a change was made through: the page, the assistant, or an outside agent by its own name. */
const throughValue = (entry: ActionLogEntry) => (entry.source === 'agent' ? `agent:${entry.client ?? ''}` : entry.source);
const PERMISSION = { once: 'Allowed once', always: 'Always allowed' };

export interface ActivityLogProps {
  entries: readonly ActivityLogEntry[];
  /** Today, as YYYY-MM-DD in UTC, as the entries' own times are read. */
  today: string;
  /** The people and the parts of the app the filters offer. */
  people?: readonly string[];
  categories?: readonly string[];
  /** The mark of an assistant or an agent, by its name: a logo or an icon. */
  markOf?: (entry: ActionLogEntry) => ReactNode;
  /** What the assistant is called in the Through filter. */
  assistantName?: string;
  size?: 'default' | 'compact';
  locale?: string;
  /** A narrow space, such as a chat's side panel: the timeline alone. */
  narrow?: boolean;
  /** Holds the graph's and the days' places while the log is being fetched. The filters stay. */
  loading?: boolean;
}

export function ActivityLog({ entries, today, people = [], categories = [], markOf, assistantName = 'Assistant', size = 'compact', locale = 'en-US', narrow = false, loading = false }: ActivityLogProps) {
  const [filters, setFilters] = useState<Record<string, string[]>>({});
  const [days, setDays] = useState(DAYS_AT_FIRST);
  const [openId, setOpenId] = useState<string | null>(null);

  const date = (day: string, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));
  const time = (at: string, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, options).format(new Date(at));
  const throughOf = (entry: ActionLogEntry) => (entry.source === 'page' ? 'The page' : entry.source === 'agent' ? `${entry.client ?? 'An agent'}, over MCP` : (entry.client ?? assistantName));

  const picked = (key: string, values: readonly string[]) => !filters[key]?.length || values.some((value) => filters[key].includes(value));
  /* The graph keeps its year whatever the date filter says; the list below it follows the filter. */
  const inYear = entries.filter(
    (entry) => picked('person', [entry.person]) && picked('source', [throughValue(entry)]) && picked('category', entry.categories ?? []) && picked('state', [entry.undone ? 'undone' : 'stands']),
  );
  const period = filters.date?.[0] as Period | undefined;
  const shownEntries = period ? inYear.filter((entry) => inPeriod(dayOf(entry), period, today)) : inYear;

  const byDay = new Map<string, ActivityLogEntry[]>();
  for (const entry of [...shownEntries].sort((a, b) => b.at.localeCompare(a.at))) byDay.set(dayOf(entry), [...(byDay.get(dayOf(entry)) ?? []), entry]);
  /* The days shown so far, under the same words the Date filter uses, and a month's name before those. */
  const groups: [string, ActivityLogEntry[]][] = [];
  for (const [day, changes] of [...byDay].slice(0, days)) {
    const group = groupOf(day, today);
    if (groups.at(-1)?.[0] === group) groups.at(-1)![1].push(...changes);
    else groups.push([group, [...changes]]);
  }
  /* How long ago today, the time yesterday, and the day before that; opening a line gives the date and time in full. */
  const whenOf = (entry: ActionLogEntry) => {
    const day = dayOf(entry);
    if (day === today) return formatRelative(Date.parse(entry.at), { style: 'short', locale });
    return day === addDays(today, -1) ? time(entry.at, { timeStyle: 'short' }) : date(day, { month: 'short', day: 'numeric' });
  };
  const counts = new Map<string, number>();
  for (const entry of inYear) counts.set(dayOf(entry), (counts.get(dayOf(entry)) ?? 0) + 1);
  const busiest = Math.max(BUSY_DAY, ...counts.values());
  const graph = Array.from({ length: GRAPH_DAYS + 1 }, (_, index) => {
    const day = addDays(today, index - GRAPH_DAYS);
    const count = counts.get(day) ?? 0;
    return { date: day, count, level: (count ? Math.max(1, Math.ceil((count / busiest) * 4)) : 0) as 0 | 1 | 2 | 3 | 4 };
  });
  const open = entries.find((entry) => entry.id === openId);
  const countText = (count: number) => `${count.toLocaleString(locale)} ${count === 1 ? 'change' : 'changes'}`;

  /* The assistant, then the other ways in the log holds, each agent under its own name. */
  const throughs = [
    ...(entries.some((entry) => entry.source === 'page') ? [{ value: 'page', label: 'The page' }] : []),
    { value: 'assistant', label: assistantName },
    ...[...new Set(entries.flatMap((entry) => (entry.source === 'agent' ? [entry.client ?? ''] : [])))].sort().map((name) => ({ value: `agent:${name}`, label: name || 'Other agents' })),
  ];
  const personOf = (entry: ActionLogEntry) => (entry.person === 'You' ? 'you' : entry.person);
  /* Who made it: a person on the page, or an agent and the person it worked for. */
  const byline = (entry: ActionLogEntry) => (entry.source === 'page' ? `by ${personOf(entry)}` : `by ${entry.client ?? (entry.source === 'agent' ? 'an agent' : assistantName)}, for ${personOf(entry)}`);

  const choices = (values: readonly string[]) => values.map((value) => ({ value, label: value }));
  const filterRows: FilterBarFilter[] = [
    ...(people.length ? [{ id: 'person', label: 'Person', icon: 'person', options: choices(people) }] : []),
    { id: 'source', label: 'Through', icon: 'smart_toy', options: throughs },
    ...(categories.length ? [{ id: 'category', label: 'Category', icon: 'category', options: choices(categories) }] : []),
    {
      id: 'state',
      label: 'State',
      icon: 'flag',
      options: [
        { value: 'stands', label: 'Stands' },
        { value: 'undone', label: 'Undone' },
      ],
    },
    { id: 'date', label: 'Date', icon: 'calendar_today', multiple: false, options: PERIODS.map(({ value, label }) => ({ value, label })) },
  ];

  return (
    <div className={styles.log}>
      {narrow ? null : (
        <>
          <FilterBar size={size} aria-label="Filter the activity" values={filters} onValuesChange={setFilters} filters={filterRows} />
          <ContributionGraph
            bare
            loading={loading}
            days={graph}
            locale={locale}
            showMonthLabels
            showLegend
            caption={loading ? 'Changes in the last year' : `${countText(inYear.length)} in the last year`}
            cellLabel={(count, day) => `${countText(count)}, ${date(day.toISOString().slice(0, 10), { month: 'short', day: 'numeric' })}`}
          />
        </>
      )}
      {loading ? (
        <Timeline variant="company" aria-label="Changes by date" loading items={[{ name: '' }, { name: '' }, { name: '' }]} />
      ) : byDay.size ? (
        <>
          <Timeline
            variant="company"
            aria-label="Changes by date"
            items={groups.map(([group, changes]) => ({
              name: <h2 className={styles.heading}>{PERIODS.find(({ value }) => value === group)?.label ?? date(`${group}-01`, { month: 'long', year: 'numeric' })}</h2>,
              content: (
                <ul className={styles.list}>
                  {changes.map((entry) => (
                    <li key={entry.id}>
                      <button type="button" className={styles.row} onClick={() => setOpenId(entry.id)}>
                        {entry.source === 'page' ? (
                          <Avatar size="sm" name={entry.person} />
                        ) : (
                          <span className={styles.source} aria-hidden="true">
                            {markOf?.(entry) ?? (
                              <span className="material-symbols-rounded" aria-hidden="true">
                                {entry.source === 'agent' ? 'smart_toy' : 'auto_awesome'}
                              </span>
                            )}
                          </span>
                        )}
                        <span className={styles.words}>
                          {entry.title} <span className={styles.by}>{byline(entry)}</span>
                        </span>
                        {entry.undone ? <Badge variant="neutral" label="Undone" /> : null}
                        <span className={styles.when}>{whenOf(entry)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              ),
            }))}
          />
          {byDay.size > days ? (
            <div>
              <Button size={size} variant="secondary" tone="neutral" label="Show earlier" onClick={() => setDays(days + DAYS_MORE)} />
            </div>
          ) : null}
        </>
      ) : entries.length ? (
        <EmptyState icon="history" title="No changes match" description="Clear a filter to see more of the log." size={size} action={<Button size={size} variant="secondary" tone="neutral" label="Clear filters" onClick={() => setFilters({})} />} />
      ) : (
        <EmptyState icon="history" title="No activity yet" description={`Changes you, ${assistantName === 'Assistant' ? 'the assistant' : assistantName} or an agent make show here as they happen.`} size={size} />
      )}
      {open ? (
        <Dialog open onOpenChange={(next) => !next && setOpenId(null)} size="sm" title={open.title}>
          <dl className={styles.facts}>
            {[
              ...(open.facts ?? []),
              { label: 'Person', value: open.person },
              { label: 'Through', value: throughOf(open) },
              ...(open.permission ? [{ label: 'Permission', value: PERMISSION[open.permission] }] : []),
              { label: 'When', value: time(open.at, { dateStyle: 'medium', timeStyle: 'short' }) },
              ...(open.undone ? [{ label: 'State', value: 'Undone' }] : []),
            ].map((fact, index) => (
              <Fragment key={index}>
                <dt>{fact.label}</dt>
                <dd>{fact.value}</dd>
              </Fragment>
            ))}
          </dl>
        </Dialog>
      ) : null}
    </div>
  );
}
