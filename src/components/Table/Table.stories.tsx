import type React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { Badge } from '../Badge/Badge';
import { Table } from './Table';
import { Button } from '../Button/Button';
import { IconButton } from '../IconButton/IconButton';
import { Input } from '../Input/Input';
import { Checkbox } from '../Checkbox/Checkbox';
import { Avatar } from '../Avatar/Avatar';
import { AvatarGroup } from '../AvatarGroup/AvatarGroup';
import { Icon } from '../Icon/Icon';
import { PixelAvatar } from '../PixelAvatar/PixelAvatar';
import '../../fonts/material-symbols.css';

const meta = {
  title: 'Components/Table',
  component: Table,
  parameters: {
    layout: 'padded',
  },
  tags: ['autodocs'],
  argTypes: {
    size: {
      control: 'select',
      options: ['default', 'compact'],
    },
    striped: {
      control: 'boolean',
    },
    bordered: {
      control: 'boolean',
    },
    caption: {
      control: 'text',
    },
  },
  args: {
    size: 'default',
  },
  decorators: [
    (Story) => (
      <div style={{ width: '720px' }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Table>;

export default meta;
type Story = StoryObj<typeof meta>;

/* ============================================
   SHARED DATA
   ============================================ */

const textColumns = [
  { key: 'name', header: 'Name', width: '30%' },
  { key: 'role', header: 'Role', width: '30%' },
  { key: 'email', header: 'Email' },
];

const textRows = [
  { id: '1', cells: { name: 'Alice Chen', role: 'Designer', email: 'alice@example.com' } },
  { id: '2', cells: { name: 'Bob Rivera', role: 'Engineer', email: 'bob@example.com' } },
  { id: '3', cells: { name: 'Carol Osei', role: 'Product Manager', email: 'carol@example.com' } },
  { id: '4', cells: { name: 'Dan Petrov', role: 'Data Analyst', email: 'dan@example.com' } },
];

/* ============================================
   STORIES
   ============================================ */

// Default — text only, bordered
export const Default: Story = {
  args: {
    columns: textColumns,
    rows: textRows,
    bordered: true,
  },
};

// Compact
export const Compact: Story = {
  args: {
    columns: textColumns,
    rows: textRows,
    size: 'compact',
  },
};

const followed = fn((event: React.MouseEvent) => event.preventDefault());

/** Each row is the target of the link its first cell holds; the link stays the one tab stop. */
export const RowLinks: Story = {
  args: {
    columns: [{ key: 'name', header: 'Name', rowHeader: true }, { key: 'role', header: 'Role' }, { key: 'email', header: 'Email' }],
    rows: textRows.map((row) => ({ ...row, cells: { ...row.cells, name: <a href={`/people/${row.id}`} onClick={followed}>{row.cells.name}</a> } })),
    rowLinks: true,
  },
  play: async ({ canvasElement }) => {
    const row = canvasElement.querySelectorAll('tbody tr')[1];
    followed.mockClear();
    await expect(getComputedStyle(row).cursor).toBe('pointer');
    await userEvent.click(row.querySelectorAll('td')[0]);
    await expect(followed).toHaveBeenCalledTimes(1);
  },
};

// Striped
export const Striped: Story = {
  args: {
    columns: textColumns,
    rows: textRows,
    striped: true,
  },
};

// Bordered — outer border box + tinted thead + divider rows
export const Bordered: Story = {
  args: {
    columns: textColumns,
    rows: textRows,
    bordered: true,
  },
};

/** The plain table draws a hairline under its header and between its rows, on the cells (a row's own border never paints in a separated table); the last row has none. */
export const RowDividers: Story = {
  args: { columns: textColumns, rows: textRows },
  play: async ({ canvasElement }) => {
    const ruleUnder = (selector: string) => {
      const cell = canvasElement.querySelector<HTMLElement>(selector);
      if (!cell) throw new Error(`${selector} did not render`);
      const style = getComputedStyle(cell);
      return style.borderBottomStyle === 'solid' && parseFloat(style.borderBottomWidth) > 0;
    };
    await expect(ruleUnder('.ds-table__header-cell')).toBe(true);
    await expect(ruleUnder('.ds-table__body .ds-table__row:first-child .ds-table__cell')).toBe(true);
    await expect(ruleUnder('.ds-table__body .ds-table__row:last-child .ds-table__cell')).toBe(false);
  },
};

const wideColumns = [
  { key: 'name', header: 'Name', rowHeader: true },
  { key: 'role', header: 'Role' },
  { key: 'email', header: 'Email' },
  { key: 'team', header: 'Team' },
  { key: 'office', header: 'Office' },
  { key: 'started', header: 'Started' },
];

const wideRows = textRows.map((row, index) => ({
  id: row.id,
  cells: {
    ...row.cells,
    team: ['Brand studio', 'Platform', 'Growth', 'Insights'][index],
    office: ['Vancouver', 'Lisbon', 'Nairobi', 'Sofia'][index],
    started: ['March 2021', 'June 2019', 'January 2023', 'October 2020'][index],
  },
}));

/** A table wider than its container scrolls inside it, and the edge it continues past fades out, so columns off screen are never a surprise. The fade follows the scroll: only a side that holds more is faded. */
export const ScrollCue: Story = {
  args: { columns: wideColumns, rows: wideRows, bordered: true, caption: 'Team' },
  decorators: [
    (Story) => (
      <div style={{ width: '360px' }}>
        <div style={{ whiteSpace: 'nowrap' }}>
          <Story />
        </div>
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const region = canvasElement.querySelector<HTMLElement>('.ds-table__wrapper');
    if (!region) throw new Error('the scroll container did not render');
    // At rest there is more toward the end only.
    await waitFor(() => expect(region).toHaveAttribute('data-scroll-end'));
    await expect(region).not.toHaveAttribute('data-scroll-start');
    await expect(getComputedStyle(region).maskImage).toContain('linear-gradient');
    // Scrolled to the far edge, the cue swaps sides.
    region.scrollLeft = region.scrollWidth;
    await waitFor(() => expect(region).toHaveAttribute('data-scroll-start'));
    await expect(region).not.toHaveAttribute('data-scroll-end');
    region.scrollLeft = 0;
  },
};

// A total row: the rows above add up to it, under a heavier rule
const totalRows = [
  { id: 'q1', cells: { name: 'Q1', role: 'Retainers', email: '$42,000' } },
  { id: 'q2', cells: { name: 'Q2', role: 'Retainers', email: '$45,500' } },
  { id: 'q3', cells: { name: 'Q3', role: 'Retainers', email: '$47,250' } },
  { id: 'sum', variant: 'total' as const, cells: { name: 'Total', role: '', email: '$134,750' } },
];

const totalRuleOf = (canvasElement: HTMLElement) => {
  const cell = canvasElement.querySelector<HTMLElement>('.ds-table__row--total .ds-table__cell');
  if (!cell) throw new Error('total row did not render');
  const style = getComputedStyle(cell);
  return `${style.borderTopStyle} ${parseFloat(style.borderTopWidth) > 0}`;
};

export const WithTotal: Story = {
  args: { columns: textColumns, rows: totalRows },
  play: async ({ canvasElement }) => {
    await expect(totalRuleOf(canvasElement)).toBe('solid true');
  },
};

export const WithTotalBordered: Story = {
  name: 'With total (bordered)',
  args: { columns: textColumns, rows: totalRows, bordered: true },
  play: async ({ canvasElement }) => {
    await expect(totalRuleOf(canvasElement)).toBe('solid true');
    // The row above gives up its hairline, so the two lines never stack.
    const above = canvasElement.querySelector<HTMLElement>('[data-row-id="q3"] .ds-table__cell, tbody tr:nth-last-child(2) .ds-table__cell');
    await expect(above && getComputedStyle(above).borderBottomStyle).toBe('none');
  },
};

// Bordered + compact
export const BorderedCompact: Story = {
  name: 'Bordered (compact)',
  args: {
    columns: textColumns,
    rows: textRows,
    bordered: true,
    size: 'compact',
  },
};

// With icons
export const WithIcons: Story = {
  args: {
    columns: [
      { key: 'name', header: 'Name', width: '35%' },
      { key: 'department', header: 'Department', width: '30%' },
      { key: 'status', header: 'Status', align: 'center' as const },
    ],
    rows: [
      {
        id: '1',
        cells: {
          name: (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
              <span className="material-symbols-rounded" style={{ fontSize: '24px' }}>person</span>
              Alice Chen
            </span>
          ),
          department: 'Design',
          status: <span className="material-symbols-rounded" style={{ fontSize: '24px', color: 'var(--color-status-positive-text)' }}>check_circle</span>,
        },
      },
      {
        id: '2',
        cells: {
          name: (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
              <span className="material-symbols-rounded" style={{ fontSize: '24px' }}>person</span>
              Bob Rivera
            </span>
          ),
          department: 'Engineering',
          status: <span className="material-symbols-rounded" style={{ fontSize: '24px', color: 'var(--color-status-positive-text)' }}>check_circle</span>,
        },
      },
      {
        id: '3',
        cells: {
          name: (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
              <span className="material-symbols-rounded" style={{ fontSize: '24px' }}>person</span>
              Carol Osei
            </span>
          ),
          department: 'Product',
          status: <span className="material-symbols-rounded" style={{ fontSize: '24px', color: 'var(--color-status-error-text)' }}>cancel</span>,
        },
      },
    ],
  },
};

const markCell = (mark: React.ReactNode, text: string) => (
  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
    {mark}
    {text}
  </span>
);

/**
 * `roundMarks` draws every mark in the cells as a true circle whatever the
 * theme's radius: avatars of a person and an organisation, an icon tile and a
 * pixel tile alike. Pick a theme that squares its pill off to see it hold.
 */
export const RoundMarks: Story = {
  args: {
    roundMarks: true,
    columns: [
      { key: 'account', header: 'Account', width: '45%' },
      { key: 'owners', header: 'Owners' },
    ],
    rows: [
      {
        id: '1',
        cells: {
          account: markCell(<Avatar shape="square" size="sm" name="Northwind Trading" aria-label="" aria-hidden />, 'Operating account'),
          owners: (
            <AvatarGroup size="sm" aria-label="Owners">
              <Avatar name="Ada Lovelace" />
              <Avatar name="Grace Hopper" />
            </AvatarGroup>
          ),
        },
      },
      {
        id: '2',
        cells: {
          account: markCell(<Icon name="home" tile size="500" />, 'Property'),
          owners: markCell(<Avatar size="sm" name="Alan Turing" alt="" aria-hidden />, 'Alan Turing'),
        },
      },
      {
        id: '3',
        cells: {
          account: markCell(<PixelAvatar name="Side project" variant="tile" />, 'Side project'),
          owners: markCell(<Avatar size="sm" name="Katherine Johnson" alt="" aria-hidden />, 'Katherine Johnson'),
        },
      },
    ],
  },
  play: async ({ canvasElement }) => {
    const marks = canvasElement.querySelectorAll('.ds-avatar, .ds-icon--tile, .ds-pixel-avatar--tile, .ds-avatar-group__item');
    await expect(marks.length).toBeGreaterThan(0);
    for (const mark of marks) {
      await expect(getComputedStyle(mark).borderTopLeftRadius).toBe('50%');
    }
  },
};

// With buttons
export const WithButtons: Story = {
  args: {
    columns: [
      { key: 'name', header: 'Name', width: '30%' },
      { key: 'email', header: 'Email', width: '35%' },
      { key: 'actions', header: 'Actions', align: 'end' as const },
    ],
    rows: [
      {
        id: '1',
        cells: {
          name: 'Alice Chen',
          email: 'alice@example.com',
          actions: (
            <span style={{ display: 'inline-flex', gap: '8px' }}>
              <Button label="Edit" variant="tertiary" size="compact" />
              <Button label="Delete" variant="secondary" size="compact" />
            </span>
          ),
        },
      },
      {
        id: '2',
        cells: {
          name: 'Bob Rivera',
          email: 'bob@example.com',
          actions: (
            <span style={{ display: 'inline-flex', gap: '8px' }}>
              <Button label="Edit" variant="tertiary" size="compact" />
              <Button label="Delete" variant="secondary" size="compact" />
            </span>
          ),
        },
      },
      {
        id: '3',
        cells: {
          name: 'Carol Osei',
          email: 'carol@example.com',
          actions: (
            <span style={{ display: 'inline-flex', gap: '8px' }}>
              <Button label="Edit" variant="tertiary" size="compact" />
              <Button label="Delete" variant="secondary" size="compact" />
            </span>
          ),
        },
      },
    ],
  },
};

// With icon buttons
export const WithIconButtons: Story = {
  args: {
    columns: [
      { key: 'name', header: 'Name', width: '30%' },
      { key: 'role', header: 'Role', width: '35%' },
      { key: 'actions', header: 'Actions', align: 'end' as const },
    ],
    rows: [
      {
        id: '1',
        cells: {
          name: 'Alice Chen',
          role: 'Designer',
          actions: (
            <span style={{ display: 'inline-flex', gap: '4px' }}>
              <IconButton icon="edit" label="Edit" variant="tertiary" size="compact" />
              <IconButton icon="delete" label="Delete" variant="tertiary" size="compact" />
              <IconButton icon="more_vert" label="More" variant="tertiary" size="compact" />
            </span>
          ),
        },
      },
      {
        id: '2',
        cells: {
          name: 'Bob Rivera',
          role: 'Engineer',
          actions: (
            <span style={{ display: 'inline-flex', gap: '4px' }}>
              <IconButton icon="edit" label="Edit" variant="tertiary" size="compact" />
              <IconButton icon="delete" label="Delete" variant="tertiary" size="compact" />
              <IconButton icon="more_vert" label="More" variant="tertiary" size="compact" />
            </span>
          ),
        },
      },
      {
        id: '3',
        cells: {
          name: 'Carol Osei',
          role: 'Product Manager',
          actions: (
            <span style={{ display: 'inline-flex', gap: '4px' }}>
              <IconButton icon="edit" label="Edit" variant="tertiary" size="compact" />
              <IconButton icon="delete" label="Delete" variant="tertiary" size="compact" />
              <IconButton icon="more_vert" label="More" variant="tertiary" size="compact" />
            </span>
          ),
        },
      },
    ],
  },
};

// With inputs
export const WithInputs: Story = {
  args: {
    columns: [
      { key: 'setting', header: 'Setting', width: '30%' },
      { key: 'value', header: 'Value' },
    ],
    rows: [
      {
        id: '1',
        cells: {
          setting: 'Display name',
          value: <Input placeholder="Enter name" value="Alice Chen" />,
        },
      },
      {
        id: '2',
        cells: {
          setting: 'Email address',
          value: <Input placeholder="Enter email" value="alice@example.com" type="email" />,
        },
      },
      {
        id: '3',
        cells: {
          setting: 'Location',
          value: <Input placeholder="Enter city" />,
        },
      },
    ],
  },
};

// Mixed content — kitchen sink
export const MixedContent: Story = {
  args: {
    columns: [
      { key: 'select', header: '', width: '48px', align: 'center' as const },
      { key: 'name', header: 'Name', width: '25%' },
      { key: 'role', header: 'Role', width: '20%' },
      { key: 'email', header: 'Email' },
      { key: 'actions', header: 'Actions', align: 'end' as const },
    ],
    rows: [
      {
        id: '1',
        cells: {
          select: <Checkbox checked aria-label="Select Alice" />,
          name: (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
              <span className="material-symbols-rounded" style={{ fontSize: '24px' }}>person</span>
              Alice Chen
            </span>
          ),
          role: 'Designer',
          email: 'alice@example.com',
          actions: (
            <span style={{ display: 'inline-flex', gap: '4px' }}>
              <IconButton icon="edit" label="Edit" variant="tertiary" size="compact" />
              <IconButton icon="delete" label="Delete" variant="tertiary" size="compact" />
            </span>
          ),
        },
      },
      {
        id: '2',
        cells: {
          select: <Checkbox aria-label="Select Bob" />,
          name: (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
              <span className="material-symbols-rounded" style={{ fontSize: '24px' }}>person</span>
              Bob Rivera
            </span>
          ),
          role: 'Engineer',
          email: 'bob@example.com',
          actions: (
            <span style={{ display: 'inline-flex', gap: '4px' }}>
              <IconButton icon="edit" label="Edit" variant="tertiary" size="compact" />
              <IconButton icon="delete" label="Delete" variant="tertiary" size="compact" />
            </span>
          ),
        },
      },
      {
        id: '3',
        cells: {
          select: <Checkbox aria-label="Select Carol" />,
          name: (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
              <span className="material-symbols-rounded" style={{ fontSize: '24px' }}>person</span>
              Carol Osei
            </span>
          ),
          role: 'Product Manager',
          email: 'carol@example.com',
          actions: (
            <span style={{ display: 'inline-flex', gap: '8px' }}>
              <Button label="Invite" variant="secondary" size="compact" />
            </span>
          ),
        },
      },
    ],
    caption: 'Team members',
    captionHidden: true,
  },
};

/** A props reference: code columns that wrap, a Badge for a required prop. */
export const PropsReference: Story = {
  args: {
    bordered: true,
    size: 'compact',
    caption: 'Props',
    columns: [
      { key: 'prop', header: 'Prop', mono: true, width: '22%', rowHeader: true },
      { key: 'type', header: 'Type', mono: true, width: '30%' },
      { key: 'default', header: 'Default', mono: true, width: '14%' },
      { key: 'description', header: 'Description' },
    ],
    rows: [
      {
        id: 'items',
        cells: {
          prop: <>items <Badge label="Required" variant="neutral" /></>,
          type: 'SideNavEntry[]',
          default: '–',
          description: 'Navigation tree to render.',
        },
      },
      {
        id: 'size',
        cells: { prop: 'size', type: "'default' | 'compact'", default: "'default'", description: 'Row density.' },
      },
      {
        id: 'onExpandedChange',
        cells: {
          prop: 'onExpandedChange',
          type: '(expandedIds: string[]) => void',
          default: '–',
          description: 'Fires with the full new list of expanded ids.',
        },
      },
    ],
  },
};

/* ============================================
   FRAMELESS
   No outline, no header band, the outer columns' content flush with the
   page, and a raised tile on the hovered row. The frame gives the tile its
   reach (and the outer control its column) as page margin.
   ============================================ */

const framelessRoom = (Story: () => React.ReactNode) => (
  <div style={{ paddingInline: '56px' }}>
    <Story />
  </div>
);

const cellOf = (canvasElement: HTMLElement, row: number, col = 1) => {
  const cell = canvasElement.querySelectorAll<HTMLElement>('tbody tr')[row]?.children[col] as HTMLElement | undefined;
  if (!cell) throw new Error(`no cell at row ${row}`);
  return cell;
};

export const Frameless: Story = {
  args: { columns: textColumns, rows: textRows, frameless: true },
  decorators: [framelessRoom],
  play: async ({ canvasElement }) => {
    const table = canvasElement.querySelector('table')!;
    await expect(table).toHaveClass('ds-table--frameless');
    await expect(table).not.toHaveClass('ds-table--bordered');
    await expect(canvasElement.querySelector('.ds-table__scroll--frameless')).not.toBeNull();
    // The first column's content lines up with the frame the table sits in.
    const frame = canvasElement.querySelector('.ds-table__scroll')!.parentElement!.getBoundingClientRect();
    const firstText = cellOf(canvasElement, 0, 0).querySelector('.ds-table__cell-content')!.getBoundingClientRect();
    await expect(Math.round(firstText.left - frame.left)).toBe(56);
    // Rows keep their dividers; the last row ends the table with none.
    const line = (row: number) => getComputedStyle(cellOf(canvasElement, row)).getPropertyValue('--ds-table-line').trim();
    await expect(line(0)).not.toBe('transparent');
    await expect(line(textRows.length - 1)).toBe('transparent');
  },
};

export const FramelessCompact: Story = {
  name: 'Frameless (compact)',
  args: { columns: textColumns, rows: textRows, frameless: true, size: 'compact' },
  decorators: [framelessRoom],
};

export const FramelessWithTotal: Story = {
  name: 'Frameless (with total)',
  args: { columns: textColumns, rows: totalRows, frameless: true },
  decorators: [framelessRoom],
  play: async ({ canvasElement }) => {
    // Frameless, the heavier rule is painted at the row's top like every other row's line, not a border:
    // a border would follow the end cells' rounding (the hover tile's) into a curve.
    const first = canvasElement.querySelector<HTMLElement>('.ds-table__row--total .ds-table__cell')!;
    const style = getComputedStyle(first);
    await expect(parseFloat(style.borderTopWidth)).toBe(0);
    await expect(style.backgroundSize.split(',')[0]).toMatch(/ 2px$/);
    await expect(style.backgroundPosition.split(',')[0]).toBe('100% 0%');
    // Cut short of the rounded corner, as every row's line stops at the content.
    await expect(style.backgroundSize.split(',')[0]).toMatch(/^calc\(100% - /);
  },
};

const selectColumns = [{ key: 'select', header: <Checkbox size="compact" aria-label="Select all" /> }, ...textColumns];
const selectRows = textRows.map((row) => ({
  ...row,
  cells: { ...row.cells, select: <Checkbox size="compact" aria-label={`Select ${row.cells.name}`} /> },
}));

const controlOf = (canvasElement: HTMLElement, row: number) =>
  cellOf(canvasElement, row, 0).firstElementChild as HTMLElement;

/** The first column hangs as the row's outer control: inside the tile's start, shown on hover, focus or when checked. */
export const FramelessOuterControl: Story = {
  name: 'Frameless (outer control)',
  args: { columns: selectColumns, rows: selectRows, frameless: true, outerControl: true },
  decorators: [framelessRoom],
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('table')).toHaveClass('ds-table--outer-control');
    // The content still lines up with the frame; the control sits in the 40px before it.
    const frame = canvasElement.querySelector('.ds-table__scroll')!.parentElement!.getBoundingClientRect();
    const nameCell = cellOf(canvasElement, 0, 1).querySelector('.ds-table__cell-content')!.getBoundingClientRect();
    await expect(Math.round(nameCell.left - frame.left)).toBe(56);
    // Hidden at rest where there is hover. (A test cannot hold a real
    // :hover, so the reveal is checked by keyboard focus, which shows the
    // control and the tile the same way.)
    const hoverable = matchMedia('(hover: hover)').matches;
    if (hoverable) await expect(getComputedStyle(controlOf(canvasElement, 2)).opacity).toBe('0');
    // A key press first, so the focus that follows is keyboard focus.
    const first = controlOf(canvasElement, 0).querySelector<HTMLElement>('[role="checkbox"]')!;
    await userEvent.keyboard('{Shift}');
    first.focus();
    await expect(first.matches(':focus-visible')).toBe(true);
    await waitFor(() => expect(getComputedStyle(controlOf(canvasElement, 0)).opacity).toBe('1'));
    if (hoverable) await expect(getComputedStyle(controlOf(canvasElement, 2)).opacity).toBe('0');
    // Checking one shows every row's control while any is checked.
    await userEvent.keyboard(' ');
    await waitFor(() => expect(getComputedStyle(controlOf(canvasElement, 3)).opacity).toBe('1'));
  },
};


/** While its data is being fetched, the component holds a placeholder in its own shape. */
export const Loading: Story = {
  ...Default,
  args: { ...Default.args, loading: true },
};

/** The header holds while the rows scroll under it, filling the height its container gives. */
export const StickyHeader: Story = {
  args: {
    frameless: true,
    stickyHeader: true,
    caption: 'Trail markers',
    columns: [
      { key: 'marker', header: 'Marker', rowHeader: true },
      { key: 'height', header: 'Height', align: 'end' },
    ],
    rows: Array.from({ length: 20 }, (_, i) => ({ id: String(i), cells: { marker: `Marker ${i + 1}`, height: `${(i + 1) * 40} m` } })),
    captionHidden: true,
  },
  decorators: [
    (Story) => (
      <div style={{ height: 240 }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const region = canvasElement.querySelector<HTMLElement>('.ds-table__scroll')!;
    const header = canvasElement.querySelector<HTMLElement>('.ds-table__header-cell')!;
    await expect(region.clientHeight).toBe(240);
    const top = header.getBoundingClientRect().top;
    region.scrollTop = 200;
    if (CSS.supports('animation-timeline: scroll()')) await waitFor(() => expect(header.getBoundingClientRect().top).toBe(top));
    region.scrollTop = 0;
  },
};

/** Held against the page: the header under the page's top, the total at the screen's foot, and the names at the start. */
export const StickyToPage: Story = {
  args: {
    frameless: true,
    pinFirstColumn: true,
    stickyToPage: true,
    caption: 'Trail costs by month',
    captionHidden: true,
    columns: [
      { key: 'line', header: 'Line', rowHeader: true, width: '180px' },
      ...['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'].map((month) => ({ key: month, header: month, align: 'end' as const, noWrap: true, width: '140px' })),
    ],
    rows: Array.from({ length: 40 }, (_, at) => ({
      id: String(at),
      variant: at === 39 ? ('total' as const) : ('default' as const),
      cells: { line: at === 39 ? 'Total' : `Trail ${at + 1}`, ...Object.fromEntries(['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'].map((month, index) => [month, `$${(at + 1) * (index + 2) * 12}`])) },
    })),
  },
  decorators: [(Story) => <div style={{ width: 560, paddingBlock: 40 }}><Story /></div>],
  play: async ({ canvasElement }) => {
    const table = canvasElement.querySelector('table')!;
    await expect(table.tFoot!.textContent).toContain('Total');
    await waitFor(() => expect(table.hasAttribute('data-sticky-native') || table.hasAttribute('data-sticky-timeline') || table.tFoot?.style.getPropertyValue('--ds-dt-foot-shift') !== '').toBe(true));
    const height = window.innerHeight;
    window.scrollTo(0, 500);
    await waitFor(() => expect(Math.abs(table.tHead!.getBoundingClientRect().top)).toBeLessThanOrEqual(2));
    await waitFor(() => expect(Math.abs(table.tFoot!.getBoundingClientRect().bottom - height)).toBeLessThanOrEqual(2));
    window.scrollTo(0, 0);
  },
};

const PINNED_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'];

/** The first column holds while the others scroll under it: a statement with a column a month never loses the line's name. */
export const PinnedFirstColumn: Story = {
  args: {
    bordered: true,
    pinFirstColumn: true,
    caption: 'Trail takings by month',
    captionHidden: true,
    columns: [
      { key: 'line', header: 'Line', rowHeader: true, width: '180px' },
      ...PINNED_MONTHS.map((month) => ({ key: month, header: month, align: 'end' as const, width: '140px' })),
    ],
    rows: ['Permits', 'Guided walks', 'Shop', 'Total'].map((line, at) => ({
      id: line,
      variant: line === 'Total' ? ('total' as const) : ('default' as const),
      cells: { line, ...Object.fromEntries(PINNED_MONTHS.map((month, index) => [month, at === 0 && index === 1 ? <a key={month} href="#feb">$360</a> : `$${(at + 1) * (index + 2) * 120}`])) },
    })),
  },
  decorators: [
    (Story) => (
      <div style={{ width: 480 }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const region = canvasElement.querySelector<HTMLElement>('.ds-table__wrapper')!;
    const [name, value] = [...canvasElement.querySelectorAll<HTMLElement>('tbody tr:first-child > *')];
    const at = name.getBoundingClientRect().left;
    const was = value.getBoundingClientRect().left;
    region.scrollLeft = 200;
    await waitFor(() => expect(region.hasAttribute('data-scroll-start')).toBe(true));
    await expect(Math.abs(name.getBoundingClientRect().left - at)).toBeLessThanOrEqual(1);
    await expect(value.getBoundingClientRect().left).toBeLessThan(was - 100);
    /* A link that went under the held column comes clear of it when it takes focus. */
    region.scrollLeft = 320;
    const link = canvasElement.querySelector<HTMLElement>('tbody a')!;
    link.focus();
    await waitFor(() => expect(link.getBoundingClientRect().left).toBeGreaterThanOrEqual(name.getBoundingClientRect().right));
    region.scrollLeft = 0;
  },
};

/** Ids, dates and amounts stay on one line with `noWrap`, while the words beside them wrap. */
export const NoWrap: Story = {
  args: {
    caption: 'Payouts',
    captionHidden: true,
    columns: [
      { key: 'date', header: 'Date', rowHeader: true, noWrap: true },
      { key: 'note', header: 'Note' },
      { key: 'amount', header: 'Amount', align: 'end', noWrap: true },
    ],
    rows: [
      { id: '1', cells: { date: 'Oct 30, 2026', note: 'Weekend permits and guided walks', amount: '$57,914.34' } },
      { id: '2', cells: { date: 'Oct 29, 2026', note: 'Shop sales, after returns', amount: '$2,985.03' } },
    ],
  },
  decorators: [
    (Story) => (
      <div style={{ width: 320 }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const lines = (text: string) => {
      const range = document.createRange();
      range.selectNodeContents([...canvasElement.querySelectorAll('.ds-table__cell-content')].find((cell) => cell.textContent === text)!);
      return new Set([...range.getClientRects()].map(({ top }) => Math.round(top))).size;
    };
    await expect(lines('Oct 30, 2026')).toBe(1);
    await expect(lines('$57,914.34')).toBe(1);
    await expect(lines('Weekend permits and guided walks')).toBeGreaterThan(1);
  },
};
