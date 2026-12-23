'use client';

import React from 'react';
import { pressRowLink } from '../../behaviors/pressRowLink';

/** A Table row whose press follows the link in its row header: the one part of `rowLinks` that needs a handler, so Table itself stays server-renderable. */
export const TableLinkRow = (props: React.ComponentPropsWithoutRef<'tr'>) => (
  <tr {...props} onClick={(event) => pressRowLink(event, '.ds-table__cell--row-header :is(a, button)')} />
);
