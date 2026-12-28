import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fireEvent, fn, userEvent, waitFor, within } from 'storybook/test';
import { PORTRAITS } from '../../stories/attachment-fixtures';
import { Avatar } from '../Avatar/Avatar';
import { AvatarGroup } from '../AvatarGroup/AvatarGroup';
import { Badge } from '../Badge/Badge';
import { Board, type BoardCard, type BoardColumn, type BoardMove, type BoardProps } from './Board';

const COLUMNS: BoardColumn[] = [
  { id: 'todo', label: 'To do' },
  { id: 'doing', label: 'In progress', limit: 2 },
  { id: 'review', label: 'In review' },
  { id: 'done', label: 'Done', canAdd: false },
];

const maya = <Avatar key="maya" src={PORTRAITS.woman} alt="Maya Lin" size="sm" />;
const daniel = <Avatar key="daniel" src={PORTRAITS.man} alt="Daniel Park" size="sm" />;

const CARDS: BoardCard[] = [
  { id: 'map', columnId: 'todo', context: 'Trail guide', title: 'Draw the winter route map', tags: <Badge variant="info" label="Design" />, people: maya, meta: 'Due Mar 14' },
  { id: 'signs', columnId: 'todo', context: 'Trailhead', title: 'Order the new signposts', tags: <Badge variant="neutral" label="Supplies" />, meta: 'Due Mar 20' },
  { id: 'booking', columnId: 'doing', context: 'Website', title: 'Let groups book a guide for more than one day', tags: <><Badge variant="info" label="Design" /><Badge variant="neutral" label="Build" /></>, people: <AvatarGroup size="sm">{[maya, daniel]}</AvatarGroup>, meta: 'Due Mar 9' },
  { id: 'photos', columnId: 'review', context: 'Trail guide', title: 'Choose the cover photo', people: daniel, meta: 'Due Mar 6' },
];

/** The cards as a host keeps them: each move puts the card in its new place. */
function moved(cards: BoardCard[], move: BoardMove): BoardCard[] {
  const card = cards.find((row) => row.id === move.cardId)!;
  const others = cards.filter((row) => row.id !== move.cardId);
  const before = others.filter((row) => row.columnId === move.to)[move.index];
  const at = before ? others.indexOf(before) : others.length;
  return [...others.slice(0, at), { ...card, columnId: move.to }, ...others.slice(at)];
}

function Host(args: BoardProps) {
  const [cards, setCards] = useState(args.cards);
  return (
    <Board
      {...args}
      cards={cards}
      onCardMove={(move) => {
        args.onCardMove?.(move);
        setCards((was) => moved(was, move));
      }}
    />
  );
}

const meta = {
  title: 'Components/Board',
  component: Board,
  parameters: { layout: 'padded' },
  tags: ['autodocs'],
  argTypes: {
    size: { control: 'inline-radio', options: ['default', 'compact'] },
    reorderable: { control: 'boolean' },
  },
  args: { columns: COLUMNS, cards: CARDS, onCardMove: fn(), onCardOpen: fn(), 'aria-label': 'Work in hand' },
  render: (args) => <Host {...args} />,
} satisfies Meta<typeof Board>;

export default meta;
type Story = StoryObj<typeof meta>;

const column = (canvasElement: HTMLElement, name: string) => within(canvasElement).getByRole('group', { name });

export const Default: Story = {};

export const Compact: Story = { args: { size: 'compact' } };

/** Every column in view at any width: an even share each, a card's content clipped at its card, and no sideways scroll. */
export const Fit: Story = { args: { fit: true } };

/** An add button in each header but the last, and a column over its limit. */
export const AddAndLimits: Story = {
  args: { onCardAdd: fn(), columns: COLUMNS.map((row) => (row.id === 'todo' ? { ...row, limit: 1 } : row)) },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Add to To do' }));
    await expect(args.onCardAdd).toHaveBeenCalledWith('todo');
    await expect(within(canvasElement).queryByRole('button', { name: 'Add to Done' })).toBeNull();
    await expect(column(canvasElement, 'To do')).toHaveTextContent('2 cards, over the limit of 1');
  },
};

/** With nothing to call, the board only reads. */
export const ReadOnly: Story = { args: { onCardMove: undefined, onCardOpen: undefined }, render: (args) => <Board {...args} /> };

/** Alt with the arrow keys moves the focused card, which keeps focus and is announced; plain arrows walk the cards. */
export const KeysMove: Story = {
  args: { reorderable: true },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const card = () => canvas.getByRole('button', { name: 'Order the new signposts' });
    card().focus();
    await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}');
    await waitFor(() => expect(args.onCardMove).toHaveBeenLastCalledWith({ cardId: 'signs', from: 'todo', to: 'todo', index: 0 }));
    await expect(card()).toHaveFocus();
    await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}');
    await waitFor(() => expect(within(column(canvasElement, 'In progress')).getByRole('button', { name: 'Order the new signposts' })).toHaveFocus());
    await expect(canvas.getByText('Order the new signposts moved to In progress.')).toBeInTheDocument();
    await userEvent.keyboard('{ArrowLeft}');
    await expect(canvas.getByRole('button', { name: 'Draw the winter route map' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect(args.onCardOpen).toHaveBeenCalledWith('map');
  },
};

/** The card's menu lists every column, the way to move one on a touch screen. */
export const MenuMoves: Story = {
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Actions for Choose the cover photo' }));
    await userEvent.click(await within(document.body).findByRole('menuitemradio', { name: 'Done' }));
    await waitFor(() => expect(args.onCardMove).toHaveBeenCalledWith({ cardId: 'photos', from: 'review', to: 'done', index: 0 }));
    await waitFor(() => expect(within(column(canvasElement, 'Done')).getByRole('button', { name: 'Choose the cover photo' })).toHaveFocus());
  },
};

/** A drag moves the card once, on release, and Escape puts it back. */
export const DragMoves: Story = {
  args: { reorderable: true },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const grip = canvas.getByRole('button', { name: 'Draw the winter route map' });
    /* A synthetic pointer cannot be captured, so the capture is stood in for. */
    let held = false;
    grip.setPointerCapture = () => void (held = true);
    grip.hasPointerCapture = () => held;
    grip.releasePointerCapture = () => {
      held = false;
      fireEvent(grip, new PointerEvent('lostpointercapture', { pointerId: 1 }));
    };
    const start = grip.getBoundingClientRect();
    const end = column(canvasElement, 'In review').getBoundingClientRect();
    const from = { clientX: start.left + 8, clientY: start.top + 8, button: 0, pointerId: 1, pointerType: 'mouse' };
    const to = { ...from, clientX: end.left + end.width / 2, clientY: end.top + 60 };
    fireEvent.pointerDown(grip, from);
    fireEvent.pointerMove(grip, to);
    await waitFor(() => expect(column(canvasElement, 'In review')).toHaveAttribute('data-over'));
    await expect(args.onCardMove).not.toHaveBeenCalled();
    fireEvent.keyDown(grip, { key: 'Escape' });
    await expect(column(canvasElement, 'In review')).not.toHaveAttribute('data-over');
    fireEvent.pointerUp(grip, to);
    await expect(args.onCardMove).not.toHaveBeenCalled();
    fireEvent.pointerDown(grip, from);
    fireEvent.pointerMove(grip, to);
    fireEvent.pointerUp(grip, to);
    await expect(args.onCardMove).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(within(column(canvasElement, 'In review')).getByRole('button', { name: 'Draw the winter route map' })).toBeVisible());
  },
};

/** Cards with nothing to open keep every key on their menu button: Alt with the arrows moves the card, plain arrows walk the cards, a plain Down arrow opens the menu as on any menu button, and Escape puts a dragged card back. */
export const KeysWithoutOpening: Story = {
  args: { reorderable: true, onCardOpen: undefined },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const stop = (title: string) => canvas.getByRole('button', { name: `Actions for ${title}` });
    stop('Order the new signposts').focus();
    await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}');
    await waitFor(() => expect(args.onCardMove).toHaveBeenLastCalledWith({ cardId: 'signs', from: 'todo', to: 'todo', index: 0 }));
    await waitFor(() => expect(stop('Order the new signposts')).toHaveFocus());
    await expect(stop('Order the new signposts')).toHaveAttribute('aria-expanded', 'false');
    await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}');
    await waitFor(() => expect(within(column(canvasElement, 'In progress')).getByRole('button', { name: 'Actions for Order the new signposts' })).toHaveFocus());
    await expect(canvas.getByText('Order the new signposts moved to In progress.')).toBeInTheDocument();
    await expect(stop('Order the new signposts')).toHaveAttribute('aria-expanded', 'false');
    await userEvent.keyboard('{ArrowLeft}');
    await expect(stop('Draw the winter route map')).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(stop('Order the new signposts')).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    await expect(stop('Let groups book a guide for more than one day')).not.toHaveFocus();
    await expect(stop('Order the new signposts')).toHaveAttribute('aria-expanded', 'true');
    await userEvent.keyboard('{Escape}');
    await expect(stop('Order the new signposts')).toHaveAttribute('aria-expanded', 'false');

    /* A drag takes hold of the card itself, which holds no focus, so the board gives its menu button the focus that hears Escape. */
    const grip = canvasElement.querySelector<HTMLElement>('[data-card-id="map"]')!;
    let held = false;
    grip.setPointerCapture = () => void (held = true);
    grip.hasPointerCapture = () => held;
    grip.releasePointerCapture = () => {
      held = false;
      fireEvent(grip, new PointerEvent('lostpointercapture', { pointerId: 1 }));
    };
    (document.activeElement as HTMLElement).blur();
    const start = grip.getBoundingClientRect();
    const end = column(canvasElement, 'In review').getBoundingClientRect();
    const from = { clientX: start.left + 8, clientY: start.top + 8, button: 0, pointerId: 1, pointerType: 'mouse' };
    const to = { ...from, clientX: end.left + end.width / 2, clientY: end.top + 60 };
    const calls = (args.onCardMove as ReturnType<typeof fn>).mock.calls.length;
    fireEvent.pointerDown(grip, from);
    fireEvent.pointerMove(grip, to);
    await waitFor(() => expect(column(canvasElement, 'In review')).toHaveAttribute('data-over'));
    await expect(stop('Draw the winter route map')).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    await expect(column(canvasElement, 'In review')).not.toHaveAttribute('data-over');
    fireEvent.pointerUp(grip, to);
    await expect(args.onCardMove).toHaveBeenCalledTimes(calls);
  },
};
