import Image from "next/image";
import { useId, type ReactNode } from "react";
import { Button } from "@/shared/ui";
import { recruitmentTheme, reviewerNavOffset } from "../recruitment-theme";
import { ReviewerWorkspaceNav } from "./ReviewerWorkspaceNav";
import "./reviewer-workspace.css";

export const reviewerFilterGroup = "space-y-2 border-t border-[var(--recruitment-rule)] pt-3.5";
export const reviewerFilterSelect = "border-[var(--recruitment-border)] text-muted-foreground";

interface ReviewerWorkspaceProps {
  current: "applications" | "positions";
  title: string;
  summaryLabel: string;
  metrics: readonly { label: string; value: number | string }[];
  sidebar: ReactNode;
  actions: ReactNode;
  children: ReactNode;
}

export function ReviewerWorkspace({
  current,
  title,
  summaryLabel,
  metrics,
  sidebar,
  actions,
  children,
}: ReviewerWorkspaceProps) {
  const isApplications = current === "applications";

  return (
    <main
      style={recruitmentTheme}
      data-ui-tone="light"
      className={"reviewer-workspace mx-auto grid max-w-[1440px] grid-cols-1 font-eigen-body lg:grid-cols-[minmax(270px,24.375%)_minmax(0,1fr)] lg:grid-rows-[auto_1fr] " + reviewerNavOffset}
    >
      <div className="min-w-0 space-y-5 px-5 pt-4 md:overflow-x-clip md:pb-10 lg:col-start-2 lg:row-start-1 lg:px-9 xl:px-[68px] xl:pb-16">
        <ReviewerWorkspaceNav current={current} className="flex w-fit" />
        <section aria-label={summaryLabel} className="relative grid grid-cols-3 gap-2 sm:gap-4">
          {metrics.map(({ label, value }) => (
            <div key={label} className="flex min-w-0 flex-col justify-between rounded-xl border border-border bg-white p-3 sm:p-5">
              <p className="flex items-center gap-2 text-sm font-medium leading-5 text-muted-foreground wrap-anywhere">
                <Image src="/recruitment/application.svg" width={18} height={16} alt="" className="hidden shrink-0 sm:block" />
                <span>{label}</span>
              </p>
              <p className="mt-3 text-3xl font-medium tracking-tight text-secondary tabular-nums">{value}</p>
            </div>
          ))}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-[17px] bottom-[21px] hidden aspect-[149.443/156.944] w-[clamp(96px,10.38vw,149.443px)] translate-x-1/2 translate-y-1/2 rotate-20 overflow-hidden rounded-full md:block"
          >
            {/* The two Misty drawings occupy different regions of the same image. */}
            <Image
              src="/recruitment/misty-moon.png"
              width={3225}
              height={2306}
              sizes={isApplications ? "(min-width: 1440px) 553px, (min-width: 925px) 38.4vw, 355px" : "(min-width: 1440px) 611px, (min-width: 925px) 42.4vw, 393px"}
              alt=""
              className={`absolute max-w-none ${isApplications ? "top-[-91.38%] left-[-106.3%] h-[251.7%] w-[369.68%]" : "top-[-120.81%] left-[-320.74%] h-[278.08%] w-[408.43%]"}`}
            />
          </div>
        </section>
      </div>

      {sidebar}

      <div id={current} className="min-w-0 scroll-mt-20 space-y-4 px-5 pb-14 lg:col-start-2 lg:px-9 lg:pt-10 xl:px-[68px]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="ui-section-heading">{title}</h1>
          <div className="flex flex-wrap items-center gap-3">{actions}</div>
        </div>
        <div className="flex flex-col gap-7">{children}</div>
      </div>
    </main>
  );
}

export function ReviewerFilters({
  onApply,
  onReset,
  children,
  reviewerScope,
}: {
  onApply: () => void;
  onReset: () => void;
  children: ReactNode;
  reviewerScope?: ReactNode;
}) {
  const headingId = useId();
  return (
    <form
      aria-labelledby={headingId}
      onSubmit={(event) => { event.preventDefault(); onApply(); }}
      className="relative row-start-2 mx-5 my-6 flex min-w-0 flex-col gap-3.5 rounded-xl bg-[var(--recruitment-surface)] p-6 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:m-0 lg:rounded-none lg:p-8 lg:before:absolute lg:before:inset-y-0 lg:before:right-full lg:before:w-screen lg:before:bg-[var(--recruitment-surface)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id={headingId} className="reviewer-card-heading">Filter by</h2>
        <button type="button" onClick={onReset} className="ui-focus text-sm font-medium text-secondary hover:underline">
          Clear all
        </button>
      </div>

      {children}

      <div className={reviewerFilterGroup}>
        <Button
          type="submit"
          variant="outline"
          size="lg"
          className="h-auto w-full justify-between rounded-full border-[var(--recruitment-border)] bg-[var(--recruitment-pill)] py-1 pr-1 pl-4 text-base text-[var(--recruitment-ink)]"
        >
          Apply filters
          <Image src="/recruitment/filter-arrow.svg" width={30} height={30} alt="" />
        </Button>
      </div>
      {reviewerScope && <div className={reviewerFilterGroup + " text-sm font-medium"}>{reviewerScope}</div>}
    </form>
  );
}
