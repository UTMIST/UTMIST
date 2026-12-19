import { Suspense, type ReactNode } from "react";
import { ReviewerWorkspaceNav } from "@/features/recruitment/components/reviewer/ReviewerWorkspaceNav";

export default function ApplicantsLayout({ children }: { children: ReactNode }) {
  return (
    <div data-ui-tone="light" className="mx-auto w-full max-w-[1440px] font-eigen-body max-[769px]:[.mobile-navbar~&]:mt-15 lg:grid lg:grid-cols-[minmax(270px,24.375%)_minmax(0,1fr)] lg:grid-rows-[auto_auto_1fr]">
      <Suspense fallback={null}>
        <ReviewerWorkspaceNav />
      </Suspense>
      {children}
    </div>
  );
}
