import { Profiler, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { DataTable, periodColumns, totalOf, useDataTable, type DataTableColumn, type DataTableProps, type DataTableRow, type DataTableView } from './DataTable';
import { Button } from '../Button/Button';
import { Badge } from '../Badge/Badge';
import { TableToolbar } from '../TableToolbar/TableToolbar';
import { ToggleSwitch } from '../ToggleSwitch/ToggleSwitch';
import { Avatar } from '../Avatar/Avatar';
import { Icon } from '../Icon/Icon';

const statusVariant = {
  Shipped: 'positive',
  Waiting: 'warning',
  Failed: 'error',
} as const;

const columns: DataTableColumn[] = [
  { key: 'name', header: 'Customer', sortable: true },
  {
    key: 'status',
    header: 'Status',
    sortable: true,
    render: (row) => (
      <Badge
        variant={statusVariant[row.values.status as keyof typeof statusVariant] ?? 'neutral'}
        label={String(row.values.status)}
      />
    ),
  },
  { key: 'updated', header: 'Last updated', sortable: true },
  { key: 'price', header: 'Price', sortable: true, align: 'end' },
];

const rows: DataTableRow[] = [
  { id: 'r1', values: { name: 'John Clarkson', status: 'Waiting', updated: '2026-09-05', price: 3412 } },
  { id: 'r2', values: { name: 'Aspen Lubin', status: 'Failed', updated: '2026-03-25', price: 1899 } },
  { id: 'r3', values: { name: 'Michael Ekstrom', status: 'Shipped', updated: '2026-08-01', price: 2752 } },
  { id: 'r4', values: { name: 'Kianna Vaccaro', status: 'Shipped', updated: '2026-04-02', price: 145 } },
  { id: 'r5', values: { name: 'Livia Saris', status: 'Failed', updated: '2026-11-14', price: 708 } },
  { id: 'r6', values: { name: 'Jaydon Aminoff', status: 'Waiting', updated: '2026-07-17', price: 224 } },
  { id: 'r7', values: { name: 'Maria Lubin', status: 'Shipped', updated: '2026-11-15', price: 2959 } },
  { id: 'r8', values: { name: 'Ann Press', status: 'Waiting', updated: '2026-09-20', price: 2646 } },
  { id: 'r9', values: { name: 'Zaire Torff', status: 'Shipped', updated: '2026-02-04', price: 3770 } },
  { id: 'r10', values: { name: 'Omar Vetrovs', status: 'Failed', updated: '2026-07-10', price: 1747 } },
];

const meta = {
  title: 'Components/DataTable',
  component: DataTable,
  parameters: {
    layout: 'padded',
  },
  tags: ['autodocs'],
  argTypes: {
    size: {
      control: 'select',
      options: ['default', 'compact'],
    },
    striped: { control: 'boolean' },
    roundMarks: { control: 'boolean' },
    selectable: { control: 'boolean' },
    searchable: { control: 'boolean' },
  },
  args: {
    columns,
    rows,
    caption: 'Customers',
  },
} satisfies Meta<typeof DataTable>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {},
};

/** `roundMarks` draws every mark in the table as a true circle whatever the theme's radius, as Table's does. */
/** A column's `help` puts an info button beside its header; its tooltip carries the sentence and wraps. */
export const ColumnHelp: Story = {
  args: {
    columns: columns.map((column, index) => (index === 1 ? { ...column, help: 'What the column means, in one short sentence that is long enough to wrap.' } : column)),
  },
  play: async ({ canvas, userEvent }) => {
    const button = canvas.getByRole('button', { name: /^About / });
    await userEvent.hover(button);
    const tip = await canvas.findByRole('tooltip');
    await waitFor(() => expect(tip).toBeVisible());
    /* The header never wraps; the tooltip inside it does. */
    await expect(tip.getBoundingClientRect().width).toBeLessThanOrEqual(240);
    await expect(tip.getBoundingClientRect().height).toBeGreaterThan(40);
  },
};

export const RoundMarks: Story = {
  args: {
    roundMarks: true,
    columns: [
      {
        key: 'name',
        header: 'Customer',
        sortable: true,
        render: (row) => (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <Avatar size="sm" name={String(row.values.name)} alt="" aria-hidden />
            {String(row.values.name)}
          </span>
        ),
      },
      ...columns.slice(1),
    ],
  },
  play: async ({ canvasElement }) => {
    const marks = canvasElement.querySelectorAll('.ds-avatar');
    await expect(marks.length).toBeGreaterThan(0);
    for (const mark of marks) {
      await expect(getComputedStyle(mark).borderTopLeftRadius).toBe('50%');
    }
  },
};

export const FullyWired: Story = {
  args: {
    searchable: true,
    selectable: true,
    pageSize: 5,
    defaultSort: { key: 'name', direction: 'asc' },
  },
};

export const Paginated: Story = {
  args: {
    pageSize: 4,
  },
};

export const Selectable: Story = {
  args: {
    selectable: true,
    defaultSelectedIds: ['r1', 'r3'],
  },
};

export const Searchable: Story = {
  args: {
    searchable: true,
  },
};

export const EmptyResult: Story = {
  args: {
    rows: [],
    searchable: true,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('No matching rows')).toBeInTheDocument();
    await expect(canvas.getByText('Adjust the search or filters and try again.')).toBeInTheDocument();
  },
};

export const Compact: Story = {
  args: {
    size: 'compact',
    striped: true,
    pageSize: 5,
  },
};

/** The built-in pager at its English defaults: numbered pages at the default size. */
export const DefaultCopy: Story = {
  args: {
    pageSize: 4,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const pager = canvas.getByRole('navigation', { name: 'Pagination' });
    await expect(within(pager).getByRole('button', { name: 'Previous page' })).toBeDisabled();
    await expect(within(pager).getByRole('button', { name: 'Next page' })).toBeEnabled();
    await expect(within(pager).getByRole('button', { name: 'Page 1' })).toHaveAttribute('aria-current', 'page');
  },
};

/** A compact table takes the compact pager, whose readout replaces the numbers. */
export const CompactCopy: Story = {
  args: {
    pageSize: 4,
    size: 'compact',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const pager = canvas.getByRole('navigation', { name: 'Pagination' });
    await expect(within(pager).getByText('Page 1 of 3')).toBeInTheDocument();
  },
};

/** The pager localised through `paginationLabels`: here in Spanish. */
export const LocalisedCopy: Story = {
  args: {
    pageSize: 4,
    paginationLabels: {
      'aria-label': 'Paginación',
      previousLabel: 'Página anterior',
      nextLabel: 'Página siguiente',
      pageLabel: (page: number) => `Página ${page}`,
      readoutLabel: (page: number, pageCount: number) => `Página ${page} de ${pageCount}`,
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const pager = canvas.getByRole('navigation', { name: 'Paginación' });
    await expect(within(pager).getByRole('button', { name: 'Página anterior' })).toBeDisabled();
    await expect(within(pager).getByRole('button', { name: 'Página siguiente' })).toBeEnabled();
    await expect(within(pager).getByRole('button', { name: 'Página 1' })).toHaveAttribute('aria-current', 'page');
  },
};

/** The empty state's words localised through `emptyStateLabels`; EmptyResult checks the English defaults. */
export const LocalisedEmptyResult: Story = {
  args: {
    rows: [],
    searchable: true,
    emptyStateLabels: {
      title: 'Ninguna fila coincide',
      description: 'Ajusta la búsqueda o los filtros y vuelve a intentarlo.',
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('Ninguna fila coincide')).toBeInTheDocument();
    await expect(canvas.getByText('Ajusta la búsqueda o los filtros y vuelve a intentarlo.')).toBeInTheDocument();
  },
};

/**
 * What a screen reader hears: the sorted header carries `aria-sort` and its
 * button is named by the header alone, the row header names each row and
 * its checkbox, and a sort, a page change and select-all are announced
 * through one polite region.
 */
export const Announcements: Story = {
  args: {
    columns: columns.map((col) => (col.key === 'name' ? { ...col, rowHeader: true } : col)),
    pageSize: 4,
    selectable: true,
    caption: 'Orders',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const live = canvasElement.querySelector('[aria-live="polite"]') as HTMLElement;
    await expect(live).toBeEmptyDOMElement();

    const sortButton = canvas.getByRole('button', { name: 'Customer' });
    await userEvent.click(sortButton);
    await expect(sortButton.closest('th')).toHaveAttribute('aria-sort', 'ascending');
    await waitFor(() => expect(live).toHaveTextContent('Sorted by Customer, ascending'));
    await expect(sortButton).toHaveFocus();
    await userEvent.click(sortButton);
    await userEvent.click(sortButton);
    await expect(sortButton.closest('th')).not.toHaveAttribute('aria-sort');
    await waitFor(() => expect(live).toHaveTextContent('Sort cleared'));

    // Each row is named by its row header, and so is its checkbox.
    await expect(canvas.getByRole('rowheader', { name: 'John Clarkson' })).toBeInTheDocument();
    await expect(canvas.getByRole('checkbox', { name: 'Select John Clarkson' })).toBeInTheDocument();

    await userEvent.click(canvas.getByRole('checkbox', { name: 'Select all rows on this page' }));
    await waitFor(() => expect(live).toHaveTextContent('4 selected'));

    await userEvent.click(canvas.getByRole('button', { name: 'Next page' }));
    await waitFor(() => expect(live).toHaveTextContent('Page 2 of 3, rows 5 to 8 of 10'));
  },
};

/**
 * The order and the matches the table has always produced, pinned so the
 * engine underneath can change without them moving: numbers sort
 * numerically, empty values sort first ascending and last descending, text
 * sorts naturally, and search reads every raw value on a row, displayed or
 * not.
 */
export const SortAndSearchParity: Story = {
  args: {
    columns: [
      { key: 'name', header: 'Customer', sortable: true, rowHeader: true },
      { key: 'price', header: 'Price', sortable: true, align: 'end' },
    ],
    rows: [
      { id: 'p1', values: { name: 'Item 10', price: 30, region: 'North' } },
      { id: 'p2', values: { name: 'Item 2', price: null, region: 'South' } },
      { id: 'p3', values: { name: 'Item 1', price: 4, region: 'North' } },
      { id: 'p4', values: { name: 'item 3', price: 200, region: 'East' } },
    ],
    searchable: true,
    caption: 'Parity',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const names = () => canvas.getAllByRole('rowheader').map((cell) => cell.textContent);
    await expect(names()).toEqual(['Item 10', 'Item 2', 'Item 1', 'item 3']);

    const price = canvas.getByRole('button', { name: 'Price' });
    await userEvent.click(price);
    await expect(names()).toEqual(['Item 2', 'Item 1', 'Item 10', 'item 3']);
    await userEvent.click(price);
    await expect(names()).toEqual(['item 3', 'Item 10', 'Item 1', 'Item 2']);
    await userEvent.click(price);
    await expect(names()).toEqual(['Item 10', 'Item 2', 'Item 1', 'item 3']);

    await userEvent.click(canvas.getByRole('button', { name: 'Customer' }));
    await expect(names()).toEqual(['Item 1', 'Item 2', 'item 3', 'Item 10']);

    // "north" matches the region, which no column shows.
    await userEvent.type(canvas.getByRole('textbox', { name: 'Search' }), 'north');
    await expect(names()).toEqual(['Item 1', 'Item 10']);
  },
};

const wideColumns: DataTableColumn[] = [
  { key: 'name', header: 'Customer', sortable: true, rowHeader: true, locked: true, pin: 'start', width: '180px' },
  { key: 'status', header: 'Status', sortable: true, width: '140px' },
  { key: 'updated', header: 'Last updated', sortable: true, width: '160px' },
  { key: 'price', header: 'Price', sortable: true, align: 'end', width: '120px' },
];

/**
 * Every column control on: drag a header's edge to resize (double-click to
 * fit), drag a header to move it, and open a header's menu to sort, pin,
 * move, fit, reset or hide. The Customer column is locked and pinned.
 * In grid mode the table is one Tab stop, with arrow keys between cells.
 */
export const ColumnControls: Story = {
  args: {
    columns: wideColumns,
    resizableColumns: true,
    reorderableColumns: true,
    columnMenu: true,
    caption: 'Orders',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('grid', { name: 'Orders' })).toBeInTheDocument();
    const headerOrder = () => canvas.getAllByRole('columnheader').map((th) => th.dataset.col);
    await expect(headerOrder()).toEqual(['name', 'status', 'updated', 'price']);

    // One Tab stop: the first body cell, then arrows move between cells.
    const cells = () => canvasElement.querySelectorAll<HTMLElement>('[data-col][tabindex="0"]');
    await expect(cells()).toHaveLength(1);
    cells()[0].focus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(document.activeElement).toHaveAttribute('data-col', 'status');
    await userEvent.keyboard('{ArrowUp}');
    await expect(document.activeElement?.tagName).toBe('TH');

    // Alt+Down opens the header menu; Move right moves the column and keeps focus on it.
    await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');
    await userEvent.click(await within(document.body).findByRole('menuitem', { name: 'Move right' }));
    await waitFor(() => expect(headerOrder()).toEqual(['name', 'updated', 'status', 'price']));
    await waitFor(() => expect(document.activeElement).toHaveAttribute('data-col', 'status'));

    // Ctrl+Shift+Left moves it back from the keyboard.
    await userEvent.keyboard('{Control>}{Shift>}{ArrowLeft}{/Shift}{/Control}');
    await waitFor(() => expect(headerOrder()).toEqual(['name', 'status', 'updated', 'price']));

    // Hide from the menu, and the locked column offers neither hide nor move.
    await userEvent.click(canvas.getByRole('button', { name: 'Price column options' }));
    await userEvent.click(await within(document.body).findByRole('menuitem', { name: 'Hide column' }));
    await waitFor(() => expect(headerOrder()).toEqual(['name', 'status', 'updated']));
    await userEvent.click(canvas.getByRole('button', { name: 'Customer column options' }));
    await expect(within(document.body).queryByRole('menuitem', { name: 'Hide column' })).toBeNull();
    await expect(within(document.body).queryByRole('menuitem', { name: 'Move right' })).toBeNull();
    await userEvent.keyboard('{Escape}');

    // The pinned column sticks, with its edge marked.
    const pinned = canvasElement.querySelector('thead [data-col="name"]');
    await expect(pinned).toHaveClass('ds-data-table__cell--pinned-start');
    await expect(pinned).toHaveClass('ds-data-table__cell--pinned-edge');
  },
};

/** Drag a row's grip up or down, or press Alt+Up and Alt+Down on it. While a sort is active the grip is off, since the sort owns the order. */
export const RowReorder: Story = {
  args: {
    columns: columns.map((col) => (col.key === 'name' ? { ...col, rowHeader: true } : col)),
    rows: rows.slice(0, 5),
    reorderableRows: true,
    caption: 'Queue',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const names = () => canvas.getAllByRole('rowheader').map((cell) => cell.textContent);
    await expect(names()).toEqual(['John Clarkson', 'Aspen Lubin', 'Michael Ekstrom', 'Kianna Vaccaro', 'Livia Saris']);
    const gripCell = canvasElement.querySelector<HTMLElement>(
      'tbody tr[data-row="r1"] [data-col="ds-data-table-grip"]',
    )!;
    gripCell.focus();
    await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');
    await waitFor(() =>
      expect(names()).toEqual(['Aspen Lubin', 'John Clarkson', 'Michael Ekstrom', 'Kianna Vaccaro', 'Livia Saris']),
    );
    const live = canvasElement.querySelector('[aria-live="polite"]') as HTMLElement;
    await waitFor(() => expect(live).toHaveTextContent('John Clarkson moved to row 2 of 5'));
    await expect(canvas.getByRole('button', { name: 'Move John Clarkson' })).toBeInTheDocument();
  },
};

/** Row actions: edit inline, the rest in a More menu, in a column that sticks to the end edge. */
export const RowActions: Story = {
  args: {
    columns: columns.map((col) => (col.key === 'name' ? { ...col, rowHeader: true } : col)),
    rows: rows.slice(0, 4),
    rowActions: () => [
      { id: 'edit', label: 'Edit', icon: 'edit', inline: true, onSelect: () => {} },
      { id: 'duplicate', label: 'Duplicate', icon: 'content_copy', onSelect: () => {} },
      { id: 'delete', label: 'Delete', icon: 'delete', destructive: true, onSelect: () => {} },
    ],
    rowActionsVisibility: 'always',
    caption: 'Orders',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // Each row's Edit is named with its row, so the four read apart.
    await expect(canvas.getAllByRole('button', { name: /^Edit, / })).toHaveLength(4);
    await expect(canvas.getByRole('button', { name: 'Edit, John Clarkson' })).toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: 'More actions for John Clarkson' }));
    await expect(await within(document.body).findByRole('menuitem', { name: 'Delete' })).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
  },
};

/** Each row links to its record: the customer's name is the link, and a click anywhere else on the row follows it, except on the row's own controls. */
export const RowLinks: Story = {
  args: {
    columns: columns.map((col) => (col.key === 'name' ? { ...col, rowHeader: true } : col)),
    rows: rows.slice(0, 4),
    rowHref: (row) => `#customer-${row.id}`,
    selectable: true,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const link = canvas.getByRole('link', { name: 'John Clarkson' });
    await expect(link).toHaveAttribute('href', '#customer-r1');
    const followed = fn((event: Event) => event.preventDefault());
    link.addEventListener('click', followed);
    // A click on the row's plain text follows the link.
    await userEvent.click(canvas.getByText('2026-09-05'));
    await expect(followed).toHaveBeenCalledTimes(1);
    // The row's own checkbox keeps its click.
    await userEvent.click(canvas.getByRole('checkbox', { name: 'Select John Clarkson' }));
    await expect(followed).toHaveBeenCalledTimes(1);
    link.removeEventListener('click', followed);
  },
};

/** Each row opens something in place: the name is a button calling `onRowClick`, and a click on the rest of the row presses it. */
export const RowClick: Story = {
  args: {
    columns: columns.map((col) => (col.key === 'name' ? { ...col, rowHeader: true } : col)),
    rows: rows.slice(0, 4),
    onRowClick: fn(),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByText('2026-03-25'));
    await expect(args.onRowClick).toHaveBeenCalledWith(expect.objectContaining({ id: 'r2' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Kianna Vaccaro' }));
    await expect(args.onRowClick).toHaveBeenCalledWith(expect.objectContaining({ id: 'r4' }));
  },
};

/** The header holds while the body scrolls inside the table's own frame. */
export const StickyHeader: Story = {
  args: {
    maxHeight: 220,
    caption: 'Orders',
  },
};

/** Every way cell text can fit: wrap (the table's default), one line, truncated with the full text on hover, and two lines. */
export const CellText: Story = {
  args: {
    columns: [
      { key: 'note', header: 'Wrap', width: '200px' },
      { key: 'one', header: 'One line', width: '160px', cellText: 'nowrap' },
      { key: 'trunc', header: 'Truncate', width: '160px', cellText: 'truncate' },
      { key: 'two', header: 'Two lines', width: '200px', cellText: 'lines-2' },
    ],
    rows: [1, 2, 3].map((n) => {
      const text = `Delivery window moved twice after the carrier changed the route ${n}`;
      return { id: `t${n}`, values: { note: text, one: text, trunc: text, two: text } };
    }),
    resizableColumns: true,
    caption: 'Cell text',
  },
  play: async ({ canvasElement }) => {
    const truncated = canvasElement.querySelector('.ds-data-table__text--truncate');
    await expect(truncated).toHaveAttribute('title', expect.stringContaining('Delivery window'));
  },
};

/* ---- Editing ---------------------------------------------------------- */

const editColumns: DataTableColumn[] = [
  {
    key: 'name',
    header: 'Customer',
    rowHeader: true,
    editor: 'text',
    validate: (value) => (String(value ?? '').trim() ? undefined : 'A customer needs a name'),
  },
  {
    key: 'status',
    header: 'Status',
    editor: 'select',
    options: [
      { value: 'Shipped', label: 'Shipped' },
      { value: 'Waiting', label: 'Waiting' },
      { value: 'Failed', label: 'Failed' },
    ],
  },
  { key: 'price', header: 'Price', align: 'end', editor: 'number' },
  { key: 'gift', header: 'Gift', align: 'center', editor: 'checkbox' },
];

/** The rows live in the host's state, as an app's would: the table only reports edits. */
function EditableTable(props: Partial<DataTableProps> & { failSaves?: boolean }) {
  const { failSaves, ...rest } = props;
  const [data, setData] = useState<DataTableRow[]>(
    rows.slice(0, 4).map((row) => ({ ...row, values: { ...row.values, gift: row.id === 'r2' } })),
  );
  const apply = (id: string, values: DataTableRow['values']) =>
    setData((current) =>
      current.map((row) => (row.id === id ? { ...row, values: { ...row.values, ...values } } : row)),
    );
  return (
    <DataTable
      columns={editColumns}
      rows={data}
      caption="Orders"
      onCellEdit={({ row, key, value }) =>
        failSaves ? Promise.reject(new Error('offline')) : apply(row.id, { [key]: value })
      }
      onRowEdit={({ row, values }) => apply(row.id, values)}
      {...rest}
    />
  );
}

const WEEK = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;
const weekColumns: DataTableColumn[] = [
  { key: 'name', header: 'Room', rowHeader: true, width: '160px' },
  ...WEEK.map((day) => ({
    key: day,
    header: day.charAt(0).toUpperCase() + day.slice(1),
    type: 'number' as const,
    editable: true,
    width: '72px',
    aggregate: 'sum' as const,
  })),
  {
    key: 'total',
    header: 'Total',
    type: 'number' as const,
    width: '88px',
    aggregate: 'sum' as const,
    compute: (values) => WEEK.reduce((sum, day) => sum + Number(values[day] ?? 0), 0),
  },
];

/** A week grid: days across, a room per row, each day's bookings editable, and a computed total per row and per day. */
function WeekGridTable() {
  const [data, setData] = useState<DataTableRow[]>([
    { id: 'w1', values: { name: 'Studio A', mon: 8, tue: 8, wed: 7, thu: 8, fri: 6, sat: 0, sun: 0 } },
    { id: 'w2', values: { name: 'Studio B', mon: 6, tue: 8, wed: 8, thu: 8, fri: 8, sat: 4, sun: 0 } },
    { id: 'w3', values: { name: 'Studio C', mon: 0, tue: 7, wed: 7, thu: 7, fri: 7, sat: 0, sun: 0 } },
  ]);
  return (
    <DataTable
      columns={weekColumns}
      rows={data}
      caption="Bookings this week"
      totalsRow
      defaultTotals={Object.fromEntries([...WEEK, 'total'].map((day) => [day, 'sum']))}
      onCellEdit={({ row, key, value }) =>
        setData((current) =>
          current.map((r) => (r.id === row.id ? { ...r, values: { ...r.values, [key]: value } } : r)),
        )
      }
    />
  );
}

export const WeekGrid: Story = {
  render: () => <WeekGridTable />,
  play: async ({ canvasElement }) => {
    await expect(cell(canvasElement, 'w3', 'total')).toHaveTextContent('28');
    cell(canvasElement, 'w3', 'mon').focus();
    await userEvent.keyboard('{Enter}');
    const field = await within(canvasElement).findByRole('spinbutton', { name: /Mon, Studio C/ });
    await userEvent.clear(field);
    await userEvent.type(field, '8{Enter}');
    // The row's total follows the edit.
    await waitFor(() => expect(cell(canvasElement, 'w3', 'total')).toHaveTextContent('36'));
  },
};

const lineColumns: DataTableColumn[] = [
  {
    key: 'service',
    header: 'Service',
    rowHeader: true,
    editor: 'select',
    options: [
      { value: 'Design', label: 'Design' },
      { value: 'Development', label: 'Development' },
      { value: 'Workshop', label: 'Workshop' },
    ],
  },
  { key: 'quantity', header: 'Qty', type: 'number', editable: true, width: '96px' },
  { key: 'rate', header: 'Rate', type: 'currency', format: { currency: 'CAD', locale: 'en-CA' }, editable: true },
  {
    key: 'amount',
    header: 'Amount',
    type: 'currency',
    format: { currency: 'CAD', locale: 'en-CA' },
    compute: (values) => Number(values.quantity ?? 0) * Number(values.rate ?? 0),
  },
];

/** An invoice's line items: the rows live in the host, Add row appends one and focuses it, and Remove is a row action. */
function LineItemsTable() {
  const [data, setData] = useState<DataTableRow[]>([
    { id: 'l1', values: { service: 'Design', quantity: 12, rate: 120 } },
    { id: 'l2', values: { service: 'Development', quantity: 18.5, rate: 140 } },
  ]);
  const [next, setNext] = useState(3);
  return (
    <DataTable
      columns={lineColumns}
      rows={data}
      caption="Line items"
      onCellEdit={({ row, key, value }) =>
        setData((current) =>
          current.map((r) => (r.id === row.id ? { ...r, values: { ...r.values, [key]: value } } : r)),
        )
      }
      onRowAdd={() => {
        const id = `l${next}`;
        setNext(next + 1);
        setData((current) => [...current, { id, values: { service: 'Workshop', quantity: 1, rate: 0 } }]);
        return id;
      }}
      rowActions={(row) => [
        {
          id: 'remove',
          label: 'Remove',
          icon: 'delete',
          inline: true,
          destructive: true,
          onSelect: () => setData((current) => current.filter((r) => r.id !== row.id)),
        },
      ]}
    />
  );
}

/** Line items: a currency editor for the rate, Add row to append a line (focus moves to its first editable cell), and Remove as a row action. */
export const LineItems: Story = {
  render: () => <LineItemsTable />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Add row' }));
    // Focus moves to the new line's first editable cell.
    await waitFor(() => expect(cell(canvasElement, 'l3', 'service')).toHaveFocus());
    cell(canvasElement, 'l3', 'rate').focus();
    await userEvent.keyboard('{Enter}');
    const rate = await canvas.findByRole('textbox', { name: /Rate, / });
    await userEvent.clear(rate);
    await userEvent.type(rate, '850{Enter}');
    await waitFor(() => expect(cell(canvasElement, 'l3', 'amount')).toHaveTextContent('$850.00'));
    await userEvent.click(within(canvasElement.querySelector('tbody tr[data-row="l1"]')!).getByRole('button', { name: /Remove/ }));
    await waitFor(() => expect(canvasElement.querySelector('tbody tr[data-row="l1"]')).toBeNull());
  },
};

const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri'] as const;
const timeColumns: DataTableColumn[] = [
  { key: 'project', header: 'Project', rowHeader: true, width: '180px' },
  ...DAYS.map((day) => ({
    key: day,
    header: day.charAt(0).toUpperCase() + day.slice(1),
    type: 'duration' as const,
    editable: true,
    width: '96px',
    aggregate: 'sum' as const,
  })),
  {
    key: 'total',
    header: 'Total',
    type: 'duration' as const,
    width: '96px',
    aggregate: 'sum' as const,
    compute: (values) => DAYS.reduce((sum, day) => sum + Number(values[day] ?? 0), 0),
  },
];

/** A week of time: each cell whole minutes, typed as 1:30, 1.5, 1.5h or 90m and written back as 1:30. */
function TimesheetTable() {
  const [data, setData] = useState<DataTableRow[]>([
    { id: 't1', values: { project: 'Atlas site', mon: 240, tue: 180, wed: 0, thu: 300, fri: 120 } },
    { id: 't2', values: { project: 'Brand refresh', mon: 120, tue: 210, wed: 360, thu: 0, fri: 90 } },
  ]);
  return (
    <DataTable
      columns={timeColumns}
      rows={data}
      caption="Time this week"
      totalsRow
      defaultTotals={Object.fromEntries([...DAYS, 'total'].map((day) => [day, 'sum']))}
      onCellEdit={({ row, key, value }) =>
        setData((current) =>
          current.map((r) => (r.id === row.id ? { ...r, values: { ...r.values, [key]: value } } : r)),
        )
      }
    />
  );
}

/** Durations: a typed duration in any common form saves as minutes; one that is not a duration keeps the editor open with the message read out. */
export const Timesheet: Story = {
  render: () => <TimesheetTable />,
  play: async ({ canvasElement }) => {
    await expect(cell(canvasElement, 't1', 'total')).toHaveTextContent('14:00');
    cell(canvasElement, 't1', 'wed').focus();
    await userEvent.keyboard('{Enter}');
    const field = await within(canvasElement).findByRole('textbox', { name: /Wed, Atlas site/ });
    await userEvent.clear(field);
    await userEvent.type(field, 'soon{Enter}');
    await expect(await within(canvasElement).findByRole('alert')).toHaveTextContent('1:30');
    await userEvent.clear(field);
    await userEvent.type(field, '2.5h{Enter}');
    await waitFor(() => expect(cell(canvasElement, 't1', 'wed')).toHaveTextContent('2:30'));
    await expect(cell(canvasElement, 't1', 'total')).toHaveTextContent('16:30');
    // The totals row writes its sums as durations too.
    await expect(canvasElement.querySelector('tfoot')).toHaveTextContent('8:30');
  },
};

const cell = (root: HTMLElement, row: string, col: string) =>
  root.querySelector<HTMLElement>(`tbody tr[data-row="${row}"] [data-col="${col}"]`)!;

/** Cell editing: Enter or F2 opens a cell, Enter saves and moves down, Escape cancels, a typed character starts a new value, and a checkbox saves as it toggles. */
export const CellEditing: Story = {
  render: () => <EditableTable />,
  play: async ({ canvasElement }) => {
    cell(canvasElement, 'r1', 'name').focus();
    await userEvent.keyboard('{Enter}');
    const field = await within(canvasElement).findByRole('textbox', { name: 'Customer, John Clarkson' });
    await expect(field).toHaveFocus();
    await userEvent.clear(field);
    await userEvent.type(field, 'John Clark{Enter}');
    await waitFor(() => expect(cell(canvasElement, 'r1', 'name')).toHaveTextContent('John Clark'));
    await expect(cell(canvasElement, 'r2', 'name')).toHaveFocus();

    await userEvent.keyboard('Z');
    const typed = await within(canvasElement).findByRole('textbox', { name: 'Customer, Aspen Lubin' });
    await expect(typed).toHaveValue('Z');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(cell(canvasElement, 'r2', 'name')).toHaveTextContent('Aspen Lubin'));
    await expect(cell(canvasElement, 'r2', 'name')).toHaveFocus();

    // The pencil shows on hover, and on focus, which is how a touch screen reaches it.
    cell(canvasElement, 'r3', 'name').focus();
    await userEvent.click(
      within(cell(canvasElement, 'r3', 'name')).getByRole('button', { name: 'Edit Customer, Michael Ekstrom' }),
    );
    await expect(
      await within(canvasElement).findByRole('textbox', { name: 'Customer, Michael Ekstrom' }),
    ).toHaveFocus();
    await userEvent.keyboard('{Escape}');

    const gift = within(cell(canvasElement, 'r1', 'gift')).getByRole('checkbox', { name: 'Gift, John Clark' });
    await expect(gift).toHaveAttribute('tabindex', '-1');
    await userEvent.click(gift);
    await waitFor(() => expect(gift).toHaveAttribute('aria-checked', 'true'));
  },
};

/** A value that fails its check keeps the editor open, with the message read out. */
export const EditValidation: Story = {
  render: () => <EditableTable />,
  play: async ({ canvasElement }) => {
    cell(canvasElement, 'r1', 'name').focus();
    await userEvent.keyboard('{F2}');
    const field = await within(canvasElement).findByRole('textbox', { name: 'Customer, John Clarkson' });
    await userEvent.clear(field);
    await userEvent.keyboard('{Enter}');
    await expect(await within(canvasElement).findByRole('alert')).toHaveTextContent('A customer needs a name');
    await expect(field).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(cell(canvasElement, 'r1', 'name')).toHaveTextContent('John Clarkson'));
  },
};

/** A save that fails rolls the value back, marks the cell and is announced at once. */
export const FailedSave: Story = {
  render: () => <EditableTable failSaves />,
  play: async ({ canvasElement }) => {
    cell(canvasElement, 'r1', 'price').focus();
    await userEvent.keyboard('9');
    await userEvent.keyboard('{Enter}');
    const target = cell(canvasElement, 'r1', 'price');
    await waitFor(() => expect(target).toHaveClass('ds-data-table__cell--failed'));
    await expect(target).toHaveTextContent('3412');
    const alert = canvasElement.querySelector('[aria-live="assertive"]') as HTMLElement;
    await expect(alert).toHaveTextContent('Price for John Clarkson was not saved.');
  },
};

/** Row editing: Edit opens every editable cell of a row at once, with Save and Cancel. */
export const RowEditing: Story = {
  render: () => <EditableTable editMode="row" />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Edit Aspen Lubin' }));
    const field = await canvas.findByRole('textbox', { name: 'Customer, Aspen Lubin' });
    await expect(field).toHaveFocus();
    await expect(canvasElement.querySelectorAll('tr[data-row="r2"] .ds-data-table__editor')).toHaveLength(3);
    await userEvent.clear(field);
    await userEvent.type(field, 'Aspen Lu');
    await userEvent.click(canvas.getByRole('button', { name: 'Save Aspen Lubin' }));
    await waitFor(() => expect(cell(canvasElement, 'r2', 'name')).toHaveTextContent('Aspen Lu'));
    await expect(canvas.getByRole('button', { name: 'Edit Aspen Lu' })).toBeInTheDocument();
  },
};

const typedColumns: DataTableColumn[] = [
  { key: 'account', header: 'Account', type: 'text', rowHeader: true, sortable: true },
  {
    key: 'stage',
    header: 'Stage',
    type: 'status',
    sortable: true,
    options: [
      { value: 'lead', label: 'Lead', status: 'neutral' },
      { value: 'trial', label: 'Trial', status: 'info' },
      { value: 'won', label: 'Won', status: 'positive' },
    ],
  },
  { key: 'owner', header: 'Owner', type: 'person' },
  { key: 'value', header: 'Value', type: 'currency', sortable: true },
  { key: 'onboarded', header: 'Onboarded', type: 'progress' },
  { key: 'renews', header: 'Renews', type: 'date' },
  { key: 'tags', header: 'Tags', type: 'tags' },
  { key: 'billable', header: 'Billable', type: 'checkbox', sortable: true },
  { key: 'site', header: 'Site', type: 'link' },
];

const typedRows: DataTableRow[] = [
  {
    id: 't1',
    values: {
      account: 'Northwind',
      stage: 'won',
      owner: 'Priya Shah',
      value: 48000,
      onboarded: 80,
      renews: '2026-11-04',
      tags: ['enterprise', 'renewal', 'upsell'],
      billable: true,
      site: 'https://www.northwind.example/',
    },
  },
  {
    id: 't2',
    values: {
      account: 'Fabrikam',
      stage: 'lead',
      owner: 'Sam Rivera',
      value: 1200,
      onboarded: 0,
      renews: null,
      tags: [],
      billable: false,
      site: 'https://fabrikam.example',
    },
  },
  {
    id: 't3',
    values: {
      account: 'Contoso',
      stage: 'trial',
      owner: 'Jordan Lee',
      value: 9500,
      onboarded: 35,
      renews: '2027-02-01',
      tags: ['pilot'],
      billable: true,
      site: 'https://contoso.example/team',
    },
  },
];

/** A view can hold a list on a text column, which no menu offers: how a host shows these rows (ids a reader ticked or changed). Its chip opens to the values it holds, each one untickable. */
export const ListFilterOnTextColumn: Story = {
  args: {
    columns: typedColumns,
    rows: typedRows,
    caption: 'Accounts',
    defaultFilters: [{ id: 'account-1', column: 'account', operator: 'isAnyOf', value: ['Northwind', 'Contoso'] }],
    toolbar: <TableToolbar />,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const names = () => canvas.getAllByRole('rowheader').map((cell) => cell.textContent);
    await waitFor(() => expect(names().sort()).toEqual(['Contoso', 'Northwind']));
    await userEvent.click(canvasElement.querySelector('.ds-chip--clickable') as HTMLElement);
    const contoso = await within(document.body).findByRole('checkbox', { name: 'Contoso' });
    await expect(contoso).toBeChecked();
    await userEvent.click(contoso);
    await waitFor(() => expect(names()).toEqual(['Northwind']));
    // Let go, it stays in the list to be ticked again.
    await userEvent.click(within(document.body).getByRole('checkbox', { name: 'Contoso' }));
    await waitFor(() => expect(names().sort()).toEqual(['Contoso', 'Northwind']));
  },
};

/** Typed columns: each `type` draws, aligns and sorts its cells with no `render`, and an empty value draws nothing. */
export const ColumnTypes: Story = {
  args: { columns: typedColumns, rows: typedRows, caption: 'Accounts' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const names = () => canvas.getAllByRole('rowheader').map((cell) => cell.textContent);
    await expect(canvas.getByText('$48,000.00')).toBeInTheDocument();
    await expect(canvas.getByText('80%')).toBeInTheDocument();
    await expect(canvas.getByText('Nov 4, 2026')).toBeInTheDocument();
    await expect(canvas.getByRole('link', { name: 'northwind.example' })).toHaveAttribute(
      'href',
      'https://www.northwind.example/',
    );
    // Three tags fold to two and a count.
    await expect(canvas.getByText('+1')).toBeInTheDocument();
    // A status sorts in its options' order, not alphabetically.
    await userEvent.click(canvas.getByRole('button', { name: 'Stage' }));
    await waitFor(() => expect(names()).toEqual(['Fabrikam', 'Contoso', 'Northwind']));
    // A checkbox sorts the checked first.
    await userEvent.click(canvas.getByRole('button', { name: 'Billable' }));
    await waitFor(() => expect(names()[2]).toBe('Fabrikam'));
    // Figures sit at the end; the checkbox in the middle.
    const cell = (col: string) =>
      canvasElement.querySelector<HTMLElement>(`tbody [data-col="${col}"] .ds-table__cell-content`)!;
    await expect(cell('value').style.justifyContent).toBe('flex-end');
    await expect(cell('billable').style.justifyContent).toBe('center');
  },
};

/** The page and page size are a controlled or uncontrolled pair each; `pageSizeOptions` adds a Rows per page picker, and a new size starts over at page 1. */
export const PageSize: Story = {
  args: {
    columns: columns.map((col) => (col.key === 'name' ? { ...col, rowHeader: true } : col)),
    rows,
    defaultPageSize: 3,
    pageSizeOptions: [3, 5, 10],
    caption: 'Orders',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getAllByRole('rowheader')).toHaveLength(3);
    await userEvent.click(canvas.getByRole('button', { name: /page 2/i }));
    await waitFor(() => expect(canvas.getAllByRole('rowheader')[0]).toHaveTextContent('Kianna Vaccaro'));
    await userEvent.click(canvas.getByRole('combobox', { name: 'Rows per page' }));
    await userEvent.click(await within(document.body).findByRole('option', { name: '5' }));
    await waitFor(() => expect(canvas.getAllByRole('rowheader')).toHaveLength(5));
    // A new size starts over at the first page.
    await expect(canvas.getAllByRole('rowheader')[0]).toHaveTextContent('John Clarkson');
  },
};

/** Narrower than a phone, `phoneLayout="stack"` draws each row as a card: the row header as its title, every other column as a label and value. */
export const PhoneStack: Story = {
  args: {
    columns: columns.map((col) =>
      col.key === 'name'
        ? { ...col, rowHeader: true }
        : col.key === 'price'
          ? { ...col, header: 'Price including delivery and tax' }
          : col,
    ),
    rows: rows.slice(0, 3),
    phoneLayout: 'stack',
    selectable: true,
    rowActions: () => [{ id: 'duplicate', label: 'Duplicate', icon: 'content_copy', onSelect: () => {} }],
    rowActionsVisibility: 'always',
    caption: 'Orders',
  },
  // A phone viewport, so Table's phone-width rules apply as they do on a device.
  globals: { viewport: { value: 'mobile1', isRotated: false } },
  decorators: [
    (Story) => (
      <div style={{ width: 360 }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(canvasElement.querySelector('.ds-data-table__grid--stacked')).not.toBeNull());
    // Still a table to a screen reader, with its row headers.
    await expect(canvas.getByRole('table')).toBeInTheDocument();
    await expect(canvas.getAllByRole('rowheader')).toHaveLength(3);
    // Each value carries its column's label.
    const firstRow = canvasElement.querySelector('tbody tr')!;
    await expect(firstRow.querySelector('.ds-data-table__stack-label')).toHaveTextContent('Status');
    // The cards fit the frame: Table's phone rule, which holds a column
    // table at its max-content width, never stretches them sideways.
    const frame = canvasElement.querySelector<HTMLElement>('.ds-data-table__frame')!;
    // Measured once the icon font has loaded, so an icon is its glyph, not its name in text.
    await document.fonts.ready;
    await expect(frame.scrollWidth).toBeLessThanOrEqual(frame.clientWidth);
    // The actions close the title line at its end, above the label rows.
    const actions = firstRow.querySelector('.ds-data-table__actions')!.getBoundingClientRect();
    const title = firstRow.querySelector('[role="rowheader"]')!.getBoundingClientRect();
    const rowBox = firstRow.getBoundingClientRect();
    await expect(actions.left).toBeGreaterThan(title.left);
    await expect(rowBox.right - actions.right).toBeLessThan(rowBox.width / 4);
    await expect(actions.bottom).toBeLessThanOrEqual(firstRow.querySelector('.ds-data-table__stack-label')!.getBoundingClientRect().top);
    // A long header wraps in its quarter rather than losing its end.
    const longLabel = [...firstRow.querySelectorAll<HTMLElement>('.ds-data-table__stack-label')].find((el) =>
      el.textContent?.startsWith('Price including'),
    )!;
    await expect(longLabel.scrollWidth).toBeLessThanOrEqual(longLabel.clientWidth);
    await userEvent.click(canvas.getByRole('checkbox', { name: 'Select John Clarkson' }));
    await expect(firstRow).toHaveClass('ds-table__row--selected');
  },
};

/** Many rows on the page, no frame of their own: the header holds at the page's top as the rows scroll past (`stickyHeader`, on by default), and the totals at the screen's foot until the table's end comes up (`stickyFooter`). */
export const StickyHeaderAndFooter: Story = {
  args: {
    columns: columns.map((col) => (col.key === 'name' ? { ...col, rowHeader: true } : col.key === 'price' ? { ...col, type: 'currency' as const, aggregate: 'sum' as const } : col)),
    rows: Array.from({ length: 8 }, (_, round) => rows.map((row) => ({ ...row, id: `${row.id}-${round}` }))).flat(),
    totalsRow: true,
    stickyFooter: true,
    defaultPageSize: 100,
    caption: 'Orders',
  },
  play: async ({ canvasElement }) => {
    const table = canvasElement.querySelector('table')!;
    const near = (a: number, b: number) => Math.abs(a - b) <= 2;
    // At the top of the page the table runs past the screen: its totals sit at the screen's foot, over the rows.
    await waitFor(() => expect(table).toHaveAttribute('data-foot-stuck'));
    await waitFor(() => expect(near(table.tFoot!.getBoundingClientRect().bottom, window.innerHeight)).toBe(true));
    // Scrolled into the rows, the header holds at the top, over them.
    window.scrollTo(0, table.getBoundingClientRect().top + window.scrollY + 300);
    await waitFor(() => expect(table).toHaveAttribute('data-head-stuck'));
    await waitFor(() => expect(near(table.tHead!.getBoundingClientRect().top, 0)).toBe(true));
    // At the table's end the totals sit under the last row again.
    window.scrollTo(0, document.documentElement.scrollHeight);
    await waitFor(() => expect(table).not.toHaveAttribute('data-foot-stuck'));
    await waitFor(() => expect(near(table.tFoot!.getBoundingClientRect().bottom, table.getBoundingClientRect().bottom)).toBe(true));
    window.scrollTo(0, 0);
  },
};

/** A grouped table whose rows move: within a group a row takes a new place, and moved in among another group's rows the host changes its status, so it joins that group. Alt+Up and Alt+Down on a row's grip do the same as a drag. */
export const GroupedReorder: Story = {
  render: function GroupedReorderStory() {
    const [data, setData] = useState(rows);
    const [order, setOrder] = useState<string[]>([]);
    return (
      <DataTable
        columns={columns.map((col) => (col.key === 'name' ? { ...col, rowHeader: true } : col.key === 'status' ? { ...col, groupable: true } : col))}
        rows={data}
        caption="Orders"
        defaultGrouping={['status']}
        reorderableRows
        rowOrder={order}
        onRowOrderChange={setOrder}
        onRowGroupChange={({ rowId, group, order: next }) => {
          const status = data.find((row) => String(row.values.status) === group)?.values.status ?? group;
          setData((current) => current.map((row) => (row.id === rowId ? { ...row, values: { ...row.values, status } } : row)));
          setOrder(next);
        }}
      />
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    /* The first row of the second group, moved up one, lands in the first group. */
    const groupsOf = () => canvas.getAllByRole('button', { name: /rows?, expanded/ }).map((button) => button.getAttribute('aria-label'));
    const [first, second] = groupsOf();
    /* In a grid the grip's cell takes the keys, as every cell does. */
    const grips = [...canvasElement.querySelectorAll<HTMLElement>('tbody tr[data-row] [data-col="ds-data-table-grip"]')];
    const firstCount = Number(first!.match(/, (\d+) rows?/)![1]);
    grips[firstCount].focus();
    await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}');
    await waitFor(() => expect(groupsOf()[0]).toBe(first!.replace(`, ${firstCount} row`, `, ${firstCount + 1} row`)));
    await expect(groupsOf()[1]).not.toBe(second);
  },
};

/** Grouped by status: each group a body led by its group row (the value, the count, the column totals), folding on its chevron; `totalsRow` adds a footer whose cells each pick a calculation. */
export const Grouped: Story = {
  args: {
    columns: columns.map((col) =>
      col.key === 'name'
        ? { ...col, rowHeader: true }
        : col.key === 'status'
          ? { ...col, groupable: true }
          : col.key === 'price'
            ? { ...col, type: 'currency' as const, aggregate: 'sum' as const }
            : col,
    ),
    rows,
    selectable: true,
    columnMenu: true,
    totalsRow: true,
    defaultGrouping: ['status'],
    caption: 'Orders',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const toggles = () => canvas.getAllByRole('button', { name: /rows?, (expanded|collapsed)/ });
    // Three statuses, alphabetical: Failed, Shipped, Waiting.
    await expect(toggles().map((b) => b.getAttribute('aria-label'))).toEqual([
      'Failed, 3 rows, expanded',
      'Shipped, 4 rows, expanded',
      'Waiting, 3 rows, expanded',
    ]);
    // Each group sums its prices; the footer sums them all.
    await expect(canvas.getByText('$4,354.00')).toBeInTheDocument();
    // One calculation in the row, so its name is not repeated in the cell; the cell's name still says it.
    await expect(canvasElement.querySelector('tfoot')).toHaveTextContent('$20,262.00');
    await expect(canvasElement.querySelector('tfoot')).not.toHaveTextContent('Sum');
    await expect(canvas.getByRole('button', { name: /Sum \$20,262\.00/ })).toBeInTheDocument();
    // In grid mode the group rows and the footer sit outside the arrows' reach, so each control is its own Tab stop.
    await expect(canvas.getByRole('grid')).toBeInTheDocument();
    await expect(toggles()[0]).toHaveAttribute('tabindex', '0');
    await expect(canvas.getByRole('button', { name: 'Price, Sum $20,262.00' })).toHaveAttribute('tabindex', '0');
    // A chevron folds its group.
    await userEvent.click(toggles()[0]);
    // Seven of the ten rows remain (each group's own header cell reads as a row header too, so count the rows).
    await waitFor(() => expect(canvasElement.querySelectorAll('tbody tr[data-row]')).toHaveLength(7));
    await expect(toggles()[0]).toHaveAttribute('aria-expanded', 'false');
    // A group row's checkbox selects the group.
    await userEvent.click(canvas.getByRole('checkbox', { name: 'Select every row in Shipped' }));
    await expect(canvas.getByRole('checkbox', { name: 'Select Michael Ekstrom' })).toBeChecked();
  },
};

/** An option's `icon` stands beside its label wherever the table names it: the cell, its group's row, the filter's list and a select editor. */
export const OptionIcons: Story = {
  args: {
    columns: columns.map((col) =>
      col.key === 'status'
        ? {
            ...col,
            groupable: true,
            options: [
              { value: 'Shipped', label: 'Shipped', icon: <Icon name="local_shipping" tile inline accent="cobalt" size="500" /> },
              { value: 'Waiting', label: 'Waiting', icon: <Icon name="schedule" tile inline accent="cobalt" size="500" /> },
              { value: 'Failed', label: 'Failed', icon: <Icon name="error" tile inline accent="cobalt" size="500" /> },
            ],
          }
        : col,
    ),
    rows,
    defaultGrouping: ['status'],
    caption: 'Orders',
  },
  play: async ({ canvasElement }) => {
    const groups = [...canvasElement.querySelectorAll('.ds-data-table__group-value')];
    await expect(groups.length).toBe(3);
    for (const group of groups) await expect(group.querySelector('.ds-data-table__option-icon')).not.toBeNull();
  },
};

const longStatus = 'Waiting on the customer to confirm the delivery address';

/** Striped and grouped: a group row is a heading, so it is left out of the stripe and the records under it alternate from the first. A group's label runs past its first column over the empty cells beside it, so a long value is never cut to one column's width. */
export const GroupedStriped: Story = {
  args: {
    columns: columns.map((col) =>
      col.key === 'name'
        ? { ...col, rowHeader: true, width: '140px', resizable: true }
        : col.key === 'status'
          ? { ...col, groupable: true, render: undefined }
          : col,
    ),
    rows: rows.map((row) => (row.values.status === 'Waiting' ? { ...row, values: { ...row.values, status: longStatus } } : row)),
    striped: true,
    defaultGrouping: ['status'],
    caption: 'Orders',
  },
  play: async ({ canvasElement }) => {
    const group = await waitFor(() => {
      const body = canvasElement.querySelector<HTMLElement>('tbody.ds-data-table__group');
      if (!body) throw new Error('the groups did not render');
      return body;
    });
    const tint = (row: Element) => getComputedStyle(row).backgroundColor;
    const records = [...group.querySelectorAll('tr[data-row]')];
    // The first record under the heading is plain, the second striped.
    await expect(tint(records[1])).not.toBe(tint(records[0]));
    await expect(tint(records[2])).toBe(tint(records[0]));
    // The long label keeps its full width and runs past its 140px column.
    const label = [...canvasElement.querySelectorAll<HTMLElement>('.ds-data-table__group-value')].find((el) =>
      el.textContent?.includes(longStatus),
    )!;
    await waitFor(() => expect(label.scrollWidth).toBeLessThanOrEqual(label.clientWidth));
    const box = label.getBoundingClientRect();
    await expect(box.width).toBeGreaterThan(label.closest('th')!.getBoundingClientRect().width);
    // Its far end, over the next column, is the label itself: the empty cell beside it does not paint over it.
    const atEnd = document.elementFromPoint(box.right - 4, box.top + box.height / 2);
    await expect(label.contains(atEnd)).toBe(true);
  },
};

/** A column's `width` takes any CSS width. Under resizable or pinned columns the table works in pixels, so a rem width resolves against the root size and lands exactly where the same width in pixels does. */
export const ColumnWidthUnits: Story = {
  args: {
    columns: columns.map((col) =>
      col.key === 'name'
        ? { ...col, width: '12rem', resizable: true }
        : col.key === 'updated'
          ? { ...col, width: '192px' }
          : col.key === 'status'
            ? { ...col, width: '30%' }
            : col,
    ),
    rows,
    caption: 'Orders',
  },
  play: async ({ canvasElement }) => {
    const widthOf = (key: string) =>
      Math.round(canvasElement.querySelector<HTMLElement>(`thead th[data-col="${key}"]`)!.getBoundingClientRect().width);
    // The story runs at the browser's 16px root, so 12rem is 192px.
    await waitFor(() => expect(canvasElement.querySelector('.ds-data-table__grid--fixed')).not.toBeNull());
    await waitFor(() => expect(widthOf('name')).toBe(widthOf('updated')));
  },
};

/** Groups in an order of the host's choosing: the column's `groupOrder` lists them first, whichever way it sorts. */
export const GroupOrder: Story = {
  args: {
    columns: columns.map((col) =>
      col.key === 'name'
        ? { ...col, rowHeader: true }
        : col.key === 'status'
          ? { ...col, groupable: true, groupOrder: ['Waiting', 'Shipped'] }
          : col,
    ),
    rows,
    defaultGrouping: ['status'],
    caption: 'Orders',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const toggles = canvas.getAllByRole('button', { name: /rows?, (expanded|collapsed)/ });
    // The listed groups lead in their order; the unlisted one follows.
    await expect(toggles.map((b) => b.getAttribute('aria-label')?.split(',')[0])).toEqual(['Waiting', 'Shipped', 'Failed']);
  },
};

/** `renderDetail` adds a chevron per row; an opened row shows its details beneath it, across the table, rendered only once opened. */
export const RowDetails: Story = {
  args: {
    columns: columns.map((col) => (col.key === 'name' ? { ...col, rowHeader: true } : col)),
    rows: rows.slice(0, 4),
    renderDetail: (row: DataTableRow) => <p style={{ margin: 0 }}>Order for {String(row.values.name)}</p>,
    caption: 'Orders',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByText('Order for John Clarkson')).not.toBeInTheDocument();
    const toggle = canvas.getByRole('button', { name: 'Show details for John Clarkson' });
    await userEvent.click(toggle);
    await expect(await canvas.findByText('Order for John Clarkson')).toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: 'Hide details for John Clarkson' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    // The details row spans every column.
    const cell = canvasElement.querySelector<HTMLTableCellElement>('.ds-data-table__detail-cell')!;
    await expect(cell.colSpan).toBe(canvasElement.querySelectorAll('thead th').length);
    await userEvent.click(canvas.getByRole('button', { name: 'Hide details for John Clarkson' }));
    await waitFor(() => expect(canvas.queryByText('Order for John Clarkson')).not.toBeInTheDocument());
  },
};

const manyRows: DataTableRow[] = Array.from({ length: 1000 }, (_, i) => ({
  id: `m${i + 1}`,
  values: { name: `Customer ${String(i + 1).padStart(4, '0')}`, status: 'Shipped', updated: '2026-09-01', price: i },
}));

/** A thousand rows: past 200 an unpaged table draws only the rows in view, inside its frame, and says how many rows there are. */
const rowReads = { count: 0 };
/* Rows that count every read of their values. */
const countedRows: DataTableRow[] = Array.from({ length: 2000 }, (_, index) => {
  const values = { name: `Customer ${index}`, status: 'Shipped', updated: '2 hours ago', price: '$10.00' };
  return {
    id: `counted-${index}`,
    get values() {
      rowReads.count += 1;
      return values;
    },
  };
});

export const Virtualized: Story = {
  args: {
    columns: columns.map((col) => (col.key === 'name' ? { ...col, rowHeader: true } : col)),
    rows: manyRows,
    maxHeight: 320,
    caption: 'Customers',
  },
  play: async ({ canvasElement }) => {
    const table = canvasElement.querySelector('table')!;
    await expect(table).toHaveAttribute('aria-rowcount', '1001');
    const drawn = () => canvasElement.querySelectorAll('tbody tr[data-row]');
    await waitFor(() => expect(drawn().length).toBeGreaterThan(0));
    await expect(drawn().length).toBeLessThan(60);
    const frame = canvasElement.querySelector<HTMLElement>('.ds-data-table__frame')!;
    frame.scrollTop = frame.scrollHeight;
    await waitFor(() => expect(drawn()[drawn().length - 1]).toHaveAttribute('aria-rowindex', '1001'));
  },
};

/** A keystroke does not walk the rows again: the search reads text it has already built, and a host's inline `columns` array costs no scan. */
export const SearchStaysCheap: Story = {
  render: () => {
    const Demo = () => {
      const [search, setSearch] = useState('');
      return (
        <DataTable
          columns={[...columns]}
          rows={countedRows}
          caption="Customers"
          defaultPageSize={10}
          searchable
          search={search}
          onSearchChange={setSearch}
        />
      );
    };
    return <Demo />;
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const field = canvas.getByRole('textbox', { name: 'Search' });
    const settled = () =>
      waitFor(() => expect(canvasElement.querySelector('table')).not.toHaveAttribute('aria-busy'));
    await userEvent.type(field, 'c');
    await settled();
    rowReads.count = 0;
    await userEvent.type(field, 'u');
    await settled();
    await expect(rowReads.count).toBeLessThan(countedRows.length);
  },
};

/* Commits of the table below, counted by its Profiler, and its rows' cells drawn. */
const resizeCommits = { count: 0 };
const resizeCells = { count: 0 };
const resizeRows = Array.from({ length: 25 }, (_, i) => ({ ...rows[i % rows.length], id: `resize-${i}` }));
const resizeColumns: DataTableColumn[] = columns.map((col) =>
  col.key === 'name'
    ? {
        ...col,
        rowHeader: true,
        render: (row) => {
          resizeCells.count += 1;
          return String(row.values.name);
        },
      }
    : col,
);
const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));

/** A table with row details beside a sidebar that opens frame by frame: the table follows the width without rendering again, and an open details panel stays as wide as the visible table. The stage is a desktop width, wider than the test runner's viewport, so the table stays above the phone layout throughout. */
export const SpreadColumns: Story = {
  args: {
    resizableColumns: true,
    spreadColumns: true,
    selectable: false,
    columns: [
      { key: 'name', header: 'Name', rowHeader: true, width: '120px', minWidth: 80 },
      { key: 'team', header: 'Team', width: '120px', minWidth: 80 },
      { key: 'total', header: 'Total', width: '100px', minWidth: 80, pin: 'end' },
    ],
    rows: [{ id: 'a', values: { name: 'Ada', team: 'Design', total: 12 } }],
  },
  decorators: [(Story) => <div style={{ inlineSize: '800px' }}><Story /></div>],
  play: async ({ canvasElement }) => {
    const width = (key: string) => canvasElement.querySelector(`thead th[data-col="${key}"]`)!.getBoundingClientRect().width;
    const filler = () => canvasElement.querySelector('thead .ds-data-table__filler')!.getBoundingClientRect().width;
    // The spare width goes to the columns before the end edge, the same to each, and none is left as a gap.
    await waitFor(() => expect(width('name')).toBeGreaterThan(300));
    await expect(Math.abs(width('name') - width('team'))).toBeLessThanOrEqual(1);
    await expect(width('total')).toBeCloseTo(100, 0);
    await expect(filler()).toBeLessThanOrEqual(1);
    // A resize changes its own column by the step and holds the others as they stood.
    const [name, team] = [width('name'), width('team')];
    canvasElement.querySelector<HTMLElement>('thead th[data-col="name"]')!.focus();
    await userEvent.keyboard('{Alt>}{ArrowLeft}{/Alt}');
    await waitFor(() => expect(width('name')).toBeLessThan(name - 4));
    await expect(Math.abs(width('team') - team)).toBeLessThanOrEqual(1);
  },
};

export const ResizeStaysCheap: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 16, width: 1024 }}>
      <div data-testid="sidebar" style={{ width: 64, flexShrink: 0, background: 'var(--color-bg-container-secondary)' }} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <Profiler id="resize-stays-cheap" onRender={() => (resizeCommits.count += 1)}>
          <DataTable
            columns={resizeColumns}
            rows={resizeRows}
            renderDetail={(row: DataTableRow) => <p style={{ margin: 0 }}>Order for {String(row.values.name)}</p>}
            caption="Orders"
          />
        </Profiler>
      </div>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const sidebar = canvas.getByTestId('sidebar');
    const frame = canvasElement.querySelector<HTMLElement>('.ds-data-table__frame')!;
    const animate = async (from: number, to: number) => {
      const step = from < to ? 4 : -4;
      for (let width = from; width !== to + step; width += step) {
        sidebar.style.width = `${width}px`;
        await nextFrame();
      }
      await nextFrame();
      await nextFrame();
    };
    const panelFits = () => {
      const panel = canvasElement.querySelector<HTMLElement>('.ds-data-table__detail')!;
      expect(Math.abs(panel.getBoundingClientRect().width - frame.clientWidth)).toBeLessThanOrEqual(1);
    };
    await nextFrame();

    const measure = async (from: number, to: number) => {
      resizeCommits.count = 0;
      resizeCells.count = 0;
      await animate(from, to);
      // Fifty-five steps: a commit or two (the frame's own overflow check), never one per step, and no row drawn again.
      await expect(resizeCommits.count).toBeLessThanOrEqual(4);
      await expect(resizeCells.count).toBe(0);
    };

    // Closed rows: opening the sidebar is layout alone.
    await measure(64, 280);

    // An open row: its panel follows the visible table, still without a render per step.
    await userEvent.click(canvas.getAllByRole('button', { name: 'Show details for John Clarkson' })[0]);
    await canvas.findByText('Order for John Clarkson');
    panelFits();
    await measure(280, 64);
    panelFits();
  },
};

/** The same table on a stage narrower than a phone, so it scrolls sideways with its row header pinned: the header keeps its share of the table as the sidebar opens, without the rows rendering again. */
export const PhoneResizeStaysCheap: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 16, width: 600 }}>
      <div data-testid="sidebar" style={{ width: 64, flexShrink: 0, background: 'var(--color-bg-container-secondary)' }} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <Profiler id="phone-resize-stays-cheap" onRender={() => (resizeCommits.count += 1)}>
          <DataTable columns={resizeColumns} rows={resizeRows} defaultColumnWidths={{ name: 400 }} caption="Orders" />
        </Profiler>
      </div>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const sidebar = canvasElement.querySelector<HTMLElement>('[data-testid="sidebar"]')!;
    const frame = canvasElement.querySelector<HTMLElement>('.ds-data-table__frame')!;
    const header = () => canvasElement.querySelector<HTMLElement>('thead th[data-col="name"]')!;
    // Pinned to the start below a phone's width, and, wider than that share, capped at it.
    await waitFor(() => expect(header().className).toContain('ds-data-table__cell--pinned'));
    const holdsShare = () =>
      // The width a column sets is its content box; the cell's padding sits outside it.
      expect(Math.abs(parseFloat(getComputedStyle(header()).width) - 0.4 * frame.clientWidth)).toBeLessThanOrEqual(1);
    await waitFor(holdsShare);
    resizeCommits.count = 0;
    resizeCells.count = 0;
    // Up to 160px, where the share is still wider than the column's floor.
    for (let width = 64; width <= 160; width += 4) {
      sidebar.style.width = `${width}px`;
      await nextFrame();
    }
    await nextFrame();
    await nextFrame();
    await expect(resizeCommits.count).toBeLessThanOrEqual(4);
    await expect(resizeCells.count).toBe(0);
    holdsShare();
  },
};

const detailFor = (row: DataTableRow) => <p style={{ margin: 0 }}>Order for {String(row.values.name)}</p>;

/** An open details panel in each layout that makes its width hard: a grid wider than its frame, with a pinned column and a scrollbar; a virtualised body; and the stacked cards of a phone. Scrolling or not, the panel spans the visible table and holds the start edge. */
export const RowDetailsFit: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 24 }}>
      <div data-testid="scrolling" style={{ width: 640 }}>
        <DataTable
          columns={columns.map((col) => (col.key === 'name' ? { ...col, rowHeader: true, pin: 'start' as const } : col))}
          rows={rows}
          defaultColumnWidths={{ name: 240, status: 240, updated: 240, price: 240 }}
          maxHeight={240}
          renderDetail={detailFor}
          defaultExpandedIds={['r1']}
          caption="Orders, scrolling"
        />
      </div>
      <div data-testid="virtual" style={{ width: 640 }}>
        <DataTable
          columns={columns.map((col) => (col.key === 'name' ? { ...col, rowHeader: true } : col))}
          rows={manyRows}
          maxHeight={240}
          renderDetail={detailFor}
          defaultExpandedIds={['m1']}
          caption="Customers, virtualised"
        />
      </div>
      <div data-testid="stacked" style={{ width: 360 }}>
        <DataTable
          columns={columns.map((col) => (col.key === 'name' ? { ...col, rowHeader: true } : col))}
          rows={rows.slice(0, 2)}
          phoneLayout="stack"
          renderDetail={detailFor}
          defaultExpandedIds={['r1']}
          caption="Orders, stacked"
        />
      </div>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const host = (id: string) => canvasElement.querySelector<HTMLElement>(`[data-testid="${id}"]`)!;
    const parts = (id: string) => {
      const frame = host(id).querySelector<HTMLElement>('.ds-data-table__frame')!;
      const panel = host(id).querySelector<HTMLElement>('.ds-data-table__detail')!;
      return { frame, panel };
    };
    for (const id of ['scrolling', 'virtual']) {
      await waitFor(() => expect(parts(id).panel).not.toBeNull());
      const { frame, panel } = parts(id);
      // As wide as the visible table, inside the frame's border and scrollbar.
      await expect(Math.abs(panel.getBoundingClientRect().width - frame.clientWidth)).toBeLessThanOrEqual(1);
      // Scrolled to the far end, the panel is still at the frame's start edge.
      frame.scrollLeft = frame.scrollWidth;
      await new Promise((resolve) => requestAnimationFrame(resolve));
      const inner = frame.getBoundingClientRect().left + frame.clientLeft;
      await expect(Math.abs(panel.getBoundingClientRect().left - inner)).toBeLessThanOrEqual(1);
      frame.scrollLeft = 0;
    }
    // The grid really is wider than its frame, or the case proves nothing.
    await expect(parts('scrolling').frame.scrollWidth).toBeGreaterThan(parts('scrolling').frame.clientWidth);
    // Stacked, the details take the card's width and stay inside it.
    await waitFor(() => expect(host('stacked').querySelector('.ds-data-table__grid--stacked')).not.toBeNull());
    const { panel } = parts('stacked');
    const cell = panel.closest('td')!;
    await expect(Math.abs(panel.getBoundingClientRect().width - cell.getBoundingClientRect().width)).toBeLessThanOrEqual(1);
  },
};

/** With `hasMore`, a loading row ends the rows and asks for the next batch as it comes into view. */
export const InfiniteScroll: Story = {
  render: () => {
    const Demo = () => {
      const [count, setCount] = useState(20);
      return (
        <DataTable
          columns={columns.map((col) => (col.key === 'name' ? { ...col, rowHeader: true } : col))}
          rows={manyRows.slice(0, count)}
          maxHeight={240}
          hasMore={count < 60}
          onLoadMore={() => setCount((n) => n + 20)}
          caption="Customers"
        />
      );
    };
    return <Demo />;
  },
  play: async ({ canvasElement }) => {
    const frame = canvasElement.querySelector<HTMLElement>('.ds-data-table__frame')!;
    await expect(canvasElement.querySelectorAll('tbody tr[data-row]')).toHaveLength(20);
    frame.scrollTop = frame.scrollHeight;
    await waitFor(() => expect(canvasElement.querySelectorAll('tbody tr[data-row]')).toHaveLength(40));
    frame.scrollTop = frame.scrollHeight;
    await waitFor(() => expect(canvasElement.querySelectorAll('tbody tr[data-row]')).toHaveLength(60));
    // No more to load: the loading row is gone.
    await expect(canvasElement.querySelector('.ds-data-table__loading-row')).toBeNull();
  },
};

/**
 * With `manual`, the table leaves sorting and paging to the host: it reports
 * the page asked for and shows the rows given, with `rowCount` driving the
 * pager and the count.
 */
export const ServerMode: Story = {
  render: () => {
    const Demo = () => {
      const [page, setPage] = useState(1);
      const pageRows = manyRows.slice((page - 1) * 5, page * 5);
      return (
        <DataTable
          manual
          columns={columns}
          rows={pageRows}
          rowCount={manyRows.length}
          pageSize={5}
          page={page}
          onPageChange={setPage}
          caption="Customers"
        />
      );
    };
    return <Demo />;
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText(`${manyRows.length.toLocaleString('en-US')} results`)).toBeInTheDocument();
    await expect(canvasElement.querySelectorAll('tbody tr')).toHaveLength(5);
    await userEvent.click(canvas.getByRole('button', { name: 'Next page' }));
    // The host fetched page 2: the table shows the rows it was given, unsliced.
    await waitFor(() => expect(canvas.getByText(String(manyRows[5].values.name))).toBeInTheDocument());
  },
};

/** A first load draws skeleton rows under the real header, and the table is busy. */
export const Loading: Story = {
  args: { columns, rows: [], loading: true, pageSize: 5, caption: 'Customers' },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelectorAll('.ds-data-table__skeleton-row')).toHaveLength(5);
    await expect(canvasElement.querySelector('table')).toHaveAttribute('aria-busy', 'true');
  },
};

/** A refetch keeps the rows on screen, dimmed and inert, under a thin progress line. */
export const Refetching: Story = {
  args: { columns, rows: rows.slice(0, 5), loading: true, caption: 'Customers' },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelectorAll('tbody tr')).toHaveLength(5);
    await expect(within(canvasElement).getByRole('progressbar')).toBeInTheDocument();
  },
};

/** A failed load with nothing on screen takes the body, with Try again. */
export const LoadFailed: Story = {
  render: () => {
    const Demo = () => {
      const [tries, setTries] = useState(0);
      return (
        <DataTable
          columns={columns}
          rows={tries > 0 ? rows.slice(0, 3) : []}
          error={tries > 0 ? undefined : 'The server took too long to answer.'}
          onRetry={() => setTries((n) => n + 1)}
          caption="Customers"
        />
      );
    };
    return <Demo />;
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('alert')).toHaveTextContent("Couldn't load the rows");
    await userEvent.click(canvas.getByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(canvasElement.querySelectorAll('tbody tr')).toHaveLength(3));
  },
};

/** A refetch that fails over rows already shown keeps them, with a Banner above. */
export const RefetchFailed: Story = {
  args: {
    columns,
    rows: rows.slice(0, 5),
    error: 'The server took too long to answer.',
    onRetry: () => {},
    caption: 'Customers',
  },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelectorAll('tbody tr')).toHaveLength(5);
    await expect(within(canvasElement).getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  },
};

/* ---- Periods across, and a view set from outside --------------------- */

const weeks = periodColumns({
  start: '2026-03-02',
  count: 4,
  unit: 'week',
  keyPrefix: 'w:',
  column: { type: 'number', align: 'end', editable: true, aggregate: 'sum', minWidth: 96 },
});
const weekKeys = weeks.map((column) => column.key);

const stockRows: DataTableRow[] = [
  ['North depot', 'Ambient', [120, 132, 118, 140]],
  ['North depot', 'Chilled', [64, 58, 71, 66]],
  ['South depot', 'Ambient', [98, 104, 110, 101]],
  ['South depot', 'Chilled', [40, 45, 39, 52]],
].map(([site, range, counts], index) => ({
  id: `s${index + 1}`,
  values: {
    site: site as string,
    range: range as string,
    ...Object.fromEntries(weekKeys.map((key, i) => [key, (counts as number[])[i]])),
  },
}));

const stockColumns: DataTableColumn[] = [
  { key: 'site', header: 'Site', rowHeader: true, groupable: true, pin: 'start' },
  { key: 'range', header: 'Range' },
  ...weeks,
  { key: 'total', header: 'Total', type: 'number', align: 'end', compute: totalOf(weekKeys), aggregate: 'sum', pin: 'end' },
];

/**
 * Rows measured across a run of periods: `periodColumns` writes one column
 * per week, keyed by its first day and headed in the locale, each editable
 * and summed; `totalOf` adds a row across, the group rows give each site's
 * subtotal and the totals row the sum down. Days and months work the same way.
 */
export const PeriodColumns: Story = {
  render: () => {
    const [data, setData] = useState(stockRows);
    return (
      <DataTable
        caption="Stock counted by week"
        columns={stockColumns}
        rows={data}
        defaultGrouping={['site']}
        totalsRow
        onCellEdit={({ row: edited, key, value }) =>
          setData((current) => current.map((row) => (row.id === edited.id ? { ...row, values: { ...row.values, [key]: value } } : row)))
        }
      />
    );
  },
};

/**
 * The whole setup as one value: `view` sets the sort, the search, the
 * grouping and the rest at once, from state outside the table (a chat's
 * card, a saved link), and `onViewChange` hands the reader's own changes
 * back, so both stay.
 */
export const ControlledView: Story = {
  render: () => {
    const [view, setView] = useState<DataTableView>({ version: 1 });
    return (
      <div style={{ display: 'grid', gap: 12 }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <Button variant="secondary" size="compact" onClick={() => setView({ version: 1, sorts: [{ key: 'price', direction: 'desc' }], search: '' })}>
            Highest price first
          </Button>
          <Button variant="secondary" size="compact" onClick={() => setView({ version: 1, search: 'Lubin', sorts: [] })}>
            Search “Lubin”
          </Button>
          <Button variant="secondary" size="compact" onClick={() => setView({ version: 1 })}>
            Reset
          </Button>
        </div>
        <DataTable caption="Orders" columns={columns} rows={rows} view={view} onViewChange={setView} />
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Search “Lubin”' }));
    await waitFor(() => expect(canvas.getAllByRole('row').length).toBe(3));
    await userEvent.click(canvas.getByRole('button', { name: 'Reset' }));
    await waitFor(() => expect(canvas.getAllByRole('row').length).toBeGreaterThan(3));
  },
};

/** A table scrolled to its end, with a pinned row header: focus moving to a column scrolled under the pinned one brings it out clear of the pinned column, not behind it. */
export const FocusClearsPinned: Story = {
  render: () => (
    <div style={{ width: 520 }}>
      <DataTable
        columns={columns.map((col) => (col.key === 'name' ? { ...col, rowHeader: true, pin: 'start' as const } : col))}
        rows={rows}
        defaultColumnWidths={{ name: 220, status: 220, updated: 220, price: 220 }}
        caption="Orders"
      />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const frame = canvasElement.querySelector<HTMLElement>('.ds-data-table__frame')!;
    await waitFor(() => expect(frame.scrollWidth).toBeGreaterThan(frame.clientWidth));
    frame.scrollLeft = frame.scrollWidth;
    await nextFrame();
    const pinned = canvasElement.querySelector<HTMLElement>('thead th.ds-data-table__cell--pinned-edge')!;
    const status = canvasElement.querySelector<HTMLElement>('thead th[data-col="status"]')!;
    status.querySelector<HTMLElement>('button')!.focus();
    await waitFor(() =>
      expect(status.getBoundingClientRect().left).toBeGreaterThanOrEqual(pinned.getBoundingClientRect().right - 1),
    );
  },
};

/* A control of the page's own inside the table, steering it through its
   handle: the reach an assistant over the table gets. */
function FailedOrders() {
  const table = useDataTable();
  if (!table) return null;
  return (
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
      <Button
        variant="secondary"
        size="compact"
        label="Show failed"
        onClick={() => table.applyView({ ...table.view, search: 'Failed' })}
      />
      <Button
        variant="secondary"
        size="compact"
        label={`Select ${table.matchingCount} of ${table.totalCount}`}
        onClick={() => table.setSelectedIds(table.matchingIds)}
      />
    </div>
  );
}

export const Handle: Story = {
  render: () => {
    const [selected, setSelected] = useState<string[]>([]);
    return (
      <div style={{ display: 'grid', gap: 12 }}>
        <DataTable caption="Orders" columns={columns} rows={rows} selectable onSelectionChange={setSelected} toolbar={<FailedOrders />} />
        <p data-testid="selected">{selected.join(',')}</p>
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('button', { name: 'Select 10 of 10' })).toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: 'Show failed' }));
    // The handle's counts follow the view it applied.
    const select = await canvas.findByRole('button', { name: 'Select 3 of 10' });
    await userEvent.click(select);
    // Selecting through the handle fires onSelectionChange as a click would.
    await waitFor(() => expect(canvas.getByTestId('selected').textContent).toBe('r2,r5,r10'));
  },
};

/* ============================================
   FRAMELESS
   Table's frameless look on the data table: no outline or header band,
   flush content, the raised tile on hover, and with `outerControl` the
   grip or checkbox inside the tile's start.
   ============================================ */

const framelessRoom = (Story: () => React.ReactNode) => (
  <div style={{ paddingInline: '56px' }}>
    <Story />
  </div>
);

const firstCellControl = (canvasElement: HTMLElement, row: number) => {
  const cell = canvasElement.querySelectorAll<HTMLElement>('tbody tr')[row]?.children[0];
  if (!cell) throw new Error(`no row ${row}`);
  return cell.firstElementChild as HTMLElement;
};

export const Frameless: Story = {
  args: { frameless: true, pageSize: 6 },
  decorators: [framelessRoom],
  play: async ({ canvasElement }) => {
    const table = canvasElement.querySelector('table')!;
    await expect(table).toHaveClass('ds-table--frameless');
    await expect(table).not.toHaveClass('ds-table--bordered');
    await expect(canvasElement.querySelector('.ds-data-table__frame--frameless')).not.toBeNull();
  },
};

export const FramelessCompact: Story = {
  name: 'Frameless (compact)',
  args: { frameless: true, size: 'compact', pageSize: 6 },
  decorators: [framelessRoom],
};

/** The checkbox hangs as the outer control; while any row is selected every row's shows, and selected rows meet at a seam. */
export const FramelessSelectable: Story = {
  name: 'Frameless (selectable, outer control)',
  args: { frameless: true, outerControl: true, selectable: true, pageSize: 6 },
  decorators: [framelessRoom],
  play: async ({ canvasElement }) => {
    const table = canvasElement.querySelector('table')!;
    await expect(table).toHaveClass('ds-table--outer-control');
    await expect(table).not.toHaveAttribute('data-selecting');
    if (matchMedia('(hover: hover)').matches) {
      await expect(getComputedStyle(firstCellControl(canvasElement, 3)).opacity).toBe('0');
    }
    const boxes = within(canvasElement).getAllByRole('checkbox');
    // The first row lifted, its tile's top edge runs on across the control: the control's header cell lends its line.
    // Keyboard focus lifts the row as hover does (a synthetic hover never sets :hover).
    const controlHeader = canvasElement.querySelector<HTMLElement>('thead tr > :first-child')!;
    await expect(getComputedStyle(controlHeader).getPropertyValue('--ds-table-line').trim()).toBe('transparent');
    await userEvent.keyboard('{Shift}');
    boxes[1].focus();
    await waitFor(() => expect(getComputedStyle(controlHeader).getPropertyValue('--ds-table-line').trim()).not.toBe('transparent'));
    boxes[1].blur();
    await userEvent.click(boxes[1]);
    await userEvent.click(boxes[2]);
    await expect(table).toHaveAttribute('data-selecting');
    await waitFor(() => expect(getComputedStyle(firstCellControl(canvasElement, 4)).opacity).toBe('1'));
    // Two selected rows next to each other meet at a seam, not a merged slab.
    const upper = canvasElement.querySelectorAll<HTMLElement>('tbody tr')[0].children[2] as HTMLElement;
    await expect(getComputedStyle(upper).getPropertyValue('--ds-table-line').trim()).not.toBe('transparent');
  },
};

/** A switch that is on in a cell is not a ticked row: the hanging tick boxes stay hidden until hover. */
export const FramelessSelectableWithSwitches: Story = {
  name: 'Frameless (tick boxes beside switches)',
  args: {
    frameless: true,
    outerControl: true,
    selectable: true,
    pageSize: 4,
    columns: [...columns, { key: 'on', header: 'On', render: (row) => <ToggleSwitch size="compact" label={`On, ${row.id}`} showLabel={false} defaultChecked /> }],
  },
  decorators: [framelessRoom],
  play: async ({ canvasElement }) => {
    if (matchMedia('(hover: hover)').matches) await expect(getComputedStyle(firstCellControl(canvasElement, 3)).opacity).toBe('0');
  },
};

/** A frameless totals row is one surface, pinned cells and all, with no line under it: a column scrolling under a pinned total shows no seam. */
export const FramelessTotals: Story = {
  name: 'Frameless (totals, pinned end)',
  args: {
    columns: columns.map((col) => (col.key === 'price' ? { ...col, type: 'currency' as const, aggregate: 'sum' as const, pin: 'end' as const } : col)),
    rows: rows.slice(0, 5),
    frameless: true,
    totalsRow: true,
  },
  decorators: [framelessRoom],
  play: async ({ canvasElement }) => {
    const cells = Array.from(canvasElement.querySelectorAll<HTMLElement>('.ds-data-table__totals .ds-table__cell'));
    await expect(cells.some((cell) => cell.classList.contains('ds-data-table__cell--pinned'))).toBe(true);
    const fills = new Set(cells.map((cell) => getComputedStyle(cell).backgroundColor));
    await expect(fills.size).toBe(1);
    for (const cell of cells) await expect(getComputedStyle(cell).backgroundImage).toBe('none');
  },
};

export const FramelessReorder: Story = {
  name: 'Frameless (row grip, outer control)',
  args: {
    columns: columns.map((col) => (col.key === 'name' ? { ...col, rowHeader: true } : col)),
    rows: rows.slice(0, 5),
    reorderableRows: true,
    frameless: true,
    outerControl: true,
    caption: 'Queue',
  },
  decorators: [framelessRoom],
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('table')).toHaveClass('ds-table--outer-control');
    // Keyboard focus reveals the grip (a test cannot hold a real :hover).
    const grips = canvasElement.querySelectorAll<HTMLElement>('.ds-data-table__grip');
    await userEvent.keyboard('{Shift}');
    grips[0].focus();
    await expect(grips[0].matches(':focus-visible')).toBe(true);
    await waitFor(() => expect(getComputedStyle(firstCellControl(canvasElement, 0)).opacity).toBe('1'));
  },
};

export const FramelessPinned: Story = {
  name: 'Frameless (pinned column)',
  args: { columns: wideColumns, frameless: true, caption: 'Orders', pageSize: 6 },
  decorators: [
    (Story) => (
      <div style={{ paddingInline: '56px', maxWidth: '520px' }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const pinned = canvasElement.querySelector<HTMLElement>('tbody .ds-data-table__cell--pinned')!;
    // A pinned cell stays opaque on the surface it sits on, so rows scroll under it unseen.
    await expect(getComputedStyle(pinned).backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
  },
};


/** Narrower than a phone, a frameless table keeps the usual bordered look, its checkbox an ordinary first column. */
export const FramelessOnPhone: Story = {
  name: 'Frameless (narrower than a phone)',
  args: { frameless: true, outerControl: true, selectable: true, pageSize: 4 },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: '360px' }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const table = canvasElement.querySelector('table')!;
    await waitFor(() => expect(table).toHaveClass('ds-table--bordered'));
    await expect(table).not.toHaveClass('ds-table--frameless');
    await expect(table).not.toHaveClass('ds-table--outer-control');
  },
};
