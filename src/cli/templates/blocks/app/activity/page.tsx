/**
 * The activity block: every change made to the app's records, by day, with who
 * made it and through what. Nothing writes to it by hand: each change your app's
 * features make (rift-ds/app) is a line here, read from the route at /api/app,
 * which `npx rift-ds init app --ai` writes.
 */

import { Activity } from './Activity';

export default function ActivityPage() {
  return <Activity />;
}
