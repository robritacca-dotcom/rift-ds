/**
 * What the app layout stage can show, and the one place its query is read and
 * written: the stage page parses with `stageFromQuery`, and the frames on the
 * docs pages build their address with `stageHref`.
 */

export const STAGE_PATH = "/components/app-layout/stage";

export const STAGE_LAYOUTS = ["flush", "floating", "inset"] as const;
export type StageLayout = (typeof STAGE_LAYOUTS)[number];

export const STAGE_CHATS = ["none", "docked", "floating"] as const;
export type StageChat = (typeof STAGE_CHATS)[number];

export type Stage = { layout: StageLayout; chat: StageChat; panel: boolean };

const pick = <T extends string>(allowed: readonly T[], value: unknown, fallback: T): T =>
  typeof value === "string" && (allowed as readonly string[]).includes(value) ? (value as T) : fallback;

export function stageFromQuery(query: Record<string, string | string[] | undefined>): Stage {
  return {
    layout: pick(STAGE_LAYOUTS, query.layout, "inset"),
    chat: pick(STAGE_CHATS, query.chat, "none"),
    panel: query.panel === "open",
  };
}

export const stageHref = ({ layout, chat, panel }: Stage) => `${STAGE_PATH}?layout=${layout}&chat=${chat}&panel=${panel ? "open" : "closed"}`;
