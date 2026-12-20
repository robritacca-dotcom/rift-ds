"use client";

/**
 * Home's other view of the clients: the map's pins on a globe that drifts until
 * one is pointed at. Loaded when Globe is picked and never ahead of it, as on
 * the analytics template, since most visits stay on the map.
 */

import React from "react";
import { Globe } from "rift-ds/components/Globe/Globe";
import { ClientCard } from "./ClientCard";
import { pinsOf, type ClientPinsProps } from "./clientPins";
import styles from "./ClientMap.module.css";

export default function ClientGlobe({ places, seesProjects, seesMoney, onOpen }: ClientPinsProps) {
  const [hovered, setHovered] = React.useState<string | null>(null);
  const points = React.useMemo(() => pinsOf({ places, seesProjects, seesMoney }), [places, seesProjects, seesMoney]);
  return (
    <Globe
      className={styles.globe}
      points={points}
      defaultRotation={[0, 25]}
      autoRotate={hovered ? 0 : 2.5}
      interactive
      showLabels
      activePointId={hovered ?? undefined}
      onPointHover={(point) => setHovered(point ? point.id : null)}
      onPointClick={(point) => onOpen(point.id)}
      label="Clients by city, on a globe"
      renderHoverCard={(point) => {
        const client = places.find((place) => place.id === point.id);
        if (!client) return null;
        return <ClientCard client={client} seesProjects={seesProjects} seesMoney={seesMoney} />;
      }}
    />
  );
}
