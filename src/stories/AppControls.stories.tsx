import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, waitFor } from 'storybook/test';
import { AppControlsProvider, useAppControl, useAppControls, type AppControlSnapshot } from '../behaviors/AppControls';
import { AppToolbar } from '../components/AppToolbar/AppToolbar';
import { Button } from '../components/Button/Button';
import { DataTable, type DataTableColumn } from '../components/DataTable/DataTable';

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
