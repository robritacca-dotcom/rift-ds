"use client";

import { PageHeader } from "rift-ds/components/PageHeader/PageHeader";
import { Stack } from "rift-ds/components/Stack/Stack";
import { usePermissionsPage } from "../../../../../../src/cli/templates/blocks/components/blocks/AppPermissions";

/** Every agent, Rift AI first, and what each may do: the permissions block over the hospital's own app. */
export default function HospitalPermissionsPage() {
  const { title, actions, content } = usePermissionsPage({ mcpPath: "/api/demos/hospital/mcp" });
  return (
    <Stack gap="500">
      <PageHeader title={title} actions={actions} />
      {content}
    </Stack>
  );
}
