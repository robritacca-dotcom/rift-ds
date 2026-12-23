import React from 'react';
import { mirrorClass } from '../../behaviors/direction';

/** A level's icon, before its label. */
export const CrumbIcon = ({ name }: { name?: React.ReactNode }) =>
  typeof name === 'string' && name ? (
    <span className={`ds-breadcrumb__icon material-symbols-rounded ${mirrorClass(name)}`} aria-hidden="true">
      {name}
    </span>
  ) : name ? (
    <span className="ds-breadcrumb__icon ds-breadcrumb__icon--mark" aria-hidden="true">
      {name}
    </span>
  ) : null;
