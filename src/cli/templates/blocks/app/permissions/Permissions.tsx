'use client';

import { AppShell, PRODUCT_NAME } from '../../components/blocks/AppShell';
import { usePermissionsPage } from '../../components/blocks/AppPermissions';
import { InPageLinks } from '../../components/blocks/inPage';

export function Permissions() {
  const { title, crumb, description, actions, content } = usePermissionsPage();
  return (
    <InPageLinks>
      <AppShell
        activeKey="permissions"
        breadcrumb={[{ label: PRODUCT_NAME, href: '/' }, { label: 'Permissions', href: '#' }, ...(crumb ? [{ label: crumb }] : [])]}
        title={title}
        description={description}
        actions={actions}
      >
        {content}
      </AppShell>
    </InPageLinks>
  );
}
