'use client';

/**
 * The frame every page of the app sits in: the sidebar, with a row for each
 * feature that has a page, and the chat. A new feature is in the nav the moment
 * it exists. This file is yours.
 */
import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { AppLayout } from 'rift-ds/components/AppLayout/AppLayout';
import { AppToolbar } from 'rift-ds/components/AppToolbar/AppToolbar';
import { Breadcrumb } from 'rift-ds/components/Breadcrumb/Breadcrumb';
import { useApp } from 'rift-ds/app/client';
import { AppControlsProvider } from 'rift-ds/behaviors/AppControls';
import { ReaderFocusProvider } from 'rift-ds/chat';
import { app } from '../../features';
import { InPageLink } from '../blocks/inPage';
import { ChatMount } from '../chat/ChatMount';
import { CrumbProvider, useOpenCrumb } from './crumb';

const SECTIONS = [
  { category: app.name, items: [{ key: 'home', label: 'Home', icon: 'home', href: '/' }, ...app.features.flatMap(({ id, label, icon, path }) => (path ? [{ key: id, label, icon: icon ?? 'article', href: path }] : []))] },
  {
    category: app.assistant,
    items: [
      { key: 'activity', label: 'Activity', icon: 'history', href: '/activity' },
      { key: 'permissions', label: 'Permissions', icon: 'shield_person', href: '/permissions' },
    ],
  },
];

export function AppFrame({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  /* The chat follows what a person ticks, highlights or opens anywhere in here, on every page, with nothing to wire per page. */
  return (
    /* Every control on screen registers here (the library's own do it themselves), so the assistant can set any of them. */
    <AppControlsProvider>
      <ReaderFocusProvider page={pathname}>
        <CrumbProvider>
          <Frame>{children}</Frame>
        </CrumbProvider>
      </ReaderFocusProvider>
    </AppControlsProvider>
  );
}

function Frame({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { state } = useApp();
  const crumb = useOpenCrumb();
  const active = SECTIONS.flatMap((section) => section.items).find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));
  return (
    <>
      <AppLayout
        theme="inherit"
        sections={SECTIONS}
        activeKey={active?.key}
        logoText={app.name}
        profile={state ? { name: state.person.name } : undefined}
        /* The bar holds the page's place, and on a phone the button that opens the sidebar. */
        toolbar={
          <AppToolbar
            leading={
              <Breadcrumb
                linkComponent={InPageLink}
                /* With a record open the trail starts at its list, so both fit a phone's bar. The sidebar holds the app's name. */
                items={[...(crumb && active ? [] : [{ label: app.name }]), ...(active ? [{ label: active.label, href: pathname === active.href ? '#' : active.href }] : []), ...(crumb ? [{ label: crumb }] : [])]}
              />
            }
          />
        }
      >
        {children}
      </AppLayout>
      {/* Beside the shell, not inside it: changing the shell's mode redraws what the shell holds, and the chat must keep its place and what was said. */}
      <ChatMount />
    </>
  );
}
