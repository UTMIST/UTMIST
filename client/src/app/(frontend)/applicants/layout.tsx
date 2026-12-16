import { Suspense, type ReactNode } from "react";
import { ReviewerWorkspaceNav } from "@/features/recruitment/components/reviewer/ReviewerWorkspaceNav";

export default function ApplicantsLayout({ children }: { children: ReactNode }) {
  return (
    <div data-ui-tone="light" className="mx-auto max-w-[1440px] font-eigen-body max-[769px]:[.mobile-navbar~&]:mt-15 lg:grid lg:grid-cols-[minmax(270px,24.375%)_minmax(0,1fr)] lg:grid-rows-[auto_auto_1fr]">
      <div className="px-5 pt-4 empty:hidden lg:z-10 lg:col-start-2 lg:row-start-1 lg:w-fit lg:px-9 xl:px-[68px]">
        <Suspense fallback={<div className="h-[54px]" />}>
          <ReviewerWorkspaceNav />
        </Suspense>
      </div>
      {children}
    </div>
  );
}
