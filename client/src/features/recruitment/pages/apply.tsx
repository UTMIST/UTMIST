import LegacyApplicationForm from "@/features/recruitment/components/LegacyApplicationForm";
import { CandidateApplicationFlow } from "@/features/recruitment/components/candidate/CandidateApplicationFlow";
import { isRecruitmentPreviewEnabled } from "@/shared/lib/server";

export default async function ApplyPage() {
  if (await isRecruitmentPreviewEnabled()) return <CandidateApplicationFlow />;
  return <LegacyApplicationForm />;
}
