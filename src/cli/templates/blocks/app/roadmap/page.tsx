'use client';

/**
 * The roadmap block's page: a sample plan, and the app shell around the
 * board (components/blocks/RoadmapBoard.tsx). The changes here are kept for
 * the visit; send them to your server in `addItem` and `changeStatus`, and
 * read your own plan in place of the lists.
 */

import { useState } from 'react';
import { Button } from 'rift-ds/components/Button/Button';
import { AppShell, PRODUCT_NAME } from '../../components/blocks/AppShell';
import {
  RoadmapBoard,
  type RoadmapItem,
  type RoadmapMilestone,
  type RoadmapStatus,
  type RoadmapTeam,
  type RoadmapWindow,
} from '../../components/blocks/RoadmapBoard';

/** The day the sample plan is seen on. Pass today's date. */
const TODAY = '2027-03-09';

const WINDOWS: RoadmapWindow[] = [
  { id: 'half', label: 'First half', start: '2027-01-01', end: '2027-06-30' },
  { id: 'q1', label: 'First quarter', start: '2027-01-01', end: '2027-03-31' },
  { id: 'q2', label: 'Second quarter', start: '2027-04-01', end: '2027-06-30' },
];

const TEAMS: RoadmapTeam[] = [
  { id: 'platform', label: 'Platform', color: 'cobalt' },
  { id: 'growth', label: 'Growth', color: 'mint' },
  { id: 'mobile', label: 'Mobile', color: 'violet' },
];

const ITEMS: RoadmapItem[] = [
  { id: 'billing', title: 'New billing engine', team: 'platform', status: 'shipped', start: '2027-01-04', end: '2027-02-12', progress: 100, owner: 'Priya Shah', summary: 'Invoices and usage read from one ledger, so a charge is counted once.' },
  { id: 'audit', title: 'Audit log', team: 'platform', status: 'at-risk', start: '2027-02-15', end: '2027-04-16', progress: 35, owner: 'Priya Shah', summary: 'Every change in a workspace, searchable. Two weeks behind while the retention rules are agreed.' },
  { id: 'regions', title: 'A second region', team: 'platform', status: 'planned', start: '2027-04-19', end: '2027-06-18', progress: 0, owner: 'Lee Chen', summary: 'Customers choose where their data is kept.', dependsOn: ['audit'] },
  { id: 'onboarding', title: 'Guided setup', team: 'growth', status: 'shipped', start: '2027-01-11', end: '2027-02-26', progress: 100, owner: 'Sam Rivera', summary: 'A new workspace reaches its first project without a call.' },
  { id: 'usage', title: 'Usage pricing', team: 'growth', status: 'on-track', start: '2027-02-15', end: '2027-04-30', progress: 50, owner: 'Sam Rivera', summary: 'Plans that follow what a team uses. The calculator is live; moving existing accounts comes next.', dependsOn: ['billing'] },
  { id: 'trials', title: 'Business trials', team: 'growth', status: 'planned', start: '2027-04-19', end: '2027-06-11', progress: 0, owner: 'Alex Morgan', summary: 'Two weeks of everything, with the audit log open for a security review.', dependsOn: ['audit', 'usage'] },
  { id: 'offline', title: 'Offline mode', team: 'mobile', status: 'on-track', start: '2027-01-25', end: '2027-03-26', progress: 80, owner: 'Jordan Lee', summary: 'Read and edit with no signal, and catch up when it returns.' },
  { id: 'tablet', title: 'Tablet layouts', team: 'mobile', status: 'planned', start: '2027-04-05', end: '2027-05-28', progress: 0, owner: 'Jordan Lee', summary: 'The timeline and the list, laid out for a wider screen.', dependsOn: ['offline'] },
];

const MILESTONES: RoadmapMilestone[] = [
  { id: 'pricing-live', title: 'Pricing goes live', team: 'growth', date: '2027-04-30' },
  { id: 'app-release', title: 'App release', team: 'mobile', date: '2027-03-29' },
];

export default function RoadmapPage() {
  const [items, setItems] = useState(ITEMS);
  const [selectedId, setSelectedId] = useState('usage');

  const addItem = () => {
    const id = `new-${items.length + 1}`;
    setItems((current) => [
      ...current,
      { id, title: 'New project', team: 'platform', status: 'planned', start: '2027-05-03', end: '2027-06-25', progress: 0, owner: 'Alex Morgan', summary: 'What it is for, and how you will know it worked.' },
    ]);
    setSelectedId(id);
  };
  const changeStatus = (id: string, status: RoadmapStatus) =>
    setItems((current) => current.map((item) => (item.id === id ? { ...item, status } : item)));

  return (
    <AppShell
      activeKey="roadmap"
      breadcrumb={[{ label: PRODUCT_NAME, href: '/' }, { label: 'Roadmap' }]}
      title="Roadmap"
      actions={<Button variant="primary" size="compact" label="New project" iconLeft="add" onClick={addItem} />}
    >
      <RoadmapBoard
        items={items}
        milestones={MILESTONES}
        teams={TEAMS}
        windows={WINDOWS}
        today={TODAY}
        selectedId={selectedId}
        onSelectedChange={setSelectedId}
        onStatusChange={changeStatus}
      />
    </AppShell>
  );
}
