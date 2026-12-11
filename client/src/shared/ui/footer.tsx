import { type CSSProperties, useId } from "react";
import Image from "next/image";
import Link from "next/link";
import { FaDiscord, FaGithub, FaInstagram, FaLinkedinIn, FaMedium, FaYoutube } from "react-icons/fa";

import smallLogo from "@/assets/logos/utmist-logo-small.svg";
import wordmark from "@/assets/logos/utmist-wordmark-white.png";
import github from "@/assets/logos/github.svg";
import linkedin from "@/assets/logos/linkedin.svg";
import discord from "@/assets/logos/discord.svg";
import instagram from "@/assets/logos/instagram.svg";
import medium from "@/assets/logos/medium.svg";
import youtube from "@/assets/logos/youtube.svg";
import { FlutedGlassBackground } from "./fluted-glass-background";
import "@/styles/footer.css";

// Crop the brand glyphs to their artwork so a shared height also sizes the visible marks.
const socials = [
  { name: "Discord", href: "https://discord.com/invite/88mSPw8", icon: discord, Mark: FaDiscord, viewBox: "26 32 588 448" },
  { name: "LinkedIn", href: "https://www.linkedin.com/company/utmist/", icon: linkedin, Mark: FaLinkedinIn, viewBox: "0 0 448 448" },
  { name: "Instagram", href: "https://www.instagram.com/uoft_utmist/", icon: instagram, Mark: FaInstagram, viewBox: "0 32 448 448" },
  { name: "YouTube", href: "https://www.youtube.com/@UTMIST", icon: youtube, Mark: FaYoutube, viewBox: "15 64 546 384" },
  { name: "GitHub", href: "https://github.com/UTMIST", icon: github, Mark: FaGithub, viewBox: "0 8 496 484" },
  { name: "Medium", href: "https://medium.com/demistify", icon: medium, Mark: FaMedium, viewBox: "0 32 448 448" },
];

export default function Footer({
  variant = "legacy",
  accentColor,
}: {
  variant?: "legacy" | "redesign";
  accentColor?: string;
}) {
  const tintId = useId();

  if (variant === "legacy") {
    return (
      <footer className="footer-container" data-appearance="legacy" data-ui-tone="light">
        <div className="footer-legacy-brand">
          <Image src={smallLogo} alt="UTMIST Logo" width={32} height={32} />
          <span className="navbar-logo-text">UTMIST</span>
        </div>
        <ul className="footer-socials" aria-label="UTMIST social media">
          {socials.map(({ name, href, icon }) => (
            <li key={name}>
              <div className="footer-logo-container">
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`UTMIST on ${name}`}
                >
                  <Image src={icon} alt="" />
                </a>
              </div>
            </li>
          ))}
        </ul>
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

        <ul className="footer-redesign-socials" aria-label="UTMIST social media">
          {socials.map(({ name, href, Mark, viewBox }) => (
            <li key={name}>
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`UTMIST on ${name}`}
                className="footer-redesign-social-link"
              >
                <Mark viewBox={viewBox} className="h-5 w-full" aria-hidden="true" focusable="false" />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
