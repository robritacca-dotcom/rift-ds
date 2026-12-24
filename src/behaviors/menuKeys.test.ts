import { describe, expect, it } from 'vitest';
import { insideSubMenu, menuKey, menuLevel } from './menuKeys';

const entries = [
  { label: 'Rename' },
  { type: 'separator' },
  { type: 'group', label: 'Move', items: [{ label: 'Move to', children: [{ label: 'Inbox', disabled: true }, { label: 'Archive' }, { label: 'Trash' }] }, { label: 'Pin', disabled: true }] },
  { label: 'Delete' },
];
const go = (path: number[], ...keys: string[]) =>
  keys.reduce((now, key) => {
    const next = menuKey(key, entries, now);
    return next && 'path' in next ? next.path : now;
  }, path);

describe('menuKey', () => {
  it('walks a level past what is disabled, and stops at its ends', () => {
    expect(go([], 'ArrowDown', 'ArrowDown', 'ArrowDown')).toEqual([3]);
    expect(go([3], 'ArrowDown')).toEqual([3]);
    expect(go([], 'ArrowUp')).toEqual([3]);
    expect(go([3], 'Home')).toEqual([0]);
  });

  it('enters a sub-menu at its first enabled item, by arrow or by Enter, and steps back out', () => {
    expect(go([1], 'ArrowRight')).toEqual([1, 1]);
    expect(go([1], 'Enter')).toEqual([1, 1]);
    expect(go([1], 'ArrowRight', 'End')).toEqual([1, 2]);
    expect(go([1, 2], 'ArrowLeft')).toEqual([1]);
    expect(go([1, 2], 'Escape')).toEqual([1]);
    expect(insideSubMenu([1, 2], [1])).toBe(true);
    expect(insideSubMenu([1], [1])).toBe(false);
  });

  it('activates the item it is on, at either level, and leaves the rest to the menu', () => {
    expect(menuKey('Enter', entries, [0])).toEqual({ activate: { label: 'Rename' } });
    expect(menuKey(' ', entries, [1, 1])).toEqual({ activate: { label: 'Archive' } });
    expect(menuLevel<{ label: string }>(entries, [1, 1]).map((item) => item.label)).toEqual(['Inbox', 'Archive', 'Trash']);
    expect(menuKey('Escape', entries, [0])).toBeNull();
    expect(menuKey('ArrowRight', entries, [0])).toBeNull();
    expect(menuKey('Tab', entries, [0])).toBeNull();
  });
});
