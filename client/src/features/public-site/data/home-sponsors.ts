import amdLogo from "@/assets/logos/amd.svg";
import qualcommLogo from "@/assets/logos/qualcomm.svg";
import vectorLogo from "@/assets/logos/vector.svg";
import googleCloudLogo from "@/assets/logos/google-cloud.svg";
import cohereLogo from "@/assets/logos/cohere.webp";
import jarvisLogo from "@/assets/logos/jarvis.webp";
import rotmanLogo from "@/assets/logos/rotman.webp";
import tenstorrentLogo from "@/assets/logos/tenstorrent.webp";
import aerocousticsLogo from "@/assets/logos/aerocoustics-transparent.png";
import womboLogo from "@/assets/logos/wombo.svg";
import googleLogo from "@/assets/logos/google.webp";
import pwcLogo from "@/assets/logos/pwc-transparent.png";
import rbcLogo from "@/assets/logos/rbc.webp";
import edgeAILogo from "@/assets/logos/EdgeAI.webp";
import cgiLogo from "@/assets/logos/cgi.webp";
import cpsifLogo from "@/assets/logos/cpsif.svg";
import engsocLogo from "@/assets/logos/engsoc.svg";
import compsciLogo from "@/assets/logos/compsci.webp";
import caidLogo from "@/assets/photos/startups/caid-logo.png";
import buildsafeLogo from "@/assets/photos/startups/buildsafe-logo.png";
import clearsiteLogo from "@/assets/photos/startups/clearsite-logo.png";
import modalLogo from "@/assets/logos/modal.png";
import frontRowVenturesLogo from "@/assets/photos/ventures/frv-black-logo.png";
import forumVenturesLogo from "@/assets/photos/ventures/forum-black-purple-logo.png";

import { staticHomeSponsorItems } from "@/features/public-site/data/home-page";

export const sponsorAssets = {
  amd: amdLogo, modal: modalLogo, qualcomm: qualcommLogo, vector: vectorLogo,
  "google-cloud": googleCloudLogo, cohere: cohereLogo, jarvis: jarvisLogo, rotman: rotmanLogo,
  tenstorrent: tenstorrentLogo, "aerocoustics-transparent": aerocousticsLogo, wombo: womboLogo,
  google: googleLogo, "pwc-transparent": pwcLogo, rbc: rbcLogo, edgeai: edgeAILogo,
  cgi: cgiLogo, cpsif: cpsifLogo, engsoc: engsocLogo, compsci: compsciLogo,
  caid: caidLogo, buildsafe: buildsafeLogo, clearsite: clearsiteLogo,
  "front-row-ventures": frontRowVenturesLogo, "forum-ventures": forumVenturesLogo,
};

export const homeSponsors = staticHomeSponsorItems.flatMap(item => "asset" in item
  ? [{ src: sponsorAssets[item.asset], alt: item.alt, link: item.href }]
  : []);
