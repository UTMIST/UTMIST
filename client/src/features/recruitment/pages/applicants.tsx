import { notFound } from "next/navigation";
import { isRecruitmentPreviewEnabled, readRecruitmentPostingLink, requireAdmin } from "@/shared/lib/server";
import { DatabaseReviews } from "@/features/recruitment/components/reviewer/DatabaseReviews";
import { postingKeySchema } from "@/features/recruitment/adapters/data-schema";
import { recruitmentId } from "@/features/recruitment/types";

interface ApplicantsPageProps {
  searchParams?: Promise<{ posting?: string | string[] }>;
}

export default async function ApplicantsPage({
  searchParams,
}: ApplicantsPageProps) {
  const access = await requireAdmin("recruitment");
  if (!(await isRecruitmentPreviewEnabled())) notFound();
  const rawPosting = (await searchParams)?.posting;
  const parsed = postingKeySchema.optional().safeParse(rawPosting);
  if (!parsed.success) notFound();
  const posting = parsed.data;
  const postingId = posting?.includes("/")
    ? (await readRecruitmentPostingLink(posting, access.departmentIds)).data?.id
    : posting;
  if (posting && !postingId) notFound();
  const initialPostingId = postingId ? recruitmentId("posting", postingId) : undefined;
  return (
    <DatabaseReviews
      key={JSON.stringify([access.id, access.departmentIds, initialPostingId])}
      userId={access.id}
      initialPostingId={initialPostingId}
    />
  );
}
