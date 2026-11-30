/**
 * Paces a throttled requestAnimationFrame loop to a whole number of the
 * display's own ticks, so every frame is held for the same number of
 * refreshes on any screen.
 *
 * A loop that draws slower than the display (a shader held to 30fps, a
 * slow spin) used to ask "has my interval, less some slack, passed?". That
 * question has a fixed threshold in milliseconds, and where it falls between
 * two display ticks depends on the refresh rate: a threshold with room on
 * both sides at 60 and 120Hz landed 1.5ms after a tick at 144Hz. A
 * timestamp that wobbled by that much then drew a tick early, so frames
 * were held for four refreshes, then five, then four: an uneven cadence,
 * which on anything that moves reads as judder.
 *
 * The pacer learns the display's tick from the loop's own timestamps (the
 * usual short gap between two callbacks, since a missed frame only ever
 * makes a gap longer), rounds the wanted interval to the nearest whole
 * number of ticks, and puts the threshold half a tick before that one: as
 * far from both neighbours as it can be, at every refresh rate. Until it
 * has seen enough callbacks to know the tick it falls back to the interval
 * less MOTION_SHADER_FRAME_SLACK_MS.
 *
 * Call `due(now, last, interval)` once in every callback, with the
 * callback's timestamp and the timestamp of the last frame drawn; draw when
 * it says true. One pacer per loop.
 */
import { MOTION_SHADER_FRAME_SLACK_MS } from '../tokens/motion';

/** How many recent gaps the tick is read from. */
const SAMPLES = 24;
/** Gaps needed before the tick is trusted. */
const MIN_SAMPLES = 6;
/** The gaps a real display produces, in ms: 30Hz at the slow end, 360Hz at the fast. */
const SLOWEST_TICK_MS = 1000 / 30 + 2;
const FASTEST_TICK_MS = 1000 / 360 - 0.5;

/** The refresh rates displays ship at. A measured tick within SNAP of one is taken to be exactly it. */
const COMMON_RATES_HZ = [30, 48, 50, 60, 72, 75, 90, 100, 120, 144, 165, 180, 200, 240, 300, 360];
const SNAP = 0.04;

/**
 * The display's tick, from recent gaps between callbacks. A missed frame
 * makes a gap two or three ticks long, so the single-tick gaps are the
 * cluster at the short end: the middle of the gaps near the lower quartile.
 * The middle, not the shortest, because timestamps wobble and the shortest
 * gap is a tick less two wobbles.
 */
function tickFrom(gaps: number[]) {
  const sorted = [...gaps].sort((a, b) => a - b);
  const base = sorted[Math.floor(sorted.length / 4)];
  const singles = sorted.filter((gap) => gap >= base * 0.5 && gap <= base * 1.5);
  const measured = singles[Math.floor(singles.length / 2)];
  for (const hz of COMMON_RATES_HZ) {
    const exact = 1000 / hz;
    if (Math.abs(measured - exact) / exact <= SNAP) return exact;
  }
  return measured;
}

export type FramePacer = {
  /** Whether a frame is due at `now`, given the last was drawn at `last`, for a loop that wants one every `interval` ms. */
  due: (now: number, last: number, interval: number) => boolean;
};

export function createFramePacer(): FramePacer {
  const gaps: number[] = [];
  let next = 0;
  let previous = 0;
  let tick = 0;

  const learn = (now: number) => {
    const gap = now - previous;
    previous = now;
    /* A gap outside what a display produces is a stall or a hidden tab, and
       says nothing about the tick. */
    if (gap < FASTEST_TICK_MS || gap > SLOWEST_TICK_MS) return;
    gaps[next] = gap;
    next = (next + 1) % SAMPLES;
    if (gaps.length >= MIN_SAMPLES) tick = tickFrom(gaps);
  };

  return {
    due(now, last, interval) {
      learn(now);
      const elapsed = now - last;
      if (tick === 0) return elapsed >= interval - MOTION_SHADER_FRAME_SLACK_MS;
      const ticks = Math.max(1, Math.round(interval / tick));
      return elapsed >= (ticks - 0.5) * tick;
    },
  };
}
