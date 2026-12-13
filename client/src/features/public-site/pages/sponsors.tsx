import { isWebRedesignEnabled } from "@/shared/lib/server";
import { readSponsorsPage } from "@/features/public-site/lib/sponsors-page";
import LegacySponsors from "@/features/public-site/pages/sponsors-legacy";
import RedesignedSponsors from "@/features/public-site/pages/sponsors-redesign";

export default async function SponsorsPage() {
  if (!(await isWebRedesignEnabled())) return <LegacySponsors />;

  return <RedesignedSponsors content={await readSponsorsPage()} />;
}
