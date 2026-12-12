import type { Access } from "payload";

export const CMS_ROLES = [
  "careers", "content-sections", "engineering-page", "events", "media", "partners",
  "people", "posts", "proofs", "site-settings", "startups", "website-pages",
] as const;
type CmsRole = typeof CMS_ROLES[number];

export const MISTY_CMS_STRATEGY = "misty-website-session";

export function isMistyCmsUser(user: unknown): user is { cmsRoles: readonly CmsRole[] } {
  return Boolean(user && typeof user === "object" &&
    "collection" in user && user.collection === "cms-users" &&
    "_strategy" in user && user._strategy === MISTY_CMS_STRATEGY &&
    "cmsRoles" in user && Array.isArray(user.cmsRoles));
}

function hasCmsRole(user: unknown, role: CmsRole) {
  return isMistyCmsUser(user) && user.cmsRoles.includes(role);
}

export const cmsEditor = (role: CmsRole): Access => ({ req }) => hasCmsRole(req.user, role);
export const hideWithoutCmsRole = (role: CmsRole) => ({ user }: { user: unknown }) =>
  !hasCmsRole(user, role);

export const publishedOrCmsEditor = (role: CmsRole, statusField = "_status"): Access =>
  ({ req }) => hasCmsRole(req.user, role) || { [statusField]: { equals: "published" } };
