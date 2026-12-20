import { createContext } from 'react';

/**
 * The seat an app shell keeps for a detail panel: an empty element at the far
 * end of its page, under its bar and before a docked chat. AppLayout draws it
 * and hands it down here; a Drawer with `layout="docked"` renders into it, so
 * opening one takes room from the page rather than covering the shell. Null
 * outside a shell, and until the shell has mounted.
 */
export const ShellSeatContext = createContext<HTMLElement | null>(null);
