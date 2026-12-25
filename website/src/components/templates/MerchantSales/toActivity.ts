"use client";

import { createContext } from "react";

/** The host's Activity page: where it is, and how to open one change on it by the change's id, and whether that change can still sensibly be undone. The Rift demo gives it; the template has no such page. */
export const ToActivityContext = createContext<{ page: { title: string; path: string }; open: (change: string) => boolean | void; undoable: (change: string) => boolean } | null>(null);
