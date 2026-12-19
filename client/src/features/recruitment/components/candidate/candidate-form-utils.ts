import {
  RecruitmentAdapterError,
  RecruitmentErrorCode,
  type CandidateProfile,
  type CandidateProfileUpdate,
  type Posting,
} from "@/features/recruitment/types";
import { validatePhoneNumber } from "@/shared/lib";

export interface CandidateProfileDraft {
  firstName: string;
  lastName: string;
  phone: string;
  year: string;
  school: string;
  fieldOfStudy: string;
  educationLevel: string;
  graduationMonth: string;
  graduationYear: string;
}

export const YEAR_OPTIONS = [
  "1st Year",
  "2nd Year",
  "3rd Year",
  "PEY",
  "4th Year",
  "Masters",
  "PhD",
] as const;

export const YEAR_LABELS: Record<(typeof YEAR_OPTIONS)[number], string> = {
  "1st Year": "First Year",
  "2nd Year": "Second Year",
  "3rd Year": "Third Year",
  PEY: "PEY/ASIP Co-op Year",
  "4th Year": "Fourth Year or Above",
  Masters: "Master’s",
  PhD: "PhD",
};

// Member profiles store select values, while synthetic profiles use labels.
const memberYears: ReadonlyMap<string, string> = new Map([
  ["1", "1st Year"], ["2", "2nd Year"], ["3", "3rd Year"], ["4", "4th Year"],
  ["masters", "Masters"], ["phd", "PhD"],
]);

export function normalizedYear(year = "") {
  return memberYears.get(year) ?? year;
}

export function memberYear(year: string) {
  for (const [value, label] of memberYears) {
    if (label === year) return value;
  }
  return year;
}

export function profileToDraft(profile: CandidateProfile): CandidateProfileDraft {
  const [legacyFirstName = "", ...legacyLastName] = profile.name.trim().split(/\s+/);
  return {
    firstName: profile.firstName ?? legacyFirstName,
    lastName: profile.lastName ?? legacyLastName.join(" "),
    phone: profile.phone ?? "",
    year: normalizedYear(profile.year),
    school: profile.education?.school ?? "",
    fieldOfStudy: profile.education?.fieldOfStudy ?? "",
    educationLevel: profile.education?.educationLevel ?? "Undergraduate",
    graduationMonth: profile.education?.graduationMonth ?? "",
    graduationYear: profile.education?.graduationYear ?? "",
  };
}

export function formatPhoneNumber(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 10);
  if (digits.length <= 3) {
    return digits;
  }
  if (digits.length <= 6) {
    return `${digits.slice(0, 3)}-${digits.slice(3)}`;
  }
  return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6, 10)}`;
}

export function validateCandidateProfileDraft(
  draft: CandidateProfileDraft,
  requireLastName = false,
): Record<string, string> {
  const errors: Record<string, string> = {};

  const { firstName, lastName, name } = candidateNameUpdate(draft);
  if (!firstName) errors.firstName = "First name is required.";
  else if (name.length < 2) errors.firstName = "Enter at least two characters for your name.";
  if (requireLastName && !lastName) errors.lastName = "Last name is required.";

  if (draft.phone.trim() && !validatePhoneNumber(draft.phone, "Canada/USA")) {
    errors.phone = "Please enter a valid 10-digit phone number.";
  }

  if (!draft.year.trim()) {
    errors.year = "Year of study is required.";
  }

  if (!draft.school.trim()) {
    errors.school = "School is required.";
  }

  if (!draft.fieldOfStudy.trim()) {
    errors.fieldOfStudy = "Field of study is required.";
  }

  return errors;
}

export function candidateNameUpdate(draft: CandidateProfileDraft) {
  const firstName = draft.firstName.trim();
  const lastName = draft.lastName.trim();
  return { firstName, lastName, name: `${firstName} ${lastName}`.trimEnd() };
}

export function buildCandidateProfileUpdate(
  draft: CandidateProfileDraft,
): CandidateProfileUpdate {
  const trimmedPhone = draft.phone.trim();
  return {
    ...candidateNameUpdate(draft),
    phone: trimmedPhone || undefined,
    year: draft.year.trim() || undefined,
    education: {
      school: draft.school.trim(),
      educationLevel: draft.educationLevel.trim() || "Undergraduate",
      fieldOfStudy: draft.fieldOfStudy.trim(),
      graduationMonth: draft.graduationMonth.trim(),
      graduationYear: draft.graduationYear.trim(),
    },
  };
}

export function validatePostingAnswers(
  posting: Posting,
  answersByQuestionId: Readonly<Record<string, string>>,
): Record<string, string> {
  const errors: Record<string, string> = {};

  for (const question of posting.questions) {
    if (question.required && !(answersByQuestionId[question.id] ?? "").trim()) {
      errors[`answers.${question.id}`] = "This response is required.";
    }
  }

  return errors;
}

export interface DescribedAdapterError {
  message: string;
  field?: string;
  retryable: boolean;
}

export function describeAdapterError(error: unknown): DescribedAdapterError {
  if (error instanceof RecruitmentAdapterError) {
    const retryable = Boolean(error.details.retryable);
    switch (error.code) {
      case RecruitmentErrorCode.AuthenticationRequired:
        return {
          message: "Please sign in with your UTMIST account to continue.",
          field: error.details.field,
          retryable,
        };
      case RecruitmentErrorCode.Forbidden:
        return {
          message: "You do not have permission to perform this action.",
          field: error.details.field,
          retryable,
        };
      case RecruitmentErrorCode.Conflict:
        return {
          message:
            error.message || "You have already submitted an application for this posting.",
          field: error.details.field,
          retryable,
        };
      case RecruitmentErrorCode.Unavailable:
        return {
          message:
            error.message || "This posting is no longer accepting applications.",
          field: error.details.field,
          retryable,
        };
      case RecruitmentErrorCode.Validation:
        return {
          message: error.message || "Please check the highlighted fields.",
          field: error.details.field,
          retryable: false,
        };
      default:
        return {
          message: error.message || "Something went wrong. Please try again.",
          field: error.details.field,
          retryable: retryable || error.code === RecruitmentErrorCode.Unknown,
        };
    }
  }

  if (error instanceof Error && error.message) {
    return { message: error.message, retryable: true };
  }

  return {
    message: "Something went wrong. Please try again.",
    retryable: true,
  };
}

export function formatDisplayDate(isoDateTime: string): string {
  const date = new Date(isoDateTime);
  if (Number.isNaN(date.getTime())) {
    return isoDateTime;
  }
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}
