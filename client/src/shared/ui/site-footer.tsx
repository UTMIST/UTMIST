"use client";

import Footer from "./footer";
import type { SiteSocialLink } from "@/shared/lib";

export function SiteFooter({
  redesignEnabled = false,
  socialLinks,
}: {
  redesignEnabled?: boolean;
  socialLinks: readonly SiteSocialLink[];
}) {
  return <Footer variant={redesignEnabled ? "redesign" : "legacy"} socialLinks={socialLinks} />;
}
