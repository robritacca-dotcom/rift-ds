import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, waitFor } from 'storybook/test';
import { AppControlsProvider, useAppControl, useAppControls, type AppControlSnapshot } from '../behaviors/AppControls';
import { AppLayout } from '../components/AppLayout/AppLayout';
import { AppToolbar } from '../components/AppToolbar/AppToolbar';
import { Button } from '../components/Button/Button';
import { DataTable, type DataTableColumn } from '../components/DataTable/DataTable';
import { ThemePicker } from '../components/ThemePicker/ThemePicker';

/*
 * The app controls contract, proven at runtime (src/behaviors/AppControls.tsx):
 * inside an AppControlsProvider the library's own controls register
 * themselves, with no code in the app, and a registration follows the
 * component's props as they change, so a column added to a table is in an
 * assistant's reach on the next render. Setting a control by id goes through
 * the control's own setter.
 */
const meta = {
  title: 'Foundations/App controls',
  parameters: { layout: 'padded' },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const ROWS = Array.from({ length: 30 }, (_, index) => ({ id: `r${index + 1}`, values: { name: `Row ${index + 1}`, amount: (index + 1) * 10, region: index % 2 ? 'North' : 'South' } }));

/** Reads the registered controls on a press, as a host does when it sends a message. */
function Reader() {
  const controls = useAppControls();
  const [list, setList] = useState<AppControlSnapshot[]>([]);
  return (
    <div>
      <Button variant="secondary" label="Read controls" onClick={() => setList(controls?.list() ?? [])} />
      <Button variant="secondary" label="Go to page 2" onClick={() => controls?.set('rows.page', '2')} />
      <pre data-testid="controls">{list.map((control) => `${control.id}=${control.value} [${control.accepts}]`).join('\n')}</pre>
    </div>
  );
}

/** A table and a bar register their controls with no app code; adding columns updates the table's registration. */
export const RegisterAndFollow: Story = {
  render: function RegisterAndFollowStory() {
    const [wide, setWide] = useState(false);
    const columns: DataTableColumn[] = [
      { key: 'name', header: 'Name' },
      { key: 'amount', header: 'Amount', type: 'number' },
      ...(wide ? [{ key: 'region', header: 'Region' } as DataTableColumn] : []),
    ];
    return (
      <AppControlsProvider>
        <AppToolbar actions={[{ id: 'alerts', icon: 'notifications', label: 'Alerts', badge: 4, panel: <p>Nothing new</p> }]} />
        <Button variant="secondary" label="Add a column" onClick={() => setWide(true)} />
        <Reader />
        <DataTable caption="Rows" columns={columns} rows={ROWS} defaultPageSize={10} selectable />
      </AppControlsProvider>
    );
  },
  play: async ({ canvas, userEvent }) => {
    const read = async () => {
      await userEvent.click(canvas.getByRole('button', { name: 'Read controls' }));
      return canvas.getByTestId('controls').textContent ?? '';
    };
    let text = await read();
    await expect(text).toMatch(/rows\.page=1 \[a whole number from 1 to 3\]/);
    await expect(text).toMatch(/rows\.selection=/);
    await expect(text).toMatch(/toolbar\.alerts=closed/);
    await expect(text).toMatch(/toolbar\.alerts\.count=4/);
    await expect(text).toMatch(/rows\.pin-end=.*name, amount\]/);
    await expect(text).not.toMatch(/region/);

    await userEvent.click(canvas.getByRole('button', { name: 'Add a column' }));
    await waitFor(async () => expect(await read()).toMatch(/rows\.pin-end=.*name, amount, region\]/));

    await userEvent.click(canvas.getByRole('button', { name: 'Go to page 2' }));
    await waitFor(async () => expect(await read()).toMatch(/rows\.page=2/));
    text = await read();
    await expect(text).toMatch(/rows\.page=2/);
  },
};

function Opener() {
  const controls = useAppControls();
  const [open, setOpen] = useState('none');
  const [said, setSaid] = useState('');
  useAppControl({
    id: 'record.panel',
    label: 'Record panel',
    value: open,
    does: 'Opens a record.',
    values: { kind: 'text', maxLength: 12 },
    set: (value) => {
      if (value !== 'A-1') return `There is no ${value}.`;
      setOpen(value);
    },
  });
  const ask = (value: string) => {
    const result = controls?.set('record.panel', value);
    setSaid(result?.ok ? `set ${value}` : (result?.problem ?? ''));
  };
  return (
    <div>
      <Button variant="secondary" label="Open A-1" onClick={() => ask('A-1')} />
      <Button variant="secondary" label="Open B-9" onClick={() => ask('B-9')} />
      <p>{open}</p>
      <p>{said}</p>
    </div>
  );
}

/** A setter that cannot apply a value says why, and the caller hears that rather than a success. */
export const RefusesWithAReason: Story = {
  render: () => (
    <AppControlsProvider>
      <Opener />
    </AppControlsProvider>
  ),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Open A-1' }));
    await expect(await canvas.findByText('set A-1')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Open B-9' }));
    await expect(await canvas.findByText('Record panel: There is no B-9.')).toBeVisible();
    await expect(canvas.getByText('A-1')).toBeVisible();
  },
};

/** Sets a control by its id and reads what every control says afterwards, as an assistant's request does. */
function Setter({ sets }: { sets: readonly [label: string, id: string, value: string][] }) {
  const controls = useAppControls();
  const [list, setList] = useState<AppControlSnapshot[]>([]);
  const [said, setSaid] = useState('');
  return (
    <div>
      {sets.map(([label, id, value]) => (
        <Button
          key={label}
          variant="secondary"
          label={label}
          onClick={() => {
            const result = controls?.set(id, value);
            setSaid(result && !result.ok ? result.problem : '');
            setTimeout(() => setList(controls?.list() ?? []), 0);
          }}
        />
      ))}
      <Button variant="secondary" label="Read" onClick={() => setList(controls?.list() ?? [])} />
      <p data-testid="said">{said}</p>
      <pre data-testid="controls">{list.map((control) => `${control.id}=${control.value}`).join('\n')}</pre>
    </div>
  );
}

const SORTABLE: DataTableColumn[] = [
  { key: 'name', header: 'Name', rowHeader: true, sortable: true },
  { key: 'amount', header: 'Amount', align: 'end', sortable: true, type: 'number' },
  { key: 'region', header: 'Region' },
];

/**
 * What narrows and orders a table is in an assistant's reach with no app
 * code: its search, its sort, its filters and its hidden columns, each
 * through the table's own setter, so the rows on screen follow.
 */
export const ATableIsSetByItsControls: Story = {
  render: () => (
    <AppControlsProvider>
      <Setter
        sets={[
          ['Search 17', 'rows.search', 'Row 17'],
          ['Clear search', 'rows.search', 'none'],
          ['Sort by amount, largest first', 'rows.sort', 'amount:desc'],
          ['Hide region', 'rows.hidden-columns', 'region'],
          ['Only the thirties', 'rows.filters', '[{"column":"name","operator":"contains","value":"Row 3"}]'],
          ['A filter on nothing', 'rows.filters', '[{"column":"colour","operator":"is","value":"red"}]'],
        ]}
      />
      <DataTable caption="Rows" columns={SORTABLE} rows={ROWS} searchable columnMenu defaultPageSize={10} />
    </AppControlsProvider>
  ),
  play: async ({ canvas, userEvent }) => {
    const read = async () => (await canvas.findByTestId('controls')).textContent ?? '';
    await userEvent.click(await canvas.findByRole('button', { name: 'Read' }));
    for (const id of ['rows.search', 'rows.sort', 'rows.hidden-columns', 'rows.filters']) await waitFor(async () => expect(await read()).toContain(`${id}=`));
    await userEvent.click(canvas.getByRole('button', { name: 'Search 17' }));
    await waitFor(() => expect(canvas.getAllByRole('row')).toHaveLength(2));
    await expect(canvas.getByRole('rowheader', { name: 'Row 17' })).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Clear search' }));
    await waitFor(() => expect(canvas.getAllByRole('row')).toHaveLength(11));
    await userEvent.click(canvas.getByRole('button', { name: 'Sort by amount, largest first' }));
    await waitFor(() => expect(canvas.getAllByRole('rowheader')[0]).toHaveTextContent('Row 30'));
    await waitFor(async () => expect(await read()).toContain('rows.sort=amount:desc'));
    await userEvent.click(canvas.getByRole('button', { name: 'Hide region' }));
    await waitFor(() => expect(canvas.queryByRole('columnheader', { name: /Region/ })).toBeNull());
    await userEvent.click(canvas.getByRole('button', { name: 'Only the thirties' }));
    await waitFor(async () => expect(await read()).toContain('"operator":"contains"'));
    await waitFor(() => expect(canvas.getAllByRole('rowheader')[0]).toHaveTextContent('Row 30'));
    await expect(canvas.queryByRole('rowheader', { name: 'Row 29' })).toBeNull();
    await userEvent.click(canvas.getByRole('button', { name: 'A filter on nothing' }));
    await expect(await canvas.findByText(/There is no column "colour" to filter/)).toBeVisible();
  },
};

/**
 * The shell's own settings come with it: an AppLayout left to hold its mode,
 * density and content width registers each, and a ThemePicker and a
 * ThemeToggle register the theme and the colour mode, so an assistant can
 * set the look of any app that draws them.
 */
export const TheShellIsSetByItsControls: Story = {
  parameters: { layout: 'fullscreen' },
  render: () => (
    <AppControlsProvider>
      <AppLayout theme="inherit" sections={[{ items: [{ key: 'home', label: 'Home', icon: 'home', href: '#' }] }]} activeKey="home" height="viewport">
        <Setter
          sets={[
            ['Floating shell', 'appearance.shell', 'floating'],
            ['Compact', 'appearance.density', 'compact'],
            ['Full width', 'appearance.content', 'full'],
            ['Ember theme', 'appearance.theme', 'ember'],
            ['A shell that is not one', 'appearance.shell', 'sideways'],
          ]}
        />
        <ThemePicker themes={[{ value: 'tide', label: 'Tide' }, { value: 'ember', label: 'Ember' }]} defaultValue="tide" />
      </AppLayout>
    </AppControlsProvider>
  ),
  play: async ({ canvas, canvasElement, userEvent }) => {
    const read = async () => (await canvas.findByTestId('controls')).textContent ?? '';
    const shell = () => canvasElement.querySelector<HTMLElement>('.ds-app-layout')!;
    await userEvent.click(await canvas.findByRole('button', { name: 'Read' }));
    await waitFor(async () => expect(await read()).toMatch(/appearance\.shell=inset/));
    for (const id of ['appearance.density=default', 'appearance.content=contained', 'appearance.mode=', 'appearance.theme=tide']) await expect(await read()).toContain(id);
    await userEvent.click(canvas.getByRole('button', { name: 'Floating shell' }));
    await waitFor(() => expect(shell()).toHaveAttribute('data-ds-shell', 'floating'));
    await userEvent.click(canvas.getByRole('button', { name: 'Compact' }));
    await waitFor(() => expect(shell()).toHaveAttribute('data-ds-shell-size', 'compact'));
    await userEvent.click(canvas.getByRole('button', { name: 'Full width' }));
    await waitFor(() => expect(shell()).toHaveAttribute('data-ds-width', 'full'));
    await userEvent.click(canvas.getByRole('button', { name: 'Ember theme' }));
    await waitFor(async () => expect(await read()).toContain('appearance.theme=ember'));
    await userEvent.click(canvas.getByRole('button', { name: 'A shell that is not one' }));
    await expect(await canvas.findByText(/Choose one of: flush, floating, inset/)).toBeVisible();
    await expect(shell()).toHaveAttribute('data-ds-shell', 'floating');
  },
};

/** Sets the theme and shows the colour the result carries for it. */
function SwatchReader() {
  const controls = useAppControls();
  const [swatch, setSwatch] = useState('none yet');
  return (
    <div>
      <Button
        variant="secondary"
        label="Set the Ember theme"
        onClick={() => {
          const result = controls?.set('appearance.theme', 'ember');
          setSwatch(result && 'afterSwatch' in result && result.afterSwatch ? result.afterSwatch : 'none');
        }}
      />
      <output data-testid="swatch">{swatch}</output>
    </div>
  );
}

/**
 * A control whose values have a colour of their own hands it back with the
 * result (`valueSwatch`), so a chat's receipt can show it after the name: a
 * ThemePicker does, from each theme's `color`.
 */
export const AValueCarriesItsColour: Story = {
  render: () => (
    <AppControlsProvider>
      <SwatchReader />
      <ThemePicker themes={[{ value: 'tide', label: 'Tide', color: 'teal' }, { value: 'ember', label: 'Ember', color: 'orangered' }]} defaultValue="tide" />
    </AppControlsProvider>
  ),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Set the Ember theme' }));
    await waitFor(async () => expect((await canvas.findByTestId('swatch')).textContent).toBe('orangered'));
  },
};
