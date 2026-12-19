'use client';

import { AppShell, PRODUCT_NAME } from '../../components/blocks/AppShell';
import { AppActivityPanel } from '../../components/blocks/AppActivity';

export function Activity() {
  return (
    <AppShell activeKey="activity" breadcrumb={[{ label: PRODUCT_NAME, href: '/' }, { label: 'Activity' }]} title="Activity" description="Every change, newest first: what it was, who made it and through what.">
      <AppActivityPanel />
    </AppShell>
  );
}
