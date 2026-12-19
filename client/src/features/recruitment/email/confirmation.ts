import "server-only";

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { after } from "next/server";
import type { User } from "@supabase/supabase-js";
import { z } from "zod";
import { claimApplicationConfirmation, markApplicationConfirmationSent } from "@/shared/lib/server";
import { confirmationSnapshot } from "@/features/recruitment/adapters/application-data";
import { normalizedYear } from "@/features/recruitment/components/candidate/candidate-form-utils";

const emailDirectory = join(process.cwd(), "src/features/recruitment/email");
const logoFile = "utmist-signature.png";
const logoId = "utmist-logo";
const logoLine = `![UTMIST](cid:${logoId})`;
const address = z.string().email();
const submissionDate = new Intl.DateTimeFormat("en-CA", {
  dateStyle: "long", timeStyle: "short", timeZone: "America/Toronto",
});
const headingUnderline = /^-{3,}$/;
const htmlEntities: Record<string, string> = {
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
};

function escapeHtml(text: string) {
  return text.replace(/[&<>"']/g, (character) => htmlEntities[character]);
}

function renderHtml(body: string, valueFor: (key: string) => string) {
  function renderLine(line: string) {
    let html = "";
    let end = 0;
    // Interpret only template syntax. Applicant-supplied values stay plain text.
    const tokens = /{{\s*([A-Za-z]+)\s*}}|\[([^\]]+)\]\((https:\/\/[^\s()<>"']+)\)|\*\*([^\n]+?)\*\*/g;
    for (const match of line.matchAll(tokens)) {
      const [token, key, label, url, bold] = match;
      html += escapeHtml(line.slice(end, match.index));
      if (key) {
        html += escapeHtml(valueFor(key)).replace(/\r\n|\r|\n/g, "<br>\n");
      } else if (bold) {
        html += `<strong>${renderLine(bold)}</strong>`;
      } else {
        html += `<a href="${escapeHtml(url)}">${escapeHtml(label)}</a>`;
      }
      end = match.index + token.length;
    }
    return html + escapeHtml(line.slice(end));
  }

  const lines = body.split("\n");
  return lines.flatMap((line, index) => {
    if (line === logoLine) {
      return [`<img src="cid:${logoId}" alt="UTMIST" width="206" height="63" style="display:block">`];
    }
    if (headingUnderline.test(line) && lines[index - 1]?.trim()) return [];
    const html = renderLine(line);
    return line.trim() && headingUnderline.test(lines[index + 1] ?? "")
      ? [`<strong>${html}</strong>`]
      : [html];
  }).join("<br>\n");
}

async function renderConfirmation(snapshot: z.infer<typeof confirmationSnapshot>) {
  const { profile, posting, answers, hasResume, submittedAt } = snapshot;
  const byQuestion = new Map(answers.map(({ questionId, answer }) => [questionId, answer]));
  const answersText = posting.questions.map(({ id, prompt }, index) =>
    `${index + 1}. ${prompt}\n${byQuestion.get(id) || "No response provided"}`,
  ).join("\n\n");
  const values = {
    name: profile.name,
    position: posting.title,
    department: posting.department.name,
    // The template supplies the sentence-ending period after the timestamp.
    submittedAt: submissionDate.format(new Date(submittedAt)).replace(/\.$/, ""),
    email: profile.email,
    phone: profile.phone || "Not provided",
    year: normalizedYear(profile.year),
    school: profile.education.school,
    fieldOfStudy: profile.education.fieldOfStudy,
    graduationYear: profile.education.graduationYear || "Not provided",
    resume: hasResume ? "PDF attached to your application" : "No resume attached",
    answers: answersText || "This posting had no questions.",
  };

  const template = await readFile(join(emailDirectory, "application-confirmation.md"), "utf8");
  const [subjectLine, ...body] = template.trim().split(/\r?\n/);
  if (!subjectLine.startsWith("Subject: ")) throw new Error("Missing confirmation email subject");
  function valueFor(key: string) {
    if (!Object.hasOwn(values, key)) throw new Error("Unknown confirmation email placeholder");
    return values[key as keyof typeof values];
  }
  function renderText(text: string) {
    return text.replace(/{{\s*([A-Za-z]+)\s*}}/g, (_, key: string) => valueFor(key));
  }
  const bodyTemplate = body.join("\n").trim();
  const textTemplate = body.filter((line) => line !== logoLine).join("\n").trim();
  const attachments = body.includes(logoLine) ? [{
    filename: logoFile,
    content: await readFile(join(emailDirectory, logoFile), "base64"),
    content_type: "image/png",
    content_id: logoId,
  }] : undefined;
  return {
    subject: renderText(subjectLine.slice("Subject: ".length)).replace(/\s+/g, " ").trim(),
    text: renderText(textTemplate.replace(/\*\*([^\n]+?)\*\*/g, "$1")),
    html: renderHtml(bodyTemplate, valueFor),
    attachments,
  };
}

export function scheduleApplicationConfirmation(user: User, applicationId: string) {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.RECRUITMENT_FROM_EMAIL?.trim();
  const email = address.safeParse(user.email);
  if (!apiKey || !from || !user.email_confirmed_at || !email.success) return;

  after(async () => {
    try {
      const { data, error } = await claimApplicationConfirmation(user.id, applicationId, email.data);
      if (error) throw new Error("Unable to claim the confirmation email");
      if (!data) return;

      const message = await renderConfirmation(confirmationSnapshot.parse(data));
      const result = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "Idempotency-Key": `recruitment-confirmation/${applicationId}`,
        },
        body: JSON.stringify({ from, to: [email.data], ...message }),
        signal: AbortSignal.timeout(5000),
      });
      if (!result.ok) throw new Error("Confirmation email was not accepted");
      const marked = await markApplicationConfirmationSent(applicationId);
      if (marked.error) throw new Error("Unable to record confirmation email");
    } catch {
      console.error("Recruitment confirmation email delivery failed.");
    }
  });
}
