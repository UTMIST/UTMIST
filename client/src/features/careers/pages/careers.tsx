import "@/styles/careers.css";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, ChevronDown } from "lucide-react";

import CommunityPhotos from "@/features/careers/components/community-photos";
import {
  careerDepartments,
  careerFaq,
  recruitmentTimeline,
} from "@/features/careers/lib/careers-content";
import {
  type CareerListing,
  partitionCareerListings,
  readCareersPage,
} from "@/features/careers/lib/careers-page";
import LegacyCareersPage from "@/features/careers/pages/legacy-careers";
import { isWebRedesignEnabled } from "@/shared/lib/server";
import {
  Button, ContentContainer, FlutedGlassBackground, PillLink, Section, SectionIntro, StatItem,
} from "@/shared/ui";

function PositionList({ positions, closed = false }: { positions: CareerListing[]; closed?: boolean }) {
  return (
    <div className="mt-7 grid gap-3">
      {positions.map((position) => (
        <article key={position.id} className="grid items-center gap-4 rounded-xl border border-[var(--border-brand)] p-4 sm:grid-cols-[1fr_auto] sm:pl-6">
          <div className="grid min-w-0 items-center gap-2 wrap-anywhere md:grid-cols-[1.4fr_1fr] md:gap-6">
            <div>
              <h3 className="text-lg leading-tight font-semibold tracking-tight sm:text-xl">{position.title}</h3>
              {position.description && <p className="mt-2 text-muted-foreground">{position.description}</p>}
            </div>
            <p className="text-muted-foreground">
              {position.department}
              {position.division && <> <span aria-hidden="true">·</span> {position.division}</>}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            {closed && <span className="text-sm text-muted-foreground">Closed</span>}
            <PillLink
              href={position.applicationUrl}
              target="_blank"
              ariaLabel={closed ? `View form for ${position.title}` : `Apply for ${position.title}`}
              className={`max-sm:flex-1 max-sm:justify-between ${closed ? "" : "bg-[var(--accent)]"}`}
            >
              {closed ? "View form" : "Apply Now"}
            </PillLink>
          </div>
        </article>
      ))}
    </div>
  );
}

export default async function CareersPage() {
  if (!(await isWebRedesignEnabled())) return <LegacyCareersPage />;

  const content = await readCareersPage();
  const { open, closed } = partitionCareerListings(content.careerListings);
  const { academics, other } = Object.groupBy(open, ({ department }) =>
    department === "Academics" ? "academics" : "other"
  );
  const questions = content.faq?.length ? content.faq : careerFaq;

  return (
    <main className="careers-redesign ui-surface font-eigen-body" data-ui-tone="light">
      <section
        className="relative isolate grid min-h-[30rem] place-items-center overflow-hidden bg-black pt-32 pb-20 text-center text-white sm:min-h-[34rem] sm:pt-40 sm:pb-24"
        aria-labelledby="careers-title"
        data-ui-tone="dark"
      >
        <FlutedGlassBackground
          className="careers-glass"
          motionToggleClassName="absolute bottom-4 right-4 z-10"
          priority
          showMotionToggle
        />
        <ContentContainer className="relative">
          <h1 id="careers-title" className="text-[clamp(2.625rem,13vw,3rem)] leading-none tracking-[-0.045em] sm:text-[clamp(3rem,7vw,5rem)]">
            {content.introduction.heading}
          </h1>
          <p className="mx-auto mt-5 max-w-lg text-lg leading-snug text-balance wrap-anywhere sm:text-[1.375rem]">
            {content.introduction.description}
          </p>
          <PillLink className="mt-7" href="#open-positions" tone="dark">
            Explore open positions
          </PillLink>
        </ContentContainer>
      </section>

      <CommunityPhotos />

      <Section
        className="bg-[var(--accent)] py-12 lg:py-16"
        contentClassName="grid max-w-6xl items-center gap-9 md:grid-cols-[1.1fr_1fr] lg:gap-20"
        aria-labelledby="careers-story-title"
      >
        <div>
          <h2 id="careers-story-title" className="ui-section-heading">Make things happen</h2>
          <p className="mt-5 text-base/relaxed sm:text-lg/relaxed">
            Join a community of students who share your interest in machine intelligence.
            Build your skills and help shape the future of UTMIST.
          </p>
          <p className="mt-4 text-base/relaxed sm:text-lg/relaxed">
            We connect undergraduates with graduate researchers, professors, and industry
            leaders through hands-on projects, workshops, and conferences.
          </p>
        </div>
        <div className="relative isolate mx-auto w-full max-w-lg p-[7%]">
          <span aria-hidden="true" className="absolute top-0 left-0 -z-10 aspect-square w-1/5 rounded-lg bg-[var(--brand-lilac)] shadow-md" />
          <Image
            src="/careers/team.webp"
            alt="UTMIST and Computer Science Student Union members together on campus"
            width={1280}
            height={960}
            sizes="(min-width: 768px) 420px, 85vw"
            className="w-full rounded-2xl"
          />
          <span aria-hidden="true" className="absolute right-0 bottom-0 aspect-square w-1/5 rounded-lg bg-secondary shadow-md" />
        </div>
      </Section>

      <Section
        aria-label="UTMIST community"
        contentClassName="grid max-w-6xl items-center gap-8 md:grid-cols-[1fr_3fr] md:gap-16"
      >
        <div className="grid grid-cols-2 gap-6 text-center text-secondary md:grid-cols-1">
          <StatItem number="20+" description="ML design teams" className="min-w-0"
            numberClassName="text-5xl font-medium tracking-tighter sm:text-6xl" descriptionClassName="mt-1 text-sm sm:text-base" />
          <StatItem number="300+" description="executive members each year" className="min-w-0"
            numberClassName="text-5xl font-medium tracking-tighter sm:text-6xl" descriptionClassName="mt-1 text-sm sm:text-base" />
        </div>
        <div className="space-y-4 text-base/relaxed sm:text-lg/relaxed">
          <p>
            Since 2017, UTMIST has grown into a community of <strong>3,600+ members</strong> at
            the University of Toronto. Students across ten departments lead design teams,
            teach machine learning, and publish research.
          </p>
          <p>
            Whether you have an afternoon for a workshop or a semester for a project,
            you can learn alongside other students. We welcome people of all backgrounds
            and experience levels.
          </p>
        </div>
      </Section>

      <Section aria-labelledby="departments-title">
        <SectionIntro
          className="mx-auto max-w-[60rem]"
          headingId="departments-title"
          title="Find your place at UTMIST"
          description="Explore our ten departments, from technical projects and research to community building and creative work."
        />
        <div className="mt-8 grid gap-3 min-[360px]:grid-cols-2 sm:gap-4 lg:grid-cols-5">
          {careerDepartments.map(({ name, description, icon: Icon, href }) => (
            <article key={name} className="careers-department flex min-w-0 flex-col overflow-hidden rounded-2xl border border-[var(--border-brand)] bg-white">
              <header className="flex min-h-24 flex-col justify-between gap-3 p-3 text-white sm:p-4 xl:min-h-28">
                <Icon className="size-6 self-end sm:size-7" strokeWidth={1.6} aria-hidden="true" />
                <h3 className="text-lg leading-none tracking-[-0.04em] sm:text-2xl lg:text-xl xl:text-2xl">{name}</h3>
              </header>
              <div className="flex flex-1 flex-col items-start gap-4 p-3 sm:p-4">
                <p className="text-sm/snug sm:text-base/snug">{description}</p>
                {href && (
                  <Button asChild variant="outline" size="sm" className="mt-auto h-11 rounded-full border-secondary px-3 text-sm hover:scale-100 hover:bg-[var(--surface-hover)]">
                    <Link href={href} aria-label={`Learn more about ${name}`}>
                      Learn more <ArrowUpRight aria-hidden="true" />
                    </Link>
                  </Button>
                )}
              </div>
            </article>
          ))}
        </div>
      </Section>

      <Section id="open-positions" aria-labelledby="open-positions-title" contentClassName="max-w-[66rem]">
        <h2 id="open-positions-title" className="ui-section-heading">Open Positions</h2>
        {open.length > 0 ? (
          <PositionList positions={other ?? open} />
        ) : (
          <p className="ui-section-copy mt-5">No positions are open right now. Please check back soon.</p>
        )}
        {other && academics && (
          <section className="mt-12" aria-labelledby="academics-title">
            <h2 id="academics-title" className="ui-section-heading">Academic Opportunities</h2>
            <PositionList positions={academics} />
          </section>
        )}
        {closed.length > 0 && (
          <section className="mt-12" aria-labelledby="closed-positions-title">
            <h2 id="closed-positions-title" className="ui-section-heading">Closed Positions</h2>
            <PositionList positions={closed} closed />
          </section>
        )}
        <p className="mx-auto mt-9 max-w-2xl text-center text-base/relaxed text-pretty italic sm:text-lg/relaxed">
          You don’t need an executive role to be part of UTMIST. Join as a general member
          at any time to take part in our programs and events.
        </p>
      </Section>

      <Section
        className="mt-6 bg-[var(--accent)] py-12 lg:py-16"
        contentClassName="max-w-[66rem]"
        aria-labelledby="timeline-title"
      >
        <SectionIntro
          headingId="timeline-title"
          title="General Recruitment Timeline"
          description="Exact dates vary each year. Check open positions for current opportunities."
        />
        <ol className="mt-9 grid gap-8 md:grid-cols-3 md:gap-0">
          {recruitmentTimeline.map(({ period, roles, steps }) => (
            <li className="careers-period relative pl-9 md:row-span-3 md:grid md:grid-rows-subgrid md:px-5 md:text-center" key={period}>
              <h3 className="text-3xl leading-tight font-medium tracking-[-0.04em] text-secondary lg:text-4xl">
                {period}
              </h3>
              <p className="mt-3 text-lg leading-tight font-semibold md:mt-14">{roles}</p>
              <p className="mt-2 text-base/relaxed">{steps}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Section className="py-14 lg:py-20" contentClassName="max-w-[66rem]" aria-labelledby="careers-faq-title">
        <h2 id="careers-faq-title" className="ui-section-heading">FAQs</h2>
        <div className="mt-7 space-y-3">
          {questions.map(({ question, answer }, index) => (
            <details
              key={index}
              name="careers-faq"
              className="group rounded-lg border border-[var(--border-brand)]"
              open={index === 0}
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-lg px-5 py-4 text-lg font-semibold wrap-anywhere group-open:rounded-b-none group-open:bg-[var(--accent)] hover:bg-[var(--surface-hover)]">
                {question}
                <ChevronDown aria-hidden="true" className="size-5 shrink-0 text-secondary group-open:rotate-180" />
              </summary>
              <p className="p-5 text-base/relaxed wrap-anywhere whitespace-pre-line">{answer}</p>
            </details>
          ))}
        </div>
      </Section>
    </main>
  );
}
