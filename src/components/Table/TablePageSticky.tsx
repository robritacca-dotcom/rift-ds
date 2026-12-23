'use client';

import { useCallback, useState } from 'react';
import { usePageSticky } from '../../behaviors/pageSticky';

/** Holds the table drawn just before it against the page's scroll: the one part of `stickyToPage` that measures, so Table itself stays server-renderable. It draws nothing. */
export const TablePageSticky = ({ foot }: { foot: boolean }) => {
  const [table, setTable] = useState<HTMLTableElement | null>(null);
  const seat = useCallback((node: HTMLSpanElement | null) => setTable((node?.previousElementSibling as HTMLTableElement | null) ?? null), []);
  usePageSticky(table, { head: true, foot });
  return <span ref={seat} hidden />;
};
