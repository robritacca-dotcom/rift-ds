'use client';

/**
 * Every change made to the app's records, newest first: a year on a graph,
 * filters, then a timeline under the filter's own words (Today, Yesterday, This
 * week, Last week, and a month's name before those). A line opens with who made the change: a person's initials for one
 * made on the page, the assistant's mark, or an outside agent's own logo. Opening
 * a line lists its facts as the change's own card listed them, in a Drawer with
 * `layout="docked"`: inside the app shell the page moves over to make room for
 * it, and on a phone it covers the screen. The line stays marked while it is open, and the
 * panel's trail, from Activity to the change's date and time, leads back to the
 * log. A `narrow` log is in a panel already, so it opens
 * a dialog.
 *
 * With `needsYou` the log is three tabs: All, Needs you, the requests that wait
 * for the person (`waiting` entries), and Closed, everything that is over: made,
 * undone or not allowed (`outcome`). A line's panel is its facts in one list with
 * its buttons in the panel's footer (`actionsOf`, which a waiting row carries too): what a
 * request would do is its `facts`, said once. `panelOf` adds anything the panel
 * has to say before the list. Changes chained together are one line with its
 * `steps` numbered under it, and undone as one.
 *
 * It is read only and holds nothing but the filters: give it the log, one
 * `ActionLogEntry` (rift-ds/chat/actions) for each change and each undo. A log is
 * added to and never edited, so an undo is a line of its own. This file is yours.
 */

import { createContext, useContext, useState, type ComponentPropsWithRef, type ReactNode } from 'react';
import { Avatar } from 'rift-ds/components/Avatar/Avatar';
import { Badge } from 'rift-ds/components/Badge/Badge';
import { Button } from 'rift-ds/components/Button/Button';
import { ContributionGraph } from 'rift-ds/components/ContributionGraph/ContributionGraph';
import { DescriptionList } from 'rift-ds/components/DescriptionList/DescriptionList';
import { Dialog } from 'rift-ds/components/Dialog/Dialog';
import { Drawer } from 'rift-ds/components/Drawer/Drawer';
import { EmptyState } from 'rift-ds/components/EmptyState/EmptyState';
import { FilterBar, type FilterBarFilter } from 'rift-ds/components/FilterBar/FilterBar';
import { NotificationItem } from 'rift-ds/components/NotificationCenter/NotificationCenter';
import { Stack } from 'rift-ds/components/Stack/Stack';
import { Tabs } from 'rift-ds/components/Tabs/Tabs';
import { Text } from 'rift-ds/components/Text/Text';
import { Timeline } from 'rift-ds/components/Timeline/Timeline';
import type { ActionLogEntry } from 'rift-ds/chat/actions';
import { formatRelative } from 'rift-ds/format';
import { PERIODS, addDays, groupOf, inPeriod, type Period } from './periods';
import styles from './ActivityLog.module.css';

/** A log line, with the part of the app it changed for the Category filter. */
export interface ActivityLogEntry extends ActionLogEntry {
  categories?: readonly string[];
  /** Several changes made or asked for in one go, in order. The line is one, titled for them all, with each step numbered under it and told in full in its panel; what a step says is left out of `facts`. */
  steps?: readonly { title: string; facts?: readonly { label: string; value: string }[] }[];
  /** A request that waits for the person's answer, listed under Needs you and marked in All. */
  waiting?: boolean;
  /** How a request ended when no change came of it, such as "Not allowed". It is listed, and never counted as a change. */
  outcome?: string;
}

/** The log's tabs, with `needsYou`. */
export type ActivityLogTab = 'all' | 'needs' | 'closed';

/** The days the graph covers: 52 weeks. */
const GRAPH_DAYS = 364;
/** The fewest changes a day needs for the graph's brightest square, so one change is not a busy day. */
const BUSY_DAY = 8;
/** Days shown before the reader asks for more. */
const DAYS_AT_FIRST = 7;
const DAYS_MORE = 7;

/* What a change was made through: the page, the assistant, or an outside agent by its own name. */
const throughValue = (entry: ActionLogEntry) => (entry.source === 'agent' ? `agent:${entry.client ?? ''}` : entry.source);
const PERMISSION = { once: 'Allowed once', always: 'Always allowed' };

/** The trail's first step, back to the log: it closes the panel, since the log is the page behind it. */
const CloseLine = createContext(() => {});
function BackToLog({ onClick, ...props }: ComponentPropsWithRef<'a'>) {
  const close = useContext(CloseLine);
  return (
    <a
      {...props}
      onClick={(event) => {
        onClick?.(event);
        if (event.metaKey || event.ctrlKey || event.shiftKey) return;
        event.preventDefault();
        close();
      }}
    />
  );
}

export interface ActivityLogProps {
  entries: readonly ActivityLogEntry[];
  /** Today, as YYYY-MM-DD, in `timeZone`. */
  today: string;
  /** Writes today's changes as how long ago ("5 min ago"). Turn it off where `today` is not the wall clock's day, as in an app set on a day of its own, and each gets its time instead. On when left out. */
  relative?: boolean;
  /** The zone each change's day and time are read in, as "America/New_York". Left out, days are UTC and times are the browser's. */
  timeZone?: string;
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
  /** Splits the log into three tabs: All, Needs you (the `waiting` entries) and Closed. */
  needsYou?: boolean;
  /** The tab in front, for a page that owns it. Without it the log opens on All. */
  tab?: ActivityLogTab;
  onTabChange?: (tab: ActivityLogTab) => void;
  /** What a line's panel says before its facts, when there is something to say. */
  panelOf?: (entry: ActivityLogEntry) => ReactNode;
  /** A line's buttons: on a waiting row, and in the footer of any line's panel, where a request is answered. */
  actionsOf?: (entry: ActivityLogEntry, where: 'row' | 'panel') => ReactNode;
  /** The id of the line that is open, for a page that owns it, such as one with another panel to close first. Without it the log keeps its own. */
  openId?: string | null;
  /** A line was opened, or closed with null. */
  onOpenIdChange?: (id: string | null) => void;
}

export function ActivityLog({ entries: all, today, relative = true, timeZone, people = [], categories = [], markOf, assistantName = 'Assistant', size = 'compact', locale = 'en-US', narrow = false, loading = false, openId: openIdProp, onOpenIdChange, needsYou = false, tab: tabProp, onTabChange, panelOf, actionsOf }: ActivityLogProps) {
  const waiting = all.filter((entry) => entry.waiting);
  const [ownTab, setOwnTab] = useState<ActivityLogTab>('all');
  const tab = needsYou ? (tabProp ?? ownTab) : 'all';
  const entries = tab === 'closed' ? all.filter((entry) => !entry.waiting) : all;
  const [filters, setFilters] = useState<Record<string, string[]>>({});
  const [days, setDays] = useState(DAYS_AT_FIRST);
  const [ownOpenId, setOwnOpenId] = useState<string | null>(null);
  const openId = openIdProp === undefined ? ownOpenId : openIdProp;
  const setOpenId = (id: string | null) => {
    setOwnOpenId(id);
    onOpenIdChange?.(id);
  };

  const date = (day: string, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));
  const time = (at: string, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, { ...options, timeZone }).format(new Date(at));
  const dayFormat = timeZone ? new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }) : null;
  const dayOf = (entry: ActionLogEntry) => (dayFormat ? dayFormat.format(new Date(entry.at)) : entry.at.slice(0, 10));
  const throughOf = (entry: ActionLogEntry) => (entry.source === 'page' ? 'The page' : entry.source === 'agent' ? `${entry.client ?? 'An agent'}, over MCP` : (entry.client ?? assistantName));

  const picked = (key: string, values: readonly string[]) => !filters[key]?.length || values.some((value) => filters[key].includes(value));
  /* The graph keeps its year whatever the date filter says; the list below it follows the filter. */
  const inYear = entries.filter(
    (entry) => picked('person', [entry.person]) && picked('source', [throughValue(entry)]) && picked('category', entry.categories ?? []) && picked('state', [entry.waiting ? 'waiting' : (entry.outcome ?? (entry.undone ? 'undone' : 'stands'))]),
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
    /* How long ago only means something against the wall's clock: an app set on a day of its own gives the time (`relative` off). */
    if (day === today) return relative ? formatRelative(Date.parse(entry.at), { style: 'short', locale }) : time(entry.at, { timeStyle: 'short' });
    return day === addDays(today, -1) ? time(entry.at, { timeStyle: 'short' }) : date(day, { month: 'short', day: 'numeric' });
  };
  const counts = new Map<string, number>();
  const changed = inYear.filter((entry) => !entry.outcome && !entry.waiting);
  for (const entry of changed) counts.set(dayOf(entry), (counts.get(dayOf(entry)) ?? 0) + 1);
  const busiest = Math.max(BUSY_DAY, ...counts.values());
  const graph = Array.from({ length: GRAPH_DAYS + 1 }, (_, index) => {
    const day = addDays(today, index - GRAPH_DAYS);
    const count = counts.get(day) ?? 0;
    return { date: day, count, level: (count ? Math.max(1, Math.ceil((count / busiest) * 4)) : 0) as 0 | 1 | 2 | 3 | 4 };
  });
  const open = all.find((entry) => entry.id === openId);
  /* The panel keeps the line it showed while it closes. */
  const [shownId, setShownId] = useState(openId);
  if (openId && openId !== shownId) setShownId(openId);
  const shown = open ?? all.find((entry) => entry.id === shownId);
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
        ...(entries.some((entry) => entry.waiting) ? [{ value: 'waiting', label: 'Needs you' }] : []),
        ...[...new Set(entries.flatMap((entry) => entry.outcome ?? []))].map((outcome) => ({ value: outcome, label: outcome })),
      ],
    },
    { id: 'date', label: 'Date', icon: 'calendar_today', multiple: false, options: PERIODS.map(({ value, label }) => ({ value, label })) },
  ];

  const fullTime = (entry: ActionLogEntry) => time(entry.at, { dateStyle: 'medium', timeStyle: 'short' });
  const chain = shown?.steps?.map((step, index) => (
    <Stack key={index} gap="200">
      <Text weight="emphasis">{`${index + 1}. ${step.title}`}</Text>
      {step.facts?.length ? <DescriptionList size={size} layout="inline" dividers items={step.facts.map(({ label, value }) => ({ term: label, details: value }))} /> : null}
    </Stack>
  ));
  const list = shown ? (
    <DescriptionList
      size={size}
      layout="inline"
      dividers
      items={[
        ...(shown.facts ?? []),
        { label: 'Person', value: shown.person },
        { label: 'Through', value: throughOf(shown) },
        ...(shown.permission ? [{ label: 'Permission', value: PERMISSION[shown.permission] }] : []),
        { label: 'When', value: fullTime(shown) },
        ...(shown.outcome || shown.undone ? [{ label: 'State', value: shown.outcome ?? 'Undone' }] : []),
      ].map(({ label, value }) => ({ term: label, details: value }))}
    />
  ) : null;
  const opening = shown ? panelOf?.(shown) : null;
  const buttons = shown ? actionsOf?.(shown, 'panel') : null;
  const facts =
    opening || chain ? (
      <Stack gap="500">
        {opening}
        {chain}
        {list}
      </Stack>
    ) : (
      list
    );

  return (
    <div className={styles.log}>
      {needsYou ? (
        <Tabs
          aria-label="Activity"
          size={size}
          value={tab}
          onValueChange={(next) => {
            setOwnTab(next as ActivityLogTab);
            onTabChange?.(next as ActivityLogTab);
          }}
          tabs={[
            { value: 'all', label: 'All' },
            { value: 'needs', label: 'Needs you', attention: true, ...(waiting.length ? { count: waiting.length } : {}) },
            { value: 'closed', label: 'Closed' },
          ]}
        />
      ) : null}
      {narrow || tab === 'needs' ? null : (
        <>
          <FilterBar size={size} aria-label="Filter the activity" values={filters} onValuesChange={setFilters} filters={filterRows} />
          <ContributionGraph
            bare
            loading={loading}
            days={graph}
            locale={locale}
            showMonthLabels
            showLegend
            caption={loading ? 'Changes in the last year' : `${countText(changed.length)} in the last year`}
            cellLabel={(count, day) => `${countText(count)}, ${date(day.toISOString().slice(0, 10), { month: 'short', day: 'numeric' })}`}
          />
        </>
      )}
      {tab === 'needs' && !loading ? (
        waiting.length ? (
          <div>
            {waiting.map((entry) => (
              <NotificationItem
                key={entry.id}
                media={markOf?.(entry) ?? (entry.source === 'agent' ? 'smart_toy' : 'auto_awesome')}
                title={entry.title}
                time={formatRelative(Date.parse(entry.at), { style: 'short', locale })}
                actions={actionsOf?.(entry, 'row')}
                onSelect={() => setOpenId(entry.id)}
              >
                {`${throughOf(entry)}, for ${personOf(entry)}.`}
                {entry.steps?.map((step, index) => (
                  <span key={index} className={styles.step}>{`${index + 1}. ${step.title}`}</span>
                ))}
              </NotificationItem>
            ))}
          </div>
        ) : (
          <EmptyState icon="done_all" title="Nothing needs you" description={`Requests from ${assistantName === 'Assistant' ? 'the assistant' : assistantName} and your agents wait here until you answer.`} size={size} />
        )
      ) : loading ? (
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
                      <button type="button" className={styles.row} aria-current={entry.id === openId ? 'true' : undefined} onClick={() => setOpenId(entry.id)}>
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
                          {entry.steps?.map((step, index) => (
                            <span key={index} className={styles.step}>{`${index + 1}. ${step.title}`}</span>
                          ))}
                        </span>
                        {entry.waiting ? <Badge variant="error" label="Needs you" /> : entry.outcome || entry.undone ? <Badge variant="neutral" label={entry.outcome ?? 'Undone'} /> : null}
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
      {narrow ? (
        <Dialog open={Boolean(open)} onOpenChange={(next) => !next && setOpenId(null)} size="sm" title={shown?.title ?? ''} footer={buttons}>
          {facts}
        </Dialog>
      ) : (
        <CloseLine.Provider value={() => setOpenId(null)}>
          <Drawer
            open={Boolean(open)}
            onOpenChange={(next) => !next && setOpenId(null)}
            layout="docked"
            title={shown?.title ?? ''}
            closeLabel="Close panel"
            breadcrumb={shown ? [{ label: 'Activity', href: '#' }, { label: !needsYou ? fullTime(shown) : shown.waiting ? 'Needs you' : 'Closed' }] : undefined}
            linkComponent={BackToLog}
            footer={buttons}
          >
            {facts}
          </Drawer>
        </CloseLine.Provider>
      )}
    </div>
  );
}
