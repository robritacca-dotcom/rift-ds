/** What the studio's store tests share: a store's permission settings, set as its page would. */

import { demoById } from "@/data/demos";
import { defaultSettings, type AccessSettings } from "../access";
import { approvalKey } from "../engine/permissions";
import { updateStore } from "../store";
import { STUDIO_ACTION_IDS } from "./actions";

export const setSettings = (code: string, change: (settings: AccessSettings) => AccessSettings) =>
  updateStore(code, (record) => ({ record: { ...record, settings: change(record.settings ?? defaultSettings(demoById("studio")!)) }, result: null }));

/** Lets the agent use every action, and read everything, without asking, on settings of its own. */
export const allowEverything = (code: string) => setSettings(code, (settings) => ({ ...settings, synced: false, agent: { ...settings.agent, always: [...STUDIO_ACTION_IDS.map(approvalKey.act), approvalKey.read("payments")] } }));
