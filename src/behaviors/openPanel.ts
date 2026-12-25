'use client';

/**
 * The panel open beside the page, told to whoever follows the reader.
 *
 * A panel that is part of the app shell (a Drawer with `layout="docked"`)
 * calls `useOpenPanel` with its title while it is open; a chat that follows the
 * reader provides `OpenPanelContext` (rift-ds/chat's ReaderFocusProvider) and
 * hears it, so the note over the composer names what is open with no host
 * wiring one up by hand, as `tickedRows.ts` does for ticks. A host that knows
 * the record's id says more with `useReaderRecord`, which stands over this.
 * Outside a provider the hook does nothing.
 */
import { createContext, useContext, useEffect, useRef } from 'react';

/** Hears each panel: what it is called while it is open, or null once it is closed or gone. `owner` tells two panels apart. */
export type OpenPanelListener = (owner: object, label: string | null) => void;

export const OpenPanelContext = createContext<OpenPanelListener | null>(null);

/** Reports an open panel by its title. Pass null while it is closed. */
export function useOpenPanel(label: string | null) {
  const listen = useContext(OpenPanelContext);
  const owner = useRef({});
  useEffect(() => {
    listen?.(owner.current, label || null);
  }, [listen, label]);
  useEffect(() => {
    const key = owner.current;
    return () => listen?.(key, null);
  }, [listen]);
}
