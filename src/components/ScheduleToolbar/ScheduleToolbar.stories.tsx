import { useRef, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { ScheduleToolbar, type ScheduleToolbarFold } from './ScheduleToolbar';

const VIEWS = [
  { value: 'day', label: 'Day' },
  { value: '3day', label: '3 days' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
  { value: 'year', label: 'Year' },
  { value: 'schedule', label: 'Schedule' },
];

const meta = {
  title: 'Components/ScheduleToolbar',
  component: ScheduleToolbar,
  tags: ['autodocs'],
  parameters: { layout: 'padded' },
  args: {
    title: 'Dec 6 – 12, 2026',
    foldedTitle: 'December',
    views: VIEWS,
    defaultView: 'week',
    previousLabel: 'Previous week',
    nextLabel: 'Next week',
    primaryAction: { label: 'Create', onSelect: fn() },
    onToday: fn(),
    onStep: fn(),
  },
} satisfies Meta<typeof ScheduleToolbar>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The full row: Today, the arrows, the range, the views as segments and the labelled primary action. */
export const Default: Story = {};

/** With a sidebar to show and hide, the toggle leads the row. */
export const WithSidebarToggle: Story = {
  render: (args) => {
    const [open, setOpen] = useState(true);
    return <ScheduleToolbar {...args} sidebarLabel="Calendars" sidebarOpen={open} onSidebarOpenChange={setOpen} />;
  },
};

/** Too narrow for six segments, the views become a dropdown. */
export const Select: Story = { args: { fold: 'select' } };

/** Folded, the phone bar: bordered icon buttons at the bar's height, the title a button for a month picker. */
export const Folded: Story = {
  render: (args) => {
    const [open, setOpen] = useState(false);
    return (
      <ScheduleToolbar
        {...args}
        fold="folded"
        sidebarLabel="Calendars"
        onSidebarOpenChange={() => {}}
        onTitlePress={() => setOpen((v) => !v)}
        titleExpanded={open}
      />
    );
  },
};

/** Folded in a box too narrow for the whole title: the title button's label gives way from its end, never its start. */
export const FoldedTitleTruncates: Story = {
  args: { title: 'September 29 – October 5, 2026' },
  render: (args) => (
    <div style={{ inlineSize: 240 }}>
      <ScheduleToolbar
        {...args}
        fold="folded"
        sidebarLabel="Calendars"
        onSidebarOpenChange={() => {}}
        onTitlePress={() => {}}
      />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const button = canvasElement.querySelector<HTMLElement>('.ds-schedule-toolbar__title-button');
    const label = button?.querySelector<HTMLElement>(':scope > :not([aria-hidden="true"])');
    await expect(label).toBeTruthy();
    // The label starts inside the button's padding, so its first letters show.
    await waitFor(() =>
      expect(label!.getBoundingClientRect().left).toBeGreaterThanOrEqual(button!.getBoundingClientRect().left)
    );
    await expect(label!.getBoundingClientRect().right).toBeLessThanOrEqual(button!.getBoundingClientRect().right);
  },
};

/** At compact size, every control at the compact height. */
export const Compact: Story = { args: { size: 'compact' } };

/** The bar measures its own width: in a phone-wide box it folds, whatever the window. */
export const FoldsInANarrowBox: Story = {
  render: (args) => {
    const [fold, setFold] = useState<ScheduleToolbarFold>('full');
    return (
      <div style={{ inlineSize: 360 }}>
        <ScheduleToolbar {...args} onFoldChange={setFold} data-testid="bar" />
        <p data-testid="fold">{fold}</p>
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // The bar measures its controls, and an icon drawn before the icon font arrives is its name in text, far wider: wait for the fonts, as a loaded runner fetches them late.
    await document.fonts.ready;
    // The bar steps down a fold a frame at a time, and a loaded test runner draws few frames a second, so both waits get the suite's usual room.
    await waitFor(() => expect(canvas.getByTestId('fold')).toHaveTextContent('folded'), { timeout: 4000 });
    // The folded layout lands a frame after the fold is reported, so its width is waited for too.
    await waitFor(() => expect(canvas.getByTestId('bar').scrollWidth).toBeLessThanOrEqual(canvas.getByTestId('bar').clientWidth + 1), {
      timeout: 4000,
    });
    await expect(canvas.getByRole('button', { name: 'View: Week' })).toBeVisible();
  },
};

/** T goes to today, J and K step, while focus is inside the schedule the bar drives. */
export const Keys: Story = {
  render: (args) => {
    const scope = useRef<HTMLDivElement>(null);
    return (
      <div ref={scope}>
        <ScheduleToolbar {...args} shortcutScope={scope} />
        <button type="button">A day in the schedule</button>
      </div>
    );
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    canvas.getByRole('button', { name: 'A day in the schedule' }).focus();
    await userEvent.keyboard('t');
    await expect(args.onToday).toHaveBeenCalledTimes(1);
    await userEvent.keyboard('j');
    await expect(args.onStep).toHaveBeenLastCalledWith(1);
    await userEvent.keyboard('k');
    await expect(args.onStep).toHaveBeenLastCalledWith(-1);
  },
};

/** Picking a view calls back with its value; the segments follow when uncontrolled. */
export const PicksAView: Story = {
  args: { onViewChange: fn() },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('tab', { name: 'Month' }));
    await expect(args.onViewChange).toHaveBeenCalledWith('month');
  },
};

/** Narrowed after it has drawn the full row, the bar steps down rather than overflowing, and steps back up when widened. */
export const RefoldsAsTheBoxResizes: Story = {
  render: (args) => {
    const [wide, setWide] = useState(true);
    return (
      <div>
        <button type="button" onClick={() => setWide((w) => !w)}>
          Resize
        </button>
        <div style={{ inlineSize: wide ? 1100 : 560, maxInlineSize: '100%' }}>
          <ScheduleToolbar {...args} data-testid="bar" />
        </div>
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // The bar measures its controls, and an icon drawn before the icon font arrives is its name in text, far wider: wait for the fonts, as a loaded runner fetches them late.
    await document.fonts.ready;
    const bar = canvas.getByTestId('bar');
    const fits = () => expect(bar.scrollWidth).toBeLessThanOrEqual(bar.clientWidth + 1);
    await waitFor(fits);
    await userEvent.click(canvas.getByRole('button', { name: 'Resize' }));
    await waitFor(() => expect(bar.className).not.toContain('--full'));
    await waitFor(fits);
    await userEvent.click(canvas.getByRole('button', { name: 'Resize' }));
    await waitFor(fits);
  },
};
