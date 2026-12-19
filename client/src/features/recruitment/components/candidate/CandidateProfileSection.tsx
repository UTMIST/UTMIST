"use client";

import React from "react";
import { Input, Button } from "@/shared/ui";
import {
  YEAR_OPTIONS,
  YEAR_LABELS,
  formatPhoneNumber,
  type CandidateProfileDraft,
} from "./candidate-form-utils";

interface CandidateProfileSectionProps {
  email: string;
  facultyQuestion?: React.ReactNode;
  draft: CandidateProfileDraft;
  errors: Readonly<Record<string, string>>;
  isSavingProfile: boolean;
  profileStatusMessage?: string;
  profileErrorMessage?: string;
  onChange: (field: keyof CandidateProfileDraft, value: string) => void;
  onSaveProfile?: () => void;
}

export function CandidateProfileSection({
  email,
  facultyQuestion,
  draft,
  errors,
  isSavingProfile,
  profileStatusMessage,
  profileErrorMessage,
  onChange,
  onSaveProfile,
}: CandidateProfileSectionProps) {
  return (
    <section
      aria-labelledby="candidate-profile-heading"
      className="space-y-7 border-t border-[var(--recruitment-rule)] pt-3"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 id="candidate-profile-heading">
            {onSaveProfile && "01  /  "}About You
          </h3>
        </div>
        {onSaveProfile && (
          <Button
            size="sm"
            variant="outline"
            type="button"
            onClick={(event) => {
              // Saving only the profile skips the browser's form submit checks.
              const form = event.currentTarget.form;
              for (const id of ["given-name", "family-name"]) {
                const input = form?.querySelector<HTMLInputElement>(
                  `input[autocomplete="${id}"]`,
                );
                if (input && !input.reportValidity()) return;
              }
              onSaveProfile();
            }}
            disabled={isSavingProfile}
            className="h-auto rounded-full border border-[var(--secondary)] px-4 py-2 text-sm font-medium text-[var(--secondary)] transition hover:bg-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSavingProfile ? "Saving profile..." : "Save profile"}
          </Button>
        )}
      </div>

      {profileStatusMessage && (
        <div
          role="status"
          className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          {profileStatusMessage}
        </div>
      )}

      {profileErrorMessage && (
        <div
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {profileErrorMessage}
        </div>
      )}

      <div className="grid grid-cols-1 gap-x-6 gap-y-7 md:grid-cols-2 [&_input]:placeholder:text-muted-foreground/85">
        {facultyQuestion ? (
          <NameFields
            name={draft.name}
            onChange={(name) => onChange("name", name)}
            error={errors.name}
          />
        ) : (
          <div className="flex flex-col gap-2.5">
            <label
              htmlFor="candidateName"
              className="text-base font-medium leading-relaxed"
            >
              Full name <span className="text-red-600">*</span>
            </label>
            <Input
              id="candidateName"
              type="text"
              value={draft.name}
              onChange={(e) => onChange("name", e.target.value)}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? "candidateName-error" : undefined}
              className={`h-14 rounded-md border bg-white px-4 py-3 text-base shadow-none focus:outline-none focus:ring-2 focus:ring-[var(--secondary)] ${
                errors.name
                  ? "border-red-400"
                  : "border-[var(--recruitment-border)]"
              }`}
              placeholder="e.g. Jordan Lee"
            />
            {errors.name && (
              <p id="candidateName-error" className="text-xs text-red-600">
                {errors.name}
              </p>
            )}
          </div>
        )}
        <div
          className={`flex flex-col gap-2.5 ${facultyQuestion ? "md:col-span-2" : ""}`}
        >
          <label
            htmlFor="candidateEmail"
            className="text-base font-medium leading-relaxed"
          >
            {facultyQuestion ? "U of T Email" : "Account email"}
          </label>
          <Input
            id="candidateEmail"
            type="email"
            value={email}
            readOnly
            className="h-14 rounded-md border border-[var(--recruitment-border)] bg-white px-4 py-3 text-base shadow-none text-muted-foreground"
          />
        </div>

        {facultyQuestion && (
          <div className="md:col-span-2">{facultyQuestion}</div>
        )}
        <fieldset
          className="space-y-2.5 md:col-span-2"
          aria-invalid={Boolean(errors.year)}
          aria-describedby={errors.year ? "candidateYear-error" : undefined}
        >
          <legend className="text-base font-medium leading-relaxed">
            Year of study <span className="text-red-600">*</span>
          </legend>
          <div className="grid gap-x-7 gap-y-0.5 sm:grid-cols-2 sm:grid-flow-col sm:grid-rows-4">
            {YEAR_OPTIONS.map((year) => (
              <label
                key={year}
                className="flex cursor-pointer items-center gap-3 py-[7px] text-base leading-relaxed"
              >
                <input
                  type="radio"
                  name="candidateYear"
                  value={year}
                  checked={draft.year === year}
                  onChange={() => onChange("year", year)}
                  className="ui-focus size-[22px] shrink-0 cursor-pointer rounded-full accent-[var(--recruitment-blue)] not-checked:appearance-none not-checked:bg-[url('/recruitment/year-radio.svg')]"
                />
                {YEAR_LABELS[year]}
              </label>
            ))}
          </div>
          {errors.year && (
            <p id="candidateYear-error" className="text-xs text-red-600">
              {errors.year}
            </p>
          )}
        </fieldset>

        <div className="flex flex-col gap-2.5 md:col-span-2">
          <label
            htmlFor="candidateSchool"
            className="text-base font-medium leading-relaxed"
          >
            {facultyQuestion
              ? "University (if non-UofT student (Canada Only), otherwise mention N/A)"
              : "School"}{" "}
            <span className="text-red-600">*</span>
          </label>
          <Input
            id="candidateSchool"
            type="text"
            value={draft.school}
            onChange={(e) => onChange("school", e.target.value)}
            aria-invalid={Boolean(errors.school)}
            aria-describedby={
              errors.school ? "candidateSchool-error" : undefined
            }
            className={`h-14 rounded-md border bg-white px-4 py-3 text-base shadow-none focus:outline-none focus:ring-2 focus:ring-[var(--secondary)] ${
              errors.school
                ? "border-red-400"
                : "border-[var(--recruitment-border)]"
            }`}
            placeholder="e.g. York University"
          />
          {errors.school && (
            <p id="candidateSchool-error" className="text-xs text-red-600">
              {errors.school}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-2.5 md:col-span-2">
          <label
            htmlFor="candidateFieldOfStudy"
            className="text-base font-medium leading-relaxed"
          >
            {facultyQuestion
              ? "Discipline and Program of Study (Major, Minor, Specialist, Certificate)"
              : "Field of study"}{" "}
            <span className="text-red-600">*</span>
          </label>
          <Input
            id="candidateFieldOfStudy"
            type="text"
            value={draft.fieldOfStudy}
            onChange={(e) => onChange("fieldOfStudy", e.target.value)}
            aria-invalid={Boolean(errors.fieldOfStudy)}
            aria-describedby={
              errors.fieldOfStudy ? "candidateFieldOfStudy-error" : undefined
            }
            className={`h-14 rounded-md border bg-white px-4 py-3 text-base shadow-none focus:outline-none focus:ring-2 focus:ring-[var(--secondary)] ${
              errors.fieldOfStudy
                ? "border-red-400"
                : "border-[var(--recruitment-border)]"
            }`}
            placeholder="e.g. Computer Science"
          />
          {errors.fieldOfStudy && (
            <p
              id="candidateFieldOfStudy-error"
              className="text-xs text-red-600"
            >
              {errors.fieldOfStudy}
            </p>
          )}
        </div>

        {!facultyQuestion && (
            <div className="flex flex-col gap-2.5">
              <label
                htmlFor="candidateGraduationYear"
                className="text-base font-medium leading-relaxed"
              >
                Expected graduation year
              </label>
              <Input
                id="candidateGraduationYear"
                type="text"
                inputMode="numeric"
                maxLength={4}
                value={draft.graduationYear}
                onChange={(e) =>
                  onChange("graduationYear", e.target.value.replace(/\D/g, ""))
                }
                className="h-14 rounded-md border border-[var(--recruitment-border)] bg-white px-4 py-3 text-base shadow-none focus:outline-none focus:ring-2 focus:ring-[var(--secondary)]"
                placeholder="YYYY"
              />
            </div>
        )}
        <div className="flex flex-col gap-2.5">
          <label
            htmlFor="candidatePhone"
            className="text-base font-medium leading-relaxed"
          >
            Phone number
          </label>
          <Input
            id="candidatePhone"
            type="tel"
            value={draft.phone}
            onChange={(e) =>
              onChange("phone", formatPhoneNumber(e.target.value))
            }
            maxLength={12}
            aria-invalid={Boolean(errors.phone)}
            aria-describedby={
              errors.phone ? "candidatePhone-error" : undefined
            }
            className={`h-14 rounded-md border bg-white px-4 py-3 text-base shadow-none focus:outline-none focus:ring-2 focus:ring-[var(--secondary)] ${
              errors.phone
                ? "border-red-400"
                : "border-[var(--recruitment-border)]"
            }`}
            placeholder="e.g. 416-555-0123"
          />
          {errors.phone && (
            <p id="candidatePhone-error" className="text-xs text-red-600">
              {errors.phone}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

// Keep separately edited name parts intact while the adapter accepts a single name.
function NameFields({
  name,
  onChange,
  error,
}: {
  name: string;
  onChange: (value: string) => void;
  error?: string;
}) {
  const [first, setFirst] = React.useState(() => name.split(" ")[0]);
  const [last, setLast] = React.useState(() =>
    name.slice(first.length).trimStart(),
  );
  return (
    <>
      <label className="flex flex-col gap-2.5 text-base font-medium leading-relaxed">
        <span>
          First Name <span className="text-red-600">*</span>
        </span>
        <Input
          required
          autoComplete="given-name"
          value={first}
          pattern=".*\S.*"
          className="h-14 rounded-md border-[var(--recruitment-border)] bg-white px-4 text-base shadow-none"
          onChange={(event) => {
            setFirst(event.target.value);
            onChange(event.target.value + " " + last);
          }}
        />
      </label>
      <label className="flex flex-col gap-2.5 text-base font-medium leading-relaxed">
        <span>
          Last Name <span className="text-red-600">*</span>
        </span>
        <Input
          required
          autoComplete="family-name"
          value={last}
          pattern=".*\S.*"
          className="h-14 rounded-md border-[var(--recruitment-border)] bg-white px-4 text-base shadow-none"
          onChange={(event) => {
            setLast(event.target.value);
            onChange(first + " " + event.target.value);
          }}
        />
      </label>
      {error && (
        <p role="alert" className="text-sm text-red-700 md:col-span-2">
          {error}
        </p>
      )}
    </>
  );
}
