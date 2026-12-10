/**
 * The overlap layout: where each of a set of intervals sits when some of them
 * share time. The one algorithm behind both directions of a schedule: the time
 * grid's columns (events side by side in a day) and the people timeline's
 * lanes (bars stacked in a person's row).
 *
 * 1. Sort by start, longer first on a tie.
 * 2. Split into clusters: runs of intervals joined by overlap, directly or
 *    through others. Intervals in different clusters never affect each
 *    other's width, so a lone 4 pm meeting stays full width beside a busy
 *    morning.
 * 3. Within a cluster, each interval takes the first lane free at its start.
 *    The cluster's lane count is the most lanes any of its intervals needed.
 * 4. Each interval then spans rightward across every following lane that
 *    holds nothing overlapping it, so a short event beside a long one fills
 *    the room the long one leaves (the way a desk calendar reads).
 *
 * Pure, no DOM; tested in lanes.test.ts.
 */

import { overlaps, type Interval } from "./time";

export interface LaneInput extends Interval {
  id: string;
}

export interface LanePlacement {
  id: string;
  /** The lane the interval starts in, from 0. */
  lane: number;
  /** How many lanes it covers, from its own rightward (1 at least). */
  span: number;
  /** Lanes in its cluster: the denominator a column layout divides by. */
  lanes: number;
  /** Which cluster it belongs to, in start order. */
  cluster: number;
}

export interface LaneLayout {
  placements: Map<string, LanePlacement>;
  /** The most lanes any cluster needed: a row's height in a stacked layout. */
  maxLanes: number;
}

export function layoutLanes(items: LaneInput[]): LaneLayout {
  const sorted = [...items]
    .filter((i) => i.end > i.start)
    .sort((a, b) => a.start - b.start || b.end - a.end || a.id.localeCompare(b.id));

  const placements = new Map<string, LanePlacement>();
  let maxLanes = 0;
  let clusterIndex = -1;
  let cluster: LaneInput[] = [];
  let clusterEnd = -Infinity;

  const settle = () => {
    if (cluster.length === 0) return;
    clusterIndex += 1;
    // Lane ends: the end of the last interval placed in each lane.
    const laneEnds: number[] = [];
    const laneOf = new Map<string, number>();
    for (const item of cluster) {
      let lane = laneEnds.findIndex((end) => end <= item.start);
      if (lane === -1) lane = laneEnds.length;
      laneEnds[lane] = item.end;
      laneOf.set(item.id, lane);
    }
    const lanes = laneEnds.length;
    maxLanes = Math.max(maxLanes, lanes);
    for (const item of cluster) {
      const lane = laneOf.get(item.id)!;
      let span = 1;
      while (lane + span < lanes) {
        const next = lane + span;
        const blocked = cluster.some((other) => laneOf.get(other.id) === next && overlaps(other, item));
        if (blocked) break;
        span += 1;
      }
      placements.set(item.id, { id: item.id, lane, span, lanes, cluster: clusterIndex });
    }
    cluster = [];
  };

  for (const item of sorted) {
    if (item.start >= clusterEnd) settle();
    cluster.push(item);
    clusterEnd = cluster.length === 1 ? item.end : Math.max(clusterEnd, item.end);
  }
  settle();

  return { placements, maxLanes };
}
