import { describe, expect, it } from 'vitest';
import { createFramePacer } from './framePacer';

const THIRTY = 1000 / 30;

/** A deterministic wobble of up to `amount` ms either way. */
const wobble = (i: number, amount: number) => Math.sin(i * 12.9898) * amount;

/** Runs a loop at `hz` with wobbling timestamps and returns how many display ticks each frame was held for. */
function holds(hz: number, interval: number, jitter: number, frames = 1200) {
  const tick = 1000 / hz;
  const pacer = createFramePacer();
  const held: number[] = [];
  let last = 0;
  let lastIndex = 0;
  for (let i = 1; i <= frames; i++) {
    const now = i * tick + wobble(i, jitter);
    if (!pacer.due(now, last, interval)) continue;
    held.push(i - lastIndex);
    last = now;
    lastIndex = i;
  }
  /* The opening frames run on the fallback gate, before the tick is known. */
  return held.slice(8);
}

describe('createFramePacer', () => {
  it.each([
    [60, 2],
    [90, 3],
    [120, 4],
    [144, 5],
    [100, 3],
    [240, 8],
  ])('holds every 30fps frame for the same number of ticks at %iHz', (hz, ticks) => {
    const held = holds(hz, THIRTY, Math.min(2, (1000 / hz) * 0.2));
    expect(held.length).toBeGreaterThan(50);
    expect(new Set(held)).toEqual(new Set([ticks]));
  });

  it('draws every tick when the interval is the display own', () => {
    expect(new Set(holds(60, 1000 / 60, 2))).toEqual(new Set([1]));
  });

  it('halves a fast display for a 60fps loop', () => {
    expect(new Set(holds(144, 1000 / 60, 1.2))).toEqual(new Set([2]));
  });

  it('keeps the tick it learned through a stall', () => {
    const pacer = createFramePacer();
    const tick = 1000 / 144;
    let now = 0;
    let last = 0;
    for (let i = 0; i < 40; i++) {
      now += tick;
      if (pacer.due(now, last, THIRTY)) last = now;
    }
    now += 900;
    expect(pacer.due(now, last, THIRTY)).toBe(true);
    last = now;
    const held: number[] = [];
    let count = 0;
    for (let i = 0; i < 60; i++) {
      now += tick;
      count += 1;
      if (pacer.due(now, last, THIRTY)) {
        held.push(count);
        count = 0;
        last = now;
      }
    }
    expect(new Set(held)).toEqual(new Set([5]));
  });
});
