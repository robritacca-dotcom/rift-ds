'use client';

/**
 * The app's first page: a card for each feature that has a page, so a new one is
 * here the moment it exists. This file is yours: put what a person should see
 * first in its place.
 */
import { Banner } from 'rift-ds/components/Banner/Banner';
import { Card } from 'rift-ds/components/Card/Card';
import { Grid } from 'rift-ds/components/Grid/Grid';
import { Icon } from 'rift-ds/components/Icon/Icon';
import { PageHeader } from 'rift-ds/components/PageHeader/PageHeader';
import { Stack } from 'rift-ds/components/Stack/Stack';
import { useApp } from 'rift-ds/app/client';
import { app } from '../../features';

export default function HomePage() {
  /* Why the app cannot be used, when it cannot: nobody is signed in, or sign-in is not set up yet. */
  const { error } = useApp();
  return (
    <Stack gap="500">
      <PageHeader title={app.name} />
      {error ? <Banner variant="error" title={error} /> : null}
      <Grid columns={3} minColumnWidth="16rem">
        {app.features.map(({ id, label, icon, path }) =>
          path ? (
            <Card key={id} title={label} href={path}>
              <Icon name={icon ?? 'article'} size="1200" tone="neutral" />
            </Card>
          ) : null
        )}
      </Grid>
    </Stack>
  );
}
