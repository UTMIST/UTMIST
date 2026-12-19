import Image from "next/image";
import { useId, useState, type ReactNode } from "react";
import { Menu, SlidersHorizontal } from "lucide-react";
import { PillButton } from "@/shared/ui";
import { cn } from "@/shared/lib";
import { recruitmentTheme } from "../recruitment-theme";
import "./reviewer-workspace.css";

export const reviewerFilterGroup = "space-y-2 border-t border-[var(--recruitment-rule)] pt-3.5";
export const reviewerFilterSelect = "border-[var(--recruitment-border)] text-muted-foreground";
export const reviewerOutlineControl =
  "border-[var(--border-brand)] bg-transparent text-sm font-medium transition-colors duration-[var(--ui-transition-duration)] ease-[var(--ui-transition-ease)] hover:border-secondary hover:bg-[var(--surface-hover)] motion-reduce:transition-none";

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
  const filtersId = useId();
  const [showFilters, setShowFilters] = useState(true);
  const filterAction = showFilters ? "Hide filters" : "Show filters";

  return (
    <main
      style={recruitmentTheme}
      data-ui-tone="light"
      data-filters-hidden={showFilters ? undefined : ""}
      className="reviewer-workspace grid min-w-0 grid-cols-1 font-eigen-body lg:relative lg:col-span-full lg:row-span-3 lg:row-start-1 lg:grid-cols-subgrid lg:grid-rows-subgrid"
    >
      <div className="min-w-0 px-5 pt-4 lg:col-start-2 lg:row-start-2 lg:px-9 xl:px-[68px]">
        <section aria-label={summaryLabel}>
          <div className="grid grid-cols-3 gap-2 sm:gap-4">
            {metrics.map(({ label, value }, index) => (
              <div key={label} className="relative flex min-w-0 rounded-xl border border-border bg-white p-3 sm:p-5 lg:last:pe-[clamp(4.5rem,7vw,6.5rem)]">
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
                    className={cn("pointer-events-none absolute -bottom-3 end-0 hidden h-[clamp(4.5rem,7vw,6.5rem)] origin-bottom-right overflow-hidden mix-blend-multiply lg:block xl:-end-2",
                      isApplications
                        ? "aspect-[149.443/156.944] rounded-full"
                        : "aspect-[5/6] scale-[0.93]")}
                  >
                    {/* The two Misty drawings occupy different regions of the same image. */}
                    <Image
                      src="/recruitment/misty-moon.png"
                      width={3225}
                      height={2306}
                      sizes={isApplications ? "(min-width: 1486px) 367px, 25vw" : "(min-width: 1486px) 509px, 34vw"}
                      alt=""
                      className={`absolute max-w-none ${isApplications ? "top-[-91.38%] left-[-106.3%] h-[251.7%] w-[369.68%]" : "top-[-165.91%] left-[-469.09%] h-[349.39%] w-[586.36%]"}`}
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
        <div id={current} className="mt-6 flex scroll-mt-20 flex-wrap items-center justify-between gap-3 lg:mt-8">
          <h1 className="ui-section-heading">{title}</h1>
          <div className="flex flex-wrap items-center gap-3">
            <PillButton
              compact
              type="button"
              icon={
                <>
                  <SlidersHorizontal className="lg:hidden" aria-hidden="true" />
                  <Menu className="hidden lg:block" aria-hidden="true" />
                </>
              }
              className="reviewer-filter-toggle h-10 lg:size-10 lg:border-[var(--recruitment-rule)] lg:bg-white lg:p-0 lg:[&>span:last-child]:bg-transparent lg:[&>span:last-child]:text-secondary lg:[&_svg]:size-5"
              title={filterAction}
              aria-expanded={showFilters}
              aria-controls={filtersId}
              onClick={() => setShowFilters((visible) => !visible)}
            >
              <span className="lg:sr-only">{filterAction}</span>
            </PillButton>
            {actions}
          </div>
        </div>
      </div>

      <div
        id={filtersId}
        aria-hidden={!showFilters || undefined}
        inert={!showFilters}
        className="reviewer-filter-panel relative row-start-2 mx-5 my-6 min-w-0 lg:col-start-1 lg:row-span-3 lg:row-start-1 lg:mx-0 lg:my-0"
      >
        <div className="flex min-h-0 min-w-0 flex-col overflow-hidden">
          {sidebar}
        </div>
      </div>

      <div className="min-w-0 px-5 pt-4 pb-14 lg:col-start-2 lg:row-start-3 lg:px-9 xl:px-[68px]">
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
      className="flex min-w-0 flex-1 flex-col gap-3.5 rounded-xl bg-[var(--recruitment-surface)] p-6 lg:rounded-none lg:py-8 lg:ps-4 lg:pe-8"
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
