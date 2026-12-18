import "@/styles/careers-legacy.css";

import Image from "next/image";

import careers from "@/assets/careers.json";
import blueTick from "@/assets/icons/blue-tick-icon.svg";
import darkBlueTick from "@/assets/icons/dark-blue-tick-icon.svg";
import { HeroSection } from "@/shared/ui";

export default function LegacyCareersPage() {
  return (
    <main className="careers-legacy">
      <HeroSection
        title="Careers"
        subtitle="Help shape the future of AI and ML at UTMIST"
      />
      <div className="career-section">
        <div className="career-card">
          <h2 className="career-card-title">Hands on ML Experience</h2>
          <div className="career-card-row">
            <Image src={blueTick} alt="" width={20} height={20} />
            <p className="career-card-description">
              Build impactful projects using AI and ML
            </p>
          </div>
          <div className="career-card-line" />
          <div className="career-card-row">
            <Image src={blueTick} alt="" width={20} height={20} />
            <p className="career-card-description">
              Join study groups, workshops for cutting-edge research
            </p>
          </div>
          <div className="career-card-line" />
          <div className="career-card-row">
            <Image src={blueTick} alt="" width={20} height={20} />
            <p className="career-card-description">
              Learn to write robust software in building ML systems
            </p>
          </div>
        </div>
        <div className="career-card">
          <h2 className="career-card-title">Robust Professional Network</h2>
          <div className="career-card-row">
            <Image src={darkBlueTick} alt="" width={20} height={20} />
            <p className="career-card-description">
              Collaborate with peers and mentors on diverse ML teams
            </p>
          </div>
          <div className="career-card-line" />
          <div className="career-card-row">
            <Image src={darkBlueTick} alt="" width={20} height={20} />
            <p className="career-card-description">
              Network with professors, students in academic events
            </p>
          </div>
          <div className="career-card-line" />
          <div className="career-card-row">
            <Image src={darkBlueTick} alt="" width={20} height={20} />
            <p className="career-card-description">
              Engage with industry professionals in talks and workshops
            </p>
          </div>
        </div>
      </div>
      <section id="open-positions" tabIndex={-1} className="open-positions-container scroll-mt-28" aria-labelledby="legacy-positions-title">
        <h2 id="legacy-positions-title" className="open-positions-title">
          Open Positions
        </h2>
        {careers.map((position) => (
          <article className="position-card" key={position.applicationLink}>
            <div className="position-info">
              <h3 className="position-title">{position.title}</h3>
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
            <a
              href={position.applicationLink}
              className="apply-button"
              target="_blank"
              rel="noopener noreferrer"
            >
              Apply Now
            </a>
          </article>
        ))}
      </section>
    </main>
  );
}
