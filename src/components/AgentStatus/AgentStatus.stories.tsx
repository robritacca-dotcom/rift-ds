import { useEffect, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { AgentStatus } from './AgentStatus';
import { agentStatusPatterns } from './AgentStatusPatterns';
import { agentRingProps } from './AgentRing';

const meta = {
  title: 'Components/AgentStatus',
  component: AgentStatus,
  tags: ['autodocs'],
  parameters: { layout: 'centered' },
  argTypes: {
    state: {
      control: 'select',
      options: ['idle', 'thinking', 'working', 'waiting', 'done', 'error'],
    },
    pattern: { control: 'select', options: agentStatusPatterns },
    size: { control: 'inline-radio', options: ['default', 'compact'] },
    variant: { control: 'inline-radio', options: ['inline', 'bar'] },
  },
} satisfies Meta<typeof AgentStatus>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { state: 'thinking', label: 'Thinking' },
};

export const States: Story = {
  render: () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <AgentStatus state="idle" />
      <AgentStatus state="thinking" />
      <AgentStatus state="working" label="Reading 14 files" />
      <AgentStatus state="waiting" label="Waiting for approval" />
      <AgentStatus state="done" label="Finished in 4s" />
      <AgentStatus state="error" label="Tool call failed" />
    </div>
  ),
};

const GLYPH_ENDINGS = ['done', 'error', 'waiting'] as const;

const GlyphsDemo = () => {
  const [ending, setEnding] = useState<(typeof GLYPH_ENDINGS)[number] | null>(null);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'flex-start' }}>
      <AgentStatus state={ending ?? 'working'} />
      <div style={{ display: 'flex', gap: 8 }}>
        {GLYPH_ENDINGS.map((state) => (
          <button key={state} type="button" onClick={() => setEnding(state)}>
            {state}
          </button>
        ))}
        <button type="button" onClick={() => setEnding(null)}>
          working
        </button>
      </div>
    </div>
  );
};

/**
 * `done`, `error` and `waiting` each resolve the matrix into a glyph of
 * their own: a tick, a cross, and a prompt whose cursor breathes. Reaching
 * the state while on screen draws the glyph dot by dot; an indicator that
 * mounts already there (the States story) shows it standing.
 */
export const Glyphs: Story = {
  render: () => <GlyphsDemo />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const status = canvas.getByRole('status');
    const lit = () =>
      [...status.querySelectorAll('.ds-agent-status__dot')]
        .map((dot, index) => (getComputedStyle(dot).opacity === '1' ? index + 1 : 0))
        .filter(Boolean)
        .join(' ');
    await expect(status.className).not.toContain('ds-agent-status--arrived');
    await userEvent.click(canvas.getByRole('button', { name: 'done' }));
    await expect(status.className).toContain('ds-agent-status--arrived');
    /* The tick: up the long arm to the top corner, down the short one. */
    await waitFor(() => expect(lit()).toBe('4 5 7 10'), { timeout: 3000 });
    await userEvent.click(canvas.getByRole('button', { name: 'error' }));
    await waitFor(() => expect(lit()).toBe('1 4 6 7 9 12'), { timeout: 3000 });
  },
};

/** Every choreography runs over the same 4x3 grid, so the footprint never shifts. */
export const Patterns: Story = {
  render: () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {agentStatusPatterns.map((pattern) => (
        <AgentStatus key={pattern} pattern={pattern} label={pattern} />
      ))}
    </div>
  ),
};

export const Bar: Story = {
  args: { variant: 'bar', state: 'working', label: 'Running the test suite' },
  parameters: { layout: 'padded' },
};

/** The pill: a glass status for a run that floats over the page, with an action. */
export const Pill: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      <AgentStatus variant="pill" size="compact" state="working" label="Working · step 3 of 5" action={<a href="#run">Open</a>} />
      <AgentStatus variant="pill" size="compact" state="waiting" label="Waiting for your approval" />
      <AgentStatus variant="pill" size="compact" state="done" label="Done, 4 changes" />
      <AgentStatus variant="pill" size="compact" state="error" label="Stopped at step 2" />
    </div>
  ),
};

/** A pill narrower than its label, as on a phone: the label ends in an ellipsis rather than being cut mid-letter. */
export const PillNarrow: Story = {
  render: () => (
    <div style={{ width: 150 }}>
      <AgentStatus variant="pill" size="compact" state="waiting" label="Waiting for your approval" action={<a href="#run">Review</a>} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const text = canvasElement.querySelector<HTMLElement>('.ds-agent-status__label-text')!;
    await expect(getComputedStyle(text).textOverflow).toBe('ellipsis');
    await expect(text.scrollWidth).toBeGreaterThan(text.clientWidth);
  },
};

/** The agent ring on surfaces of different shapes, one per state. */
export const Ring: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(2, 240px)' }}>
      {(['working', 'waiting', 'done', 'error'] as const).map((state) => {
        const ring = agentRingProps(state);
        return (
          <div
            key={state}
            {...ring}
            style={{
              padding: 16,
              borderRadius: 'var(--radius-400)',
              background: 'var(--color-bg-container-primary)',
              border: 'var(--border-025) solid var(--color-bg-container-border)',
            }}
          >
            {state}
          </div>
        );
      })}
    </div>
  ),
};

/** Compact matches compact ChatMessage text, for dense transcripts. */
export const Compact: Story = {
  args: { size: 'compact', state: 'thinking', label: 'Planning the migration' },
};

/** The shimmer is on by default while active; turn it off for a quieter row. */
export const NoShimmer: Story = {
  args: { state: 'working', label: 'Indexing the repository', shimmer: false },
};

const CYCLING_LABELS = [
  'Reading the brief',
  'Comparing the options',
  'Drafting the answer',
];

const LabelTransitionsDemo = () => {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const id = setInterval(
      () => setStep((s) => (s + 1) % CYCLING_LABELS.length),
      1600,
    );
    return () => clearInterval(id);
  }, []);
  return <AgentStatus state="working" label={CYCLING_LABELS[step]} />;
};

/**
 * A changing `label` crossfades: the old text fades up and out while the
 * new one fades up and in. The shimmer pauses for the swap and resumes on
 * the settled text.
 */
export const LabelTransitions: Story = {
  render: () => <LabelTransitionsDemo />,
};

const LogoSample = () => (
  <svg viewBox="0 0 24 24">
    <rect width="24" height="24" fill="var(--color-bg-container-inverse)" />
  </svg>
);

/**
 * `logo` draws another agent's mark (one connected over MCP, say) in the
 * matrix's seat, with a ring round it carrying the state. Nothing else
 * changes: the row's height, the label's place, its colour and shimmer.
 */
export const Logo: Story = {
  render: () => (
    <div style={{ display: 'grid', gridTemplateColumns: 'auto auto', gap: 12 }}>
      {(['idle', 'thinking', 'working', 'waiting', 'done', 'error'] as const).flatMap((state) => [
        <AgentStatus key={`${state}-dots`} state={state} />,
        <AgentStatus key={`${state}-logo`} state={state} logo={<LogoSample />} />,
      ])}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const rows = canvasElement.querySelectorAll<HTMLElement>('.ds-agent-status');
    for (let i = 0; i < rows.length; i += 2) {
      const dots = rows[i].querySelector('.ds-agent-status__label')!.getBoundingClientRect();
      const logo = rows[i + 1].querySelector('.ds-agent-status__label')!.getBoundingClientRect();
      await expect(logo.left - rows[i + 1].getBoundingClientRect().left).toBe(dots.left - rows[i].getBoundingClientRect().left);
      await expect(rows[i + 1].getBoundingClientRect().height).toBe(rows[i].getBoundingClientRect().height);
    }
  },
};
