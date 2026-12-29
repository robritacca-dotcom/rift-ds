import { Suspense, type ReactNode } from 'react';
import { AppFrame } from '../../components/app/AppFrame';

/* The frame reads the address, which Next knows only once the page is asked for: the outer boundary lets everything else be built ahead. The page has a boundary of its own inside the frame, so a page that arrives after the shell is waited for where it goes, and the shell around it stays on screen. */
export default function AppPagesLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense>
      <AppFrame>
        <Suspense>{children}</Suspense>
      </AppFrame>
    </Suspense>
  );
}
