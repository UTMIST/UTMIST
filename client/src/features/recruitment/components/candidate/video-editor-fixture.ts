import {
  PostingStatus,
  recruitmentId,
  type Posting,
} from "@/features/recruitment/types";
import { recruitmentFixtureSeed } from "@/features/recruitment/adapters";

// Sample posting for the candidate preview only. These are answers on the
// application, never fields on a user or a source of membership permissions.
export const faculties = [
  "Faculty of Applied Science & Engineering",
  "Faculty of Arts & Science",
  "University of Toronto Scarborough",
  "University of Toronto Mississauga",
  "Rotman Commerce",
  "School of Graduate Studies",
  "Faculty of Information",
  "Out of UofT Student",
  "Other",
];
export const motivations = [
  "Enrich ML knowledge",
  "Build a network with talented peers with the same interest",
  "Develop programming skills",
  "Gain professional development insights and skills (e.g., resume, interview)",
  "Learn about internships and campus research opportunities",
  "Gain software development experience from industry-collaborated projects",
  "Gain people management and project management skills and experience",
  "Gain event planning and management skills and experience",
  "Seek for connection and advice from faculty, professionals, and graduate students",
  "Mentor and support junior students to grow, professionally and academically",
  "Other",
];
export const sources = [
  "UTMIST Website",
  "Instagram",
  "LinkedIn",
  "Facebook",
  "Discord Server",
  "Newsletters",
  "Club Fair",
  "Through other organizations or our partners",
  "Faculty, professors, TA",
  "Friends and classmates",
  "Physical posters on campus",
  "Other",
];
export const questions = {
  faculty: "Registered Faculty at U of T",
  linkedin: "LinkedIn Profile",
  github: "GitHub",
  website: "Personal Website",
  membership:
    "Have you held an internal position (associate, director, or executive) at UTMIST in the past?",
  motivations:
    "Why are you interested in joining UTMIST? Please select no more than 3 options.",
  sources: "How did you hear about us? You can select more than one option.",
  previousRoles:
    "What role(s) have you held at UTMIST in the past? If you held multiple roles, please list all of them along with the corresponding year(s).",
  feedback:
    "Do you have any constructive feedback, suggestions for your previous department, or ideas for changes or new initiatives you would like to see implemented this year?",
  interest: "Why are you interested in joining UTMIST?",
  commitments:
    "Please outline your anticipated commitments for the 2026–27 academic year.",
  facultyOther: "Other faculty",
  motivationsOther: "Other motivation",
  sourcesOther: "Other discovery source",
};

export const memberOptions = ["Yes, I'm a returning member.", "No, I'm new!"];
const required = new Set([
  "faculty",
  "linkedin",
  "membership",
  "interest",
  "commitments",
]);
const content = {
  id: recruitmentId("department", "00000000-0000-4000-8000-000000000103"),
  name: "Content",
};
export const videoEditor: Posting = {
  id: recruitmentId("posting", "video-editor"),
  department: content,
  applicationUrl: "https://example.org/apply/video-editor",
  title: "Video Editor",
  summary: "Associate    •    3-5hrs/week",
  description:
    "You’ll bring UTMIST’s scripts to life, editing short-form educational content for Reels, Shorts, and TikTok. You’ll work closely with the Video Content Director and the team’s writers/researchers to turn ML concepts into fast-paced, engaging videos, and help cut clips from deMISTify and the podcast for cross-promotion.",
  status: PostingStatus.Open,
  opensAt: "2026-09-01T13:00:00.000Z",
  closesAt: "2027-01-15T04:59:59.000Z",
  questions: Object.entries(questions).map(([id, prompt]) => ({
    id: recruitmentId("question", id),
    prompt,
    required: required.has(id),
  })),
};

export const candidatePreviewSeed = {
  ...recruitmentFixtureSeed,
  departments: [...recruitmentFixtureSeed.departments, content],
  postings: [videoEditor, ...recruitmentFixtureSeed.postings],
};

export function activeVideoAnswers(answers: Readonly<Record<string, string>>) {
  const active = { ...answers };
  const skip =
    answers.membership === memberOptions[0]
      ? ["motivations", "sources"]
      : ["previousRoles", "feedback"];
  for (const key of skip) delete active[key];
  for (const key of ["faculty", "motivations", "sources"]) {
    if (!active[key]?.split("\n").includes("Other"))
      delete active[key + "Other"];
  }
  return active;
}

export function missingVideoAnswer(answers: Readonly<Record<string, string>>) {
  const active = activeVideoAnswers(answers);
  const fields = active.membership === memberOptions[0]
    ? ["previousRoles", "feedback"]
    : ["motivations", "sources"];
  for (const key of ["faculty", ...fields]) {
    if (!active[key]?.trim()) return questions[key as keyof typeof questions];
    if (active[key].split("\n").includes("Other") && !active[key + "Other"]?.trim()) {
      return questions[(key + "Other") as keyof typeof questions];
    }
  }
}
