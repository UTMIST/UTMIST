import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";

import { CardLink, ContentContainer, FlutedGlassBackground, PillLink } from "@/shared/ui";
import { SPONSORS_DISPLAY_LIMIT, type SponsorsPageContent } from "@/shared/lib";
import { sponsorAssets } from "@/features/public-site/data/home-sponsors";
import PageScrollEffects from "@/features/public-site/components/page-scroll-effects";
import "@/features/public-site/styles/sponsors-redesign.css";

const desktopSponsorColumns = 8;
const desktopSponsorSlots = [1, 3, 5, 7, 8, 10, 12, 14, 17, 19, 21];
const contactGlows = [
  { position: "top", size: 520 },
  { position: "right", size: 360 },
  { position: "left", size: 420 },
];

function SponsorGrid({ partners }: { partners: SponsorsPageContent["partners"] }) {
  const rowCount = 4;

  return (
    <div data-home-stagger="diagonal" className="sponsors-redesign-mosaic relative mt-8"
      style={{ "--mosaic-row-count": rowCount, "--mosaic-columns": desktopSponsorColumns } as CSSProperties}>
      <div className="sponsors-redesign-mosaic-grid pointer-events-none hidden lg:grid" aria-hidden="true">
        {Array.from({ length: rowCount * desktopSponsorColumns }, (_, index) => (
          <span key={index} data-home-reveal className="sponsors-redesign-mosaic-cell" />
        ))}
      </div>
      <ul aria-label="Sponsors and partners" className="sponsors-redesign-mosaic-grid">
        {partners.map(({ id, name, href, logo }, index) => {
          const slot = desktopSponsorSlots[index];
          const mobileRow = Math.floor(index / 3) + 1;
          const mobileRemainder = partners.length % 3;
          const isFinalRow = mobileRemainder > 0 && index >= partners.length - mobileRemainder;
          const mobileColumn = isFinalRow
            ? (mobileRemainder === 1 ? 3 : 2 + (index - (partners.length - 2)) * 2)
            : (index % 3) * 2 + 1;
          const position = {
            "--sponsor-column": slot % desktopSponsorColumns + 1,
            "--sponsor-row": Math.floor(slot / desktopSponsorColumns) + 1,
            "--mobile-sponsor-column": mobileColumn,
            "--mobile-sponsor-row": mobileRow,
          } as CSSProperties;
          const src = logo?.asset ? sponsorAssets[logo.asset] : logo?.src;
          const artwork = src ? (
            <span className="sponsors-redesign-logo-frame relative block aspect-square overflow-hidden rounded-sm bg-white">
              <Image src={src} alt={logo?.altText?.trim() || name} fill
                sizes="(min-width: 1024px) 10vw, (min-width: 640px) 14vw, 27vw"
                unoptimized={typeof src === "string"} className="object-contain p-2" />
            </span>
          ) : <span className="text-center text-sm leading-tight [overflow-wrap:anywhere]">{name}</span>;

          return (
            <li key={id ?? name + index} data-home-reveal style={position} className="sponsors-redesign-mosaic-sponsor">
              {href ? (
                <CardLink href={href} aria-label={name} variant="raised" target="_self" className="sponsors-redesign-tile relative">{artwork}</CardLink>
              ) : (
                <div className="sponsors-redesign-tile">{artwork}</div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default function RedesignedSponsors({ content }: { content: SponsorsPageContent }) {
  const { introduction, sponsors } = content;
  const partners = content.partners.slice(0, SPONSORS_DISPLAY_LIMIT);

  return (
    <PageScrollEffects id="sponsors-redesign" className="sponsors-redesign bg-background">
      <a href="#sponsors-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-white focus:p-3">
        Skip to sponsorship information
      </a>
      <section aria-labelledby="sponsors-title" data-ui-tone="dark" className="sponsors-redesign-hero relative isolate flex items-center bg-black text-center text-white">
        <FlutedGlassBackground geometryScale="viewport" priority showMotionToggle motionToggleClassName="absolute right-4 bottom-4 z-10" />
        <ContentContainer>
          <h1 id="sponsors-title" className="ui-hero-heading">{sponsors.heroHeading}</h1>
          <p className="ui-section-copy mx-auto mt-7 max-w-md">{sponsors.heroDescription}</p>
        </ContentContainer>
      </section>

      <ContentContainer id="sponsors-content" tabIndex={-1} className="sponsors-redesign-container">
        <section aria-labelledby="sponsors-introduction" className="grid gap-7 py-16 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:items-center md:gap-10 lg:gap-16 lg:py-32 xl:grid-cols-[minmax(0,27.5rem)_minmax(0,1fr)] xl:gap-24">
          <div data-home-reveal className="min-w-0">
            <h2 id="sponsors-introduction" className="ui-section-heading max-w-[12ch]">{introduction.heading}</h2>
            <div className="mt-6 sm:mt-8">
              <PillLink href="#contact-us">{sponsors.sponsorButtonLabel}</PillLink>
            </div>
          </div>
          <p data-home-reveal className="ui-section-copy sponsors-redesign-copy">{introduction.description}</p>
        </section>

        {partners.length > 0 && (
          <section aria-labelledby="sponsors-network" className="sponsors-redesign-section pb-14 lg:pb-20">
            <div data-home-reveal>
              <h2 id="sponsors-network" className="ui-section-heading">{sponsors.networkHeading}</h2>
              <p className="ui-section-copy sponsors-redesign-copy mt-5">{sponsors.networkDescription}</p>
            </div>
            <SponsorGrid partners={partners} />
          </section>
        )}

        <section aria-labelledby="sponsors-options" className="sponsors-redesign-section pb-12 lg:pb-16">
          <h2 id="sponsors-options" data-home-reveal className="ui-section-heading">{sponsors.optionsHeading}</h2>
          <ol className="sponsors-redesign-options mt-7 sm:mt-10">
            {sponsors.optionGroups.map(({ id, name, benefits }, index) => (
              <li key={id ?? name + index} data-home-reveal className="sponsors-redesign-option grid gap-3 py-5 md:grid-cols-[minmax(0,30%)_1fr] md:items-center md:gap-8 md:py-8">
                <h3 className="sponsors-redesign-display flex items-baseline gap-4 text-2xl font-medium lg:gap-5 lg:text-4xl">
                  <span aria-hidden="true" className="sponsors-redesign-option-number">{String(index + 1).padStart(2, "0")}</span>
                  {name}
                </h3>
                <ul className="flex flex-wrap gap-2.5">
                  {benefits.map(({ id, benefit }, benefitIndex) => (
                    <li key={id ?? benefit + benefitIndex} className="sponsors-redesign-benefit inline-flex max-w-full items-baseline gap-2.5 rounded-full border px-3.5 py-2 text-base font-medium leading-relaxed sm:px-[1.125rem] sm:py-3">
                      <span aria-hidden="true" className="sponsors-redesign-plus">+</span>{benefit}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </section>

        {sponsors.relatedLinks.length > 0 && <section aria-labelledby="sponsors-flexible" data-home-reveal className="sponsors-redesign-references mb-16 grid gap-6 rounded-xl border p-5 sm:p-8 md:grid-cols-[1fr_minmax(15rem,34%)] md:items-center md:gap-14 lg:mb-32">
          <div className="min-w-0">
            <h2 id="sponsors-flexible" className="sponsors-redesign-card-heading">{sponsors.flexibleHeading}</h2>
            <p className="sponsors-redesign-copy mt-3 text-base font-normal leading-relaxed">{sponsors.flexibleDescription}</p>
          </div>
          <nav aria-labelledby="sponsors-learn-more" className="min-w-0">
            <h3 id="sponsors-learn-more" className="sponsors-redesign-card-heading">{sponsors.learnMoreHeading}</h3>
            <ul className="mt-3 grid gap-3 text-base font-normal leading-relaxed">
              {sponsors.relatedLinks.map(({ id, label, href }, index) => (
                <li key={id ?? href + index}><Link href={href} className="sponsors-redesign-link hover:underline">{label} <span aria-hidden="true">↗</span></Link></li>
              ))}
            </ul>
          </nav>
        </section>}
      </ContentContainer>

      <section id="contact-us" tabIndex={-1} aria-labelledby="sponsors-contact-heading" className="sponsors-redesign-contact relative isolate scroll-mt-28 overflow-hidden py-16 lg:py-[7.5rem]">
        {contactGlows.map(({ position, size }) => (
          <Image key={position} src={"/sponsors-redesign/contact-glow-" + position + ".svg"} width={size} height={size}
            alt="" unoptimized className={"sponsors-redesign-glow sponsors-redesign-glow-" + position} />
        ))}
        <ContentContainer className="sponsors-redesign-container grid gap-7 xl:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] xl:items-center xl:gap-10">
          <div data-home-reveal className="min-w-0">
            <h2 id="sponsors-contact-heading" className="ui-section-heading">{sponsors.contactHeading}</h2>
            <p className="ui-section-copy sponsors-redesign-copy mt-5 max-w-xl">{sponsors.contactDescription}</p>
          </div>
          <div data-home-reveal className="sponsors-redesign-email w-full min-w-0 max-w-xl rounded-[1.75rem] bg-white p-6 sm:p-10 xl:max-w-none">
            <p className="ui-section-heading sponsors-redesign-email-address sponsors-redesign-link [overflow-wrap:anywhere]">
              {sponsors.contactEmail.split("@").map((part, index) => (
                <span key={index}>{index > 0 && <><wbr />@</>}{part}</span>
              ))}
            </p>
            <div className="mt-5">
              <PillLink href={"mailto:" + sponsors.contactEmail}>{sponsors.contactButtonLabel}</PillLink>
            </div>
          </div>
        </ContentContainer>
      </section>
    </PageScrollEffects>
  );
}
