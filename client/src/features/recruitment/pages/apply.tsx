import { CandidatePortal } from "@/features/recruitment/components/candidate/CandidatePortal";
import { notFound, redirect } from "next/navigation";
import { isRecruitmentPreviewEnabled, readRecruitmentPostingLink } from "@/shared/lib/server";
import { postingIdSchema, postingPathSchema } from "@/features/recruitment/adapters/data-schema";

export async function PostingPage({ params }: { params: Promise<{ posting: string }> }) {
  if (!(await isRecruitmentPreviewEnabled())) notFound();
  const { posting } = await params;
  const id = postingIdSchema.safeParse(posting.toLowerCase());
  if (!id.success) notFound();
  const { data } = await readRecruitmentPostingLink(id.data);
  if (data) redirect("/apply/" + data.applicationPath);
  return <CandidatePortal postingKey={id.data} />;
}

export async function PostingByPathPage({ params }: { params: Promise<{ posting: string; job: string }> }) {
  if (!(await isRecruitmentPreviewEnabled())) notFound();
  const { posting, job } = await params;
  const path = postingPathSchema.safeParse(`${posting}/${job}`.toLowerCase());
  if (!path.success) notFound();
  return <CandidatePortal postingKey={path.data} />;
}
