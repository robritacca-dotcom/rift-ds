import { Suspense, type ReactNode } from 'react';
import { AppFrame } from '../../components/app/AppFrame';

/* The frame reads the address, which Next knows only once the page is asked for: the boundary lets everything else be built ahead. */
export default function AppPagesLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense>
      <AppFrame>{children}</AppFrame>
    </Suspense>
  );
}
