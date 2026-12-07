import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";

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

const socials = [
  { name: "Discord", href: "https://discord.com/invite/88mSPw8", icon: discord },
  { name: "LinkedIn", href: "https://www.linkedin.com/company/utmist/", icon: linkedin },
  { name: "Instagram", href: "https://www.instagram.com/uoft_utmist/", icon: instagram },
  { name: "YouTube", href: "https://www.youtube.com/@UTMIST", icon: youtube },
  { name: "GitHub", href: "https://github.com/UTMIST", icon: github },
  { name: "Medium", href: "https://medium.com/demistify", icon: medium },
];

type FooterStyle = CSSProperties & { "--footer-accent": string };

export default function Footer({
  variant = "legacy",
  accentColor = "#1e19b1",
}: {
  variant?: "legacy" | "redesign";
  accentColor?: string;
}) {
  const style: FooterStyle = { "--footer-accent": accentColor };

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
      style={style}
    >
      <FlutedGlassBackground
        accentColor={accentColor}
        className="footer-backdrop"
        geometryScale="viewport"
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
          {socials.map(({ name, href, icon }) => (
            <li key={name}>
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`UTMIST on ${name}`}
                className="footer-redesign-social-link"
              >
                <Image src={icon} alt="" width={20} height={20} />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
