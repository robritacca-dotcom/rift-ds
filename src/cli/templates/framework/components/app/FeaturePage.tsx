'use client';

/**
 * A feature's page, drawn from what the feature declares: a table of its records
 * and a button for each action. It is a starting point that always works, so a
 * new feature has a page at once; replace it with your own design whenever you
 * like. `useAppRecords` and `AppActionButton` are all that page needs.
 */
import Link from 'next/link';
import { Badge } from 'rift-ds/components/Badge/Badge';
import { Banner } from 'rift-ds/components/Banner/Banner';
import { DescriptionList } from 'rift-ds/components/DescriptionList/DescriptionList';
import { EmptyState } from 'rift-ds/components/EmptyState/EmptyState';
import { PageHeader } from 'rift-ds/components/PageHeader/PageHeader';
import { Skeleton } from 'rift-ds/components/Skeleton/Skeleton';
import { Stack } from 'rift-ds/components/Stack/Stack';
import { Table } from 'rift-ds/components/Table/Table';
import { writeValue, type AppFeature } from 'rift-ds/app';
import { AppActionButton, useAppRecords } from 'rift-ds/app/client';
import { useCrumb } from './crumb';

/* The fields to show: all but the record's own name, which leads. */
function shape(feature: AppFeature) {
  const [entity] = feature.records;
  const fields = Object.entries(entity.fields).filter(([key, field]) => !field.hidden && key !== 'name');
  const actions = feature.actions.filter((action) => action.entity === entity.id);
  return { entity, fields, makes: actions.filter((action) => action.standalone), changes: actions.filter((action) => !action.standalone) };
}

export function FeaturePage({ feature }: { feature: AppFeature }) {
  const { entity, fields, makes, changes } = shape(feature);
  const { records, error } = useAppRecords(entity.id);
  return (
    <Stack gap="500">
      <PageHeader
        title={feature.label}
        description={feature.about}
        actions={makes.map((action) => (
          <AppActionButton key={action.id} action={action.id} label={action.label} size="compact" iconLeft={action.icon} />
        ))}
      />
      {error ? <Banner variant="error" title={error} /> : null}
      {records === null && !error ? <Skeleton variant="rectangular" height="240px" /> : null}
      {records?.length === 0 ? <EmptyState icon={feature.icon} title={`No ${entity.many} yet`} /> : null}
      {records?.length ? (
        <Table
          caption={feature.label}
          captionHidden
          bordered
          columns={[{ key: 'name', header: 'Name', rowHeader: true }, ...fields.map(([key, field]) => ({ key, header: field.label })), { key: 'actions', header: 'Actions' }]}
          rows={records.map((record) => ({
            id: record.id,
            cells: {
              name: <Link href={`${feature.path}/${record.id}`}>{entity.name(record.values, record.id)}</Link>,
              ...Object.fromEntries(fields.map(([key, field]) => [key, field.options ? <Badge key={key} label={writeValue(field, record.values[key])} /> : writeValue(field, record.values[key])])),
              actions: changes.slice(0, 1).map((action) => <AppActionButton key={action.id} action={action.id} records={[record.id]} label={action.label} size="compact" variant="secondary" tone="neutral" />),
            },
          }))}
        />
      ) : null}
    </Stack>
  );
}

/** One record's page. The chat knows which one is open from the address alone. */
export function RecordPage({ feature, id }: { feature: AppFeature; id: string }) {
  const { entity, fields, changes } = shape(feature);
  const { records, error } = useAppRecords(entity.id);
  const record = records?.find((row) => row.id === id);
  useCrumb(record && entity.name(record.values, record.id));
  if (error) return <Banner variant="error" title={error} />;
  if (!records) return <Skeleton variant="rectangular" height="240px" />;
  if (!record) return <EmptyState icon={feature.icon} title={`That ${entity.one} is not here`} />;
  return (
    <Stack gap="500">
      <PageHeader
        title={entity.name(record.values, record.id)}
        actions={changes.map((action) => (
          <AppActionButton key={action.id} action={action.id} records={[record.id]} label={action.label} size="compact" variant="secondary" tone={action.destructive ? 'destructive' : 'neutral'} iconLeft={action.icon} />
        ))}
      />
      <DescriptionList items={fields.map(([key, field]) => ({ term: field.label, details: writeValue(field, record.values[key]) }))} />
    </Stack>
  );
}
