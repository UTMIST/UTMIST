import { Suspense, type ReactNode } from "react";
import { ReviewerWorkspaceNav } from "@/features/recruitment/components/reviewer/ReviewerWorkspaceNav";
import "@/features/recruitment/components/reviewer/reviewer-workspace.css";

export default function ApplicantsLayout({ children }: { children: ReactNode }) {
  return (
    <div data-ui-tone="light" className="reviewer-workspace-layout mx-auto w-full max-w-[1440px] flex-1 font-eigen-body max-[769px]:[.mobile-navbar~&]:mt-15 lg:grid lg:grid-rows-[auto_auto_1fr]">
      <Suspense fallback={null}>
        <ReviewerWorkspaceNav />
      </Suspense>
      {children}
    </div>
  );
}
