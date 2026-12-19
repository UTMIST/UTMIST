// src/shared/lib/server.ts — server-only platform API
export {
  applicationReceipt, submitRecruitmentApplication, readGrantedApplications, readGrantedResume, readGrantedReviewPage,
  createGrantedPosting, editGrantedPosting, listGrantedPositions, readRecruitmentPostingLink,
  readGrantedApplicationId, claimApplicationConfirmation, markApplicationConfirmationSent } from "./supabase/recruitment";
export { createClient } from "./supabase/server";
export { updateSession } from "./supabase/middleware";
export * from "./auth/guards";
export { confirmMistyLink, getMistyCmsAccess, getMistyMembership, startMistyLink, unlinkMistyAccount } from "./auth/misty-membership";
export { isWebsiteOrigin } from "./auth/website-origin";
export { MistyLinkError } from "./auth/misty-gateway";
export * from "./flags/server";
export { isMistyLinkingEnabled } from "./flags/misty";
export { isRecruitmentPreviewEnabled } from "./flags/recruitment-preview";
export { isWebRedesignEnabled } from "./flags/web-redesign";
export { requireCmsAccess, withCmsAccess } from "./flags/cms";
export { payloadAcademicsReader } from "./content/payload-academics";
export { contentOrThrow } from "./content/reader";
export { readCmsContent } from "./content/cms";
export { readSiteSocialLinks } from "./content/site-settings";
export { payloadCareersPageReader, payloadPageReader, payloadSponsorsPageReader } from "./content/payload";
