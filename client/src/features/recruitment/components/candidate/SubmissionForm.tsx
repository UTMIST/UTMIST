import { useEffect, useState, type FormEvent } from "react";
import { PillButton, PillLink, Textarea } from "@/shared/ui";
import type { CandidateProfile, Posting } from "@/features/recruitment/types";

const endpoint = "/api/recruitment/applications";
type Receipt = { id: string; submittedAt: string };
type Result = Receipt | "loading" | "unavailable" | null;

export function SubmissionForm({
  posting,
  profile,
  ready,
}: {
  posting: Posting;
  profile: CandidateProfile;
  ready: boolean;
}) {
  const [receipt, setReceipt] = useState<Result>("loading");
  const [attempt, setAttempt] = useState(0);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(
          endpoint + "?posting=" + encodeURIComponent(posting.id),
          {
            headers: { "X-Expected-User-Id": profile.id },
            cache: "no-store",
            signal: controller.signal,
          },
        );
        if (!response.ok) throw new Error();
        const result: Receipt | null = await response.json();
        if (!controller.signal.aborted) setReceipt(result);
      } catch {
        if (!controller.signal.aborted) setReceipt("unavailable");
      }
    }
    void load();
    return () => controller.abort();
  }, [attempt, posting.id, profile.id]);

  if (receipt === "loading") return <p role="status">Checking application…</p>;
  if (receipt === "unavailable")
    return (
      <div className="space-y-4">
        <p role="alert">We couldn’t check your application.</p>
        <PillButton
          type="button"
          onClick={() => {
            setReceipt("loading");
            setAttempt(attempt + 1);
          }}
        >
          Check again
        </PillButton>
      </div>
    );
  if (receipt)
    return (
      <section
        role="status"
        className="space-y-3 rounded-2xl bg-white p-6 wrap-anywhere"
      >
        <h2 className="ui-section-heading">Application received</h2>
        <p>
          Submitted for {posting.title} on{" "}
          {new Date(receipt.submittedAt).toLocaleDateString("en-CA")}. Later
          profile changes won’t affect this submission.
        </p>
        <p className="text-sm text-muted-foreground">
          Confirmation {receipt.id}
        </p>
        <PillLink compact href="/apply">
          All open roles
        </PillLink>
      </section>
    );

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
        setError("Choose a PDF résumé up to 2 MB.");
        return;
      }
      body.set("resume", resume);
    }
    const { id, name, email, year, phone, education } = profile;
    body.set(
      "application",
      JSON.stringify({
        posting,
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
      const response = await fetch(endpoint, {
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
          Your saved details, answers and any PDF you attach will go to{" "}
          {posting.department.name} reviewers. You can submit once for this
          role. Later profile edits won’t change your application.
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
          Résumé (optional PDF, up to 2 MB)
          <input
            type="file"
            accept="application/pdf,.pdf"
            name="resume"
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
