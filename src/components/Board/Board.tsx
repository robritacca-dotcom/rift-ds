'use client';

/**
 * A kanban board: columns side by side, each a stack of cards, where moving a
 * card between columns changes where the work stands. The host owns the cards;
 * the board asks for a move through `onCardMove` and draws whatever it is given
 * back, so a move the host refuses or confirms first needs nothing special.
 *
 * A card moves three ways, all ending in the same callback: a mouse or pen
 * drag, Alt with the arrow keys on a focused card, and Move to in its menu,
 * which is the way on a touch screen, where a press on a card scrolls.
 *
 * The keys ride the card's tab stop: its title when the card opens (an `href`
 * or the board's `onCardOpen`), its menu button when it does not. On the menu
 * button a plain ArrowDown stays the menu's and opens it, as on any menu
 * button, and an open menu owns every key; the other plain arrows still walk
 * the cards, and Alt with the arrows still moves the card.
 *
 * The drag follows the gesture rule (src/behaviors/dragGesture.ts): a copy of
 * the card follows the pointer, and the column under it and the line where the
 * card would land are written straight to the DOM a frame at a time. React
 * hears of it once, on release.
 */

import React, { useCallback, useEffect, useId, useRef } from 'react';
import { startDrag } from '../../behaviors/dragGesture';
import { inlineStep } from '../../behaviors/direction';
import { useLinkComponent, type LinkComponent } from '../../behaviors/LinkProvider';
import { focusQuietly } from '../../behaviors/quietFocus';
import { useLocale } from '../../behaviors/LocaleProvider';
import { VisuallyHidden } from '../../behaviors/VisuallyHidden';
import { DropdownMenu, type DropdownMenuEntry } from '../DropdownMenu/DropdownMenu';
import { IconButton } from '../IconButton/IconButton';
import './Board.css';

/** One column of a board. */
export interface BoardColumn {
  /** Names the column in a card's `columnId` and in every callback. */
  id: string;
  /** The column's heading. */
  label: string;
  /** The most cards the column should hold, shown beside its count ("3 / 4"). A column over it says so; nothing is refused. */
  limit?: number;
  /** The column's own menu, opened from its header. */
  menu?: DropdownMenuEntry[];
  /** Whether the header offers the add button when the board has `onCardAdd`. True unless set. */
  canAdd?: boolean;
  /** What an empty column says, in place of the board's `emptyLabel`. */
  emptyLabel?: string;
}

/** One card of a board. Only the title is needed; each slot left out takes no room. */
export interface BoardCard {
  /** Names the card in every callback. */
  id: string;
  /** The column the card stands in. */
  columnId: string;
  /** What the card is: its one strong line, and the name its controls are announced with. */
  title: string;
  /** The quiet line over the title: where the card belongs, such as a customer or a parent item. */
  context?: React.ReactNode;
  /** Who is on it, at the end of the first line: an AvatarGroup or an Avatar at its small size. */
  people?: React.ReactNode;
  /** A row of small marks under the context, normally Badges. */
  tags?: React.ReactNode;
  /** The quiet last line, such as a date. */
  meta?: React.ReactNode;
  /** Where the card leads, which makes the whole card a link. Wins over the board's `onCardOpen`. */
  href?: string;
  /** The card's own menu entries, listed above Move to. */
  menu?: DropdownMenuEntry[];
  /** Holds the card where it is: no drag, no Alt with the arrow keys and no Move to. It still opens, and plain arrows still walk to and from it. */
  locked?: boolean;
}

/** A move a person asked for. */
export interface BoardMove {
  /** The card moved. */
  cardId: string;
  /** The column it stood in. */
  from: string;
  /** The column it should stand in. */
  to: string;
  /** Its place among the other cards of that column, from 0. The column's end, unless the board is `reorderable`. */
  index: number;
}

type BoardOwnProps = {
  /** The columns, in order. */
  columns: BoardColumn[];
  /** The cards, each naming its column, in the order they stack. The host owns them: the board never moves one by itself. */
  cards: BoardCard[];
  /** Called once when a person moves a card, by drag, keys or menu. Update `cards` to make the move; leave them to refuse it. Without this the board only reads. */
  onCardMove?: (move: BoardMove) => void;
  /** Called when a card is pressed, to open it. A card with an `href` is a link instead. */
  onCardOpen?: (cardId: string) => void;
  /** Called by the add button in a column's header, which shows only when this is set. */
  onCardAdd?: (columnId: string) => void;
  /** The card open beside the board, marked as the current one. */
  selectedCardId?: string | null;
  /** Lets a card take a place within a column, not just a column: a line shows where it will land, and Alt with the up and down arrows steps it. */
  reorderable?: boolean;
  /** Keeps every column in view: the columns share the board's width in even parts, and a card's content is clipped at its card. For a fixed, small set of columns. A column never gets narrower than its name needs: past that the board scrolls, and on a phone a column takes most of the screen, as without it. Without it the columns keep a readable width and the board scrolls. */
  fit?: boolean;
  /** Density of the cards and the menus. */
  size?: 'default' | 'compact';
  /** The heading level of the column labels. */
  columnTitleAs?: 'h2' | 'h3' | 'h4';
  /** Renders a card's link in place of `<a>`, such as Next.js's `Link`. Defaults to the nearest LinkProvider's. */
  linkComponent?: LinkComponent;
  /** BCP 47 locale the counts are written in. Defaults to the nearest LocaleProvider's. */
  locale?: string;
  /** What an empty column says. */
  emptyLabel?: string;
  /** Heading of the columns listed in a card's menu. */
  moveToLabel?: string;
  /** Accessible name of a card's menu button, given its title. */
  cardMenuLabel?: (title: string) => string;
  /** Accessible name of a column's menu button, given its label. */
  columnMenuLabel?: (column: string) => string;
  /** Accessible name of a column's add button, given its label. */
  addLabel?: (column: string) => string;
  /** A column's count as it is announced, given the number of cards and the column's limit. */
  countLabel?: (count: number, limit?: number) => string;
  /** What is announced once a card has moved, given its title and its new column. */
  movedLabel?: (title: string, column: string) => string;
  /** Additional CSS classes */
  className?: string;
};

export interface BoardProps extends BoardOwnProps, Omit<React.ComponentPropsWithRef<'div'>, keyof BoardOwnProps | 'children'> {}

/** How near an edge a drag scrolls what is under it, and how far a frame. */
const EDGE = 48;
const STEP = 12;

const countText = (count: number, limit?: number) => {
  const cards = `${count} ${count === 1 ? 'card' : 'cards'}`;
  if (limit === undefined) return cards;
  return count > limit ? `${cards}, over the limit of ${limit}` : `${cards}, limit ${limit}`;
};

/* How far to scroll a frame for a pointer at `at` between `start` and `end`. */
const edgeStep = (at: number, start: number, end: number) => (at < start + EDGE ? -STEP : at > end - EDGE ? STEP : 0);

/* A card's element, and the control on it that takes focus: its title, or its menu when the title only reads. */
const nodeOf = (root: HTMLElement | null, id: string) =>
  Array.from(root?.querySelectorAll<HTMLElement>('[data-card-id]') ?? []).find((node) => node.dataset.cardId === id);
const stopOf = (node: HTMLElement | undefined) =>
  node?.querySelector<HTMLElement>('.ds-board__title--control') ?? node?.querySelector<HTMLElement>('.ds-board__card-menu button');

export function Board({
  columns,
  cards,
  onCardMove,
  onCardOpen,
  onCardAdd,
  selectedCardId,
  reorderable = false,
  fit = false,
  size = 'default',
  columnTitleAs: ColumnTitle = 'h3',
  linkComponent,
  locale: localeProp,
  emptyLabel = 'No cards',
  moveToLabel = 'Move to',
  cardMenuLabel = (title) => `Actions for ${title}`,
  columnMenuLabel = (column) => `${column} options`,
  addLabel = (column) => `Add to ${column}`,
  countLabel = countText,
  movedLabel = (title, column) => `${title} moved to ${column}.`,
  className = '',
  ref,
  ...rest
}: BoardProps) {
  const Link = useLinkComponent(linkComponent);
  const locale = useLocale(localeProp);
  const number = new Intl.NumberFormat(locale);
  const baseId = useId();

  const rootRef = useRef<HTMLDivElement | null>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<HTMLDivElement>(null);
  const liveRef = useRef<HTMLDivElement>(null);
  /* Ends the drag in progress, for Escape and for a board that unmounts under one. */
  const cancelDrag = useRef<(() => void) | null>(null);
  /* A move asked for and not yet drawn: once the host's cards show it, it is announced and the card takes focus back. */
  const asked = useRef<(BoardMove & { focus: boolean }) | null>(null);

  const setRoot = useCallback(
    (node: HTMLDivElement | null) => {
      rootRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [ref],
  );

  const inColumn = (columnId: string) => cards.filter((card) => card.columnId === columnId);
  const movable = (card: BoardCard) => Boolean(onCardMove) && !card.locked;

  const move = (card: BoardCard, to: string, index: number, focus: boolean) => {
    const others = inColumn(to).filter((other) => other.id !== card.id);
    const at = Math.max(0, Math.min(index, others.length));
    if (to === card.columnId && (!reorderable || inColumn(to).findIndex((other) => other.id === card.id) === at)) return;
    const next = { cardId: card.id, from: card.columnId, to, index: at };
    asked.current = { ...next, focus };
    onCardMove?.(next);
  };

  useEffect(() => {
    const move = asked.current;
    if (!move) return;
    const card = cards.find((row) => row.id === move.cardId);
    const column = columns.find((row) => row.id === move.to);
    if (!card || !column || card.columnId !== move.to) return;
    asked.current = null;
    if (liveRef.current) liveRef.current.textContent = movedLabel(card.title, column.label);
    if (!move.focus) return;
    const node = nodeOf(rootRef.current, card.id);
    stopOf(node)?.focus({ preventScroll: true });
    node?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [cards, columns, movedLabel]);

  useEffect(() => () => cancelDrag.current?.(), []);

  /* ------------------------------------------------------------ the drag */

  const drag = (event: React.PointerEvent<HTMLElement>, card: BoardCard) => {
    /* A finger scrolls the column; it moves a card from the menu. */
    if (event.pointerType === 'touch' || !movable(card)) return;
    const root = rootRef.current;
    const scroller = scrollerRef.current;
    const overlay = overlayRef.current;
    const line = lineRef.current;
    const node = nodeOf(root, card.id);
    if (!root || !scroller || !overlay || !line || !node) return;
    const grip = event.currentTarget;
    const { pointerId } = event;
    const pressed = { x: event.clientX, y: event.clientY };
    const box = node.getBoundingClientRect();
    const columnNodes = Array.from(root.querySelectorAll<HTMLElement>('[data-column-id]'));
    const pointer = { ...pressed };
    let frame = 0;
    let over: HTMLElement | null = null;
    let index = 0;

    const drawLine = (column: HTMLElement, corner: { x: number; y: number }) => {
      const others = Array.from(column.querySelectorAll<HTMLElement>('[data-card-id]'))
        .filter((other) => other !== node)
        .map((other) => other.getBoundingClientRect());
      const below = others.findIndex((rect) => pointer.y < rect.top + rect.height / 2);
      index = below < 0 ? others.length : below;
      const [before, after] = [others[index - 1], others[index]];
      const list = column.querySelector('.ds-board__cards')!.getBoundingClientRect();
      const beside = before ?? after;
      const y = before && after ? (before.bottom + after.top) / 2 : (before?.bottom ?? after?.top ?? list.top);
      const width = beside?.width ?? box.width;
      const x = beside?.left ?? list.left + (list.width - width) / 2;
      line.hidden = false;
      line.style.inlineSize = `${width}px`;
      line.style.transform = `translate(${x - corner.x}px, ${Math.max(list.top, Math.min(y, list.bottom)) - corner.y}px)`;
    };

    /* Where the pointer is now: the copy, the column under it, and the place in that column. */
    const draw = () => {
      const bounds = root.getBoundingClientRect();
      const corner = { x: bounds.left + root.clientLeft, y: bounds.top + root.clientTop };
      overlay.style.transform = `translate(${box.left + pointer.x - pressed.x - corner.x}px, ${box.top + pointer.y - pressed.y - corner.y}px)`;
      const inside = pointer.y >= bounds.top - EDGE && pointer.y <= bounds.bottom + EDGE;
      const next =
        (inside &&
          columnNodes.find((column) => {
            const rect = column.getBoundingClientRect();
            return pointer.x >= rect.left && pointer.x <= rect.right;
          })) ||
        null;
      if (next !== over) {
        over?.removeAttribute('data-over');
        next?.setAttribute('data-over', '');
        over = next;
      }
      line.hidden = true;
      index = Infinity;
      if (over && reorderable) drawLine(over, corner);
    };

    /* Near an edge the board, or the column under the pointer, scrolls for as long as the pointer stays there. */
    const tick = () => {
      const sides = scroller.getBoundingClientRect();
      scroller.scrollLeft += edgeStep(pointer.x, sides.left, sides.right);
      const list = over?.querySelector<HTMLElement>('.ds-board__cards');
      if (list) {
        const ends = list.getBoundingClientRect();
        list.scrollTop += edgeStep(pointer.y, ends.top, ends.bottom);
      }
      draw();
      frame = requestAnimationFrame(tick);
    };

    const clear = () => {
      cancelAnimationFrame(frame);
      over?.removeAttribute('data-over');
      node.removeAttribute('data-dragging');
      root.removeAttribute('data-dragging');
      overlay.replaceChildren();
      overlay.hidden = true;
      line.hidden = true;
      cancelDrag.current = null;
    };

    startDrag(event, {
      onStart: () => {
        const copy = node.cloneNode(true) as HTMLElement;
        for (const part of [copy, ...copy.querySelectorAll('[id]')]) {
          part.removeAttribute('id');
          part.removeAttribute('data-card-id');
        }
        overlay.replaceChildren(copy);
        overlay.style.inlineSize = `${box.width}px`;
        overlay.hidden = false;
        node.setAttribute('data-dragging', '');
        root.setAttribute('data-dragging', '');
        /* Escape is heard on the card, so the card holds focus for the drag: a press on a card with nothing to open leaves focus on the page. */
        const stop = stopOf(node);
        if (stop && !node.contains(document.activeElement)) focusQuietly(stop, { preventScroll: true });
        /* Letting go of the pointer ends the gesture through onCancel. */
        cancelDrag.current = () => {
          clear();
          if (grip.hasPointerCapture(pointerId)) grip.releasePointerCapture(pointerId);
        };
        frame = requestAnimationFrame(tick);
      },
      onFrame: (_dx, _dy, ev) => {
        pointer.x = ev.clientX;
        pointer.y = ev.clientY;
      },
      onEnd: () => {
        draw();
        const to = over?.dataset.columnId;
        const at = index;
        clear();
        if (to !== undefined) move(card, to, at, false);
      },
      onCancel: clear,
    });
  };

  /* ------------------------------------------------------------ the keys */

  /* A key on a card, heard on its way down to the control that has focus. True when the board took it. */
  const press = (event: React.KeyboardEvent<HTMLElement>, card: BoardCard): boolean => {
    if (event.key === 'Escape' && cancelDrag.current) {
      event.preventDefault();
      cancelDrag.current();
      return true;
    }
    /* The keys belong to the card's tab stop: its title, or its menu button when the title only reads. */
    const stop = event.target as HTMLElement;
    if (stop !== stopOf(event.currentTarget)) return false;
    const onMenu = !stop.classList.contains('ds-board__title--control');
    /* An open menu owns every key. */
    if (onMenu && stop.getAttribute('aria-expanded') === 'true') return false;
    if (event.ctrlKey || event.metaKey || event.shiftKey) return false;
    const across = inlineStep(event.key, event.currentTarget);
    const down = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
    if (!across && !down) return false;
    const at = columns.findIndex((column) => column.id === card.columnId);
    const place = inColumn(card.columnId).findIndex((row) => row.id === card.id);
    if (event.altKey) {
      if (!movable(card) || (down && !reorderable)) return false;
      event.preventDefault();
      if (down) move(card, card.columnId, place + down, true);
      else if (columns[at + across]) move(card, columns[at + across].id, reorderable ? place : Infinity, true);
      return true;
    }
    /* A plain ArrowDown on a menu button opens the menu, as it does on any menu button. */
    if (onMenu && down === 1) return false;
    /* Plain arrows walk the cards: along the column, or to the nearest column that has any. */
    event.preventDefault();
    let target: BoardCard | undefined = down ? inColumn(card.columnId)[place + down] : undefined;
    for (let next = at + across; across && columns[next] && !target; next += across) {
      const there = inColumn(columns[next].id);
      target = there[Math.min(place, there.length - 1)];
    }
    if (target) stopOf(nodeOf(rootRef.current, target.id))?.focus();
    return true;
  };

  /* ------------------------------------------------------------ a card */

  const drawCard = (card: BoardCard) => {
    const canMove = movable(card);
    const selected = card.id === selectedCardId;
    const pressable = card.href !== undefined || Boolean(onCardOpen);
    const menu: DropdownMenuEntry[] = [...(card.menu ?? [])];
    if (menu.length && canMove) menu.push({ type: 'separator' });
    if (canMove)
      menu.push({
        type: 'group',
        label: moveToLabel,
        items: columns.map((column) => ({ label: column.label, selected: column.id === card.columnId, onClick: () => move(card, column.id, Infinity, true) })),
      });
    const shortcuts = canMove ? `Alt+ArrowLeft Alt+ArrowRight${reorderable ? ' Alt+ArrowUp Alt+ArrowDown' : ''}` : undefined;
    const control = {
      className: 'ds-board__title ds-board__title--control',
      'aria-current': selected || undefined,
      'aria-keyshortcuts': shortcuts,
      onPointerDown: (event: React.PointerEvent<HTMLElement>) => drag(event, card),
    };
    return (
      <li
        key={card.id}
        data-card-id={card.id}
        className={[
          'ds-board__card',
          pressable ? 'ds-board__card--pressable' : '',
          canMove ? 'ds-board__card--movable' : '',
          selected ? 'ds-board__card--selected' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        /* Heard before the control under focus hears it, so a key the board takes on a menu button does not also open the menu. */
        onKeyDownCapture={(event) => {
          if (press(event, card)) event.stopPropagation();
        }}
        /* With nothing to press, the card itself is what a drag takes hold of. */
        onPointerDown={
          pressable || !canMove
            ? undefined
            : (event) => {
                if (!(event.target as Element).closest('button, a, [role="menu"]')) drag(event, card);
              }
        }
      >
        {card.context || card.people ? (
          <div className="ds-board__card-head">
            <div className="ds-board__context">{card.context}</div>
            {card.people}
          </div>
        ) : null}
        {card.tags ? <div className="ds-board__tags">{card.tags}</div> : null}
        {card.href !== undefined ? (
          <Link href={card.href} draggable={false} {...control}>
            {card.title}
          </Link>
        ) : onCardOpen ? (
          <button type="button" {...control} onClick={() => onCardOpen(card.id)}>
            {card.title}
          </button>
        ) : (
          <div className="ds-board__title">{card.title}</div>
        )}
        {card.meta || menu.length ? (
          <div className={card.meta ? 'ds-board__card-foot' : 'ds-board__card-foot ds-board__card-foot--bare'}>
            {card.meta ? <div className="ds-board__meta">{card.meta}</div> : null}
            {menu.length ? (
              <DropdownMenu
                className="ds-board__card-menu"
                align="end"
                size={size}
                items={menu}
                trigger={
                  <IconButton
                    icon="more_horiz"
                    variant="tertiary"
                    tone="neutral"
                    size="compact"
                    label={cardMenuLabel(card.title)}
                    aria-keyshortcuts={pressable ? undefined : shortcuts}
                  />
                }
              />
            ) : null}
          </div>
        ) : null}
      </li>
    );
  };

  return (
    <div {...rest} ref={setRoot} className={['ds-board', `ds-board--${size}`, fit && 'ds-board--fit', className].filter(Boolean).join(' ')}>
      <div ref={scrollerRef} className="ds-board__scroller">
        {columns.map((column, at) => {
          const held = inColumn(column.id);
          const full = column.limit !== undefined && held.length > column.limit;
          const titleId = `${baseId}-${at}`;
          return (
            <div key={column.id} data-column-id={column.id} role="group" aria-labelledby={titleId} className="ds-board__column">
              <div className="ds-board__header">
                <ColumnTitle id={titleId} className="ds-board__label">
                  {column.label}
                </ColumnTitle>
                <span className={['ds-board__count', full ? 'ds-board__count--over' : ''].filter(Boolean).join(' ')}>
                  <span aria-hidden="true">
                    {number.format(held.length)}
                    {column.limit === undefined ? null : ` / ${number.format(column.limit)}`}
                  </span>
                  <VisuallyHidden>{countLabel(held.length, column.limit)}</VisuallyHidden>
                </span>
                {column.menu?.length ? (
                  <DropdownMenu
                    align="end"
                    size={size}
                    items={column.menu}
                    trigger={<IconButton icon="more_horiz" variant="tertiary" tone="neutral" size="compact" label={columnMenuLabel(column.label)} />}
                  />
                ) : null}
                {onCardAdd && column.canAdd !== false ? (
                  <IconButton icon="add" variant="tertiary" tone="neutral" size="compact" label={addLabel(column.label)} onClick={() => onCardAdd(column.id)} />
                ) : null}
              </div>
              {held.length ? (
                <ul className="ds-board__cards">{held.map(drawCard)}</ul>
              ) : (
                <div className="ds-board__cards ds-board__empty">{column.emptyLabel ?? emptyLabel}</div>
              )}
            </div>
          );
        })}
      </div>
      <div ref={lineRef} className="ds-board__line" hidden aria-hidden="true" />
      <div ref={overlayRef} className="ds-board__overlay" hidden inert aria-hidden="true" />
      <div ref={liveRef} className="ds-visually-hidden" role="status" />
    </div>
  );
}
