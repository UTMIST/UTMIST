"use client";

import Footer from "./footer";

export function SiteFooter({
  redesignEnabled = false,
}: {
  redesignEnabled?: boolean;
}) {
  return <Footer variant={redesignEnabled ? "redesign" : "legacy"} />;
}
