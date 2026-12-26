import type { AppConnection } from "rift-ds/app/client";

/**
 * Makes one of the app's changes from a control that has already asked for
 * everything it takes (a menu row, the last step of a dialog): the change is
 * worked out, then confirmed, as AppActionButton does after its own form.
 * Throws with the reason when it cannot be made, and when there was nothing to change.
 */
export async function makeChange(connection: AppConnection, action: string, ids: readonly string[], params: Record<string, unknown>) {
  const made = await connection.preview(action, ids, params);
  if ("nothing" in made) throw new Error("There was nothing to change.");
  if (made.status === "open") await connection.confirm(made.id);
}
