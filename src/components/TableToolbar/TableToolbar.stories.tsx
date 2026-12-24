import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fireEvent, userEvent, waitFor, within } from 'storybook/test';
import { TableToolbar } from './TableToolbar';
import { DataTable, reconcileDataTableView, type DataTableColumn, type DataTableRow } from '../DataTable/DataTable';
import { Button } from '../Button/Button';
import { SplitButton } from '../SplitButton/SplitButton';

const meta = {
  title: 'Components/TableToolbar',
  component: TableToolbar,
  tags: ['autodocs'],
} satisfies Meta<typeof TableToolbar>;

export default meta;
type Story = StoryObj<typeof meta>;

const options = (values: string[]) => values.map((value) => ({ value, label: value }));

const columns: DataTableColumn[] = [
  { key: 'title', header: 'Issue', rowHeader: true, sortable: true },
  { key: 'status', header: 'Status', sortable: true, options: options(['Open', 'Blocked', 'Done']) },
  { key: 'points', header: 'Points', sortable: true, align: 'end' },
  { key: 'due', header: 'Due' },
];

const rows: DataTableRow[] = [
  { id: 'i1', values: { title: 'Composer loses focus', status: 'Open', points: 3, due: '2026-11-04' } },
  { id: 'i2', values: { title: 'Chart palette drifts', status: 'Blocked', points: 5, due: '2026-11-12' } },
  { id: 'i3', values: { title: 'Badge miscounts drafts', status: 'Open', points: 1, due: '2026-11-02' } },
  { id: 'i4', values: { title: 'Toast stacks past inset', status: 'Done', points: 2, due: '2026-10-28' } },
];

/** On its own, over some other table: the columns it knows about, and its state as props. */
export const Default: Story = {
  args: {
    columns: [
      { key: 'title', label: 'Issue' },
      { key: 'status', label: 'Status', options: options(['Open', 'Blocked', 'Done']) },
    ],
    defaultFilters: [{ id: 'status-1', column: 'status', operator: 'isAnyOf', value: ['Open'] }],
    count: { shown: 2, total: 4 },
    actions: <Button variant="secondary" iconLeft="download" label="Export" />,
  },
};

const REPORT_BAR = function ReportBar() {
  const [dates, setDates] = useState('month');
  const [against, setAgainst] = useState('none');
  const [log, setLog] = useState('');
  const changed = dates !== 'month' || against !== 'none';
  return (
    <>
      <TableToolbar
        searchable={false}
        filterable={false}
        columnsPanel={false}
        densitySwitch={false}
        pickers={[
          { id: 'dates', label: 'Dates', options: [{ value: 'month', label: 'This month' }, { value: 'year', label: 'This year' }], value: dates, onValueChange: setDates, changed: dates !== 'month' },
          { id: 'against', label: 'Compare with', options: [{ value: 'none', label: 'No comparison' }, { value: 'before', label: 'The dates before' }], value: against, onValueChange: setAgainst, changed: against !== 'none' },
        ]}
        onPickersReset={
          changed
            ? () => {
                setDates('month');
                setAgainst('none');
              }
            : undefined
        }
        secondaryActions={[{ id: 'export', label: 'Export', icon: 'download', onSelect: () => setLog('Exported') }]}
        moreActions={[
          { id: 'rename', label: 'Rename', icon: 'edit', onSelect: () => setLog('Renamed') },
          { id: 'delete', label: 'Delete', icon: 'delete', destructive: true, onSelect: () => setLog('Deleted') },
        ]}
        labels={{ toolbar: 'Report controls' }}
      />
      <p role="status">{log}</p>
    </>
  );
};

/** Over a report: pickers that always hold a value, a reset once one is changed, and the rarer actions behind More. */
export const Pickers: Story = {
  render: () => <REPORT_BAR />,
  decorators: [(Story) => <div style={{ width: 760 }}><Story /></div>],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    await expect(canvas.queryByRole('button', { name: 'Reset' })).toBeNull();
    await userEvent.click(await canvas.findByRole('combobox', { name: 'Dates' }));
    await userEvent.click(await body.findByRole('option', { name: 'This year' }));
    await userEvent.click(await canvas.findByRole('button', { name: 'Reset' }));
    await waitFor(() => expect(canvas.queryByRole('button', { name: 'Reset' })).toBeNull());
    await userEvent.click(canvas.getByRole('button', { name: 'More' }));
    await userEvent.click(await body.findByRole('button', { name: /Delete/ }));
    await expect(canvas.getByRole('status')).toHaveTextContent('Deleted');
  },
};

const SEVERAL_BAR = () => {
  const [places, setPlaces] = useState(['all']);
  return (
    <TableToolbar
      searchable={false}
      filterable={false}
      columnsPanel={false}
      densitySwitch={false}
      pickers={[
        ...['Dates', 'Compare with', 'Region'].map((label) => ({ id: label, label, options: [{ value: 'any', label: 'Any' }], value: 'any', onValueChange: () => {} })),
        {
          id: 'places',
          label: 'Storefront',
          multiple: true,
          options: [{ value: 'all', label: 'Every storefront', exclusive: true }, { value: 'web', label: 'Website' }, { value: 'stall', label: 'Market stall' }],
          values: places,
          onValuesChange: setPlaces,
          changed: !places.includes('all'),
        },
      ]}
      onPickersReset={places.includes('all') ? undefined : () => setPlaces(['all'])}
      labels={{ toolbar: 'Report controls' }}
    />
  );
};

/** A picker that takes several, in a bar with just the room for its pickers: it stays put while its list is open, and the reset joins once it closes. */
export const PickersSeveral: Story = {
  render: () => <SEVERAL_BAR />,
  decorators: [(Story) => <div style={{ width: 612 }}><Story /></div>],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const picker = await canvas.findByRole('combobox', { name: 'Storefront' });
    await userEvent.click(picker);
    await userEvent.click(canvas.getByRole('option', { name: 'Market stall' }));
    await userEvent.click(canvas.getByRole('option', { name: 'Website' }));
    await expect(picker).toHaveTextContent('Website, Market stall');
    await expect(canvas.queryByRole('button', { name: 'Reset' })).toBeNull();
    await userEvent.keyboard('{Escape}');
    await userEvent.click(await canvas.findByRole('button', { name: 'Reset' }));
    await waitFor(() => expect(canvas.getByRole('combobox', { name: 'Storefront' })).toHaveTextContent('Every storefront'));
  },
};

/** The same bar with no room: every picker is behind the Filter icon and every action behind More. */
export const PickersFolded: Story = {
  render: () => <REPORT_BAR />,
  decorators: [(Story) => <div style={{ width: 300 }}><Story /></div>],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    await waitFor(() => expect(canvasElement.querySelector('.ds-table-toolbar--narrow')).not.toBeNull());
    await userEvent.click(canvas.getByRole('button', { name: /^Filter/ }));
    const picker = await body.findByRole('combobox', { name: 'Compare with' });
    await waitFor(() => expect(picker).toBeVisible());
    await userEvent.keyboard('{Escape}');
  },
};

/** A split button in the bar keeps its squared seam: the row's shared curve reaches only its two outer ends. */
export const SplitAction: Story = {
  render: () => (
    <DataTable
      columns={columns}
      rows={rows}
      caption="Issues"
      toolbar={<TableToolbar actions={<SplitButton label="New issue" iconLeft="add" menuLabel="More ways to add" items={[{ label: 'Import issues' }]} />} />}
    />
  ),
  play: async ({ canvasElement }) => {
    const main = getComputedStyle(canvasElement.querySelector('.ds-split-button__main')!);
    const trigger = getComputedStyle(canvasElement.querySelector('.ds-split-button__trigger')!);
    /* The meeting corners are the split button's own small radius, tighter than the outer ones. */
    await expect(parseFloat(main.borderStartEndRadius)).toBeLessThan(parseFloat(main.borderStartStartRadius));
    await expect(main.borderEndEndRadius).toBe(main.borderStartEndRadius);
    await expect(trigger.borderStartStartRadius).toBe(main.borderStartEndRadius);
    await expect(trigger.borderEndStartRadius).toBe(main.borderStartEndRadius);
    await expect(trigger.borderStartEndRadius).toBe(main.borderStartStartRadius);
  },
};

/** The page's actions at the bar's end: secondaries as icon buttons named by their labels, then the one labelled primary. */
export const Actions: Story = {
  render: () => (
    <DataTable
      columns={columns}
      rows={rows}
      selectable
      caption="Issues"
      toolbar={
        <TableToolbar
          secondaryActions={[
            { id: 'import', label: 'Import', icon: 'upload', onSelect: () => {} },
            { id: 'export', label: 'Export', icon: 'download', onSelect: () => {} },
          ]}
          primaryAction={{ id: 'new', label: 'New issue', icon: 'add', onSelect: () => {} }}
        />
      }
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('button', { name: 'Export' })).not.toHaveTextContent('Export');
    await expect(canvas.getByRole('button', { name: 'New issue' })).toHaveTextContent('New issue');
  },
};

/** Inside a DataTable it needs no props: search, chips, columns and density all drive the table. */
export const InDataTable: Story = {
  render: () => (
    <DataTable
      columns={columns}
      rows={rows}
      columnMenu
      pageSize={10}
      selectable
      caption="Issues"
      defaultFilters={[{ id: 'status-1', column: 'status', operator: 'isAnyOf', value: ['Open'] }]}
      toolbar={<TableToolbar />}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const names = () => canvas.getAllByRole('rowheader').map((cell) => cell.textContent);
    await expect(names()).toEqual(['Composer loses focus', 'Badge miscounts drafts']);
    // Inside a table the count is the footer's.
    await expect(canvasElement.querySelector('.ds-data-table__count')).toHaveTextContent('2 results');
    await expect(canvas.getByRole('button', { name: 'Status · Open' })).toBeInTheDocument();

    await userEvent.click(canvas.getByRole('button', { name: 'Remove filter Status · Open' }));
    await waitFor(() => expect(names()).toHaveLength(4));

    await userEvent.type(canvas.getByRole('textbox', { name: 'Search' }), 'chart');
    await waitFor(() => expect(names()).toEqual(['Chart palette drifts']));
    await userEvent.clear(canvas.getByRole('textbox', { name: 'Search' }));

    await userEvent.click(canvas.getByRole('tab', { name: 'Compact' }));
    await waitFor(() => expect(canvasElement.querySelector('table')).toHaveClass('ds-table--compact'));
  },
};

/** The AI command: a sentence in the row's composer becomes a whole setup, with the result in a toast and an Undo. The handler here is a stand-in for one that calls a model. */
export const AiCommand: Story = {
  render: () => (
    <DataTable
      columns={columns}
      rows={rows}
      pageSize={10}
      caption="Issues"
      toolbar={
        <TableToolbar
          command={{
            onSubmit: async ({ view }) => ({
              view: { ...view, filters: [{ id: 'status-1', column: 'status', operator: 'isAnyOf', value: ['Blocked'] }] },
              message: 'The table now shows the blocked issues.',
            }),
          }}
        />
      }
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Describe' }));
    await userEvent.type(await canvas.findByPlaceholderText('Tell the table what to show'), 'Only blocked issues{Enter}');
    await waitFor(() => expect(canvas.getAllByRole('rowheader').map((cell) => cell.textContent)).toEqual(['Chart palette drifts']));
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(await body.findByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(canvas.getAllByRole('rowheader')).toHaveLength(4));
  },
};

/** A failed command says so in an error toast, leaves the table alone and puts the text back in the composer. */
export const AiCommandError: Story = {
  render: () => (
    <DataTable
      columns={columns}
      rows={rows}
      pageSize={10}
      caption="Issues"
      toolbar={
        <TableToolbar
          command={{
            onSubmit: async () => {
              throw new Error('The model is busy. The table has not changed.');
            },
          }}
        />
      }
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Describe' }));
    await userEvent.type(await canvas.findByPlaceholderText('Tell the table what to show'), 'Only blocked issues{Enter}');
    const body = within(canvasElement.ownerDocument.body);
    await expect(await body.findByRole('alert')).toHaveTextContent('The model is busy');
    expect(body.queryByRole('button', { name: 'Undo' })).not.toBeInTheDocument();
    expect(canvas.getAllByRole('rowheader')).toHaveLength(4);
    await userEvent.click(body.getByRole('button', { name: 'Dismiss' }));
    await waitFor(() => expect(body.queryByRole('alert')).not.toBeInTheDocument());
  },
};

/** On a phone screen the command takes the row just the same. */
export const AiCommandPhone: Story = {
  globals: { viewport: { value: 'mobile1' } },
  render: AiCommand.render,
};

/** The Columns panel hides and shows columns; the row header stays. */
export const ColumnsPanel: Story = {
  render: () => <DataTable columns={columns} rows={rows} caption="Issues" toolbar={<TableToolbar />} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Columns' }));
    const body = within(document.body);
    await userEvent.click(await body.findByRole('switch', { name: 'Due' }));
    await waitFor(() => expect(canvas.queryByRole('columnheader', { name: 'Due' })).not.toBeInTheDocument());
    await userEvent.keyboard('{Escape}');
  },
};

/** A header's Filter… and the bar's chips are one list: a filter set from the header shows as a chip. */
export const HeaderFilters: Story = {
  render: () => (
    <DataTable
      columns={columns}
      rows={rows}
      columnMenu
      caption="Issues"
      defaultFilters={[{ id: 'points-1', column: 'points', operator: 'gt', value: 2 }]}
      toolbar={<TableToolbar />}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('button', { name: 'Points · > · 2' })).toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: 'Points is filtered' })).toBeInTheDocument();
    await expect(canvas.getAllByRole('rowheader').map((cell) => cell.textContent)).toEqual([
      'Composer loses focus',
      'Chart palette drifts',
    ]);
  },
};

/** The Columns panel's columns move: Alt+Down on a column's grip moves it one place, and the table follows. */
export const ReorderColumns: Story = {
  render: () => <DataTable columns={columns} rows={rows} caption="Issues" toolbar={<TableToolbar />} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const headers = () =>
      [...canvasElement.querySelectorAll<HTMLElement>('thead th[data-col]')].map((cell) => cell.dataset.col);
    await expect(headers().slice(0, 2)).toEqual(['title', 'status']);
    await userEvent.click(canvas.getByRole('button', { name: 'Columns' }));
    const grip = await within(document.body).findByRole('button', { name: 'Move Status' });
    grip.focus();
    await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');
    await waitFor(() => expect(headers().slice(0, 3)).toEqual(['title', 'points', 'status']));
    await userEvent.keyboard('{Escape}');
  },
};

/**
 * With row checkboxes, selecting a row turns the bar into the bulk bar at
 * the same height: Clear, the count, Select all N, then every action in
 * full while there is room, the destructive ones last, and a More menu for
 * what does not fit.
 */
export const BulkBar: Story = {
  render: () => {
    const Demo = () => {
      const [ran, setRan] = useState('');
      return (
        <>
          <DataTable
            columns={columns}
            rows={rows}
            selectable
            pageSize={2}
            caption="Issues"
            toolbar={
              <TableToolbar
                bulkActions={[
                  {
                    id: 'archive',
                    label: 'Archive',
                    icon: 'archive',
                    onSelect: (selection) =>
                      setRan(`archive ${selection.ids.length}${selection.allMatching ? ' all' : ''}`),
                  },
                  { id: 'assign', label: 'Assign', icon: 'person_add', onSelect: () => setRan('assign') },
                  {
                    id: 'delete',
                    label: 'Delete',
                    icon: 'delete',
                    destructive: true,
                    onSelect: (selection) => setRan(`delete ${selection.ids.length}`),
                  },
                ]}
              />
            }
          />
          <output data-testid="ran">{ran}</output>
        </>
      );
    };
    return <Demo />;
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const bar = () => canvasElement.querySelector<HTMLElement>('.ds-table-toolbar')!;
    const height = bar().getBoundingClientRect().height;
    await userEvent.click(canvas.getByRole('checkbox', { name: 'Select Composer loses focus' }));
    const bulk = await canvas.findByRole('group', { name: '1 selected' });
    // The same height, so nothing below moves.
    await expect(bar().getBoundingClientRect().height).toBe(height);
    // The footer leaves the selection count to the bar.
    await expect(canvasElement.querySelector('.ds-data-table__count')).toHaveTextContent('4 results');
    const inBar = within(bulk);
    await expect(inBar.getByRole('button', { name: 'Archive' })).toBeInTheDocument();
    await expect(inBar.getByRole('button', { name: 'Delete' })).toBeInTheDocument();
    // With room for every action, nothing folds.
    await expect(inBar.getByRole('button', { name: 'Assign' })).toBeInTheDocument();
    await expect(inBar.queryByRole('button', { name: 'More actions' })).not.toBeInTheDocument();

    // Select all N reaches past the page.
    await userEvent.click(inBar.getByRole('button', { name: 'Select all 4' }));
    await expect(await inBar.findByText('All 4 selected')).toBeInTheDocument();
    await userEvent.click(inBar.getByRole('button', { name: 'Archive' }));
    await expect(canvas.getByTestId('ran')).toHaveTextContent('archive 4 all');

    await userEvent.click(inBar.getByRole('button', { name: 'Assign' }));
    await expect(canvas.getByTestId('ran')).toHaveTextContent('assign');

    // Clear returns the bar, and focus to its search.
    await userEvent.click(inBar.getByRole('button', { name: 'Clear selection' }));
    await waitFor(() => expect(canvas.queryByRole('group', { name: /selected/ })).not.toBeInTheDocument());
    await waitFor(() => expect(canvas.getByRole('textbox', { name: 'Search' })).toHaveFocus());
  },
};

/** Where the full buttons do not fit, every action stands as an icon button named by its tooltip, and only what still does not fit folds into More. The count and Select all N keep their width, so nothing draws under anything else. */
export const BulkBarNarrow: Story = {
  render: () => (
    <div style={{ inlineSize: 620 }}>
      <DataTable
        columns={columns}
        rows={rows}
        selectable
        caption="Issues"
        toolbar={
          <TableToolbar
            bulkActions={[
              { id: 'done', label: 'Mark done', icon: 'check_circle', onSelect: () => {} },
              { id: 'start', label: 'Start', icon: 'play_circle', onSelect: () => {} },
              { id: 'mine', label: 'Assign to me', icon: 'person', onSelect: () => {} },
              { id: 'cancel', label: 'Cancel', icon: 'cancel', destructive: true, onSelect: () => {} },
            ]}
          />
        }
      />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('checkbox', { name: 'Select Composer loses focus' }));
    const bulk = await canvas.findByRole('group', { name: '1 selected' });
    const inBar = within(bulk);
    const selectAll = inBar.getByRole('button', { name: 'Select all 4' });
    // Every action as an icon, nothing folded.
    const icons = await waitFor(() => {
      const found = ['Mark done', 'Start', 'Assign to me', 'Cancel'].map((name) => inBar.getByRole('button', { name }));
      for (const icon of found) expect(icon.className).toContain('ds-icon-button');
      return found;
    });
    await expect(inBar.queryByRole('button', { name: 'More actions' })).not.toBeInTheDocument();
    const end = selectAll.getBoundingClientRect().right;
    for (const icon of icons) await expect(icon.getBoundingClientRect().left).toBeGreaterThanOrEqual(end);
  },
};

/** The active view is the table's starting setup: the table opens on it, here a view that leaves out done issues with "is none of", and a view that sets no filters shows every row again. */
export const StartingView: Story = {
  render: () => (
    <DataTable
      columns={columns}
      rows={rows}
      caption="Issues"
      toolbar={
        <TableToolbar
          defaultViews={[
            {
              id: 'open',
              label: 'Not done',
              view: {
                version: 1,
                filters: [{ id: 'status-1', column: 'status', operator: 'isNoneOf', value: ['Done'] }],
              },
            },
            { id: 'all', label: 'All issues', view: { version: 1 } },
          ]}
        />
      }
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const names = () => canvas.getAllByRole('rowheader').map((cell) => cell.textContent);
    // Open on the first view, with no unsaved mark: the table matches it.
    await expect(names()).toHaveLength(3);
    await expect(names()).not.toContain('Toast stacks past inset');
    await expect(canvasElement.querySelector('.ds-table-toolbar__view-dot')).toBeNull();
    // The chip names the condition, since it is not the default one.
    await expect(canvas.getByRole('button', { name: 'Status · is none of · Done' })).toBeInTheDocument();
    // Its editor offers the list's conditions.
    await userEvent.click(canvas.getByRole('button', { name: 'Status · is none of · Done' }));
    await expect(await within(document.body).findByRole('combobox', { name: 'Condition' })).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    // A view with no filters falls back to the table's own: every row.
    await userEvent.click(canvas.getByRole('tab', { name: 'All issues' }));
    await waitFor(() => expect(names()).toHaveLength(4));
  },
};

/** A bar the table cannot see into, wrapped in a component of the host's, still opens the table on its active view, applied once it mounts. */
export const StartingViewWrapped: Story = {
  render: () => {
    const IssuesBar = () => (
      <TableToolbar
        defaultActiveView="open"
        defaultViews={[
          { id: 'all', label: 'All issues', view: { version: 1 } },
          {
            id: 'open',
            label: 'Open',
            view: { version: 1, filters: [{ id: 'status-1', column: 'status', operator: 'isAnyOf', value: ['Open'] }] },
          },
        ]}
      />
    );
    return <DataTable columns={columns} rows={rows} caption="Issues" toolbar={<IssuesBar />} />;
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const names = () => canvas.getAllByRole('rowheader').map((cell) => cell.textContent);
    await waitFor(() => expect(names()).toEqual(['Composer loses focus', 'Badge miscounts drafts']));
    await expect(canvas.getByRole('tab', { name: 'Open' })).toHaveAttribute('aria-selected', 'true');
    await expect(canvasElement.querySelector('.ds-table-toolbar__view-dot')).toBeNull();
  },
};

/** With `multiSort`, Shift-click adds a header to the sort, and the Sort panel orders, flips and removes the sorts. */
export const MultiSort: Story = {
  render: () => (
    <DataTable
      columns={columns}
      rows={rows}
      multiSort
      caption="Issues"
      defaultSorts={[{ key: 'status', direction: 'asc' }]}
      toolbar={<TableToolbar />}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const names = () => canvas.getAllByRole('rowheader').map((cell) => cell.textContent);
    // Status ascending, then the table's own order.
    await expect(names()).toEqual([
      'Chart palette drifts',
      'Toast stacks past inset',
      'Composer loses focus',
      'Badge miscounts drafts',
    ]);
    fireEvent.click(canvas.getByRole('button', { name: 'Points' }), { shiftKey: true });
    // The open issues now tie-break on points.
    await waitFor(() => expect(names().slice(2)).toEqual(['Badge miscounts drafts', 'Composer loses focus']));
    await expect(canvas.getByRole('button', { name: 'Points, sort 2, ascending' })).toBeInTheDocument();
    await expect(canvas.getByRole('columnheader', { name: /Status/ })).toHaveAttribute('aria-sort', 'ascending');

    await userEvent.click(canvas.getByRole('button', { name: 'Sort, 2 on' }));
    const body = within(document.body);
    const grip = await body.findByRole('button', { name: 'Move sort by Points' });
    grip.focus();
    await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}');
    // Points first: lowest points lead.
    await waitFor(() => expect(names()[0]).toBe('Badge miscounts drafts'));
    await userEvent.click(body.getByRole('button', { name: 'Clear sorts' }));
    await waitFor(() => expect(names()[0]).toBe('Composer loses focus'));
    await userEvent.keyboard('{Escape}');
  },
};

/** Saved views as tabs over the bar: picking one applies its setup, the active tab shows a dot once the table moves on, and its menu saves, saves as new, resets, renames and deletes. */
export const SavedViews: Story = {
  render: () => (
    <DataTable
      columns={columns}
      rows={rows}
      caption="Issues"
      toolbar={
        <TableToolbar
          defaultViews={[
            { id: 'all', label: 'All issues', view: { version: 1 } },
            {
              id: 'open',
              label: 'Open by points',
              view: {
                version: 1,
                filters: [{ id: 'status-1', column: 'status', operator: 'isAnyOf', value: ['Open'] }],
                sorts: [{ key: 'points', direction: 'desc' }],
              },
            },
          ]}
        />
      }
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const names = () => canvas.getAllByRole('rowheader').map((cell) => cell.textContent);
    await expect(names()).toHaveLength(4);
    await userEvent.click(canvas.getByRole('tab', { name: 'Open by points' }));
    await waitFor(() => expect(names()).toEqual(['Composer loses focus', 'Badge miscounts drafts']));
    await expect(canvas.getByRole('button', { name: 'Open by points options' })).toBeInTheDocument();
    // Moving on from the view marks it: a click takes the points sort off.
    await userEvent.click(canvas.getByRole('button', { name: 'Points' }));
    await expect(canvasElement.querySelector('.ds-table-toolbar__view-dot')).not.toBeNull();
    // Reset brings the saved setup back.
    await userEvent.click(await canvas.findByRole('button', { name: 'Open by points options, unsaved changes' }));
    await userEvent.click(await within(document.body).findByRole('menuitem', { name: 'Reset to saved' }));
    await waitFor(() => expect(canvasElement.querySelector('.ds-table-toolbar__view-dot')).toBeNull());
    // Save as new adds a tab and makes it active.
    await userEvent.click(canvas.getByRole('button', { name: 'New view' }));
    await expect(await canvas.findByRole('tab', { name: 'View 3' })).toHaveAttribute('aria-selected', 'true');
    // A stored view is repaired against the columns as they are now.
    const repaired = reconcileDataTableView(
      { version: 1, sorts: [{ key: 'gone', direction: 'asc' }], columnOrder: ['due', 'gone'] },
      columns,
    );
    await expect(repaired.sorts).toEqual([]);
    await expect(repaired.columnOrder).toEqual(['due', 'title', 'status', 'points']);
  },
};

/** Wider than a phone but too narrow for search at its floor, the Filter button and every end control on one line: the bar folds to icons rather than drawing its controls over each other. */
export const CrowdedFold: Story = {
  render: () => (
    <div style={{ inlineSize: 640 }}>
      <DataTable
        columns={columns}
        rows={rows}
        caption="Issues"
        toolbar={
          <TableToolbar
            showCount
            actions={
              <>
                <Button variant="secondary" iconLeft="download" label="Export" />
                <Button variant="primary" iconLeft="add" label="New issue" />
              </>
            }
          />
        }
      />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const bar = canvasElement.querySelector<HTMLElement>('.ds-table-toolbar')!;
    await waitFor(() => {
      const start = bar.querySelector<HTMLElement>('.ds-table-toolbar__start');
      const end = bar.querySelector<HTMLElement>('.ds-table-toolbar__end');
      if (!start || !end) throw new Error('toolbar clusters missing');
      const startRight = Math.max(...[...start.children].map((el) => el.getBoundingClientRect().right));
      expect(startRight).toBeLessThanOrEqual(end.getBoundingClientRect().left + 1);
    });
  },
};

/** On a small phone the folded bar's icons and the host's own controls do not fit one line: the end cluster stays inside the bar, and what does not fit takes a second line at its end. */
export const SmallPhoneEndFits: Story = {
  render: () => (
    <div style={{ inlineSize: 288 }}>
      <DataTable
        columns={columns}
        rows={rows}
        caption="Issues"
        toolbar={
          <TableToolbar
            command={{ onSubmit: async () => ({ message: 'Nothing to change.' }) }}
            primaryAction={{ id: 'new', label: 'New issue', icon: 'add', onSelect: () => {} }}
            actions={<Button variant="secondary" iconLeft="download" label="Export" />}
          />
        }
      />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const bar = canvasElement.querySelector<HTMLElement>('.ds-table-toolbar')!;
    await waitFor(() => expect(bar).toHaveClass('ds-table-toolbar--narrow'));
    const edge = bar.getBoundingClientRect().right;
    const end = bar.querySelector<HTMLElement>('.ds-table-toolbar__end')!;
    await waitFor(() => expect(end.getBoundingClientRect().right).toBeLessThanOrEqual(edge + 1));
    for (const control of end.querySelectorAll<HTMLElement>('button')) {
      await expect(control.getBoundingClientRect().right).toBeLessThanOrEqual(edge + 1);
      await expect(control.getBoundingClientRect().left).toBeGreaterThanOrEqual(bar.getBoundingClientRect().left - 1);
    }
  },
};
