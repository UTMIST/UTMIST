import LegacyApplicationForm from "@/features/recruitment/components/LegacyApplicationForm";
import { CandidateApplicationFlow } from "@/features/recruitment/components/candidate/CandidateApplicationFlow";
import { CandidatePortal } from "@/features/recruitment/components/candidate/CandidatePortal";
import { notFound } from "next/navigation";
import { isRecruitmentDemoEnabled, isRecruitmentPreviewEnabled } from "@/shared/lib/server";

export default async function ApplyPage() {
  if (await isRecruitmentPreviewEnabled()) return <CandidatePortal />;
  if (await isRecruitmentDemoEnabled()) return <CandidateApplicationFlow />;
  return <LegacyApplicationForm />;
}

export async function PostingPage({ params }: { params: Promise<{ posting: string }> }) {
  if (!(await isRecruitmentPreviewEnabled())) notFound();
  const { posting } = await params;
  return <CandidatePortal postingId={posting.toLowerCase()} />;
}
