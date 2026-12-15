// SDK-free metadata shared by discovery and the provider allowlist.
// Register a flag here once; definitions.ts supplies its runtime evaluator.
export const flagCatalog = {
  "Web-Redesign": {
    description: "Show the redesigned homepage, page heroes, navigation and footer",
    origin: "https://vercel.com/utmist-infrastructure/client/flag/Web-Redesign",
    defaultValue: false,
    options: [
      { value: false, label: "Current website" },
      { value: true, label: "Website redesign" },
    ],
  },
  "Recruitment-Preview": {
    description: "Show the synthetic candidate and reviewer recruitment previews",
    origin: "https://vercel.com/utmist-infrastructure/client/flag/Recruitment-Preview",
    defaultValue: false,
    options: [
      { value: false, label: "Off" },
      { value: true, label: "Preview" },
    ],
  },
  "CMS-Access": {
    description: "Access to the UTMIST CMS controls",
    origin: "https://vercel.com/utmist-infrastructure/client/flag/CMS-Access",
    defaultValue: false,
    options: [
      { value: false, label: "Off" },
      { value: true, label: "On" },
    ],
  },
  MISTMatch: {
    description: "Enable Misty account linking and membership verification on the website",
    origin: "https://vercel.com/utmist-infrastructure/client/flag/MISTMatch",
    defaultValue: false,
    options: [
      { value: false, label: "Off" },
      { value: true, label: "On" },
    ],
  },
};
