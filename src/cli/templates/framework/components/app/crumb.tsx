'use client';

/** What a page adds to the end of the breadcrumb: the record or the agent that is open. This file is yours. */
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

const CrumbContext = createContext<{ crumb: string | null; setCrumb: (crumb: string | null) => void }>({ crumb: null, setCrumb: () => {} });

export function CrumbProvider({ children }: { children: ReactNode }) {
  const [crumb, setCrumb] = useState<string | null>(null);
  return <CrumbContext.Provider value={{ crumb, setCrumb }}>{children}</CrumbContext.Provider>;
}

/** The crumb the page in view has added. */
// eslint-disable-next-line react-refresh/only-export-components
export const useOpenCrumb = () => useContext(CrumbContext).crumb;

/** Adds a crumb for as long as the page shows it; none while it is null. */
// eslint-disable-next-line react-refresh/only-export-components
export function useCrumb(label: string | null | undefined) {
  const { setCrumb } = useContext(CrumbContext);
  useEffect(() => {
    setCrumb(label ?? null);
    return () => setCrumb(null);
  }, [label, setCrumb]);
}
