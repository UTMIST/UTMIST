import { notFound } from "next/navigation";
import { isRecruitmentPreviewEnabled, requireAdmin } from "@/shared/lib/server";
import { DatabaseReviews } from "@/features/recruitment/components/reviewer/DatabaseReviews";
import { recruitmentId } from "@/features/recruitment/types";

interface ApplicantsPageProps {
  searchParams?: Promise<{ posting?: string | string[] }>;
}

export default async function ApplicantsPage({
  searchParams,
}: ApplicantsPageProps = {}) {
  const access = await requireAdmin("recruitment");
  if (!(await isRecruitmentPreviewEnabled())) notFound();
  const posting = (await searchParams)?.posting;
  const initialPostingId =
    typeof posting === "string" && posting.trim()
      ? recruitmentId("posting", posting)
      : undefined;
  return (
    <DatabaseReviews
      key={JSON.stringify([access.id, access.departmentIds, initialPostingId])}
      userId={access.id}
      initialPostingId={initialPostingId}
    />
  );
}
