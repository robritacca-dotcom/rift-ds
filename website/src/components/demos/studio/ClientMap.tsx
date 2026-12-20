"use client";

/**
 * The map behind Home's first screen, on the analytics template's recipe: each
 * client a dot at its city, in the colour of where its projects stand, with its
 * projects and its money on a card and its page a click away. Loaded on its own
 * (StudioHome defers it), because the land's outline is the heaviest thing on
 * the page and no other page draws it.
 */

import React from "react";
import { WorldMap, type WorldMapBounds } from "rift-ds/components/WorldMap/WorldMap";
import { ClientCard } from "./ClientCard";
import { pinsOf, type ClientPinsProps } from "./clientPins";

/* The world less its far north and south; the stage's height follows this window's shape (StudioHome.module.css). */
const BOUNDS: WorldMapBounds = [-165, -54, 195, 72];

export default function ClientMap({ places, seesProjects, seesMoney, onOpen }: ClientPinsProps) {
  const points = React.useMemo(() => pinsOf({ places, seesProjects, seesMoney }), [places, seesProjects, seesMoney]);
  return (
    <WorldMap
      graticuleStep={0}
      points={points}
      bounds={BOUNDS}
      fit="cover"
      showLabels
      label="Clients by city"
      onPointClick={(point) => onOpen(point.id)}
      renderHoverCard={(point) => {
        const client = places.find((place) => place.id === point.id);
        if (!client) return null;
        return <ClientCard client={client} seesProjects={seesProjects} seesMoney={seesMoney} />;
      }}
    />
  );
}
