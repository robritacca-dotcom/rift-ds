'use client';

import { PageHeader } from 'rift-ds/components/PageHeader/PageHeader';
import { Stack } from 'rift-ds/components/Stack/Stack';
import { useCrumb } from '../../../components/app/crumb';
import { usePermissionsPage } from '../../../components/blocks/AppPermissions';

/** Every agent, your own first, and what each may do: a row for each action of each feature. */
export default function PermissionsPage() {
  const { title, crumb, description, actions, content } = usePermissionsPage();
  useCrumb(crumb);
  return (
    <Stack gap="500">
      <PageHeader title={title} description={description} actions={actions} />
      {content}
    </Stack>
  );
}
