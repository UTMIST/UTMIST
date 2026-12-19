import { useEffect, useState, type FormEvent } from "react";
import type {
  CandidateProfile,
  CandidateProfileUpdate,
  Posting,
} from "@/features/recruitment/types";
import { PillButton, PillLink } from "@/shared/ui";
import type { ApplicationReceiptState } from "./ApplicationReceipt";
import { CandidateProfileSection } from "./CandidateProfileSection";
import {
  candidateNameUpdate,
  memberYear,
  profileToDraft,
  validateCandidateProfileDraft,
  type CandidateProfileDraft,
} from "./candidate-form-utils";

import { SubmissionForm } from "./SubmissionForm";

const profileUrl = "/api/recruitment/profile";

function memberUpdate(
  draft: CandidateProfileDraft,
  profile: CandidateProfile,
): CandidateProfileUpdate {
  return {
    ...candidateNameUpdate(draft),
    // PATCH omits undefined, so clearing a saved number requires an empty string.
    phone: draft.phone.trim(),
    year: memberYear(draft.year),
    education: {
      school: draft.school.trim(),
      fieldOfStudy: draft.fieldOfStudy.trim(),
      graduationYear: draft.graduationYear.trim(),
      educationLevel: profile.education?.educationLevel ?? "",
      graduationMonth: profile.education?.graduationMonth ?? "",
    },
  };
}

type ProfileState =
  CandidateProfile | "loading" | "signed-out" | "changed" | "error";

async function readProfile(response: Response, expectedId?: string) {
  if (response.status === 401) return "signed-out";
  if (response.status === 409) return "changed";
  if (!response.ok) throw new Error();
  const profile: CandidateProfile = await response.json();
  if (
    !profile?.id ||
    typeof profile.id !== "string" ||
    typeof profile.email !== "string" ||
    typeof profile.name !== "string"
  )
    throw new Error();
  if (expectedId && profile.id !== expectedId) return "changed";
  return profile;
}

export function CandidateProfileEditor({
  userId,
  posting,
  applicationReceipt,
}: {
  userId?: string;
  posting?: Posting;
  applicationReceipt: ApplicationReceiptState;
}) {
  const [profile, setProfile] = useState<ProfileState>("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(profileUrl, {
          cache: "no-store",
          signal: controller.signal,
        });
        const result = await readProfile(response, userId);
        if (!controller.signal.aborted) setProfile(result);
      } catch {
        if (!controller.signal.aborted) setProfile("error");
      }
    }
    void load();
    return () => controller.abort();
  }, [attempt, userId]);

  if (profile === "loading") return <p role="status">Loading profile…</p>;
  if (profile === "signed-out") {
    return (
      <PillLink href="/auth" target="_blank">
        Sign in to edit
      </PillLink>
    );
  }
  if (profile === "error" || profile === "changed") {
    return (
      <div className="space-y-4">
        <p role="alert">
          {profile === "changed"
            ? "Your account changed. Reload your profile before editing."
            : "We couldn’t load your profile."}
        </p>
        <PillButton
          type="button"
          onClick={() => {
            setProfile("loading");
            setAttempt((value) => value + 1);
          }}
        >
          Reload profile
        </PillButton>
      </div>
    );
  }
  return (
    <ProfileForm
      posting={posting}
      profile={profile}
      onResult={setProfile}
      applicationReceipt={applicationReceipt}
    />
  );
}

function ProfileForm({
  posting,
  profile,
  onResult,
  applicationReceipt,
}: {
  posting?: Posting;
  profile: CandidateProfile;
  onResult: (result: ProfileState) => void;
  applicationReceipt: ApplicationReceiptState;
}) {
  const [draft, setDraft] = useState(() => profileToDraft(profile));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string>();

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setSaved(false);
    setError(undefined);
    const issues = validateCandidateProfileDraft(draft);
    setErrors(issues);
    if (Object.keys(issues).length) {
      setError("Please fix the highlighted fields.");
      return;
    }
    setSaving(true);
    try {
      const response = await fetch(profileUrl, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "X-Expected-User-Id": profile.id,
        },
        body: JSON.stringify(memberUpdate(draft, profile)),
      });
      const result = await readProfile(response, profile.id);
      onResult(result);
      if (typeof result !== "string") {
        setDraft(profileToDraft(result));
        setSaved(true);
      }
    } catch {
      setError("We couldn’t save your profile. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  const ready =
    !saving &&
    !Object.keys(validateCandidateProfileDraft(draft)).length &&
    JSON.stringify(draft) === JSON.stringify(profileToDraft(profile));
  return (
    <>
      <form
        noValidate
        onSubmit={save}
        className="space-y-6 [&_input]:scroll-mt-24"
      >
        <p className="text-sm text-muted-foreground">
          <span className="text-red-600">*</span> Required
        </p>
        <fieldset disabled={saving}>
          <CandidateProfileSection
            email={profile.email}
            draft={draft}
            errors={errors}
            isSavingProfile={saving}
            onChange={(field, value) => {
              setSaved(false);
              setError(undefined);
              setErrors((current) => ({ ...current, [field]: "" }));
              setDraft((current) => ({ ...current, [field]: value }));
            }}
          />
        </fieldset>
        <div className="flex flex-wrap items-center justify-end gap-4">
          {error && (
            <p role="alert" className="text-red-700">
              {error}
            </p>
          )}
          {saved && <p role="status">Profile changes saved.</p>}
          <PillButton
            type="submit"
            disabled={saving}
            className="w-full justify-between bg-white sm:w-auto"
          >
            {saving ? "Saving profile…" : "Save profile"}
          </PillButton>
        </div>
      </form>
      {posting && (
        <SubmissionForm
          key={posting.id}
          profile={profile}
          posting={posting}
          ready={ready}
          applicationReceipt={applicationReceipt}
        />
      )}
    </>
  );
}
