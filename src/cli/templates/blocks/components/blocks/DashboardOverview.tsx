/**
 * The dashboard's content: a row of stats, two panels and a table of
 * projects, laid out for a phone as well as a desktop. It holds no data. Give
 * it your numbers and rows, and hear a changed cell in `onProjectEdit`; its
 * page (app/dashboard/page.tsx) shows it with sample rows in the app shell.
 *
 * The table is a DataTable with typed columns, so it needs no render
 * functions: the status is a Badge in its option's role, the owner a
 * person, the due date a date, each sorting and filtering by its type.
 * This file is yours.
 */

import { Panel } from 'rift-ds/components/Panel/Panel';
import { ProgressBar } from 'rift-ds/components/ProgressBar/ProgressBar';
import { Stat, type StatProps } from 'rift-ds/components/Stat/Stat';
import { DataTable, type DataTableColumn } from 'rift-ds/components/DataTable/DataTable';
import { TableToolbar } from 'rift-ds/components/TableToolbar/TableToolbar';
import styles from './DashboardOverview.module.css';

export interface DashboardStat {
  id: string;
  label: string;
  value: string;
  delta?: string;
  trend?: StatProps['trend'];
  /** Whether the change is good news, where the arrow alone would say otherwise. */
  sentiment?: StatProps['sentiment'];
}

export interface DashboardProgress {
  id: string;
  name: string;
  /** How far along it is, 0 to 100. */
  done: number;
}

export interface DashboardActivity {
  id: string;
  who: string;
  /** What they did, as the sentence reads: "closed Fix login redirect". */
  what: string;
  /** When, already written for the reader. */
  when: string;
}

export interface DashboardProject {
  id: string;
  project: string;
  owner: string;
  status: 'planned' | 'on-track' | 'at-risk' | 'off-track';
  /** The due date, as YYYY-MM-DD. */
  due: string;
}

/** The parts of a project a reader can change in the table. */
export type DashboardProjectChange = Partial<Pick<DashboardProject, 'project' | 'status' | 'due'>>;

export interface DashboardOverviewProps {
  stats: DashboardStat[];
  progress: DashboardProgress[];
  activity: DashboardActivity[];
  projects: DashboardProject[];
  /** Called with the project and what changed when a cell is edited. Without it the table is read only. */
  onProjectEdit?: (id: string, change: DashboardProjectChange) => void;
}

const columnsFor = (editable: boolean): DataTableColumn[] => [
  { key: 'project', header: 'Project', rowHeader: true, sortable: true, editable },
  { key: 'owner', header: 'Owner', type: 'person', sortable: true },
  {
    key: 'status',
    header: 'Status',
    type: 'status',
    sortable: true,
    editable,
    options: [
      { value: 'planned', label: 'Planned', status: 'neutral' },
      { value: 'on-track', label: 'On track', status: 'positive' },
      { value: 'at-risk', label: 'At risk', status: 'warning' },
      { value: 'off-track', label: 'Off track', status: 'error' },
    ],
  },
  { key: 'due', header: 'Due', type: 'date', sortable: true, editable },
];
const READ_ONLY = columnsFor(false);
const EDITABLE = columnsFor(true);

export function DashboardOverview({ stats, progress, activity, projects, onProjectEdit }: DashboardOverviewProps) {
  return (
    <>
      <div className={styles.stats}>
        {stats.map(({ id, ...stat }) => (
          <Panel key={id} bordered>
            <Stat {...stat} deltaPlacement="inline" />
          </Panel>
        ))}
      </div>

      <div className={styles.panels}>
        <Panel bordered>
          <h2 className={styles.panelTitle}>Progress by project</h2>
          <ul className={styles.list}>
            {progress.map((row) => (
              <li key={row.id} className={styles.progressRow}>
                <div className={styles.progressMeta}>
                  <span>{row.name}</span>
                  <span className={styles.muted}>{row.done}%</span>
                </div>
                <ProgressBar value={row.done} size="compact" aria-label={`${row.name} progress`} />
              </li>
            ))}
          </ul>
        </Panel>

        <Panel bordered>
          <h2 className={styles.panelTitle}>Recent activity</h2>
          <ul className={styles.list}>
            {activity.map((row) => (
              <li key={row.id} className={styles.activityRow}>
                <span>
                  <strong className={styles.strong}>{row.who}</strong> {row.what}
                </span>
                <span className={styles.muted}>{row.when}</span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      {/* The table sits on the page, not in a Panel: it brings its own bordered frame. */}
      <section className={styles.tableSection} aria-labelledby="projects-title">
        <h2 id="projects-title" className={styles.panelTitle}>
          Projects
        </h2>
        <DataTable
          columns={onProjectEdit ? EDITABLE : READ_ONLY}
          rows={projects.map(({ id, ...values }) => ({ id, values }))}
          caption="Projects"
          defaultSort={{ key: 'due', direction: 'asc' }}
          phoneLayout="stack"
          toolbar={<TableToolbar />}
          onCellEdit={
            onProjectEdit
              ? ({ row, key, value }) => onProjectEdit(row.id, { [key]: String(value ?? '') } as DashboardProjectChange)
              : undefined
          }
        />
      </section>
    </>
  );
}
