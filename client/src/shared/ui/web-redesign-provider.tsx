"use client";

import { createContext, useContext, type ReactNode } from "react";

const WebRedesignContext = createContext(false);

/** Reuse the frontend layout's server decision on pages that render on the client. */
export function WebRedesignProvider({ enabled, children }: { enabled: boolean; children: ReactNode }) {
  return <WebRedesignContext value={enabled}>{children}</WebRedesignContext>;
}

export function useWebRedesign() {
  return useContext(WebRedesignContext);
}
