import { connection } from "next/server";
import ProfilePageClient from "@/features/members/components/profile/ProfilePageClient";
import { isMistyLinkingEnabled } from "@/shared/lib/server";

export default async function ProfilePage() {
  await connection();
  return <ProfilePageClient mistyLinkingEnabled={await isMistyLinkingEnabled()} />;
}
