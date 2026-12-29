'use client';

/**
 * A feature's page, drawn from what the feature declares: a table of its records,
 * a card each on a phone, and a button for each action a record can take. It is a starting point that always works, so a
 * new feature has a page at once; replace it with your own design whenever you
 * like. `useAppRecords` and `AppActionButton` are all that page needs.
 */
import { Badge } from 'rift-ds/components/Badge/Badge';
import { Banner } from 'rift-ds/components/Banner/Banner';
import { DataTable } from 'rift-ds/components/DataTable/DataTable';
import { DescriptionList } from 'rift-ds/components/DescriptionList/DescriptionList';
import { EmptyState } from 'rift-ds/components/EmptyState/EmptyState';
import { PageHeader } from 'rift-ds/components/PageHeader/PageHeader';
import { Skeleton } from 'rift-ds/components/Skeleton/Skeleton';
import { Stack } from 'rift-ds/components/Stack/Stack';
import { writeValue, type ActionRecord, type AppAction, type AppFeature } from 'rift-ds/app';
import { AppActionButton, useAppRecords } from 'rift-ds/app/client';
import { useCrumb } from './crumb';

/* A row as the table reads it: each field as the record holds it, so a column sorts by its value (a price as a number, a date as a date); a cell writes it in words. */
type Row = { id: string; values: Record<string, string | number | boolean | null> };
const raw = (value: unknown): string | number | boolean | null => (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean' ? value : value == null ? null : String(value));

/* The fields to show: all but the record's own name, which leads. */
function shape(feature: AppFeature) {
  const [entity] = feature.records;
  const fields = Object.entries(entity.fields).filter(([key, field]) => !field.hidden && key !== 'name');
  const actions = feature.actions.filter((action) => action.entity === entity.id);
  return { entity, fields, makes: actions.filter((action) => action.standalone), changes: actions.filter((action) => !action.standalone) };
}

/* Whether an action is worth offering on a record: not when it is certain to leave it alone ("already archived").
   A `skip` that reads what the person has yet to fill in cannot be certain, so its action stays. */
const applies = (action: AppAction, record: ActionRecord) =>
  (action.skip.length > 1 && Object.keys(action.params).length > 0) || !action.skip(record.values, {});

export function FeaturePage({ feature }: { feature: AppFeature }) {
  const { entity, fields, makes, changes } = shape(feature);
  const { records, error } = useAppRecords(entity.id);
  const byId = new Map(records?.map((record) => [record.id, record]));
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
        /* Each row opens its record. On a phone a row is a card, so its fields and its buttons are all in reach.
           The table's own controls are on: its search, a sort on every column and a tick on every row. Each registers itself
           with the app, so the assistant and a connected agent can search and sort it, and "archive these" means the ticked rows. */
        <DataTable
          caption={feature.label}
          phoneLayout="stack"
          searchable
          selectable
          rowHref={(row) => `${feature.path}/${row.id}`}
          columns={[
            { key: 'name', header: 'Name', rowHeader: true, sortable: true },
            ...fields.map(([key, field]) => ({
              key,
              header: field.label,
              sortable: true,
              render: (row: Row) => (field.options ? <Badge label={writeValue(field, row.values[key])} /> : writeValue(field, row.values[key])),
            })),
            ...(changes.length
              ? [
                  {
                    key: 'actions',
                    header: 'Actions',
                    filterable: false,
                    hideable: false,
                    render: (row: Row) => (
                      <Stack direction="row" gap="200" wrap>
                        {changes
                          .filter((action) => applies(action, byId.get(row.id)!))
                          .map((action) => (
                            <AppActionButton key={action.id} action={action.id} records={[row.id]} label={action.label} size="compact" variant="secondary" tone="neutral" />
                          ))}
                      </Stack>
                    ),
                  },
                ]
              : []),
          ]}
          rows={records.map((record) => ({
            id: record.id,
            values: { name: entity.name(record.values, record.id), ...Object.fromEntries(fields.map(([key]) => [key, raw(record.values[key])])) },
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
        actions={changes.filter((action) => applies(action, record)).map((action) => (
          <AppActionButton key={action.id} action={action.id} records={[record.id]} label={action.label} size="compact" variant="secondary" tone={action.destructive ? 'destructive' : 'neutral'} iconLeft={action.icon} />
        ))}
      />
      <DescriptionList items={fields.map(([key, field]) => ({ term: field.label, details: writeValue(field, record.values[key]) }))} />
    </Stack>
  );
}
