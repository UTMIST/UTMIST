import type { Metadata } from "next";
import Script from "next/script";
import { VercelToolbar } from "@vercel/toolbar/next";
import "../globals.css";
import { isRecruitmentPreviewEnabled, isWebRedesignEnabled } from "@/shared/lib/server";
import {
  Navbar,
  SiteFooter,
  ScrollToTop,
  HideOnEigenAI,
  WebRedesignProvider,
} from "@/shared/ui/client";
import { Toaster } from "react-hot-toast";

// Default metadata for frontend routes; individual pages can override it.
export const metadata: Metadata = {
  title: "UTMIST",
    icons: {
    icon: "/UTMIST.ico",
  },
  description: "University of Toronto Machine Intelligence Student Team",
};

// Frontend shell; EigenAI supplies its own navigation and footer.
export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const redesignEnabled = await isWebRedesignEnabled();
  const recruitmentEnabled = redesignEnabled && await isRecruitmentPreviewEnabled();
  // Vercel injects its own toolbar on Preview deployments.
  const showLocalToolbar =
    process.env.NODE_ENV === "development" &&
    process.env.VERCEL_ENV !== "production";

  return (
    <html lang="en">
      <head>
        <Script
          src="https://cloud.umami.is/script.js"
          data-website-id="b8823fc7-2a15-4942-af06-bf179b7fac1a"
        />
      </head>
      <body className="antialiased">
        <HideOnEigenAI>
          <Navbar redesignEnabled={redesignEnabled} recruitmentEnabled={recruitmentEnabled} />
        </HideOnEigenAI>
        <WebRedesignProvider enabled={redesignEnabled}>{children}</WebRedesignProvider>
        <HideOnEigenAI>
          <SiteFooter redesignEnabled={redesignEnabled} />
        </HideOnEigenAI>
        {!redesignEnabled && <ScrollToTop />}
        <Toaster />
        {showLocalToolbar && <VercelToolbar />}
      </body>
    </html>
  );
}
