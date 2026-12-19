import { type CSSProperties, useId } from "react";
import Image from "next/image";
import Link from "next/link";
import { Link2 } from "lucide-react";
import { FaDiscord, FaGithub, FaInstagram, FaLinkedinIn, FaMedium, FaYoutube } from "react-icons/fa";

import smallLogo from "@/assets/logos/utmist-logo-small.svg";
import wordmark from "@/assets/logos/utmist-wordmark-white.png";
import github from "@/assets/logos/github.svg";
import linkedin from "@/assets/logos/linkedin.svg";
import discord from "@/assets/logos/discord.svg";
import instagram from "@/assets/logos/instagram.svg";
import medium from "@/assets/logos/medium.svg";
import youtube from "@/assets/logos/youtube.svg";
import type { SiteSocialLink } from "@/shared/lib";
import { FlutedGlassBackground } from "./fluted-glass-background";
import "@/styles/footer.css";

// Crop the brand glyphs to their artwork so a shared height also sizes the visible marks.
const socialIcons = new Map([
  ["discord", { icon: discord, Mark: FaDiscord, viewBox: "26 32 588 448" }],
  ["linkedin", { icon: linkedin, Mark: FaLinkedinIn, viewBox: "0 0 448 448" }],
  ["instagram", { icon: instagram, Mark: FaInstagram, viewBox: "0 32 448 448" }],
  ["youtube", { icon: youtube, Mark: FaYoutube, viewBox: "15 64 546 384" }],
  ["github", { icon: github, Mark: FaGithub, viewBox: "0 8 496 484" }],
  ["medium", { icon: medium, Mark: FaMedium, viewBox: "0 32 448 448" }],
]);

function FooterSocialLinks({ links, redesign = false }: {
  links: readonly SiteSocialLink[];
  redesign?: boolean;
}) {
  if (links.length === 0) return null;
  return (
    <ul className={redesign ? "footer-redesign-socials" : "footer-socials"} aria-label="UTMIST social media">
      {links.map(({ label, url }, index) => {
        const artwork = socialIcons.get(label.toLowerCase());
        const { Mark, icon, viewBox } = artwork ?? {};
        return (
          <li key={`${index}:${label}:${url}`} className={redesign ? undefined : "footer-logo-container"}>
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`UTMIST on ${label}`}
              title={label}
              className={redesign ? "footer-redesign-social-link" : undefined}
            >
              {redesign && Mark
                ? <Mark viewBox={viewBox} className="h-5 w-full" aria-hidden="true" focusable="false" />
                : icon
                  ? <Image src={icon} alt="" />
                  : <Link2 className="size-5" aria-hidden="true" />}
            </a>
          </li>
        );
      })}
    </ul>
  );
}

export default function Footer({
  variant = "legacy",
  accentColor,
  socialLinks = [],
}: {
  variant?: "legacy" | "redesign";
  accentColor?: string;
  socialLinks?: readonly SiteSocialLink[];
}) {
  const tintId = useId();

  if (variant === "legacy") {
    return (
      <footer className="footer-container" data-appearance="legacy" data-ui-tone="light">
        <div className="footer-legacy-brand">
          <Image src={smallLogo} alt="UTMIST Logo" width={32} height={32} />
          <span className="navbar-logo-text">UTMIST</span>
        </div>
        <FooterSocialLinks links={socialLinks} />
        <div className="bug-report-container">
          <a
            href="https://github.com/UTMIST/UTMIST/issues"
            target="_blank"
            rel="noopener noreferrer"
            className="bug-report-link"
            title="Report a bug"
          >
            🐛 Report a bug
          </a>
        </div>
        <div className="footer-line" />
      </footer>
    );
  }

  return (
    <footer
      className="footer-container"
      data-appearance="redesign"
      data-ui-tone="dark"
      style={{ "--footer-tint-filter": `url(#${tintId})` } as CSSProperties}
    >
      <svg width="0" height="0" className="absolute" aria-hidden="true" focusable="false">
        <filter id={tintId} colorInterpolationFilters="sRGB">
          {/* The blue channel carries the glass light in both the shader and the WebP. */}
          <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 1 0 0" result="light" />
          <feFlood floodColor="var(--footer-accent)" />
          <feComposite in2="light" operator="in" />
        </filter>
      </svg>
      <FlutedGlassBackground
        accentColor={accentColor}
        className={accentColor ? "footer-backdrop" : "footer-backdrop footer-hero-tint"}
        geometryScale="viewport"
        fallbackSrc="/redesign/backgrounds/footer-background.webp"
        fallbackMobileSrc="/redesign/backgrounds/footer-background-mobile.webp"
        motionToggleClassName="footer-motion-toggle absolute bottom-4 right-4 z-10"
        showMotionToggle
      />
      <div className="footer-content">
        <div className="footer-brand">
          <Link href="/" aria-label="UTMIST home" className="footer-wordmark-link">
            <Image
              src={wordmark}
              alt="UTMIST"
              width={332}
              height={101}
              className="footer-wordmark"
            />
          </Link>
          <p className="footer-tagline">
            North America’s Largest Undergraduate Machine Learning Club
          </p>
        </div>

        <FooterSocialLinks links={socialLinks} redesign />
      </div>
    </footer>
  );
}
