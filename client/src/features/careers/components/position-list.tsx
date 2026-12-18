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
        <article key={position.id} className="grid items-center gap-4 rounded-xl border border-[var(--border-brand)] p-4 sm:grid-cols-[1fr_auto] sm:pl-6">
          <div className="grid min-w-0 items-center gap-2 wrap-anywhere md:grid-cols-[1.4fr_1fr] md:gap-6">
            <div>
              <h3 className="text-lg leading-tight font-semibold tracking-tight sm:text-xl">{position.title}</h3>
              {position.description && <p className="mt-2 text-muted-foreground">{position.description}</p>}
            </div>
            <div className="text-muted-foreground">
              <p>
                {position.department}{recruitment && " Department"}
                {position.division && <> <span aria-hidden="true">·</span> {position.division}</>}
              </p>
              {!closed && position.closesAt && (
                <p className="mt-1 text-sm">Closes{" "}<time dateTime={position.closesAt}>
                  {(recruitment ? recruitmentDeadline : calendarDeadline).format(new Date(position.closesAt))}
                </time></p>
              )}
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            {closed && <span className="text-sm text-muted-foreground">Closed</span>}
            <PillLink
              href={position.applicationUrl}
              target={recruitment ? undefined : "_blank"}
              tone={closed ? "light" : "accent"}
              ariaLabel={`${closed ? "View form for" : "Apply for"} ${position.title}${recruitment ? "" : " (opens in a new tab)"}`}
              className="max-sm:flex-1 max-sm:justify-between"
            >
              {closed ? "View form" : "Apply Now"}
            </PillLink>
          </div>
        </article>
      ))}
    </div>
  );
}
