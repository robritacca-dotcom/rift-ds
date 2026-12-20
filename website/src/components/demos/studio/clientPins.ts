/**
 * A client's pin on Home, the same on the map and the globe: its colour says
 * where its projects stand, its label names it and what it has been billed.
 * Apart from both drawings, so the key can be drawn before either has loaded.
 */

import { formatMoney } from "rift-ds/format";
import { STUDIO_CURRENCY, STUDIO_LOCALE } from "@/data/studio-ledger";
import type { clientPlaces } from "@/lib/demos/studio/figures";

export type ClientPlace = ReturnType<typeof clientPlaces>[number];

export const PIN_COLOUR = { active: "var(--color-chart-series-2)", complete: "var(--color-chart-series-1)" } as const;

/** What both drawings are handed. The reader's permissions decide whether a pin says anything of projects or money. */
export interface ClientPinsProps {
  places: ClientPlace[];
  seesProjects: boolean;
  seesMoney: boolean;
  /** Opens a client's page. */
  onOpen: (client: string) => void;
}

export const pinsOf = ({ places, seesProjects, seesMoney }: Pick<ClientPinsProps, "places" | "seesProjects" | "seesMoney">) =>
  places.map((client) => ({
    id: client.id,
    lat: client.lat,
    lng: client.lng,
    label: seesMoney ? `${client.name} ${formatMoney(client.billed, { currency: STUDIO_CURRENCY, locale: STUDIO_LOCALE, notation: "compact" })}` : client.name,
    color: seesProjects ? PIN_COLOUR[client.active ? "active" : "complete"] : undefined,
  }));
