/**
 * The permissions block: a list of agents, your own and each one connected over
 * MCP, and behind each row what it may do with every action, as Blocked, Ask
 * first or Always allow. It lists nothing itself: the rows are your app's features (rift-ds/app), read from
 * the route at /api/app, which `npx rift-ds init app --ai` writes.
 */

import { Permissions } from './Permissions';

export default function PermissionsPage() {
  return <Permissions />;
}
