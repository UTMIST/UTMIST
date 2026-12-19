import { MapPin } from "lucide-react";
import type { AcademicSession, LearningResource } from "@/features/public-site/data/academics";

const resources: { key: LearningResource; label: string }[] = [
  { key: "slides", label: "Slides" },
  { key: "recording", label: "Recording" },
  { key: "code", label: "Code" },
];

export function AcademicSessionCard({ session }: { session: AcademicSession }) {
  const format = (value: string, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("en-US", { timeZone: "America/Toronto", ...options }).format(new Date(value));
  const date = session.startAt ? format(session.startAt, { month: "long", day: "numeric", year: "numeric" }) : session.date;
  const time = session.startAt ? [session.startAt, session.endAt].filter((value): value is string => !!value).map(value => format(value, { hour: "numeric", minute: "2-digit" })).join(" – ") : session.time;
  const links = resources.flatMap(({ key, label }) => {
    const href = session.resources[key];
    if (!href) return [];

    return [
      <li key={key}>
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${session.title}: ${label} (opens in a new tab)`}
          className="inline-flex min-h-11 items-center text-xs"
        >
          <span className="rounded-full border border-black/40 px-2 py-1">{label} <span aria-hidden="true">↗</span></span>
        </a>
      </li>,
    ];
  });

  return (
    <article aria-labelledby={`${session.id}-title`} className="academic-session overflow-hidden rounded-[10px] border border-black/40 bg-white motion-safe:transition-transform motion-safe:hover:-translate-y-1" data-track={session.track} data-home-reveal>
      <div className="academic-session-heading relative px-4 pb-3 pt-10 text-white">
        <div className="absolute top-3 right-3">
          <span className="rounded-full border border-white/60 px-3 py-0.5 text-xs">{session.track}</span>
        </div>
        <h4 id={`${session.id}-title`} className="mb-1.5 text-[33px] font-medium leading-none tracking-[-0.04em]">{session.title}</h4>
        <p className="text-xs italic leading-none">{session.description}</p>
      </div>
      <div className="px-4 pb-2 pt-3 text-base leading-snug">
        <p className="font-semibold">{date}</p>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-sm">
          <span>{time}</span>
          <span className="flex items-center gap-1">
            <MapPin size={14} aria-hidden="true" />
            {session.location}
          </span>
        </div>
        {links.length > 0 && (
          <ul aria-label={`${session.title} resources`} className="mt-1 flex flex-wrap gap-2">
            {links}
          </ul>
        )}
      </div>
    </article>
  );
}
