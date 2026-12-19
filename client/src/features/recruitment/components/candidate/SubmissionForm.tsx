import { useState, type FormEvent } from "react";
import { PillButton, Textarea } from "@/shared/ui";
import type { CandidateProfile, Posting } from "@/features/recruitment/types";

import { applicationEndpoint, ApplicationReceipt, type ApplicationReceiptState } from "./ApplicationReceipt";

export function SubmissionForm({
  posting,
  profile,
  ready,
  applicationReceipt,
}: {
  posting: Posting;
  profile: CandidateProfile;
  ready: boolean;
  applicationReceipt: ApplicationReceiptState;
}) {
  const { receipt, setReceipt, retry } = applicationReceipt;
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  if (receipt === "loading") return <p role="status">Checking application…</p>;
  if (receipt === "unavailable")
    return (
      <div className="space-y-4">
        <p role="alert">We couldn’t check your application.</p>
        <PillButton
          type="button"
          onClick={retry}
        >
          Check again
        </PillButton>
      </div>
    );
  if (receipt) return <ApplicationReceipt receipt={receipt} title={posting.title} />;

  async function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ready || pending) return;
    const fields = new FormData(event.currentTarget);
    const answers = posting.questions.map(({ id }, index) => ({
      questionId: id,
      answer: String(fields.get("answer-" + index) ?? "").trim(),
    }));
    if (
      answers.some(({ answer }, i) => posting.questions[i].required && !answer)
    ) {
      setError("Answer each required question.");
      return;
    }
    const resume = fields.get("resume");
    const body = new FormData();
    if (resume instanceof File && resume.name) {
      if (
        resume.type !== "application/pdf" ||
        !resume.size ||
        resume.size > 2 * 1024 * 1024
      ) {
        setError("Choose a PDF resume up to 2 MB.");
        return;
      }
      body.set("resume", resume);
    } else if (posting.resumeRequired) {
      setError("Attach a PDF resume to apply for this position.");
      return;
    }
    const { id, name, email, year, phone, education } = profile;
    const postingSnapshot = { ...posting };
    delete postingSnapshot.applicationPath;
    body.set(
      "application",
      JSON.stringify({
        posting: postingSnapshot,
        answers,
        profile: {
          id,
          name,
          email,
          year,
          phone: phone ?? "",
          education: {
            school: education?.school,
            fieldOfStudy: education?.fieldOfStudy,
            graduationYear: education?.graduationYear,
          },
        },
      }),
    );
    setPending(true);
    setError("");
    try {
      const response = await fetch(applicationEndpoint, {
        method: "POST",
        headers: { "X-Expected-User-Id": id },
        body,
      });
      const result = await response.json();
      if (!response.ok && [400, 401, 409, 413].includes(response.status)) {
        setError(result.error);
        return;
      }
      if (!response.ok || !result?.id || !result.submittedAt) throw new Error();
      setReceipt(result);
    } catch {
      setError(
        "We couldn’t confirm submission. Try again. You won’t apply twice.",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <form
      onSubmit={apply}
      className="space-y-6 border-t border-[var(--recruitment-rule)] pt-8 wrap-anywhere"
    >
      <div className="space-y-2">
        <h2 className="ui-section-heading">Apply for {posting.title}</h2>
        <p>
          Your answers and documents you attach for this role will go to the{" "}
          {posting.department.name} team. You can submit once for this role.
          Please note that if you edit your profile after submission, this
          application will stay unchanged.
        </p>
      </div>
      <fieldset disabled={pending} className="min-w-0 space-y-6">
        {posting.questions.map((question, index) => (
          <label key={question.id} className="grid gap-2 font-medium">
            <span>
              {question.prompt}
              {question.required ? (
                <span className="text-red-700"> *</span>
              ) : (
                " (optional)"
              )}
            </span>
            <Textarea
              name={"answer-" + index}
              required={question.required}
              maxLength={5000}
              rows={5}
              className="min-h-32 resize-y rounded-xl border-[var(--recruitment-border)] bg-white p-4 text-base font-normal"
            />
          </label>
        ))}
        <label className="grid min-w-0 gap-2 font-medium">
          Resume ({posting.resumeRequired ? "required" : "optional"} PDF, up to 2 MB)
          <input
            type="file"
            accept="application/pdf,.pdf"
            name="resume"
            required={posting.resumeRequired}
            className="ui-focus w-full min-w-0 rounded-xl border border-[var(--recruitment-border)] bg-white p-3 text-sm font-normal file:me-3 file:cursor-pointer file:rounded-full file:bg-secondary file:px-4 file:py-2 file:text-white"
          />
        </label>
      </fieldset>
      <div className="flex flex-wrap items-center justify-end gap-4">
        {!ready && (
          <p role="status">Complete and save your profile above to submit.</p>
        )}
        {error && (
          <p role="alert" className="text-red-800">
            {error}
          </p>
        )}
        <PillButton
          disabled={!ready || pending}
          type="submit"
          className="w-full justify-between bg-white sm:w-auto"
        >
          {pending ? "Submitting…" : "Submit application"}
        </PillButton>
      </div>
    </form>
  );
}
