"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import type { SiteSocialLink } from "@/shared/lib";
import {
  Navbar, SiteFooter, ScrollToTop, HideOnEigenAI, WebRedesignProvider,
} from "@/shared/ui/client";

// A shared layout survives client-side navigation. Keep the recruitment
// override limited to the current route, even when leaving the portal.
export function SiteFrame({ children, redesign, recruitment, socialLinks }: {
  children: ReactNode;
  redesign: boolean;
  recruitment: boolean;
  socialLinks: readonly SiteSocialLink[];
}) {
  const pathname = usePathname();
  const enabled = redesign || (recruitment && /^\/(careers|apply|applicants)(?:\/|$)/.test(pathname));
  return (
    <div className={pathname === "/applicants" || pathname === "/applicants/positions" ? "flex min-h-dvh flex-col [&>footer]:mt-auto" : "contents"}>
      <HideOnEigenAI><Navbar redesignEnabled={enabled} /></HideOnEigenAI>
      <WebRedesignProvider enabled={enabled}>{children}</WebRedesignProvider>
      <HideOnEigenAI><SiteFooter redesignEnabled={enabled} socialLinks={socialLinks} /></HideOnEigenAI>
      {!enabled && <ScrollToTop />}
    </div>
  );
}
