"use client";

import { useState } from "react";
import { Input, Textarea } from "@/shared/ui";
import {
  faculties,
  memberOptions,
  motivations,
  questions,
  sources,
} from "./video-editor-fixture";

export interface AnswerFields {
  answers: Readonly<Record<string, string>>;
  onAnswer: (id: string, value: string) => void;
}

const field =
  "h-14 rounded-md border-[var(--recruitment-border)] bg-white px-4 text-base shadow-none";
const heading = "border-t border-[var(--recruitment-rule)] pt-3";
const label = "text-base font-medium leading-relaxed";
const hint = "text-sm leading-relaxed text-muted-foreground";

function Choices({
  id,
  options,
  answers,
  onAnswer,
}: AnswerFields & {
  id: "membership" | "faculty" | "motivations" | "sources";
  options: readonly string[];
}) {
  const multiple = id === "motivations" || id === "sources";
  const selected = answers[id]?.split("\n").filter(Boolean) ?? [];
  const other = id === "membership" ? null : (`${id}Other` as const);
  const columns =
    id === "motivations"
      ? ""
      : "sm:grid-cols-2 sm:grid-flow-col sm:grid-rows-[repeat(var(--rows),auto)]";
  return (
    <fieldset className="min-w-0">
      <legend className={label}>
        {questions[id]} <span className="text-red-600">*</span>
      </legend>
      <div
        className={`mt-3 grid gap-x-7 gap-y-0.5 ${columns}`}
        style={
          { "--rows": Math.ceil(options.length / 2) } as React.CSSProperties
        }
      >
        {options.map((option, index) => {
          const checked = selected.includes(option);
          return (
            <label
              key={option}
              className={`flex items-start gap-3 py-[7px] text-base leading-relaxed has-disabled:opacity-60 ${
                id === "faculty" && option === "Other"
                  ? "sm:col-start-1 sm:row-start-[var(--rows)]"
                  : ""
              }`}
            >
              <input
                type={multiple ? "checkbox" : "radio"}
                name={id}
                value={option}
                className={`mt-px size-[22px] shrink-0 cursor-pointer accent-[var(--recruitment-blue)] ${multiple ? "not-checked:appearance-none not-checked:rounded-[4px] not-checked:border not-checked:border-[var(--recruitment-border)] not-checked:bg-white" : "rounded-full not-checked:appearance-none not-checked:bg-[url('/recruitment/year-radio.svg')]"}`}
                checked={checked}
                required={!multiple || (index === 0 && !selected.length)}
                disabled={
                  id === "motivations" && !checked && selected.length >= 3
                }
                onChange={(event) =>
                  onAnswer(
                    id,
                    multiple
                      ? (event.target.checked
                          ? [...selected, option]
                          : selected.filter((item) => item !== option)
                        ).join("\n")
                      : option,
                  )
                }
              />
              {option}
              {option === "Other" && ":"}
            </label>
          );
        })}
      </div>
      {other && (
        <Input
          aria-label={questions[other]}
          className={field + " mt-2 disabled:opacity-100"}
          value={answers[other] ?? ""}
          required={selected.includes("Other")}
          pattern=".*\S.*"
          disabled={!selected.includes("Other")}
          onChange={(event) => onAnswer(other, event.target.value)}
        />
      )}
    </fieldset>
  );
}

export function FacultyQuestion(props: AnswerFields) {
  return <Choices {...props} id="faculty" options={faculties} />;
}

export function VideoEditorQuestions(props: AnswerFields) {
  const { answers, onAnswer } = props;
  const returning = answers.membership === memberOptions[0];
  const isNew = answers.membership === memberOptions[1];
  const showBothMemberSections = !returning && !isNew;
  const words = answers.interest?.match(/\S+/g)?.length ?? 0;
  function essay(
    id: "previousRoles" | "feedback" | "interest" | "commitments",
    help?: string,
  ) {
    return (
      <div className="space-y-2.5">
        <label htmlFor={id} className={label + " block"}>
          {questions[id]} <span className="text-red-600">*</span>
        </label>
        {help && (
          <p className={hint} id={id + "-help"}>
            {help}
          </p>
        )}
        <Textarea
          id={id}
          aria-describedby={help ? id + "-help" : undefined}
          required
          className={
            field +
            " py-3 " +
            (id === "interest" ? "min-h-[200px]" : "min-h-[180px]")
          }
          value={answers[id] ?? ""}
          onChange={(event) => {
            const value = event.target.value;
            const tooLong =
              id === "interest" && (value.match(/\S+/g)?.length ?? 0) > 200;
            event.target.setCustomValidity(
              tooLong
                ? "Keep your response to 200 words or fewer."
                : !value.trim()
                  ? "Please enter a response."
                  : "",
            );
            onAnswer(id, value);
          }}
        />
        {id === "interest" && (
          <p className={`text-right text-sm leading-relaxed ${words > 200 ? "text-red-700" : "text-muted-foreground"}`}>
            {words} / 200 words
          </p>
        )}
      </div>
    );
  }
  return (
    <>
      <div className="space-y-7">
        <div className="grid gap-x-6 gap-y-7 md:grid-cols-2">
          {(["linkedin", "github", "website"] as const).map((id) => (
            <label
              key={id}
              className={`flex flex-col gap-2.5 ${label} ${id === "linkedin" ? "md:col-span-2" : ""}`}
            >
              <span>
                {questions[id]}
                {id === "linkedin" && <span className="text-red-600">{" *"}</span>}
              </span>
              <Input
                type="url"
                required={id === "linkedin"}
                value={answers[id] ?? ""}
                onChange={(event) => onAnswer(id, event.target.value)}
                className={field}
              />
            </label>
          ))}
        </div>
        <Choices {...props} id="membership" options={memberOptions} />
      </div>
      {!returning && (
        <section className="space-y-7">
          <h3 className={heading}>
            02  /  Additional Questions for New Members
          </h3>
          <p className="ui-section-copy">
            We’d like to collect your inputs to inform us on decision-making and
            program ideation. Thank you!
          </p>
          <Choices {...props} id="motivations" options={motivations} />
          <Choices {...props} id="sources" options={sources} />
        </section>
      )}
      {!isNew && (
        <section className="space-y-7">
          <h3 className={heading}>
            {showBothMemberSections ? "03" : "02"}  /  Additional Questions for Returning Members
          </h3>
          <p className="ui-section-copy">
            If you have any advice or constructive feedback to UTMIST or your
            previous department, please feel free to share. Thank you!
          </p>
          {essay("previousRoles")}
          {essay("feedback")}
        </section>
      )}
      <section className="space-y-7">
        <h3 className={heading}>
          {showBothMemberSections ? "04" : "03"}  /  Now, we’d love to get to know you better!
        </h3>
        <div className="ui-section-copy space-y-4">
          <p>
            This section includes a few questions about you and your thoughts on
            the executive role. It should take approximately 30 minutes to
            complete.
          </p>
          <p>
            If selected, you will be invited to an interview that will include a
            mix of technical, situational (case-based), and behavioural
            questions.
          </p>
        </div>
        {essay(
          "interest",
          "(Maximum 200 words. Please also describe the department and role you are applying to, and why it interests you.)",
        )}
        {essay(
          "commitments",
          "Include academic workload, research or part-time positions, and other extracurricular activities.",
        )}
        <ResumePicker />
      </section>
    </>
  );
}

function ResumePicker() {
  const [filename, setFilename] = useState("");
  const [error, setError] = useState("");
  return (
    <div className="space-y-3">
      <label htmlFor="sample-resume" className={label}>
        Please upload your resume or CV here. <span className="text-red-600">*</span>
      </label>
      <p id="resume-help" className={hint}>
        PDF, DOC or DOCX, up to 10 MB. The file stays on your device.
      </p>
      <div className="flex flex-col items-center gap-3 rounded-lg border border-[var(--recruitment-border)] bg-white p-6">
        <label className="relative cursor-pointer rounded-full bg-[var(--recruitment-surface)] px-6 py-3 text-base font-medium focus-within:ring-2 focus-within:ring-[var(--secondary)]">
          Choose file
          <input
            id="sample-resume"
            type="file"
            required
            accept=".pdf,.doc,.docx"
            aria-describedby="resume-help resume-status"
            className="absolute inset-0 w-full cursor-pointer opacity-0"
            onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              const message =
                file &&
                (file.size > 10 * 1024 * 1024 ||
                  !/\.(pdf|docx?)$/i.test(file.name))
                  ? "Choose a PDF, DOC or DOCX file up to 10 MB."
                  : "";
              event.currentTarget.setCustomValidity(message);
              setError(message);
              setFilename(file?.name ?? "");
            }}
          />
        </label>
        <p
          id="resume-status"
          role="status"
          className={hint + " max-w-full break-all"}
        >
          {filename || "No file selected"}
        </p>
        {error && (
          <p role="alert" className="text-red-700">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
