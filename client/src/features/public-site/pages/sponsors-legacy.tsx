import "@/styles/sponsors.css";
import type { LegacySponsorsContent } from "@/shared/lib";
import SponsorCard from "@/features/public-site/components/cards/sponsor-card";
import ContactUsCard from "@/features/public-site/components/cards/contact-us-card";
import { HeroSection } from "@/shared/ui";

export default function LegacySponsors({ content }: { content: LegacySponsorsContent }) {
  return (
    <main>
      <HeroSection title={content.introduction.heading} subtitle={content.introduction.description} />
      <div className="sponsor-us-section">
        <h2 className="sponsor-us-title">Sponsor Us</h2>
        <div className="sponsor-us-container">
          {content.sponsorshipPackages.map((tier, index) => (
            <SponsorCard
              key={`${tier.name}-${index}`}
              category={tier.name}
              price={String(tier.price)}
              perks={(tier.benefits ?? []).map(({ benefit }) => benefit)}
            />
          ))}
        </div>
      </div>
      <section id="contact-us">
        <ContactUsCard heading={content.sponsors.contactHeading} description={content.sponsors.contactDescription} destination={content.sponsors.contactEmail} />
      </section>
    </main>
  );
}
