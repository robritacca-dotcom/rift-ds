import { describe, expect, it } from 'vitest';
import { checkControlValue, describeControlValues, listItems } from './appControlValues';

describe('app control values', () => {
  it('holds a choice to its list', () => {
    expect(checkControlValue(['compact', 'default'], 'compact')).toBeNull();
    expect(checkControlValue(['compact', 'default'], 'tiny')).toMatch(/Choose one of/);
  });
  it('holds a number to its range', () => {
    expect(checkControlValue({ kind: 'number', min: 1, max: 4 }, '3')).toBeNull();
    expect(checkControlValue({ kind: 'number', min: 1, max: 4 }, '5')).toMatch(/from 1 to 4/);
    expect(checkControlValue({ kind: 'number', min: 1, max: 4 }, '2.5')).toMatch(/whole number/);
  });
  it('holds a text to its length, and refuses an empty one', () => {
    expect(checkControlValue({ kind: 'text', maxLength: 5 }, 'hello')).toBeNull();
    expect(checkControlValue({ kind: 'text', maxLength: 5 }, 'hello!')).toMatch(/1 to 5/);
    expect(checkControlValue({ kind: 'text', maxLength: 5 }, '  ')).toMatch(/1 to 5/);
  });
  it('holds a list to its size and its items', () => {
    expect(listItems(' a, b ,,c ')).toEqual(['a', 'b', 'c']);
    expect(checkControlValue({ kind: 'list', max: 2, of: ['a', 'b', 'c'] }, 'a,b')).toBeNull();
    expect(checkControlValue({ kind: 'list', max: 2, of: ['a', 'b', 'c'] }, 'a,b,c')).toMatch(/at most 2/);
    expect(checkControlValue({ kind: 'list', max: 2, of: ['a', 'b'] }, 'z')).toMatch(/Not one of the items: z/);
    expect(checkControlValue({ kind: 'list', max: 2 }, '')).toBeNull();
  });
  it('refuses anything but text', () => {
    expect(checkControlValue(['a'], 1)).toMatch(/must be text/);
  });
  it('says what a control accepts in a line', () => {
    expect(describeControlValues(['open', 'closed'])).toBe('open | closed');
    expect(describeControlValues({ kind: 'number', min: 1, max: 9 })).toBe('a whole number from 1 to 9');
  });
  it('gives a choice the name the screen has for it, when that differs', () => {
    const names: Record<string, string> = { flush: 'Classic', 'full-width': 'Full width', dark: 'Dark' };
    expect(describeControlValues(['flush', 'full-width', 'dark'], (value) => names[value])).toBe('flush ("Classic") | full-width | dark');
  });
});
