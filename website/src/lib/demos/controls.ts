/**
 * The controls on the reader's screen, as the page reports them to Rift AI
 * and to a connected agent (rift-ds/behaviors/AppControls registers them: the
 * library's own controls register themselves, and the demo's register the same
 * way), and the controls an assistant asks to set. Nothing here lists a
 * control: what exists is what the page drew a moment ago, so a new control, a
 * new column or a new table is in both assistants' reach the moment it is on
 * screen. The page checks every value against the control's own registration;
 * this module only holds what crosses the wire to a shape and a size, since it
 * comes from a browser. Client-safe.
 */

/** A control as the page reports it: what it is, what it accepts, its value now, and whether it can be set or only read. */
export type ControlReading = { id: string; label: string; accepts: string; value: string; settable: boolean };

/** A setting an assistant asks for. */
export type ControlRequest = { control: string; value: string };

const ID = /^[a-z0-9-]+(\.[a-z0-9-]+){0,3}$/;
const MAX_CONTROLS = 120;
const MAX_REQUESTS = 10;
/** The longest value a request may carry: a message to the chat is the longest a control takes. */
export const MAX_CONTROL_VALUE = 500;
/** The longest value a control is read at: the values of a look made from a DESIGN.md are the longest. */
export const MAX_CONTROL_READING = 1000;
/** The control that sends the page's chat a message (rift-ds/chat's ChatProvider registers it): one an agent sets is marked as the agent's (lib/demos/agentMessage.ts). */
export const CHAT_MESSAGE_CONTROL = "chat.message";

const text = (value: unknown, max: number) => (typeof value === "string" ? value.slice(0, max) : "");

/** A control id's shape: dotted lowercase words, as the registrations write them. */
export const isControlId = (value: unknown): value is string => typeof value === "string" && value.length <= 60 && ID.test(value);

/** The page's report of its controls, rebuilt to its shape and capped; null when it sent none. */
export function sanitiseControls(raw: unknown): ControlReading[] | null {
  if (!Array.isArray(raw)) return null;
  return raw.slice(0, MAX_CONTROLS).flatMap((entry) => {
    if (!entry || typeof entry !== "object") return [];
    const { id, label, accepts, value, settable } = entry as Record<string, unknown>;
    if (!isControlId(id)) return [];
    return [{ id, label: text(label, 80), accepts: text(accepts, 800), value: text(value, MAX_CONTROL_READING), settable: settable === true }];
  });
}

/** An assistant's requests, held to their shape; what does not fit is a problem in words. */
export function controlRequestsOf(raw: unknown): { requests: ControlRequest[]; problems: string[] } {
  if (raw === undefined || raw === null) return { requests: [], problems: [] };
  if (!Array.isArray(raw)) return { requests: [], problems: ["controls must be a list of { control, value }."] };
  const problems: string[] = [];
  const requests = raw.slice(0, MAX_REQUESTS).flatMap((entry) => {
    const { control, value } = (entry ?? {}) as Record<string, unknown>;
    if (!isControlId(control)) return problems.push(`No control ${String(control)}: name one by its id, as the page lists them.`), [];
    if (typeof value !== "string" || value.length > MAX_CONTROL_VALUE) return problems.push(`${control} takes a text value of up to ${MAX_CONTROL_VALUE} characters.`), [];
    return [{ control, value }];
  });
  return { requests, problems };
}

/** The controls in lines, for a model or an agent: `id (label): value; accepts …`, read-only ones marked. */
export const controlsText = (controls: ControlReading[]) =>
  controls.map((control) => `- ${control.id} (${control.label}): ${control.value ? JSON.stringify(control.value) : "nothing"}${control.settable ? `; set to ${control.accepts}` : "; a reading"}`).join("\n");
