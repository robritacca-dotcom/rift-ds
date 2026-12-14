'use client';

import { useMemo, useState, type ReactNode } from 'react';
import {
  AppSidebar,
  type AppSidebarFooterButton,
  type AppSidebarProps,
  type AppSidebarSection,
} from '../components/AppSidebar/AppSidebar';
import type { DrillMenuEntry } from '../components/DrillMenu/DrillMenu';
import type { EntitySwitcherAction } from '../components/EntitySwitcher/EntitySwitcher';
import { PixelAvatar } from '../components/PixelAvatar/PixelAvatar';
import { ThreadHistory } from '../components/ThreadHistory/ThreadHistory';
import type { ThreadPanelProfile, ThreadPanelProps } from '../components/ThreadPanel/ThreadPanel';
import { useChatWidget } from './context';
import { useRailSeat } from './rail-seat';

/** The signed-in person at the rail's foot: ThreadPanel's profile, plus the account's menu AppSidebar draws. */
export interface ChatThreadsProfile extends ThreadPanelProfile {
  /** The account's menu, such as its settings and signing out. Given, the profile row is AppSidebar's account card (an EntitySwitcher holding this account and these commands), as on an app rail, and it keeps its mark on the collapsed rail. */
  actions?: EntitySwitcherAction[];
}

export interface ChatThreadsProps {
  /** Set when a custom `threads` slot seats this rail in the widget's slide-over sheet, where it draws itself expanded; the built-in rail takes its form from the widget. */
  overlay: boolean;
  /** Closes that sheet; a no-op elsewhere. */
  close: () => void;
  /** The brand row's mark. Defaults to a generated pixel avatar seeded by `logoText`. */
  logo?: ReactNode;
  /** The brand row's text, beside the mark while the rail is expanded. */
  logoText?: string;
  /** The signed-in person, shown at the rail's foot; with `actions`, an account card that opens the account's menu. */
  profile?: ChatThreadsProfile;
  /** Rendered in the rail's footer above the profile row: a theme toggle, a link out. Fades out while the rail is collapsed. */
  footerSlot?: ReactNode;
  /**
   * Let the reader fold the projects, each labelled history group and the
   * host's `sections` under their headings. Every section starts open.
   * @default false
   */
  collapsibleSections?: boolean;
  /** Controlled list of folded sections: `projects`, then each group or section by `id` (else its heading). */
  collapsedSections?: string[];
  /** Sections folded at first (uncontrolled), keyed as `collapsedSections` is. */
  defaultCollapsedSections?: string[];
  /** Fires with the new list of folded sections. */
  onCollapsedSectionsChange?: (collapsedSections: string[]) => void;
  /** Rendered below the profile row, such as a full-width Button back to an index. It fades out while the rail is collapsed. */
  footerAction?: ReactNode;
  /** A button at the rail's foot, below the profile: full width when expanded, icon-only with a tooltip when collapsed (AppSidebar's `footerButton`). */
  footerButton?: AppSidebarFooterButton;
  /** Rendered in the rail's footer while it is collapsed, in `footerSlot`'s place: the same controls at their smallest, stacked on the rail's axis, crossfading with the full form. */
  collapsedFooterSlot?: ReactNode;
  /**
   * The host's own sections after the history, in AppSidebar's shape, as the
   * app rail takes them: a section of setting rows (Appearance) seated at the
   * rail's foot with `placement: 'end'`, whose rows open their choices as a
   * dropdown from the row with an item's `subNav: 'menu'` (or in the side
   * panel beside the rail without it) and drill in on the drawer.
   */
  sections?: AppSidebarSection[];
  /** Rows above the sections in the drawer, in DrillMenu's shape, such as a workspace switcher that drills into its choices. */
  drawerTopEntries?: DrillMenuEntry[];
  /** Rows after the sections in the drawer, in DrillMenu's shape. */
  drawerBottomEntries?: DrillMenuEntry[];
  /**
   * Whether the rail can collapse to its icon strip.
   * @default true
   */
  collapsible?: boolean;
  /**
   * Whether the rail starts expanded. Defaults to `false`: it starts
   * collapsed to its icon strip. The drawer, and a rail that is not
   * `collapsible`, always show expanded.
   */
  defaultExpanded?: boolean;
  /** Accessible name of the history inside the rail. */
  historyLabel?: string;
  /** Accessible name of the rail's navigation landmark. */
  railLabel?: string;
  /**
   * The words the rail writes, merged over their English defaults: the
   * spoken pin and status text ("Pinned", "Working"…), each row's menu
   * trigger ("Thread options"), the rename field ("Rename thread"), the
   * projects heading and its add button ("Projects", "New project"), and the
   * collapse toggle ("Collapse the panel", "Expand the panel", which reach
   * the rail; `railLabels` wins over them). The history's own name is
   * `historyLabel`.
   */
  threadPanelLabels?: Pick<
    ThreadPanelProps,
    | 'statusLabels'
    | 'pinnedLabel'
    | 'threadMenuLabel'
    | 'renameLabel'
    | 'projectsLabel'
    | 'newProjectLabel'
    | 'collapseLabel'
    | 'expandLabel'
  >;
  /**
   * The words the rail's shell writes, merged over AppSidebar's English
   * defaults: the collapse toggle, the drawer's close button ("Close
   * navigation"), its menu and back rows ("Menu", "Back to …", "… overview")
   * and the profile's more button ("Profile options").
   */
  railLabels?: Pick<
    AppSidebarProps,
    'collapseLabel' | 'expandLabel' | 'closeLabel' | 'menuLabel' | 'drawerBackLabel' | 'drawerOverviewLabel' | 'profileMoreLabel'
  >;
  /** The rows of each thread's menu, by action; a key left out keeps its English. Defaults to "Pin", "Unpin", "Rename" and "Delete". */
  actionLabels?: Partial<Record<'pin' | 'unpin' | 'rename' | 'delete', string>>;
}

/**
 * The built-in session-history rail: an AppSidebar over the provider's
 * thread lifecycle (`useThreads`), so a chat's rail has the app rail's
 * shell, sizes, side panel and drawer, and only its content is its own.
 * New chat leads, the projects follow as a section with an add action, the
 * history is a section's content (ThreadHistory, the rows ThreadPanel
 * draws), and the host's `sections` come after. The widget seats it and
 * says which form its room allows: the rail beside the conversation, or
 * the drawer over the widget, opened from the header's menu button.
 */
export function ChatThreads({
  overlay,
  close,
  logo,
  logoText,
  profile,
  footerSlot,
  footerAction,
  footerButton,
  collapsibleSections = false,
  collapsedSections: controlledCollapsedSections,
  defaultCollapsedSections,
  onCollapsedSectionsChange,
  collapsedFooterSlot,
  sections: hostSections,
  drawerTopEntries,
  drawerBottomEntries,
  collapsible = true,
  defaultExpanded = false,
  historyLabel = 'Chat history',
  railLabel = 'Chats',
  threadPanelLabels,
  railLabels,
  actionLabels,
}: ChatThreadsProps) {
  const { threads } = useChatWidget();
  const seat = useRailSeat();
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [ownCollapsedSections, setOwnCollapsedSections] = useState<string[]>(() => defaultCollapsedSections ?? []);
  const collapsedSections = controlledCollapsedSections ?? ownCollapsedSections;
  const setCollapsedSections = (next: string[]) => {
    if (controlledCollapsedSections === undefined) setOwnCollapsedSections(next);
    onCollapsedSectionsChange?.(next);
  };
  const hasProjects = threads.projects.length > 0;
  const projectsLabel = threadPanelLabels?.projectsLabel ?? 'Projects';

  /* The lifecycle writes each row's menu in English; the labels are
     relabelled here by action id, so the ids the menu reports stay the ones
     `runAction` reads. Pin and unpin share an id, so the thread's own pin
     state says which word it wears. */
  const groups = useMemo(() => {
    if (!actionLabels) return threads.groups;
    return threads.groups.map((group) => ({
      ...group,
      threads: group.threads.map((thread) =>
        thread.actions
          ? {
              ...thread,
              actions: thread.actions.map((action) => {
                const key = action.id === 'pin' ? (thread.pinned ? 'unpin' : 'pin') : action.id;
                const label = actionLabels[key as keyof typeof actionLabels];
                return label === undefined ? action : { ...action, label };
              }),
            }
          : thread
      ),
    }));
  }, [threads.groups, actionLabels]);

  /* A rail outside the widget's seat in a sheet of its own (a custom slot)
     has nowhere to collapse to. */
  const fixedOpen = !seat && overlay;

  const sections: AppSidebarSection[] = [
    {
      items: [
        {
          key: 'new-chat',
          icon: 'edit_square',
          label: threads.newThreadLabel,
          onClick: () => {
            threads.startNew();
            close();
          },
        },
      ],
    },
    ...(hasProjects
      ? [
          {
            id: 'projects',
            category: projectsLabel,
            action: {
              label: threadPanelLabels?.newProjectLabel ?? 'New project',
              icon: 'add',
              onClick: threads.createProject,
            },
            items: threads.projects.map((project) => ({
              key: `project-${project.id}`,
              label: project.label,
              ...(project.icon ? { icon: project.icon } : { pixelAvatar: project.pixelAvatar ?? project.id }),
              value: project.meta,
              href: project.href,
              onClick: () => {
                threads.selectProject(project.id);
                close();
              },
            })),
          },
        ]
      : []),
    {
      items: [],
      content: ({ closeDrawer }) => (
        <ThreadHistory
          aria-label={historyLabel}
          statusLabels={threadPanelLabels?.statusLabels}
          pinnedLabel={threadPanelLabels?.pinnedLabel}
          threadMenuLabel={threadPanelLabels?.threadMenuLabel}
          renameLabel={threadPanelLabels?.renameLabel}
          groups={groups}
          activeThreadId={threads.activeThreadId}
          onThreadSelect={(id) => {
            threads.select(id);
            closeDrawer();
            close();
          }}
          onThreadAction={threads.runAction}
          renamingThreadId={threads.renamingId ?? undefined}
          onThreadRename={threads.rename}
          onRenameCancel={() => threads.setRenamingId(null)}
          collapsibleSections={collapsibleSections}
          collapsedSections={collapsedSections}
          onCollapsedSectionsChange={setCollapsedSections}
        />
      ),
    },
    ...(hostSections ?? []),
  ];

  return (
    <AppSidebar
      aria-label={railLabel}
      id={seat?.id}
      className="ds-chat-widget__history"
      fixed={false}
      responsive={seat?.form ?? 'rail'}
      layout={seat?.layout}
      showMobileTrigger={false}
      drawerOpen={seat?.drawerOpen ?? false}
      onDrawerOpenChange={seat?.setDrawerOpen}
      subNav="panel"
      defaultPanelOpen={false}
      foldForPanel
      collapsible={collapsible && !fixedOpen}
      expanded={expanded}
      onExpandedChange={setExpanded}
      logo={logo ?? <PixelAvatar name={logoText ?? railLabel} />}
      logoText={logoText ?? ''}
      sections={sections}
      activeKey={threads.activeProjectId ? `project-${threads.activeProjectId}` : undefined}
      collapsibleSections={collapsibleSections}
      collapsedSections={collapsedSections}
      onCollapsedSectionsChange={setCollapsedSections}
      collapseLabel={threadPanelLabels?.collapseLabel ?? 'Collapse the panel'}
      expandLabel={threadPanelLabels?.expandLabel ?? 'Expand the panel'}
      {...railLabels}
      profile={profile ? { name: profile.name, email: profile.meta, avatar: profile.avatar, actions: profile.actions } : undefined}
      footerSlot={footerSlot}
      collapsedFooterSlot={collapsedFooterSlot}
      footerAction={footerAction}
      footerButton={footerButton}
      drawerTopEntries={drawerTopEntries}
      drawerBottomEntries={drawerBottomEntries}
    />
  );
}
