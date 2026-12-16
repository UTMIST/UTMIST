import { notFound } from "next/navigation";
import { isRecruitmentPreviewEnabled, requireAdmin } from "@/shared/lib/server";
import PositionsPageClient from "@/features/recruitment/components/reviewer/PositionsPageClient";

export default async function PositionsPage() {
  await requireAdmin();
  if (!(await isRecruitmentPreviewEnabled())) notFound();

  return <PositionsPageClient />;
}
