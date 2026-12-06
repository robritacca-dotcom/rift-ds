"use client";

/**
 * The analytics screen's globe projection: the same cities as the backdrop
 * map, on a sphere that drifts until a city is pinned. Split out of the page
 * so it loads only when a visitor picks Globe (Analytics.tsx defers it with
 * no idle preload), since most visits never leave the map.
 */

import React from "react";
import { Globe, type GlobePoint } from "rift-ds/components/Globe/Globe";
import { MapCallout } from "rift-ds/components/MapCallout/MapCallout";

export type AnalyticsGlobeCity = {
  id: string;
  name: string;
  country: string;
  lat: number;
  lng: number;
  users: number;
  views: number;
  /** The colour of the city's lead source, the map's and the key's. */
  color: string;
  /** The lead source's name, for the readout. */
  sourceLabel: string;
};

export default function AnalyticsGlobe({
  cities,
  className,
}: {
  cities: AnalyticsGlobeCity[];
  className?: string;
}) {
  const [pinned, setPinned] = React.useState<string | null>(null);
  const [hovered, setHovered] = React.useState<string | null>(null);

  const points: GlobePoint[] = cities.map((city) => ({
    id: city.id,
    lat: city.lat,
    lng: city.lng,
    label: `${city.name} ${city.users}`,
    color: city.color,
  }));

  const renderCallout = (point: GlobePoint) => {
    const city = cities.find((c) => c.id === point.id);
    if (!city) return null;
    return (
      <MapCallout
        title={city.name}
        lines={[city.country, `${city.users} active · ${city.views} views`, `Led by ${city.sourceLabel}`]}
      />
    );
  };

  return (
    <Globe
      points={points}
      defaultRotation={[0, 25]}
      autoRotate={pinned ? 0 : 0.4}
      interactive
      showLabels
      activePointId={hovered ?? pinned ?? undefined}
      onPointHover={(point) => setHovered(point ? point.id : null)}
      onPointClick={(point) => setPinned((current) => (current === point.id ? null : point.id))}
      renderCallout={renderCallout}
      label="Active users by city, on a globe"
      className={className}
    />
  );
}
