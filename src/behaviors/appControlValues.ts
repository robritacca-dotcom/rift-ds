/**
 * The values an app control takes (`AppControls.tsx`), as plain data and one
 * check, with no React, so a browser and a route hold a value to the same
 * rule. Every value travels as a string: a choice, a number written out, a
 * short text, or a list joined with commas.
 */

/** What a control accepts: a closed list of choices, a whole number in a range, a short text, or a list of items (from a closed set, when `of` is given). */
export type AppControlValues =
  | readonly string[]
  | { kind: 'number'; min: number; max: number }
  | { kind: 'text'; maxLength: number }
  | { kind: 'list'; max: number; of?: readonly string[] };

/** The longest text or choice any control may carry, whatever it declares. A list is bounded by its `max` items instead, so a selection of every row can be set back. */
export const APP_CONTROL_MAX_VALUE = 2000;

/** A name with its case, spaces and hyphens set aside: "Full width" and "full-width" are one. */
const plain = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');

/** The items of a list value, trimmed, empties dropped. */
export const listItems = (value: string) =>
  value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

/** Why a value does not fit a control's values, or null when it does. */
export function checkControlValue(values: AppControlValues, value: unknown): string | null {
  if (typeof value !== 'string') return 'The value must be text.';
  const isList = !Array.isArray(values) && (values as { kind: string }).kind === 'list';
  if (!isList && value.length > APP_CONTROL_MAX_VALUE) return `The value is over ${APP_CONTROL_MAX_VALUE} characters.`;
  if (Array.isArray(values)) return values.includes(value) ? null : `Choose one of: ${values.join(', ')}.`;
  const shape = values as Exclude<AppControlValues, readonly string[]>;
  if (shape.kind === 'number') {
    const number = Number(value);
    return Number.isInteger(number) && number >= shape.min && number <= shape.max ? null : `Give a whole number from ${shape.min} to ${shape.max}.`;
  }
  if (shape.kind === 'text') return value.trim() && value.length <= shape.maxLength ? null : `Give a text of 1 to ${shape.maxLength} characters.`;
  const items = listItems(value);
  if (items.length > shape.max) return `Give at most ${shape.max} items.`;
  const unknown = shape.of ? items.filter((item) => !shape.of!.includes(item)) : [];
  return unknown.length ? `Not one of the items: ${unknown.slice(0, 5).join(', ')}.` : null;
}

/**
 * A control's values in a line, for a model or an agent: "compact | default", "a number from 1 to 12".
 * A choice the screen calls something else carries that name (`inset ("Modern")`), so a person can ask for what they see.
 */
export function describeControlValues(values: AppControlValues, valueLabel?: (value: string) => string): string {
  if (Array.isArray(values)) {
    return values
      .map((value: string) => {
        const name = valueLabel?.(value) ?? value;
        return plain(name) === plain(value) ? value : `${value} (${JSON.stringify(name)})`;
      })
      .join(' | ');
  }
  const shape = values as Exclude<AppControlValues, readonly string[]>;
  if (shape.kind === 'number') return `a whole number from ${shape.min} to ${shape.max}`;
  if (shape.kind === 'text') return `a text of up to ${shape.maxLength} characters`;
  return shape.of && shape.of.length <= 40 ? `a comma list of up to ${shape.max} of: ${shape.of.join(', ')}` : `a comma list of up to ${shape.max} items`;
}
