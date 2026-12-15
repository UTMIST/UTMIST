import { connection } from "next/server";
import ProfilePageClient from "@/features/members/components/profile/ProfilePageClient";
import { getAdminUser, isMistyLinkingEnabled } from "@/shared/lib/server";

export default async function ProfilePage() {
  await connection();
  const [mistyLinkingEnabled, analytics] = await Promise.all([
    isMistyLinkingEnabled(), getAdminUser("analytics"),
  ]);
  return <ProfilePageClient mistyLinkingEnabled={mistyLinkingEnabled} analyticsUserId={analytics?.id} />;
}
