'use client';

/**
 * What the demo's welcome screen holds under its composer beyond the plain
 * starters: PromptSuggestions as tiles, cards or a numbered list of examples,
 * or a board of Widgets, each
 * seated in ChatWidget's `widgets` slot. Every prompt here is one the demo
 * script has an answer for, so pressing a tile gets a reply about what the
 * tile said.
 */
import { BarChart } from '../components/Chart/BarChart';
import { PixelAvatar } from '../components/PixelAvatar/PixelAvatar';
import { PromptSuggestions, type PromptSuggestion } from '../components/PromptSuggestions/PromptSuggestions';
import { Spinner } from '../components/Spinner/Spinner';
import { StatusDot } from '../components/StatusDot/StatusDot';
import { Widget, WidgetGrid, WidgetGroup, WidgetRow } from '../components/Widget/Widget';
import type { DemoWelcomeVariant } from './demo-fixtures';

/* A suggestion's id is the prompt it sends. */
const LINKS: PromptSuggestion[] = [
  { id: 'How do I get started?', icon: 'rocket_launch', label: 'Get started', description: 'Set up a workspace' },
  { id: 'What do the plans include?', icon: 'sell', label: 'Plans', description: 'What each one includes' },
  { id: 'Invite my team', icon: 'group_add', label: 'Team', description: 'Invite the others' },
  { id: 'How is the trial going?', icon: 'monitoring', label: 'Trial', description: 'Signups so far' },
];

const CARDS: PromptSuggestion[] = [
  {
    id: 'Set it all up for me',
    icon: 'auto_awesome',
    label: 'Set up the workspace',
    description: 'Roles, channels and the first project, done for you.',
  },
  {
    id: 'Which plan fits a team of five?',
    icon: 'sell',
    label: 'Pick a plan',
    description: 'Which plan fits a team of five?',
  },
  {
    id: 'Find a time we can all meet',
    icon: 'event',
    label: 'Find a time',
    description: 'A slot the whole team has free this week.',
  },
];

const EXAMPLES: PromptSuggestion[] = [
  { id: 'Set it all up for me', label: 'Set up the workspace', description: 'Roles, channels and a first project' },
  { id: 'Which plan fits a team of five?', label: 'Pick a plan', description: 'The one that fits a team of five' },
  { id: 'Invite my team', label: 'Invite the team', description: 'Three seats are still open' },
];

/**
 * A short, numbered list of examples under a heading: the welcome for a
 * product whose first message is a task, not a question.
 */
export function DemoExamples({
  onAsk,
  listRows = 'inline',
  showTitle = true,
}: {
  onAsk: (prompt: string) => void;
  /** Each row on one line, or the label stacked over its description. */
  listRows?: 'inline' | 'stacked';
  /** The "Start from an example" line over the list; off, the list is named by its label instead. */
  showTitle?: boolean;
}) {
  return (
    <PromptSuggestions
      layout="list"
      numbered
      listRows={listRows}
      title={showTitle ? 'Start from an example' : undefined}
      aria-label={showTitle ? undefined : 'Examples'}
      suggestions={EXAMPLES}
      onValueChange={onAsk}
    />
  );
}

const BOARD_SIGNUPS = [
  { label: 'W1', value: 320 },
  { label: 'W2', value: 410 },
  { label: 'W3', value: 380 },
  { label: 'W4', value: 520 },
  { label: 'W5', value: 560 },
  { label: 'W6', value: 640 },
];

const BOARD_PROJECTS: [string, string, string][] = [
  ['Workspace revamp', '4 open tasks', '1m'],
  ['Billing cleanup', 'Waiting on finance', '3d'],
  ['Launch week', 'Plan attached', '5d'],
];

/** A board of Widgets for the welcome slot: the chat as a home page. */
export function DemoBoard({ onAsk }: { onAsk: (prompt: string) => void }) {
  return (
    <WidgetGrid>
      <Widget title="Working now" count={1}>
        <WidgetRow
          leading={<Spinner size="sm" />}
          title="Importing last year’s invoices"
          description="212 of 340 matched"
          meta="2m 13s"
        />
      </Widget>

      <Widget title="Trial signups">
        <BarChart data={BOARD_SIGNUPS} dataLabel="Signups" height={140} bare />
        <WidgetRow title="How is the trial going?" meta="Ask" onClick={() => onAsk('How is the trial going?')} />
      </Widget>

      <Widget title="Projects" count={BOARD_PROJECTS.length}>
        {BOARD_PROJECTS.map(([name, state, when]) => (
          <WidgetRow
            key={name}
            leading={<PixelAvatar name={name} />}
            title={name}
            description={state}
            meta={when}
            onClick={() => onAsk(`Where does ${name} stand?`)}
          />
        ))}
      </Widget>

      {/* Every row that waits on the visitor opens the conversation that
          settles it, and each of those ends in a question to answer: one
          answer, several, or a short set. */}
      <Widget title="To do" count={5}>
        <WidgetGroup label="Waiting on you">
          <WidgetRow
            leading={<StatusDot variant="warning" size="sm" aria-hidden="true" />}
            title="Invite the other three"
            description="2 of 5 seats filled"
            meta="Today"
            onClick={() => onAsk('Invite my team')}
          />
          <WidgetRow
            leading={<StatusDot variant="info" size="sm" aria-hidden="true" />}
            title="Choose a plan"
            description="Trial ends in 9 days"
            meta="Oct 19"
            onClick={() => onAsk('Help me pick a plan')}
          />
          <WidgetRow
            leading={<StatusDot variant="info" size="sm" aria-hidden="true" />}
            title="Plan the launch kickoff"
            description="A date, who comes, and how"
            meta="Oct 21"
            onClick={() => onAsk('Plan our launch kickoff')}
          />
        </WidgetGroup>
        <WidgetGroup label="In progress">
          <WidgetRow
            leading={<StatusDot variant="positive" size="sm" aria-hidden="true" />}
            title="Shared calendar"
            description="Synced an hour ago"
            meta="On"
            onClick={() => onAsk('Find a time we can all meet')}
          />
          <WidgetRow
            leading={<StatusDot variant="neutral" size="sm" aria-hidden="true" />}
            title="Mention notifications"
            description="Quiet hours, 6pm to 8am"
            meta="Paused"
            onClick={() => onAsk('Set up notifications for me')}
          />
        </WidgetGroup>
      </Widget>

      <Widget title="This week">
        <WidgetRow title="Signups" meta="640" onClick={() => onAsk('How are signups this week?')} />
        <WidgetRow title="Seats in use" meta="5 of 12" onClick={() => onAsk('Who is using our seats?')} />
        <WidgetRow title="Messages sent" meta="1,284" onClick={() => onAsk('Who sent the most messages?')} />
      </Widget>
    </WidgetGrid>
  );
}

/**
 * The welcome slot's content for a variant, or nothing for the two that
 * leave the slot empty (`starters` is the widget's own, `none` is none).
 */
export function DemoWelcome({
  variant,
  onAsk,
  examplesRows,
  showExamplesTitle,
}: {
  variant: DemoWelcomeVariant;
  onAsk: (prompt: string) => void;
  /** The examples list's rows: one line each, or stacked. */
  examplesRows?: 'inline' | 'stacked';
  /** Show the examples list's title. */
  showExamplesTitle?: boolean;
}) {
  if (variant === 'links') {
    return <PromptSuggestions layout="tiles" aria-label="Places to start" suggestions={LINKS} onValueChange={onAsk} />;
  }
  if (variant === 'cards') {
    return <PromptSuggestions layout="cards" aria-label="Things to ask" suggestions={CARDS} onValueChange={onAsk} />;
  }
  if (variant === 'examples') return <DemoExamples onAsk={onAsk} listRows={examplesRows} showTitle={showExamplesTitle} />;
  if (variant === 'dashboard') return <DemoBoard onAsk={onAsk} />;
  return null;
}
