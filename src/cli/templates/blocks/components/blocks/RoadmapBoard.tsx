'use client';

/**
 * A roadmap: a timeline of work by team, filtered by window, team and
 * status, beside the details of the one that is picked and what it waits on.
 * It holds no data. Give it your work and hear a new status in
 * `onStatusChange`; its page (app/roadmap/page.tsx) shows it with a sample
 * plan in the app shell. This file is yours.
 */

import { useState } from 'react';
import { useLocale } from 'rift-ds/behaviors/LocaleProvider';
import { Avatar } from 'rift-ds/components/Avatar/Avatar';
import { Badge } from 'rift-ds/components/Badge/Badge';
import { Dropdown } from 'rift-ds/components/Dropdown/Dropdown';
import { GanttChart, type GanttChartColor } from 'rift-ds/components/GanttChart/GanttChart';
import { Button } from 'rift-ds/components/Button/Button';
import { List, ListItem } from 'rift-ds/components/List/List';
import { Panel } from 'rift-ds/components/Panel/Panel';
import { ProgressBar } from 'rift-ds/components/ProgressBar/ProgressBar';
import styles from './RoadmapBoard.module.css';

export type RoadmapStatus = 'planned' | 'on-track' | 'at-risk' | 'shipped';

export interface RoadmapTeam {
  id: string;
  label: string;
  color: GanttChartColor;
}

export interface RoadmapItem {
  id: string;
  title: string;
  /** The team's id. */
  team: string;
  status: RoadmapStatus;
  /** The first and last day, as YYYY-MM-DD. */
  start: string;
  end: string;
  /** How far along it is, 0 to 100. */
  progress: number;
  owner: string;
  summary: string;
  /** The ids of what it waits on. */
  dependsOn?: string[];
}

export interface RoadmapMilestone {
  id: string;
  title: string;
  team: string;
  /** The day, as YYYY-MM-DD. */
  date: string;
}

export interface RoadmapWindow {
  id: string;
  label: string;
  start: string;
  end: string;
}

export interface RoadmapBoardProps {
  items: RoadmapItem[];
  milestones: RoadmapMilestone[];
  teams: RoadmapTeam[];
  /** The stretches of time the reader can pick from, the first one shown. */
  windows: RoadmapWindow[];
  /** Today, as YYYY-MM-DD. */
  today: string;
  /** The item picked, and what is called when another is. */
  selectedId: string;
  onSelectedChange: (id: string) => void;
  /** Called when the reader gives the picked item a new status. */
  onStatusChange: (id: string, status: RoadmapStatus) => void;
}

const STATUSES: { value: RoadmapStatus; label: string; variant: 'neutral' | 'info' | 'warning' | 'positive' }[] = [
  { value: 'planned', label: 'Planned', variant: 'neutral' },
  { value: 'on-track', label: 'On track', variant: 'info' },
  { value: 'at-risk', label: 'At risk', variant: 'warning' },
  { value: 'shipped', label: 'Shipped', variant: 'positive' },
];
const statusOf = (status: RoadmapStatus) => STATUSES.find((entry) => entry.value === status)!;
const STATUS_OPTIONS = STATUSES.map(({ value, label }) => ({ value, label }));

export function RoadmapBoard({ items, milestones, teams, windows, today, selectedId, onSelectedChange, onStatusChange }: RoadmapBoardProps) {
  const locale = useLocale();
  const [windowId, setWindowId] = useState(windows[0].id);
  const [team, setTeam] = useState('all');
  const [status, setStatus] = useState('all');

  const range = windows.find((entry) => entry.id === windowId) ?? windows[0];
  const teamOf = (id: string) => teams.find((entry) => entry.id === id);
  const day = (date: string) =>
    new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`));

  const shown = items.filter(
    (item) =>
      (team === 'all' || item.team === team) &&
      (status === 'all' || item.status === status) &&
      item.start <= range.end &&
      item.end >= range.start,
  );
  const picked = items.find((item) => item.id === selectedId);
  const links = picked
    ? [
        { id: 'waits', title: 'Waits on', items: items.filter((item) => picked.dependsOn?.includes(item.id)) },
        { id: 'unblocks', title: 'Unblocks', items: items.filter((item) => item.dependsOn?.includes(picked.id)) },
      ].filter((group) => group.items.length > 0)
    : [];

  return (
    <>
      <div className={styles.filters}>
        <Dropdown
          size="compact"
          className={styles.filter}
          aria-label="Window"
          options={windows.map(({ id, label }) => ({ value: id, label }))}
          value={windowId}
          onValueChange={setWindowId}
        />
        <Dropdown
          size="compact"
          className={styles.filter}
          aria-label="Team"
          options={[{ value: 'all', label: 'All teams' }, ...teams.map(({ id, label }) => ({ value: id, label }))]}
          value={team}
          onValueChange={setTeam}
        />
        <Dropdown
          size="compact"
          className={styles.filter}
          aria-label="Status"
          options={[{ value: 'all', label: 'All statuses' }, ...STATUS_OPTIONS]}
          value={status}
          onValueChange={setStatus}
        />
      </div>

      <div className={styles.board}>
        <GanttChart
          className={styles.timeline}
          items={shown.map((item) => ({
            id: item.id,
            label: item.title,
            start: item.start,
            end: item.end,
            color: teamOf(item.team)?.color,
            group: teamOf(item.team)?.label,
            progress: item.status === 'planned' ? undefined : item.progress,
            projected: item.status === 'planned',
            detail: statusOf(item.status).label,
          }))}
          milestones={milestones
            .filter((entry) => (team === 'all' || entry.team === team) && entry.date >= range.start && entry.date <= range.end)
            .map((entry) => ({ id: entry.id, label: entry.title, date: entry.date, color: teamOf(entry.team)?.color, group: teamOf(entry.team)?.label }))}
          range={range}
          today={today}
          selectedId={selectedId}
          onItemClick={(item) => onSelectedChange(item.id)}
        />

        {picked && (
          <Panel bordered className={styles.details} role="region" aria-label="Details">
            <div className={styles.heading}>
              <h2 className={styles.title}>{picked.title}</h2>
              <span className={styles.quiet}>
                {teamOf(picked.team)?.label}, {day(picked.start)} to {day(picked.end)}
              </span>
            </div>
            <div className={styles.owner}>
              <Avatar name={picked.owner} size="sm" />
              <span>{picked.owner}</span>
            </div>
            <Dropdown
              size="compact"
              label="Status"
              options={STATUS_OPTIONS}
              value={picked.status}
              onValueChange={(next) => onStatusChange(picked.id, next as RoadmapStatus)}
            />
            {picked.status !== 'planned' && (
              <ProgressBar size="compact" showLabel aria-label="Progress" value={picked.progress} />
            )}
            <p className={styles.summary}>{picked.summary}</p>
            {links.map((group) => (
              <div key={group.id} className={styles.links}>
                <h3 className={styles.quiet}>{group.title}</h3>
                <List variant="plain" spacing="compact">
                  {group.items.map((item) => (
                    <ListItem key={item.id}>
                      <span className={styles.link}>
                        <Button variant="tertiary" tone="neutral" size="compact" label={item.title} onClick={() => onSelectedChange(item.id)} />
                        <Badge variant={statusOf(item.status).variant} label={statusOf(item.status).label} />
                      </span>
                    </ListItem>
                  ))}
                </List>
              </div>
            ))}
          </Panel>
        )}
      </div>
    </>
  );
}
