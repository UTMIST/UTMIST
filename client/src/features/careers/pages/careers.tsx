import "@/styles/careers.css";
import Image from "next/image";
import {
  BookOpen,
  CalendarDays,
  Code2,
  FlaskConical,
  Handshake,
  Megaphone,
  Newspaper,
  Rocket,
  Server,
  Users,
} from "lucide-react";

import { FlutedGlassBackground, PillLink, Section } from "@/shared/ui";
import {
  careerCommunityPhotos,
  careerDepartments,
  recruitmentTimeline,
} from "@/features/careers/lib/careers-content";
import { partitionCareerListings, readCareersPage } from "@/features/careers/lib/careers-page";
import { isWebRedesignEnabled } from "@/shared/lib/server";
import LegacyCareersPage from "@/features/careers/pages/legacy-careers";

const departmentIcons = [
  BookOpen,
  Code2,
  Server,
  FlaskConical,
  Rocket,
  CalendarDays,
  Users,
  Handshake,
  Newspaper,
  Megaphone,
] as const;

export default async function CareersPage() {
    if (!(await isWebRedesignEnabled())) {
        return <LegacyCareersPage />;
    }

    const content = await readCareersPage();
    const { open, closed } = partitionCareerListings(content.careerListings);
    const renderPosition = (
      position: (typeof content.careerListings)[number],
      isClosed = false,
    ) => (
        <article className="position-card" key={position.id}>
            <div className="position-info">
                <div>
                    <h3 className="position-title">{position.title}</h3>
                    {position.description && <p className="position-description">{position.description}</p>}
                </div>
                <div className="position-details">
                    <span>{position.department}</span>
                    {position.division && (
                        <>
                            <span className="dot" aria-hidden="true">•</span>
                            <span>{position.division}</span>
                        </>
                    )}
                </div>
            </div>
            {isClosed && <span className="position-status">Closed</span>}
            <PillLink
                href={position.applicationUrl}
                className="apply-button"
                target="_blank"
                ariaLabel={`Apply for ${position.title}`}
            >
                Apply Now
            </PillLink>
        </article>
    );

    return <main>
        <section className="careers-hero" aria-labelledby="careers-title">
            <FlutedGlassBackground
                className="careers-hero-backdrop"
                motionToggleClassName="careers-hero-motion-toggle absolute bottom-4 right-4 z-10"
                priority
                showMotionToggle
            />
            <div className="careers-hero__content">
                <p className="careers-eyebrow">Careers at UTMIST</p>
                <h1 id="careers-title">{content.introduction.heading}</h1>
                <p>{content.introduction.description}</p>
                <PillLink
                    className="careers-hero__link"
                    href="#open-positions"
                    tone="dark"
                >
                    Explore open positions
                </PillLink>
            </div>
        </section>

        <div className="careers-photo-strip" role="group" aria-label="UTMIST community photos">
            {careerCommunityPhotos.map((photo) => (
                <div className="careers-photo-strip__image" key={photo.src}>
                    <Image src={photo.src} alt={photo.alt} width={600} height={400} />
                </div>
            ))}
        </div>

        <Section className="careers-story" aria-labelledby="careers-story-title">
            <div className="careers-story__copy">
                <p className="careers-eyebrow">Build with us</p>
                <h2 id="careers-story-title">Make things happen</h2>
                <p>
                    UTMIST brings students together to learn, build, and explore machine
                    intelligence. Join a community where you can contribute your skills,
                    meet collaborators, and help make opportunities in AI more accessible.
                </p>
                <div className="careers-stats" aria-label="UTMIST community at a glance">
                    <div>
                        <strong>20+</strong>
                        <span>ML design teams</span>
                    </div>
                    <div>
                        <strong>300+</strong>
                        <span>executive members each year</span>
                    </div>
                </div>
            </div>
            <div className="careers-story__image">
                <Image
                    src="/home-redesign/cucai-conference.webp"
                    alt="UTMIST members gathered at a conference"
                    width={900}
                    height={700}
                />
            </div>
        </Section>

        <Section
            className="careers-departments"
            variant="tinted"
            aria-labelledby="careers-departments-title"
        >
            <div className="careers-section-heading">
                <p className="careers-eyebrow">Find your place</p>
                <h2 id="careers-departments-title">Find your place at UTMIST</h2>
                <p>Explore the teams that make our community and programs possible.</p>
            </div>
            <div className="careers-departments__grid">
                {careerDepartments.map((department, index) => {
                    const DepartmentIcon = departmentIcons[index];
                    return (
                        <article className="careers-department-card" key={department.name}>
                            <header className={`careers-department-card__header careers-department-card__header--${(index % 3) + 1}`}>
                                <span className="careers-department-card__icon">
                                    <DepartmentIcon size={22} strokeWidth={1.7} aria-hidden="true" />
                                </span>
                                <h3>{department.name}</h3>
                            </header>
                            <div className="careers-department-card__body">
                                <p>TBD</p>
                                <span className="careers-department-card__destination">
                                    Learn more — TBD
                                </span>
                            </div>
                        </article>
                    );
                })}
            </div>
        </Section>

        <Section
            id="open-positions"
            className="careers-positions"
            aria-labelledby="open-positions-title"
        >
            <div className="open-positions-container">
                <div className="careers-section-heading">
                    <p className="careers-eyebrow">Work with us</p>
                    <h2 id="open-positions-title" className="open-positions-title">
                        Open Positions
                    </h2>
                    <p className="open-positions-subtitle">
                        Find a role that matches your interests and experience.
                    </p>
                </div>
                {open.length > 0
                    ? <div className="position-list">{open.map((position) => renderPosition(position))}</div>
                    : <p className="position-empty-state">No positions are open right now. Please check back soon.</p>}
            </div>
        </Section>

        {closed.length > 0 && (
            <Section
                className="careers-positions careers-positions--closed"
                aria-labelledby="closed-positions-title"
            >
                <div className="open-positions-container">
                    <div className="careers-section-heading">
                        <h2 id="closed-positions-title" className="open-positions-title">
                            Closed Positions
                        </h2>
                    </div>
                    <div className="position-list">
                        {closed.map((position) => renderPosition(position, true))}
                    </div>
                </div>
            </Section>
        )}

        <Section
            className="careers-general"
            variant="tinted"
            aria-labelledby="careers-general-title"
        >
            <div className="careers-general__content">
                <div>
                    <p className="careers-eyebrow">More ways to get involved</p>
                    <h2 id="careers-general-title">Not applying for an executive role?</h2>
                    <p>
                        You can still be part of UTMIST through our programs, events, and
                        community.
                    </p>
                </div>
                <span className="careers-general__destination">
                    Registration link: TBD
                </span>
            </div>
        </Section>

        <Section className="careers-timeline" aria-labelledby="careers-timeline-title">
            <div className="careers-section-heading">
                <p className="careers-eyebrow">Plan ahead</p>
                <h2 id="careers-timeline-title">General Recruitment Timeline</h2>
                <p>Recruitment dates may vary. Check open positions for current opportunities.</p>
            </div>
            <ol className="careers-timeline__list">
                {recruitmentTimeline.map((period, index) => (
                    <li key={period}>
                        <span className="careers-timeline__number">0{index + 1}</span>
                        <h3>{period}</h3>
                        <dl>
                            <div>
                                <dt>Roles</dt>
                                <dd>TBD</dd>
                            </div>
                            <div>
                                <dt>Application steps</dt>
                                <dd>TBD</dd>
                            </div>
                        </dl>
                    </li>
                ))}
            </ol>
        </Section>

        <Section className="careers-faq" aria-labelledby="careers-faq-title">
            <div className="careers-section-heading">
                <p className="careers-eyebrow">Questions</p>
                <h2 id="careers-faq-title">Frequently Asked Questions</h2>
            </div>
            <details className="careers-faq__item">
                <summary>FAQ content: TBD</summary>
                <p>Approved question and answer copy: TBD</p>
            </details>
        </Section>
    </main>
}