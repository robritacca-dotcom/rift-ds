'use client';

/**
 * The dashboard block's page: the sample data, and the app shell around the
 * assistant (components/blocks/DashboardAssistant.tsx) and the dashboard
 * (components/blocks/DashboardOverview.tsx). The changes here are kept for
 * the visit; send them to your server in `addProject` and `editProject`, and
 * read your own data in place of the four lists.
 *
 * The page opens on the assistant's greeting, a composer and three starters
 * where a page header would be. A message from there, or the toolbar's
 * button, opens the chat beside the page, and the greeting steps aside until
 * the chat is closed. Both are one conversation, held by ChatProvider.
 *
 * To connect a model, run `npx rift-ds init chat` for the route, then delete
 * TRANSPORT and the line that passes it: the provider posts to /api/chat
 * when it has none. Until then the chat plays the script below, and nothing
 * you type leaves the browser.
 */

import { useState } from 'react';
import { ChatLauncher, ChatProvider, scriptChat, useChatWidget } from 'rift-ds/chat';
import { Button } from 'rift-ds/components/Button/Button';
import { Heading } from 'rift-ds/components/Heading/Heading';
import { Stack } from 'rift-ds/components/Stack/Stack';
import { AppShell, CHAT_SURFACE, PRODUCT_NAME } from '../../components/blocks/AppShell';
import { DashboardAssistant } from '../../components/blocks/DashboardAssistant';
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

/** What the assistant is called: on the toolbar's button, the chat and the greeting's section. */
const ASSISTANT = `${PRODUCT_NAME} AI`;

/** The questions offered under the composer and in the chat. Each is one chip, so keep it to 30 characters. */
const STARTERS = [
  { id: 'attention', label: 'What needs attention?' },
  { id: 'due', label: 'What is due this week?' },
  { id: 'week', label: 'Summarise the week' },
];

/**
 * Connect a model here: this scripted conversation stands in for one. It
 * answers the three starters from the sample data above, and says so to
 * anything else.
 */
const TRANSPORT = scriptChat()
  .user(STARTERS[0].label)
  .assistant(
    'Two projects need a look:\n\n- **Onboarding emails** is off track at 20% done, and was due on 30 October.\n- **Mobile app** is at risk at 45% done, with 2 December as its date.\n\nThe other three are on track or not yet started.',
    { steps: [{ status: 'Reading the projects' }], followups: [STARTERS[1].label, STARTERS[2].label] },
  )
  .user(STARTERS[1].label)
  .assistant(
    'There are **24 tasks** due this week, 3 fewer than last week. **Billing migration** is the next project to land, on 8 November, and it is 88% done.',
    { steps: [{ status: 'Checking the dates' }], followups: [STARTERS[0].label, STARTERS[2].label] },
  )
  .user(STARTERS[2].label)
  .assistant(
    'The team closed more than it opened: **342 tasks completed**, up 18%, with the average cycle time down to 3.2 days. **128 tasks** are open, 12 more than last week. Most recently, Priya closed "Fix login redirect".',
    { steps: [{ status: 'Reading the figures' }, { status: 'Reading the activity' }], followups: [STARTERS[0].label, STARTERS[1].label] },
  )
  .fallback('This is a scripted preview, so it answers only the three starters. Connect a model and it answers anything.', {
    followups: STARTERS.map((starter) => starter.label),
  })
  .transport();

/** The chat beside the page: its name, its first screen and its starters. */
const WIDGET = {
  title: ASSISTANT,
  tagline: 'How can we help today?',
  starters: STARTERS,
  disclaimer: 'Playing a script until a model is connected.',
};

export default function DashboardPage() {
  return (
    <ChatProvider transport={TRANSPORT} followups={false} feedback={false}>
      <Dashboard />
      {/* The chat: docked beside the page on a wide screen, over it on a narrower one, the whole screen on a phone. The toolbar's button opens it, so it draws none of its own. */}
      <ChatLauncher fab={false} label={`Ask ${ASSISTANT}`} surface={CHAT_SURFACE} widget={WIDGET} />
    </ChatProvider>
  );
}

function Dashboard() {
  const [projects, setProjects] = useState(PROJECTS);
  const { open, setOpen, returnFocusRef } = useChatWidget();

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
      onChat={(event) => {
        // Closing the chat hands focus back to the button that opened it.
        returnFocusRef.current = event.currentTarget;
        setOpen(!open);
      }}
      chatExpanded={open}
      // The assistant stands where the page header would, and keeps the title for a screen reader.
      renderHeader={() => (
        <DashboardAssistant
          title="Dashboard"
          label={`Ask ${ASSISTANT}`}
          tagline="Good morning, Alex"
          description="What do you want to know about the team's work?"
          starters={STARTERS}
        />
      )}
    >
      <Stack direction="row" justify="between" align="center" gap="300" wrap>
        <Heading level={2} tier="heading-3">
          This week
        </Heading>
        <Button variant="primary" size="compact" label="New project" iconLeft="add" onClick={addProject} />
      </Stack>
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
