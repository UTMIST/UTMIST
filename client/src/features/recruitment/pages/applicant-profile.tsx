import { notFound } from "next/navigation";
import { isRecruitmentPreviewEnabled, requireAdmin } from "@/shared/lib/server";
import { DatabaseReviews } from "@/features/recruitment/components/reviewer/DatabaseReviews";

export default async function ApplicantProfilePage() {
  const access = await requireAdmin("recruitment");
  if (!(await isRecruitmentPreviewEnabled())) notFound();
  return (
    <DatabaseReviews
      key={JSON.stringify([access.id, access.departmentIds])}
      userId={access.id}
      detail
    />
  );
}
