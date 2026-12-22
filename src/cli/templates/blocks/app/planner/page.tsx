'use client';

/**
 * The planner block's page: the sample plan and requests, and the app shell
 * around the two parts that show them (PlannerGrid.tsx and RequestQueue.tsx
 * in components/blocks). The changes here are kept for the visit; send them
 * to your server in the four functions below.
 */

import { useState } from 'react';
import { Button } from 'rift-ds/components/Button/Button';
import { Widget } from 'rift-ds/components/Widget/Widget';
import { AppShell, PRODUCT_NAME } from '../../components/blocks/AppShell';
import { PlannerGrid, type PlanRow } from '../../components/blocks/PlannerGrid';
import { RequestQueue, type WaitingRequest } from '../../components/blocks/RequestQueue';
import styles from './page.module.css';

/** The first week shown. Yours is probably this week's Monday. */
const START = '2026-03-02';

const PLAN: PlanRow[] = [
  { id: 'checkout', work: 'Checkout redesign', team: 'Design', days: [4, 5, 5, 3, 2, 0] },
  { id: 'help', work: 'Help centre refresh', team: 'Design', days: [1, 1, 2, 3, 3, 2] },
  { id: 'payments', work: 'Payments migration', team: 'Engineering', days: [8, 8, 10, 10, 6, 4] },
  { id: 'search', work: 'Search indexing', team: 'Engineering', days: [3, 3, 2, 2, 4, 5] },
  { id: 'launch', work: 'Spring launch', team: 'Marketing', days: [2, 2, 3, 5, 6, 6] },
];

const REQUESTS: WaitingRequest[] = [
  { id: 'r1', name: 'Priya Natarajan', what: 'Two more days on search', when: '10m ago', status: 'pending' },
  { id: 'r2', name: 'Tom Okafor', what: 'Move the launch a week', when: 'Yesterday', status: 'pending' },
  { id: 'r3', name: 'Lena Fischer', what: 'A designer for help centre', when: 'Mon', status: 'pending' },
];

export default function PlannerPage() {
  const [plan, setPlan] = useState(PLAN);
  const [requests, setRequests] = useState(REQUESTS);

  const addWork = () =>
    setPlan((current) => [...current, { id: `work-${current.length + 1}`, work: 'New work', team: 'Marketing', days: [] }]);
  const renameWork = (id: string, work: string) =>
    setPlan((current) => current.map((row) => (row.id === id ? { ...row, work } : row)));
  const setDays = (id: string, week: number, days: number) =>
    setPlan((current) =>
      current.map((row) =>
        row.id === id ? { ...row, days: Array.from({ length: Math.max(row.days.length, week + 1) }, (_, i) => (i === week ? days : (row.days[i] ?? 0))) } : row,
      ),
    );
  const decide = (id: string, status: WaitingRequest['status']) =>
    setRequests((current) => current.map((request) => (request.id === id ? { ...request, status } : request)));

  return (
    <AppShell
      activeKey="roadmap"
      breadcrumb={[{ label: PRODUCT_NAME, href: '/' }, { label: 'Planner' }]}
      title="Planner"
      actions={<Button label="Add a row" variant="secondary" size="compact" iconLeft="add" onClick={addWork} />}
    >
      <div className={styles.layout}>
        <Widget title="Plan" titleAs="h2" padding="none" className={styles.plan}>
          <PlannerGrid rows={plan} start={START} onPlanChange={setDays} onWorkChange={renameWork} />
        </Widget>
        <RequestQueue className={styles.queue} requests={requests} onStatusChange={decide} />
      </div>
    </AppShell>
  );
}
