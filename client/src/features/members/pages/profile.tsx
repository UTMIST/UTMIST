import { connection } from "next/server";
import ProfilePageClient from "@/features/members/components/profile/ProfilePageClient";
import { evaluateFlag } from "@/shared/lib/server";

export default async function ProfilePage() {
  await connection();
  const mistMatchEnabled = await evaluateFlag("MISTMatch");
  return <ProfilePageClient mistMatchEnabled={mistMatchEnabled} />;
}
