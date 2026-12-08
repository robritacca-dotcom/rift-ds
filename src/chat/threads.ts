'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  ThreadPanelGroup,
  ThreadPanelProject,
  ThreadPanelThread,
  ThreadPanelThreadAction,
} from '../components/ThreadPanel/ThreadPanel';
import type { ThreadTab } from '../components/ThreadTabs/ThreadTabs';
import type { ChatSnapshot, ChatState } from './useChat';
import { MOTION_THREAD_NAMING_DELAY_MS } from '../tokens/motion';

/* ============================================
   The thread lifecycle.

   The widget's history rail and tab strip are visual staging over this
   state machine: a thread is born from the first utterance (not from the
   New chat button), lands at the top of the home group already shimmering,
   and gets its name a beat later; the overflow menu renames inline, deletes,
   and pins (which moves the row into the leading Pinned group); tabs hold
   thread ids, a fresh thread arrives with one, and closing the last tab
   returns to the greeting. One rule keeps every entry point honest: no
   utterance means no active thread.

   Switching a thread or a tab moves the selection, never the transcript:
   the widget shows one conversation, and the rail says which the visitor
   is "in". A host that keeps real conversations per thread either wires
   the callbacks below to its own store or turns on `keepConversations`,
   which holds each thread's conversation in memory and swaps it in when
   the thread is selected.
   ============================================ */

/**
 * How long the shimmer runs after the first utterance before the name
 * "arrives". Paced like a fast title-generation call, not a UI transition,
 * so it is a schedule rather than a motion token.
 */
export const THREAD_NAMING_DELAY_MS = MOTION_THREAD_NAMING_DELAY_MS;

/** The words the thread engine writes into its state, each with an English default. */
export interface ThreadsLabels {
  /** The row menu's pin action. Defaults to "Pin". */
  pin?: string;
  /** The row menu's unpin action. Defaults to "Unpin". */
  unpin?: string;
  /** The row menu's rename action. Defaults to "Rename". */
  rename?: string;
  /** The row menu's delete action. Defaults to "Delete". */
  delete?: string;
  /** A new project's name, given its ordinal. Defaults to "New project <n>". */
  newProject?: (index: number) => string;
  /** A new project's meta line. Defaults to "now". */
  newProjectMeta?: string;
}

export interface ThreadsOptions {
  /** The history to start from. The groups' labels are the host's. */
  groups?: ThreadPanelGroup[];
  /** The projects section, when the rail shows one. */
  projects?: ThreadPanelProject[];
  /** The group pinned threads move into. Created on first pin when absent. */
  pinnedGroup?: string;
  /** The group a new thread is born into. Defaults to the first non-pinned group. */
  homeGroup?: string;
  /**
   * The name a new thread gets once its shimmer resolves. Called with the
   * thread's ordinal and the text of the utterance that started it; a host
   * with a real title generator returns a promise.
   */
  nameThread?: (index: number, firstMessage: string) => string | Promise<string>;
  /** How long the naming shimmer runs. */
  namingDelayMs?: number;
  /** Offer pin and unpin in each row's menu, and keep the pinned group. */
  pins?: boolean;
  /** Keep each row's detail anatomy (description, status, icon, meta). Off strips rows to bare titles. */
  details?: boolean;
  /**
   * Keep each thread's conversation for as long as the page is open:
   * selecting a thread (or its tab) shows that thread's turns again, and
   * the model is handed its history, so it remembers what was said. Off,
   * switching moves only the selection. Nothing is stored past a reload.
   */
  keepConversations?: boolean;
  /** The label of the New chat row and tab. */
  newThreadLabel?: string;
  /** The row actions' names and a new project's name and meta, merged over their English defaults. */
  labels?: ThreadsLabels;
  /** Called when a thread is selected, so a host can load its conversation. */
  onSelect?: (threadId: string) => void;
  onRename?: (threadId: string, title: string) => void;
  onDelete?: (threadId: string) => void;
  onPin?: (threadId: string, pinned: boolean) => void;
}

/** The thread lifecycle, shaped for ThreadPanel and ThreadTabs. */
export interface ThreadsState {
  /** The groups to hand ThreadPanel, shaped by the pins and details options. */
  groups: ThreadPanelGroup[];
  /** The selected thread, or '' on the greeting screen. */
  activeThreadId: string;
  /** Select a thread (and open its tab). */
  select: (threadId: string) => void;
  /** Back to the greeting: resets the conversation and deselects. */
  startNew: () => void;
  remove: (threadId: string) => void;
  rename: (threadId: string, title: string) => void;
  togglePin: (threadId: string) => void;
  /** The thread whose row is showing the inline rename editor. */
  renamingId: string | null;
  setRenamingId: (threadId: string | null) => void;
  /** Each row's overflow menu: pin or unpin (when pins are on), rename, delete. */
  actionsFor: (thread: ThreadPanelThread) => ThreadPanelThreadAction[];
  /** Run a row action by id: 'pin', 'rename' or 'delete'. */
  runAction: (threadId: string, actionId: string) => void;
  projects: ThreadPanelProject[];
  activeProjectId: string | undefined;
  selectProject: (projectId: string) => void;
  createProject: () => void;
  /** The open sessions, for ThreadTabs. Resolved live from the groups. */
  tabs: ThreadTab[];
  closeTab: (threadId: string) => void;
  newThreadLabel: string;
}

const DEFAULT_LABELS: Required<ThreadsLabels> = {
  pin: 'Pin',
  unpin: 'Unpin',
  rename: 'Rename',
  delete: 'Delete',
  newProject: (index) => `New project ${index}`,
  newProjectMeta: 'now',
};

const DEFAULT_NAMES = ['New conversation'];

/**
 * The thread lifecycle over a conversation. `chat` is the state from
 * `useChat` (the provider passes its own); the hook watches whether the
 * conversation has an utterance to decide when a thread is born and when
 * the selection clears.
 */
export function useThreads(
  chat: Pick<ChatState, 'turns' | 'live' | 'reset'> & Partial<Pick<ChatState, 'snapshot' | 'restore'>>,
  options: ThreadsOptions = {}
): ThreadsState {
  const {
    keepConversations = false,
    pins = true,
    details = true,
    namingDelayMs = THREAD_NAMING_DELAY_MS,
    newThreadLabel = 'New chat',
    pinnedGroup = 'Pinned',
    onSelect,
    onRename,
    onDelete,
    onPin,
  } = options;
  const labelsOption = options.labels;
  const labels = useMemo(() => ({ ...DEFAULT_LABELS, ...labelsOption }), [labelsOption]);
  const nameThreadOption = options.nameThread;
  const nameThread = useMemo(
    () =>
      nameThreadOption ??
      ((index: number, _firstMessage: string) => DEFAULT_NAMES[index % DEFAULT_NAMES.length]),
    [nameThreadOption]
  );
  const initialGroups = options.groups ?? [];
  const homeGroup =
    options.homeGroup ??
    initialGroups.find((group) => group.label !== pinnedGroup)?.label ??
    'Recent';

  const [groups, setGroups] = useState<ThreadPanelGroup[]>(initialGroups);
  const [activeThreadId, setActiveThreadId] = useState('');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  /* The host's projects follow its option on every render, so the rail's
     toggle can hide or show them; only the projects a visitor creates are
     held in state. */
  const [addedProjects, setAddedProjects] = useState<ThreadPanelProject[]>([]);
  const projects = useMemo(
    () => [...(options.projects ?? []), ...addedProjects],
    [options.projects, addedProjects]
  );
  const [pickedProjectId, setActiveProjectId] = useState<string | undefined>(undefined);
  const activeProjectId = projects.some((project) => project.id === pickedProjectId)
    ? pickedProjectId
    : projects[0]?.id;
  const [openTabs, setOpenTabs] = useState<string[]>([]);

  /* The naming simulation's clockwork: a sequence for fresh ids, a cursor
     into the name source, and the pending timers so deleting a still-naming
     thread (or unmounting) cancels its reveal. */
  const threadSeq = useRef(0);
  const nameCursor = useRef(0);
  const projectSeq = useRef(0);
  const namingTimers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  useEffect(() => {
    const timers = namingTimers.current;
    return () => timers.forEach((timer) => clearTimeout(timer));
  }, []);

  /* The conversation behind each thread, when the host keeps them: saved as
     the visitor leaves a thread and handed back when they return. A ref,
     since nothing renders from it. */
  const turnsRef = useRef(chat.turns);
  useEffect(() => {
    turnsRef.current = chat.turns;
  }, [chat.turns]);
  const conversations = useRef(new Map<string, ChatSnapshot>());
  /* Set while a selection swaps the conversation in, so an empty restore
     is not read as the conversation ending. */
  const switchingRef = useRef(false);
  const { snapshot, restore } = chat;
  const keeping = keepConversations && snapshot != null && restore != null;

  const updateThread = useCallback(
    (id: string, patch: (thread: ThreadPanelThread) => ThreadPanelThread) => {
      setGroups((current) =>
        current.map((group) => ({
          ...group,
          threads: group.threads.map((thread) => (thread.id === id ? patch(thread) : thread)),
        }))
      );
    },
    []
  );

  /* A thread is born from the first utterance: the row lands at the top of
     the home group already shimmering, and its title arrives a beat later. */
  const beginThread = useCallback(() => {
    threadSeq.current += 1;
    const id = `thread-${threadSeq.current}`;
    setGroups((current) => {
      const hasHome = current.some((group) => group.label === homeGroup);
      const withHome = hasHome ? current : [...current, { label: homeGroup, threads: [] }];
      return withHome.map((group) =>
        group.label === homeGroup
          ? { ...group, threads: [{ id, title: newThreadLabel, pending: true }, ...group.threads] }
          : group
      );
    });
    setActiveThreadId(id);
    setOpenTabs((tabs) => (tabs.includes(id) ? tabs : [...tabs, id]));
    const ordinal = nameCursor.current;
    nameCursor.current += 1;
    const firstMessage = turnsRef.current.find((turn) => turn.role === 'user')?.text ?? '';
    const timer = setTimeout(async () => {
      namingTimers.current.delete(id);
      const title = await nameThread(ordinal, firstMessage);
      updateThread(id, () => ({ id, title }));
    }, namingDelayMs);
    namingTimers.current.set(id, timer);
  }, [homeGroup, nameThread, namingDelayMs, newThreadLabel, updateThread]);

  /* No utterance means no active thread. The greeting screen deselects the
     rail whether it arrived via New chat, a reset, or a deleted thread, and
     the first utterance sent with nothing selected is what creates the
     pending row. Transition-guarded so merely selecting a thread while the
     greeting shows keeps its pill. */
  const hasUtterance = chat.turns.length > 0 || chat.live !== null;
  const hadUtteranceRef = useRef(hasUtterance);
  const birthingRef = useRef(false);
  useEffect(() => {
    const had = hadUtteranceRef.current;
    hadUtteranceRef.current = hasUtterance;
    if (switchingRef.current) {
      switchingRef.current = false;
      birthingRef.current = false;
      return;
    }
    if (hasUtterance && activeThreadId === '') {
      if (!birthingRef.current) {
        birthingRef.current = true;
        beginThread();
      }
    } else {
      birthingRef.current = false;
      if (!hasUtterance && had && activeThreadId !== '') {
        setActiveThreadId('');
        setRenamingId(null);
      }
    }
  }, [hasUtterance, activeThreadId, beginThread]);

  const { reset } = chat;
  /* Keep the conversation on screen under the thread it belongs to. */
  const saveActive = useCallback(() => {
    if (keeping && activeThreadId !== '') conversations.current.set(activeThreadId, snapshot());
  }, [keeping, activeThreadId, snapshot]);

  const startNew = useCallback(() => {
    if (keeping) {
      saveActive();
      /* A restore, not a reset: the turns now held by the saved thread keep
         their file previews. */
      restore({ turns: [], history: [] });
    } else {
      reset();
    }
    setActiveThreadId('');
    setRenamingId(null);
  }, [keeping, saveActive, restore, reset]);

  /* Selecting a thread, from the rail or its tab, moves the pill, opens (or
     revisits) the session's tab, and settles an unread row to idle. */
  const select = useCallback(
    (id: string) => {
      if (keeping && id !== activeThreadId) {
        saveActive();
        switchingRef.current = true;
        restore(conversations.current.get(id) ?? { turns: [], history: [] });
      }
      setActiveThreadId(id);
      setOpenTabs((tabs) => (tabs.includes(id) ? tabs : [...tabs, id]));
      updateThread(id, (thread) =>
        thread.status === 'unread' ? { ...thread, status: 'idle' } : thread
      );
      onSelect?.(id);
    },
    [keeping, activeThreadId, saveActive, restore, onSelect, updateThread]
  );

  const remove = useCallback(
    (id: string) => {
      const timer = namingTimers.current.get(id);
      if (timer != null) {
        clearTimeout(timer);
        namingTimers.current.delete(id);
      }
      setGroups((current) =>
        current.map((group) => ({
          ...group,
          threads: group.threads.filter((thread) => thread.id !== id),
        }))
      );
      conversations.current.delete(id);
      setOpenTabs((tabs) => tabs.filter((tab) => tab !== id));
      setRenamingId((renaming) => (renaming === id ? null : renaming));
      if (activeThreadId === id) {
        /* The open conversation went with its thread: back to the greeting. */
        setActiveThreadId('');
        reset();
      }
      onDelete?.(id);
    },
    [activeThreadId, onDelete, reset]
  );

  const rename = useCallback(
    (id: string, title: string) => {
      updateThread(id, (thread) => ({ ...thread, title }));
      setRenamingId(null);
      onRename?.(id, title);
    },
    [onRename, updateThread]
  );

  /* Pinning moves the thread into the leading Pinned group; unpinning
     returns it to the top of the home group. */
  const togglePin = useCallback(
    (id: string) => {
      let nowPinned = false;
      setGroups((current) => {
        let moved: ThreadPanelThread | undefined;
        let wasPinned = false;
        const stripped = current.map((group) => ({
          ...group,
          threads: group.threads.filter((thread) => {
            if (thread.id !== id) return true;
            moved = thread;
            wasPinned = Boolean(thread.pinned);
            return false;
          }),
        }));
        const taken = moved as ThreadPanelThread | undefined;
        if (!taken) return current;
        nowPinned = !wasPinned;
        const hasPinned = stripped.some((group) => group.label === pinnedGroup);
        const withPinned =
          hasPinned || wasPinned ? stripped : [{ label: pinnedGroup, threads: [] }, ...stripped];
        return withPinned.map((group) => {
          if (!wasPinned && group.label === pinnedGroup) {
            return { ...group, threads: [...group.threads, { ...taken, pinned: true }] };
          }
          if (wasPinned && group.label === homeGroup) {
            return { ...group, threads: [{ ...taken, pinned: undefined }, ...group.threads] };
          }
          return group;
        });
      });
      onPin?.(id, nowPinned);
    },
    [homeGroup, onPin, pinnedGroup]
  );

  /* Closing a tab closes the session view, never the thread: the history
     keeps the row. Closing the active tab moves to a neighbour; closing the
     last one returns to the greeting. */
  const closeTab = useCallback(
    (id: string) => {
      const index = openTabs.indexOf(id);
      setOpenTabs((tabs) => tabs.filter((tab) => tab !== id));
      if (activeThreadId === id) {
        const neighbour = openTabs[index + 1] ?? openTabs[index - 1];
        if (neighbour) select(neighbour);
        else startNew();
      }
    },
    [activeThreadId, openTabs, select, startNew]
  );

  const selectProject = useCallback((id: string) => setActiveProjectId(id), []);
  const createProject = useCallback(() => {
    projectSeq.current += 1;
    const id = `project-${projectSeq.current}`;
    const index = projectSeq.current;
    setAddedProjects((list) => [...list, { id, label: labels.newProject(index), meta: labels.newProjectMeta }]);
    setActiveProjectId(id);
  }, [labels]);

  const actionsFor = useCallback(
    (thread: ThreadPanelThread): ThreadPanelThreadAction[] =>
      pins
        ? [
            { id: 'pin', label: thread.pinned ? labels.unpin : labels.pin, icon: 'keep' },
            { id: 'rename', label: labels.rename, icon: 'edit' },
            { id: 'delete', label: labels.delete, icon: 'delete', destructive: true },
          ]
        : [
            { id: 'rename', label: labels.rename, icon: 'edit' },
            { id: 'delete', label: labels.delete, icon: 'delete', destructive: true },
          ],
    [pins, labels]
  );

  const runAction = useCallback(
    (threadId: string, actionId: string) => {
      if (actionId === 'rename') setRenamingId(threadId);
      else if (actionId === 'delete') remove(threadId);
      else if (actionId === 'pin') togglePin(threadId);
    },
    [remove, togglePin]
  );

  /* The rail's render shape follows the options: pins off folds the pinned
     group back into the home group, details off strips the rows to bare
     titles, and each row carries its menu. */
  const shapedGroups = useMemo(() => {
    let shaped = groups;
    if (!pins) {
      const pinned = shaped.find((group) => group.label === pinnedGroup)?.threads ?? [];
      shaped = shaped
        .filter((group) => group.label !== pinnedGroup)
        .map((group) =>
          group.label === homeGroup
            ? {
                ...group,
                threads: [
                  ...pinned.map((thread) => ({ ...thread, pinned: undefined })),
                  ...group.threads,
                ],
              }
            : group
        );
    }
    return shaped.map((group) => ({
      ...group,
      threads: group.threads.map((thread) => {
        const row = details
          ? thread
          : { ...thread, description: undefined, status: undefined, icon: undefined, meta: undefined };
        return { ...row, actions: actionsFor(thread) };
      }),
    }));
  }, [groups, pins, pinnedGroup, homeGroup, details, actionsFor]);

  /* The strip's tabs resolve live from the history, so a rename or the
     naming shimmer's reveal flows straight into the label. */
  const tabs = useMemo<ThreadTab[]>(() => {
    const byId = new Map<string, ThreadPanelThread>();
    for (const group of groups) for (const thread of group.threads) byId.set(thread.id, thread);
    return openTabs.flatMap((id) => {
      const thread = byId.get(id);
      return thread
        ? [{ id, label: thread.title, icon: 'chat_bubble', status: details ? thread.status : undefined }]
        : [];
    });
  }, [openTabs, groups, details]);

  return {
    groups: shapedGroups,
    activeThreadId,
    select,
    startNew,
    remove,
    rename,
    togglePin,
    renamingId,
    setRenamingId,
    actionsFor,
    runAction,
    projects,
    activeProjectId,
    selectProject,
    createProject,
    tabs,
    closeTab,
    newThreadLabel,
  };
}
