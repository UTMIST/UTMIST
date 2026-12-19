import "@/styles/careers.css";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import CommunityPhotos from "@/features/careers/components/community-photos";
import OpenPositions from "@/features/careers/components/open-positions";
import PositionList from "@/features/careers/components/position-list";
import {
  careerDepartments,
  careerFaq,
  recruitmentTimeline,
} from "@/features/careers/lib/careers-content";
import {
  readCareerListings,
  readCareersPage,
} from "@/features/careers/lib/careers-page";
import LegacyCareersPage from "@/features/careers/pages/legacy-careers";
import { isRecruitmentPreviewEnabled, isWebRedesignEnabled, readSiteSocialLinks } from "@/shared/lib/server";
import {
  Button, Disclosure, PillLink, PublicSiteHero, Section, SectionIntro, StatItem,
} from "@/shared/ui";
import { PageScrollEffects } from "@/shared/ui/client";

export default async function CareersPage() {
  const recruitment = await isRecruitmentPreviewEnabled();
  if (!recruitment && !(await isWebRedesignEnabled())) return <LegacyCareersPage />;

  const [content, socialLinks] = await Promise.all([readCareersPage(), readSiteSocialLinks()]);
  const listings = await readCareerListings(content.careerListings, recruitment);
  const { open, closed } = listings ?? { open: [], closed: [] };
  const questions = content.faq?.length ? content.faq : careerFaq;
  const discordUrl = socialLinks.find(({ label }) => label.toLowerCase() === "discord")?.url;

  return (
    <PageScrollEffects className="careers-redesign ui-surface font-eigen-body" data-ui-tone="light">
      <PublicSiteHero
        headingId="careers-title"
        title={content.introduction.heading}
        description={content.introduction.description}
        actions={(
          <PillLink href="#open-positions" tone="dark">
            Explore open positions
          </PillLink>
        )}
      />

      <CommunityPhotos />

      <Section
        className="bg-[var(--accent)] py-12 lg:py-16"
        contentClassName="grid max-w-6xl items-center gap-9 md:grid-cols-[1.1fr_1fr] lg:gap-20"
        aria-labelledby="careers-story-title"
      >
        <div data-home-reveal>
          <h2 id="careers-story-title" className="ui-section-heading">Make Things Happen</h2>
          <p className="mt-5 text-base/relaxed sm:text-lg/relaxed">
            Join a community of students who share your interest in machine intelligence.
            Build your skills and help shape the future of UTMIST.
          </p>
          <p className="mt-4 text-base/relaxed sm:text-lg/relaxed">
            We connect undergraduates with graduate researchers, professors, and industry
            leaders through hands-on projects, workshops, and conferences.
          </p>
        </div>
        <div data-home-reveal className="relative isolate mx-auto w-full max-w-lg p-[7%]">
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
        <div data-home-reveal className="grid grid-cols-2 gap-6 text-center text-secondary md:grid-cols-1">
          <StatItem number="20+" description="ML design teams" className="min-w-0"
            numberClassName="text-5xl font-medium tracking-tighter sm:text-6xl" descriptionClassName="mt-1 text-sm sm:text-base" />
          <StatItem number="300+" description="executive members each year" className="min-w-0"
            numberClassName="text-5xl font-medium tracking-tighter sm:text-6xl" descriptionClassName="mt-1 text-sm sm:text-base" />
        </div>
        <div data-home-reveal className="space-y-4 text-base/relaxed sm:text-lg/relaxed">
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
          data-home-reveal
          className="mx-auto max-w-[60rem]"
          headingId="departments-title"
          title="Find Your Place at UTMIST"
          description="Explore our ten departments, from technical projects and research to community building and creative work."
        />
        <div data-home-stagger="row" className="mt-8 grid gap-3 min-[360px]:grid-cols-2 sm:gap-4 lg:grid-cols-5">
          {careerDepartments.map(({ name, description, icon: Icon, href }) => (
            <article key={name} data-home-reveal className="careers-department flex min-w-0 flex-col overflow-hidden rounded-2xl border border-[var(--border-brand)] bg-white">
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

      <Section id="open-positions" tabIndex={-1} aria-labelledby="open-positions-title" className="scroll-mt-28" contentClassName="max-w-[66rem]">
        <h2 id="open-positions-title" data-home-reveal className="ui-section-heading">Open Positions</h2>
        {!listings ? (
          <p role="alert" className="ui-section-copy mt-5">Open positions are temporarily unavailable. Please try again later.</p>
        ) : open.length > 0 ? (
          <OpenPositions positions={open} recruitment={recruitment} />
        ) : (
          <p data-home-reveal className="ui-section-copy mt-5">No positions are open right now. Please check back soon.</p>
        )}
        {closed.length > 0 && (
          <section className="mt-12" aria-labelledby="closed-positions-title">
            <h2 id="closed-positions-title" data-home-reveal className="ui-section-heading">Closed Positions</h2>
            <PositionList positions={closed} closed />
          </section>
        )}
        <p data-home-reveal className="mx-auto mt-9 max-w-2xl text-center text-base/relaxed text-pretty italic sm:text-lg/relaxed">
          Don’t see something you like? You don&apos;t need to be an executive to be part of UTMIST.
          Participate in our programs, events, and community
          {discordUrl && (
            <>
              {" "}by{" "}
              <a href={discordUrl} className="ui-focus font-semibold text-secondary underline underline-offset-4">
                joining our Discord server
              </a>
            </>
          )}
          {" "}as a general member!
        </p>
      </Section>

      <Section
        className="mt-6 bg-[var(--accent)] py-12 lg:py-16"
        contentClassName="max-w-[66rem]"
        aria-labelledby="timeline-title"
      >
        <SectionIntro
          data-home-reveal
          headingId="timeline-title"
          title="General Recruitment Timeline"
          description="Exact dates vary each year. Check open positions for current opportunities."
        />
        <ol data-home-stagger="row" className="mt-9 grid gap-8 md:grid-cols-3 md:gap-0">
          {recruitmentTimeline.map(({ period, roles, steps }) => (
            <li key={period} data-home-reveal className="careers-period relative pl-9 md:row-span-3 md:grid md:grid-rows-subgrid md:px-5 md:text-center">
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
        <h2 id="careers-faq-title" data-home-reveal className="ui-section-heading">FAQs</h2>
        <div className="mt-7 space-y-3">
          {questions.map(({ question, answer }, index) => (
            <Disclosure
              key={index}
              data-home-reveal
              name="careers-faq"
              label={question}
              className="rounded-lg border border-[var(--border-brand)]"
              summaryClassName="rounded-lg px-5 py-4 text-lg font-semibold group-open/disclosure:rounded-b-none group-open/disclosure:bg-[var(--accent)] hover:bg-[var(--surface-hover)]"
              indicatorClassName="text-secondary"
            >
              <p className="p-5 text-base/relaxed wrap-anywhere whitespace-pre-line">{answer}</p>
            </Disclosure>
          ))}
        </div>
      </Section>
    </PageScrollEffects>
  );
}
