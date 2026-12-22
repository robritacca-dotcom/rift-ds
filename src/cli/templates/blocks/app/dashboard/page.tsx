'use client';

/**
 * The dashboard block's page: the sample data and the app shell around the
 * dashboard (components/blocks/DashboardOverview.tsx). The changes here are
 * kept for the visit; send them to your server in `addProject` and
 * `editProject`, and read your own data in place of the four lists.
 */

import { useState } from 'react';
import { Button } from 'rift-ds/components/Button/Button';
import { AppShell, PRODUCT_NAME } from '../../components/blocks/AppShell';
import {
  DashboardOverview,
  type DashboardActivity,
  type DashboardProgress,
  type DashboardProject,
  type DashboardProjectChange,
  type DashboardStat,
} from '../../components/blocks/DashboardOverview';

const STATS: DashboardStat[] = [
  { id: 'open', label: 'Open tasks', value: '128', delta: '+12', trend: 'up' },
  { id: 'due', label: 'Due this week', value: '24', delta: '-3', trend: 'down' },
  { id: 'done', label: 'Completed', value: '342', delta: '+18%', trend: 'up' },
  // Lower is better here: the arrow says which way it went, the colour that it is good news.
  { id: 'cycle', label: 'Avg. cycle time', value: '3.2d', delta: '-0.4d', trend: 'down', sentiment: 'positive' },
];

const PROGRESS: DashboardProgress[] = [
  { id: 'website', name: 'Website refresh', done: 72 },
  { id: 'mobile', name: 'Mobile app', done: 45 },
  { id: 'billing', name: 'Billing migration', done: 88 },
  { id: 'emails', name: 'Onboarding emails', done: 20 },
];

const ACTIVITY: DashboardActivity[] = [
  { id: 'a1', who: 'Priya', what: 'closed Fix login redirect', when: '10 min ago' },
  { id: 'a2', who: 'Sam', what: 'commented on Pricing page copy', when: '1 hr ago' },
  { id: 'a3', who: 'Jordan', what: 'created Q4 roadmap review', when: '3 hr ago' },
  { id: 'a4', who: 'Lee', what: 'moved Invoice export to Review', when: 'Yesterday' },
];

const PROJECTS: DashboardProject[] = [
  { id: 'website', project: 'Website refresh', owner: 'Priya Shah', status: 'on-track', due: '2026-11-14' },
  { id: 'mobile', project: 'Mobile app', owner: 'Sam Rivera', status: 'at-risk', due: '2026-12-02' },
  { id: 'billing', project: 'Billing migration', owner: 'Jordan Lee', status: 'on-track', due: '2026-11-08' },
  { id: 'emails', project: 'Onboarding emails', owner: 'Lee Chen', status: 'off-track', due: '2026-10-30' },
  { id: 'portal', project: 'Partner portal', owner: 'Alex Morgan', status: 'planned', due: '2027-01-15' },
];

export default function DashboardPage() {
  const [projects, setProjects] = useState(PROJECTS);

  const addProject = () =>
    setProjects((current) => [
      ...current,
      { id: `project-${current.length + 1}`, project: 'New project', owner: 'Alex Morgan', status: 'planned', due: '2027-01-31' },
    ]);
  const editProject = (id: string, change: DashboardProjectChange) =>
    setProjects((current) => current.map((project) => (project.id === id ? { ...project, ...change } : project)));

  return (
    <AppShell
      activeKey="dashboard"
      breadcrumb={[{ label: PRODUCT_NAME, href: '/' }, { label: 'Dashboard' }]}
      title="Dashboard"
      actions={<Button variant="primary" size="compact" label="New project" iconLeft="add" onClick={addProject} />}
    >
      <DashboardOverview
        stats={STATS}
        progress={PROGRESS}
        activity={ACTIVITY}
        projects={projects}
        onProjectEdit={editProject}
      />
    </AppShell>
  );
}
