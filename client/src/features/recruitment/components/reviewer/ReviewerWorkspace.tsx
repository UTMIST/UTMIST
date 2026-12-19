import Image from "next/image";
import { useId, type ReactNode } from "react";
import { PillButton } from "@/shared/ui";
import { recruitmentTheme } from "../recruitment-theme";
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
      className="reviewer-workspace grid min-w-0 grid-cols-1 font-eigen-body lg:col-span-full lg:row-span-3 lg:row-start-1 lg:grid-cols-subgrid lg:grid-rows-subgrid"
    >
      <section aria-label={summaryLabel} className="grid min-w-0 grid-cols-3 gap-2 px-5 pt-4 sm:gap-4 lg:col-start-2 lg:row-start-2 lg:px-9 xl:px-[68px]">
        {metrics.map(({ label, value }, index) => (
          <div key={label} className="relative flex min-w-0 rounded-xl border border-border bg-white p-3 sm:p-5 lg:last:pe-[clamp(4.5rem,7vw,7.5rem)]">
            <div className="flex min-w-0 self-stretch flex-col justify-between">
              <p className="flex items-start gap-2 text-sm font-medium leading-5 text-muted-foreground wrap-anywhere">
                <Image src="/recruitment/application.svg" width={18} height={16} alt="" className="mt-0.5 hidden shrink-0 sm:block" />
                <span>{label}</span>
              </p>
              <p className="mt-3 text-3xl font-medium tracking-tight text-secondary tabular-nums">{value}</p>
            </div>
            {index === metrics.length - 1 && (
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute end-0 -bottom-5 hidden w-[clamp(5rem,8vw,8rem)] overflow-hidden mix-blend-multiply lg:block xl:-end-4 ${isApplications ? "aspect-[149.443/156.944] rounded-full" : "aspect-[5/6]"}`}
              >
                {/* The two Misty drawings occupy different regions of the same image. */}
                <Image
                  src="/recruitment/misty-moon.png"
                  width={3225}
                  height={2306}
                  sizes={isApplications ? "(min-width: 1600px) 474px, 30vw" : "(min-width: 1600px) 751px, 47vw"}
                  alt=""
                  className={`absolute max-w-none ${isApplications ? "top-[-91.38%] left-[-106.3%] h-[251.7%] w-[369.68%]" : "top-[-165.91%] left-[-469.09%] h-[349.39%] w-[586.36%]"}`}
                />
              </div>
            )}
          </div>
        ))}
      </section>

      {sidebar}

      <div id={current} className="min-w-0 scroll-mt-20 space-y-4 px-5 pb-14 lg:col-start-2 lg:row-start-3 lg:px-9 lg:pt-8 xl:px-[68px]">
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
  disabled = false,
}: {
  onApply: () => void;
  onReset: () => void;
  children: ReactNode;
  reviewerScope?: ReactNode;
  disabled?: boolean;
}) {
  const headingId = useId();
  return (
    <form
      aria-labelledby={headingId}
      onSubmit={(event) => { event.preventDefault(); onApply(); }}
      className="relative row-start-2 mx-5 my-6 flex min-w-0 flex-col gap-3.5 rounded-xl bg-[var(--recruitment-surface)] p-6 lg:col-start-1 lg:row-span-3 lg:row-start-1 lg:m-0 lg:rounded-none lg:p-8 lg:before:absolute lg:before:inset-y-0 lg:before:right-full lg:before:w-screen lg:before:bg-[var(--recruitment-surface)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id={headingId} className="reviewer-card-heading">Filter By</h2>
        <button type="button" onClick={onReset} disabled={disabled} className="ui-focus text-sm font-medium text-secondary hover:underline disabled:opacity-50">
          Clear all
        </button>
      </div>

      {disabled ? <fieldset disabled className="contents">{children}</fieldset> : children}

      <div className={reviewerFilterGroup}>
        <PillButton compact type="submit" disabled={disabled} className="w-full justify-between">
          Apply filters
        </PillButton>
      </div>
      {reviewerScope && <div className={reviewerFilterGroup + " text-sm font-medium"}>{reviewerScope}</div>}
    </form>
  );
}
