import LegacyApplicationForm from "@/features/recruitment/components/LegacyApplicationForm";
import { CandidateApplicationFlow } from "@/features/recruitment/components/candidate/CandidateApplicationFlow";
import { CandidatePortal } from "@/features/recruitment/components/candidate/CandidatePortal";
import { evaluateFlag, isRecruitmentPreviewEnabled } from "@/shared/lib/server";

interface ApplyPageProps {
  searchParams?: Promise<{ posting?: string | string[] }>;
}

export default async function ApplyPage({ searchParams }: ApplyPageProps = {}) {
  if (!(await isRecruitmentPreviewEnabled())) return <LegacyApplicationForm />;
  if (!(await evaluateFlag("MISTMatch"))) return <CandidateApplicationFlow />;

  const posting = (await searchParams)?.posting;
  return (
    <CandidatePortal
      postingId={Array.isArray(posting) ? "" : posting?.toLowerCase()}
    />
  );
}
