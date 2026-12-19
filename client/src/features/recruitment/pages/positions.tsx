import { notFound, redirect } from "next/navigation";
import { getPositionsAccess, isRecruitmentPreviewEnabled } from "@/shared/lib/server";
import { DatabasePositions } from "@/features/recruitment/components/reviewer/DatabasePositions";

export default async function PositionsPage() {
  if (!(await isRecruitmentPreviewEnabled())) notFound();
  const access = await getPositionsAccess();
  if (access.status === "disabled") notFound();
  if (access.status === "signed-out") redirect("/auth");
  if (access.status !== "granted") return null;
  return <DatabasePositions key={access.userId} userId={access.userId} />;
}
