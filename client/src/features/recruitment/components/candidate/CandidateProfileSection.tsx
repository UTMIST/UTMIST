"use client";

import React from "react";
import { Input, Button } from "@/shared/ui";
import {
  YEAR_OPTIONS,
  formatDisplayDate,
  formatPhoneNumber,
  type CandidateProfileDraft,
} from "./candidate-form-utils";

interface CandidateProfileSectionProps {
  email: string;
  resumeUploadedAt?: string;
  draft: CandidateProfileDraft;
  errors: Readonly<Record<string, string>>;
  isSavingProfile: boolean;
  profileStatusMessage?: string;
  profileErrorMessage?: string;
  onChange: (field: keyof CandidateProfileDraft, value: string) => void;
  onSaveProfile: () => void;
}

export function CandidateProfileSection({
  email,
  resumeUploadedAt,
  draft,
  errors,
  isSavingProfile,
  profileStatusMessage,
  profileErrorMessage,
  onChange,
  onSaveProfile,
}: CandidateProfileSectionProps) {
  return (
    <section aria-labelledby="candidate-profile-heading" className="space-y-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2
            id="candidate-profile-heading"
            className="text-[28px] font-medium leading-snug"
          >
            2. Candidate profile
          </h2>
          <p className="mt-1 text-sm text-[var(--muted-foreground)]">
            Keep these core details up to date. They are shared with the
            department reviewing your application.
          </p>
        </div>
        <Button
          size="sm"
          variant="outline"
          type="button"
          onClick={onSaveProfile}
          disabled={isSavingProfile}
          className="h-auto rounded-full border border-[var(--secondary)] px-4 py-2 text-sm font-medium text-[var(--secondary)] transition hover:bg-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSavingProfile ? "Saving profile..." : "Save profile"}
        </Button>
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

      <div className="grid grid-cols-1 gap-7 md:grid-cols-2">
        <div className="flex flex-col gap-2.5">
          <label
            htmlFor="candidateEmail"
            className="text-lg font-medium sm:text-xl"
          >
            Account email
          </label>
          <Input
            id="candidateEmail"
            type="email"
            value={email}
            readOnly
            className="h-14 rounded-md border border-[var(--recruitment-border)] bg-[var(--muted)] px-4 py-3 text-base shadow-none text-gray-600"
          />
        </div>

        <div className="flex flex-col gap-2.5">
          <label
            htmlFor="candidateName"
            className="text-lg font-medium sm:text-xl"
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
            placeholder="Ada Lovelace"
          />
          {errors.name && (
            <p id="candidateName-error" className="text-xs text-red-600">
              {errors.name}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-2.5">
          <label
            htmlFor="candidatePhone"
            className="text-lg font-medium sm:text-xl"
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
            aria-describedby={errors.phone ? "candidatePhone-error" : undefined}
            className={`h-14 rounded-md border bg-white px-4 py-3 text-base shadow-none focus:outline-none focus:ring-2 focus:ring-[var(--secondary)] ${
              errors.phone
                ? "border-red-400"
                : "border-[var(--recruitment-border)]"
            }`}
            placeholder="416-555-0199"
          />
          {errors.phone && (
            <p id="candidatePhone-error" className="text-xs text-red-600">
              {errors.phone}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-2.5">
          <label
            htmlFor="candidateYear"
            className="text-lg font-medium sm:text-xl"
          >
            Year of study <span className="text-red-600">*</span>
          </label>
          <select
            id="candidateYear"
            value={draft.year}
            onChange={(e) => onChange("year", e.target.value)}
            aria-invalid={Boolean(errors.year)}
            aria-describedby={errors.year ? "candidateYear-error" : undefined}
            className={`h-14 rounded-md border bg-white bg-white px-4 py-3 text-base shadow-none focus:outline-none focus:ring-2 focus:ring-[var(--secondary)] ${
              errors.year
                ? "border-red-400"
                : "border-[var(--recruitment-border)]"
            }`}
          >
            <option value="">Select year of study</option>
            {YEAR_OPTIONS.map((yearOption) => (
              <option key={yearOption} value={yearOption}>
                {yearOption}
              </option>
            ))}
          </select>
          {errors.year && (
            <p id="candidateYear-error" className="text-xs text-red-600">
              {errors.year}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-2.5">
          <label
            htmlFor="candidateSchool"
            className="text-lg font-medium sm:text-xl"
          >
            School <span className="text-red-600">*</span>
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
            placeholder="University of Toronto"
          />
          {errors.school && (
            <p id="candidateSchool-error" className="text-xs text-red-600">
              {errors.school}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-2.5">
          <label
            htmlFor="candidateFieldOfStudy"
            className="text-lg font-medium sm:text-xl"
          >
            Field of study <span className="text-red-600">*</span>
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
            placeholder="Computer Science"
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

        <div className="flex flex-col gap-2.5">
          <label
            htmlFor="candidateGraduationYear"
            className="text-lg font-medium sm:text-xl"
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
            placeholder="2028"
          />
        </div>

        <div className="flex flex-col justify-center min-h-14 rounded-md border border-[var(--recruitment-border)] bg-[var(--muted)] px-4 py-3 text-xs text-[var(--muted-foreground)]">
          <span className="font-medium text-gray-800">Resume status</span>
          <span className="mt-0.5">
            {resumeUploadedAt
              ? `Resume on file (updated ${formatDisplayDate(resumeUploadedAt)}).`
              : "No resume on file yet. Live resume upload is wired in the integration phase."}
          </span>
        </div>
      </div>
    </section>
  );
}
