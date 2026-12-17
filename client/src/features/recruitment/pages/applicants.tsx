import { notFound } from "next/navigation";
import { isRecruitmentPreviewEnabled, requireAdmin } from "@/shared/lib/server";
import { DatabaseReviews } from "@/features/recruitment/components/reviewer/DatabaseReviews";
import { postingIdSchema } from "@/features/recruitment/adapters/data-schema";
import { recruitmentId } from "@/features/recruitment/types";

interface ApplicantsPageProps {
  searchParams?: Promise<{ posting?: string | string[] }>;
}

export default async function ApplicantsPage({
  searchParams,
}: ApplicantsPageProps = {}) {
  const access = await requireAdmin("recruitment");
  if (!(await isRecruitmentPreviewEnabled())) notFound();
  const posting = postingIdSchema.safeParse((await searchParams)?.posting);
  const initialPostingId = posting.success ? recruitmentId("posting", posting.data) : undefined;
  return (
    <DatabaseReviews
      key={JSON.stringify([access.id, access.departmentIds, initialPostingId])}
      userId={access.id}
      initialPostingId={initialPostingId}
    />
  );
}
