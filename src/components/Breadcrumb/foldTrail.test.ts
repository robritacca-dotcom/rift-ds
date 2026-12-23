import { describe, expect, it } from 'vitest';
import { foldTrail } from './foldTrail';

/* Widths of Customers, Zenith Systems, ORD-1010425 and Task chair; the ellipsis is 40. */
const TRAIL = [80, 160, 120, 90];

describe('foldTrail', () => {
  it('folds nothing while everything fits', () => {
    expect(foldTrail(TRAIL, 40, 450)).toEqual({ count: 0, first: false });
  });

  it('folds the middle from the start, keeping the first level and the current page', () => {
    expect(foldTrail(TRAIL, 40, 400)).toEqual({ count: 1, first: false });
    expect(foldTrail(TRAIL, 40, 220)).toEqual({ count: 2, first: false });
  });

  it('drops the first level to its icon as soon as its label costs the current page any width', () => {
    expect(foldTrail(TRAIL, 40, 205, 0, true)).toEqual({ count: 2, first: true });
  });

  it('keeps a first level with no icon until the current page would be too narrow to read', () => {
    const long = [80, 160, 300];
    expect(foldTrail(long, 40, 240)).toEqual({ count: 1, first: false });
    expect(foldTrail(long, 40, 180)).toEqual({ count: 1, first: true });
  });

  it('folds at least what maxItems asks for, and never the only level', () => {
    expect(foldTrail(TRAIL, 40, 900, 2)).toEqual({ count: 2, first: false });
    expect(foldTrail([300], 40, 100)).toEqual({ count: 0, first: false });
  });
});
