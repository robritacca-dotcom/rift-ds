"use client";

import React, { useState } from "react";
import { Avatar } from "rift-ds/components/Avatar/Avatar";
import { Badge } from "rift-ds/components/Badge/Badge";
import { Board, type BoardCard, type BoardMove } from "rift-ds/components/Board/Board";
import { PORTRAITS } from "@/lib/attachment-demo";

/** A fictional park's jobs. */
const CARDS: BoardCard[] = [
  { id: "map", columnId: "todo", title: "Redraw the visitor map", context: "North trail", meta: "Due Mar 20" },
  { id: "benches", columnId: "todo", title: "Order twelve benches", context: "Lakeside", tags: <Badge variant="warning" label="Waiting on a quote" /> },
  { id: "signs", columnId: "doing", title: "Trailhead signs", context: "North trail", people: <Avatar size="sm" name="Maya Lin" src={PORTRAITS.woman} />, meta: "Due Mar 12" },
  { id: "bridge", columnId: "doing", title: "Repair the footbridge", context: "Creek path", people: <Avatar size="sm" name="Daniel Park" src={PORTRAITS.man} />, tags: <Badge variant="error" label="Closed to visitors" /> },
  { id: "leaflet", columnId: "review", title: "Spring leaflet", context: "Visitor centre", meta: "Due Mar 10" },
  { id: "gate", columnId: "done", title: "New car park gate", context: "Lakeside", meta: "Finished Mar 2" },
];

const COLUMNS = [
  { id: "todo", label: "To do" },
  { id: "doing", label: "In progress" },
  { id: "review", label: "In review" },
  { id: "done", label: "Done" },
];

/** What a host does with a move: lift the card out and set it back at its new place. */
function useCards(start: BoardCard[]) {
  const [cards, setCards] = useState(start);
  const move = ({ cardId, to, index }: BoardMove) =>
    setCards((all) => {
      const card = all.find((row) => row.id === cardId);
      if (!card) return all;
      const rest = all.filter((row) => row.id !== cardId);
      const before = rest.filter((row) => row.columnId === to)[index];
      const at = before ? rest.indexOf(before) : rest.length;
      return [...rest.slice(0, at), { ...card, columnId: to }, ...rest.slice(at)];
    });
  return { cards, move };
}

export function BoardDemo() {
  const { cards, move } = useCards(CARDS);
  const [opened, setOpened] = useState<string | null>(null);
  return <Board aria-label="Park jobs by stage" columns={COLUMNS} cards={cards} onCardMove={move} onCardOpen={setOpened} selectedCardId={opened} />;
}

export function BoardOrderDemo() {
  const { cards, move } = useCards(CARDS.map(({ id, columnId, title }) => ({ id, columnId: columnId === "review" ? "doing" : columnId, title })));
  return (
    <Board
      aria-label="Park jobs in order"
      size="compact"
      reorderable
      columns={[COLUMNS[0], { ...COLUMNS[1], limit: 2 }, COLUMNS[3]]}
      cards={cards}
      onCardMove={move}
    />
  );
}
