import { useEffect, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { Button } from '../components/Button/Button';
import { DataTable } from '../components/DataTable/DataTable';
import { Drawer } from '../components/Drawer/Drawer';
import { Stack } from '../components/Stack/Stack';
import { Stat } from '../components/Stat/Stat';
import { ChatProvider } from './ChatProvider';
import { ChatWidget } from './ChatWidget';
import { useReaderFocus, useReaderRecord } from './useReaderFocus';
import { ReaderFocusProvider } from './readerFocus';

/* Fernway Trails, the docs' fictional walking club. */
const WALKS = [
  { id: 'w-1', values: { walk: 'Harbour loop', grade: 'Easy going', booked: 24 } },
  { id: 'w-2', values: { walk: 'Ridge line', grade: 'Hard climb', booked: 11 } },
  { id: 'w-3', values: { walk: 'Pine valley', grade: 'Easy going', booked: 18 } },
];

function Page() {
  const [open, setOpen] = useState(false);
  /* As a host that clears when its page changes does: it must run once, never as the focus moves. */
  const { clear } = useReaderFocus();
  useEffect(() => clear(), [clear]);
  useReaderRecord(open ? { id: 'w-2', label: 'Ridge line', kind: 'walk' } : null);
  return (
    <main>
      <Stack gap="500">
      <Stat label="Walks booked" value="53" />
      <DataTable
        caption="Walks"
        appControlsId="walks"
        selectable
        columns={[
          { key: 'walk', header: 'Walk', rowHeader: true },
          { key: 'grade', header: 'Grade' },
          { key: 'booked', header: 'Booked', type: 'number' },
        ]}
        rows={WALKS}
      />
      <Button label={open ? 'Close Ridge line' : 'Open Ridge line'} onClick={() => setOpen(!open)} />
      </Stack>
    </main>
  );
}

/**
 * A chat that follows the reader: ReaderFocusProvider once around the page and
 * the chat, and nothing wired in either. Tick a row, highlight a word or open
 * the record, and the note over the composer names it.
 */
const meta: Meta<typeof ReaderFocusProvider> = {
  title: 'Chat/ReaderFocusProvider',
  component: ReaderFocusProvider,
  tags: ['autodocs'],
  render: () => (
    <ReaderFocusProvider>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 420px', gap: 24, height: 640 }}>
        <Page />
        <ChatProvider followups={false} feedback={false}>
          <ChatWidget title="Assistant" context={{ label: 'Walks page' }} />
        </ChatProvider>
      </div>
    </ReaderFocusProvider>
  ),
};
export default meta;
type Story = StoryObj<typeof ReaderFocusProvider>;

/* A highlight as a drag leaves it: from inside one text node to inside another. */
function highlight(first: Element, from: number, last: Element = first, to = last.textContent!.length) {
  const textOf = (node: Element) => document.createTreeWalker(node, NodeFilter.SHOW_TEXT).nextNode()!;
  getSelection()!.setBaseAndExtent(textOf(first), from, textOf(last), to);
}

export const Default: Story = {
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    const note = async (words: string | RegExp) => waitFor(() => expect(canvasElement.querySelector('.ds-composer')).toHaveTextContent(words));
    const cell = (row: string, column: string) => canvasElement.querySelector(`tr[data-row="${row}"] [data-col="${column}"] .ds-table__cell-content`)!;

    await step('the page, until something is pointed at', () => note('Walks page'));
    await step('ticked rows', async () => {
      const boxes = canvas.getAllByRole('checkbox');
      await userEvent.click(boxes[1]);
      await userEvent.click(boxes[2]);
      await note('2 rows of Walks');
    });
    await step('half a word is the whole word, with its row and column', async () => {
      highlight(cell('w-3', 'grade'), 1, cell('w-3', 'grade'), 3);
      await note('“Easy” · Pine valley · Grade');
    });
    await step('a figure is named by its own label', async () => {
      highlight(canvasElement.querySelector('.ds-stat__value')!, 0);
      await note('“53” · Walks booked');
    });
    await step('letting it go falls back to the rows still ticked', async () => {
      getSelection()!.collapse(cell('w-3', 'grade'), 0);
      await note('2 rows of Walks');
    });
    await step('a record opened is newer, and closing it goes back', async () => {
      await userEvent.click(canvas.getByRole('button', { name: 'Open Ridge line' }));
      await note(/Looking at “?Ridge line/);
      await userEvent.click(canvas.getByRole('button', { name: 'Close Ridge line' }));
      await note('2 rows of Walks');
    });
    await step('clearing goes back to the page', async () => {
      await userEvent.click(canvas.getByRole('button', { name: 'Clear context' }));
      await note('Walks page');
    });
  },
};

function PanelPage() {
  const [open, setOpen] = useState(false);
  return (
    <main>
      <Button label="Open the trail report" onClick={() => setOpen(true)} />
      <Drawer open={open} onOpenChange={setOpen} layout="docked" title="Bridge out at Pine valley">
        Reported this morning by a walk leader.
      </Drawer>
    </main>
  );
}

/** A docked Drawer names itself: the page passes nothing to the chat, and the note still says what is open. */
export const NamesTheOpenPanel: Story = {
  render: () => (
    <ReaderFocusProvider>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 420px', gap: 24, height: 640 }}>
        <PanelPage />
        <ChatProvider followups={false} feedback={false}>
          <ChatWidget title="Assistant" context={{ label: 'Trail reports' }} />
        </ChatProvider>
      </div>
    </ReaderFocusProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const note = async (words: RegExp) => waitFor(() => expect(canvasElement.querySelector('.ds-composer')).toHaveTextContent(words));
    await note(/Trail reports/);
    await userEvent.click(canvas.getByRole('button', { name: 'Open the trail report' }));
    await note(/Bridge out at Pine valley/);
    await userEvent.click(within(await within(document.body).findByRole('dialog')).getByRole('button', { name: /close/i }));
    await note(/Trail reports/);
  },
};
