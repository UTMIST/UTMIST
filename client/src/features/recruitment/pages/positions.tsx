import { notFound, redirect } from "next/navigation";
import { getPositionsAccess, isRecruitmentPreviewEnabled } from "@/shared/lib/server";
import { PillButton, PillLink } from "@/shared/ui";
import { DatabasePositions } from "@/features/recruitment/components/reviewer/DatabasePositions";

const notices = {
  unlinked: {
    title: "Link your Misty account",
    message: "Open your profile and verify your Misty email. Then return here to check your department access.",
  },
  inactive: {
    title: "Your Misty account is inactive",
    message: "Ask a Misty administrator to check your membership before you try again.",
  },
  denied: {
    title: "Department access required",
    message: "Ask a Misty administrator for posting management or review access to your hiring department. Creating a position requires posting management access.",
  },
  unavailable: {
    title: "Misty access unavailable",
    message: "We couldn’t verify your recruitment permissions. Try again in a moment. If this continues, ask the platform team to check the Misty recruitment service.",
  },
  profile: {
    title: "Your profile is unavailable",
    message: "We couldn’t match your website profile to this session. Check your profile, then try again.",
  },
};

export default async function PositionsPage() {
  if (!(await isRecruitmentPreviewEnabled())) notFound();
  const access = await getPositionsAccess();
  if (access.status === "disabled") notFound();
  if (access.status === "signed-out") redirect("/auth");
  if (access.status === "granted") return <DatabasePositions key={access.userId} />;

  const notice = notices[access.status];
  return (
    <main className="min-w-0 px-5 py-8 lg:col-start-2 lg:row-start-2 lg:px-9 xl:px-[68px]">
      <section className="max-w-2xl space-y-5 rounded-2xl bg-[var(--accent)] p-6 sm:p-8">
        <h1 className="ui-section-heading">{notice.title}</h1>
        <p className="ui-section-copy">{notice.message}</p>
        <div className="flex flex-wrap items-center gap-3">
          {(access.status === "unlinked" || access.status === "profile") && (
            <PillLink href="/profile" className="bg-white">Open profile</PillLink>
          )}
          <form action="/applicants/positions" method="get">
            <PillButton type="submit" className="bg-white">Check access again</PillButton>
          </form>
        </div>
      </section>
    </main>
  );
}
