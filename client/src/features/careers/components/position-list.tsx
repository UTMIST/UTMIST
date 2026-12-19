import type { CareerListing } from "@/features/careers/lib/careers-page";
import { PillLink } from "@/shared/ui";

const recruitmentDeadline = new Intl.DateTimeFormat("en-CA", {
  month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit",
  timeZone: "America/Toronto", timeZoneName: "short",
});
const calendarDeadline = new Intl.DateTimeFormat("en-CA", {
  month: "short", day: "numeric", year: "numeric", timeZone: "UTC",
});

export default function PositionList({ positions, closed = false, recruitment = false, className = "mt-7" }: {
  positions: CareerListing[];
  closed?: boolean;
  recruitment?: boolean;
  className?: string;
}) {
  return (
    <div className={`grid gap-3 ${className}`}>
      {positions.map((position) => (
        <article key={position.id} data-home-reveal className="grid items-center gap-4 rounded-xl border border-[var(--border-brand)] p-4 sm:grid-cols-[1fr_auto] sm:pl-6">
          <div className="grid min-w-0 grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] items-start gap-x-3 gap-y-2 wrap-anywhere md:gap-x-6">
            <h3 className="self-baseline text-lg leading-tight font-semibold tracking-tight sm:text-xl">{position.title}</h3>
            <p className="self-baseline text-muted-foreground">
              {position.department}
              {position.division && <> <span aria-hidden="true">·</span> {position.division}</>}
            </p>
            {position.description && <p className="line-clamp-2 text-sm text-muted-foreground">{position.description}</p>}
            {!closed && position.closesAt && (
              <p className="col-start-2 text-sm text-muted-foreground">Due{" "}<time dateTime={position.closesAt}>
                {(recruitment ? recruitmentDeadline : calendarDeadline).format(new Date(position.closesAt))}
              </time></p>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            {closed && <span className="text-sm text-muted-foreground">Closed</span>}
            <PillLink
              href={position.applicationUrl}
              target={recruitment ? undefined : "_blank"}
              tone={closed ? "light" : "accent"}
              compact={!closed}
              ariaLabel={`${closed ? "View form for" : "Apply for"} ${position.title}${recruitment ? "" : " (opens in a new tab)"}`}
              className={`max-sm:flex-1 max-sm:justify-between${closed ? "" : " h-12 ps-4 pe-1.5"}`}
            >
              {closed ? "View form" : "Apply now"}
            </PillLink>
          </div>
        </article>
      ))}
    </div>
  );
}
