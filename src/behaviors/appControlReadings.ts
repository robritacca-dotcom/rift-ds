/**
 * The controls on a person's screen as their page reports them to a server
 * (AppControls registers them; ChatProvider sends them with each message):
 * the shape, the check that rebuilds it from what the browser sent, and the
 * lines a model reads. No dependencies, so the chat's server and the app
 * framework's share it without either carrying the other.
 */
import type { AppControlValues } from './appControlValues';

/** A control on the person's screen, as their page reports it: what it is, what it accepts, its value now, and whether it can be set or only read. */
export interface AppControlReading {
  id: string;
  label: string;
  /** What setting it does, in a sentence, as the control says of itself. */
  does?: string;
  accepts: string;
  value: string;
  settable: boolean;
  /** What it accepts, as the control declared it, so the server holds a value to the same rule the page does. Absent when the page sent none it could read. */
  values?: AppControlValues;
}

const words = (list: unknown, most: number): string[] | null => (Array.isArray(list) && list.length <= most && list.every((item) => typeof item === 'string' && item.length <= 200) ? (list as string[]) : null);

/* A control's values, rebuilt to their shape: a closed list, a number's range, a text's length, or a list's bounds. Anything else is dropped. */
function valuesOf(raw: unknown): AppControlValues | undefined {
  const choices = words(raw, 400);
  if (choices) return choices;
  if (!raw || typeof raw !== 'object') return undefined;
  const { kind, min, max, maxLength, of } = raw as Record<string, unknown>;
  if (kind === 'number' && Number.isFinite(min) && Number.isFinite(max)) return { kind, min: min as number, max: max as number };
  if (kind === 'text' && Number.isFinite(maxLength)) return { kind, maxLength: maxLength as number };
  if (kind === 'list' && Number.isFinite(max)) {
    const items = of === undefined ? undefined : words(of, 2000);
    return items === null ? undefined : { kind, max: max as number, ...(items ? { of: items } : {}) };
  }
  return undefined;
}

const CONTROL_ID = /^[a-z0-9-]+(\.[a-z0-9-]+){0,3}$/;
const MOST_CONTROLS = 120;
/** The longest value a control may be set to from a chat. */
export const MAX_CONTROL_VALUE = 500;
const cut = (value: unknown, most: number) => (typeof value === 'string' ? value.slice(0, most) : '');

/** The page's report of its controls, rebuilt to its shape and capped: it came from the browser, so nothing in it is trusted past its shape. Null when the page sent none. */
export function sanitiseControls(raw: unknown): AppControlReading[] | null {
  if (!Array.isArray(raw)) return null;
  return raw.slice(0, MOST_CONTROLS).flatMap((entry) => {
    if (!entry || typeof entry !== 'object') return [];
    const { id, label, does, accepts, value, settable, values } = entry as Record<string, unknown>;
    const shape = valuesOf(values);
    if (typeof id !== 'string' || id.length > 60 || !CONTROL_ID.test(id)) return [];
    return [{ id, label: cut(label, 80), ...(cut(does, 900) ? { does: cut(does, 900) } : {}), accepts: cut(accepts, 800), value: cut(value, 1000), settable: settable === true, ...(shape ? { values: shape } : {}) }];
  });
}

/** The controls in lines, for a model: `id (label): value; set to …`, a reading marked as one. */
export const controlLines = (controls: readonly AppControlReading[]) =>
  controls.map((control) => `- ${control.id} (${control.label}): ${control.value ? JSON.stringify(control.value) : 'nothing'}${control.settable ? `; set to ${control.accepts}` : '; a reading'}${control.does ? `. ${control.does}` : ''}`).join('\n');
