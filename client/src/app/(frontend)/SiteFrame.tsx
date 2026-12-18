"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import {
  Navbar, SiteFooter, ScrollToTop, HideOnEigenAI, WebRedesignProvider,
} from "@/shared/ui/client";

// A shared layout survives client-side navigation. Keep the recruitment
// override limited to the current route, even when leaving the portal.
export function SiteFrame({ children, redesign, recruitment }: {
  children: ReactNode;
  redesign: boolean;
  recruitment: boolean;
}) {
  const pathname = usePathname();
  const enabled = redesign || (recruitment && /^\/(careers|apply|applicants)(?:\/|$)/.test(pathname));
  return (
    <>
      <HideOnEigenAI><Navbar redesignEnabled={enabled} /></HideOnEigenAI>
      <WebRedesignProvider enabled={enabled}>{children}</WebRedesignProvider>
      <HideOnEigenAI><SiteFooter redesignEnabled={enabled} /></HideOnEigenAI>
      {!enabled && <ScrollToTop />}
    </>
  );
}
