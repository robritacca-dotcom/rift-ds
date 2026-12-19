/**
 * A demo's permissions as its page lists them, worked out from the registry and
 * the action rows alone, so a new action is listed the day it exists and a new
 * demo has the page with nothing written for it. An action that changes one
 * section has that section of the rail as its category; one that changes more is
 * General. General leads, then the rail's own order.
 */

import type { Demo } from "@/data/demos";
import type { PermissionRow } from "../../../../src/cli/templates/blocks/components/blocks/PermissionsTable";
import { accessOf, actorSettings, type AccessSettings } from "./access";
import { actionPermissions, allows, type AccessNeeds, type Actor } from "./engine/permissions";
import { actionBlockedBy, permissionOf } from "rift-ds/chat/actions";

interface ListedAction {
  id: string;
  label: string;
  needs: AccessNeeds;
  uses?: readonly string[];
}

export function permissionRows(demo: Demo, actions: readonly ListedAction[], settings: AccessSettings, who: Actor): PermissionRow[] {
  const permissions = actionPermissions(actorSettings(settings, who));
  const access = accessOf(demo.id, settings, who);
  const order = ["General", ...demo.pages.flatMap((page) => (page.feature ? [page.title] : []))];
  const categoryOf = ({ needs }: ListedAction) => {
    const changed = Object.entries(needs).flatMap(([feature, level]) => (level === "write" ? [feature] : []));
    return (changed.length === 1 && demo.pages.find((page) => page.feature === changed[0])?.title) || "General";
  };
  return actions
    .map((action) => {
      const by = actionBlockedBy(permissions, action);
      return {
        id: action.id,
        label: action.label,
        category: categoryOf(action),
        permission: permissionOf(permissions, action),
        ...(by !== null && by !== action.id ? { locked: true } : {}),
        ...(allows(access, action.needs) ? {} : { unavailable: "Not available" }),
      };
    })
    .sort((a, b) => order.indexOf(a.category) - order.indexOf(b.category));
}
