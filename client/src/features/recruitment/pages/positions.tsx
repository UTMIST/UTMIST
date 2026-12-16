import { notFound } from "next/navigation";
import { getAdminUser, isRecruitmentPreviewEnabled, requireAdmin } from "@/shared/lib/server";
import { DatabasePositions } from "@/features/recruitment/components/reviewer/DatabasePositions";

export default async function PositionsPage() {
  // The staff endpoint independently verifies review access for counts.
  const access = await getAdminUser("managePostings") ?? await requireAdmin("review");
  if (!(await isRecruitmentPreviewEnabled())) notFound();
  return <DatabasePositions key={access.id} />;
}
