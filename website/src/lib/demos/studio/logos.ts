/**
 * Fernwork Studio's clients' marks: an icon and an ambient accent for each
 * fictional client (data/studio-ledger.ts), drawn as Icon's accent tile in the
 * rail (AppSidebar) and beside a client's name in a table or a list
 * (ClientMark), so a client wears one mark everywhere. Every name is invented.
 */

import type { IconAccent } from "rift-ds/components/Icon/Icon";

/** Each client's tile, by its id. */
const CLIENT_TILES: Readonly<Record<string, { icon: string; accent: IconAccent }>> = {
  "CL-01": { icon: "chair", accent: "cobalt" },
  "CL-02": { icon: "bakery_dining", accent: "gold" },
  "CL-03": { icon: "rowing", accent: "coral" },
  "CL-04": { icon: "menu_book", accent: "violet" },
  "CL-05": { icon: "local_cafe", accent: "amber" },
  "CL-06": { icon: "school", accent: "violet" },
  "CL-07": { icon: "edit_note", accent: "mint" },
  "CL-08": { icon: "self_improvement", accent: "mint" },
  "CL-09": { icon: "hiking", accent: "gold" },
  "CL-10": { icon: "local_florist", accent: "coral" },
  "CL-11": { icon: "medical_services", accent: "cobalt" },
  "CL-12": { icon: "theater_comedy", accent: "coral" },
  "CL-13": { icon: "map", accent: "cobalt" },
  "CL-14": { icon: "sports_bar", accent: "amber" },
};

/** One a visit added has no tile of its own yet. */
export const clientTile = (client: string) => CLIENT_TILES[client] ?? { icon: "storefront", accent: "cobalt" as const };
