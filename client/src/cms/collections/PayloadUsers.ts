import type { AuthStrategy, CollectionConfig } from "payload";

import { CMS_ROLES, isMistyCmsUser, MISTY_CMS_STRATEGY } from "../access.ts";

const mistySession: AuthStrategy = {
  name: MISTY_CMS_STRATEGY,
  async authenticate({ payload }) {
    // Payload also loads its config in standalone migration and tooling processes.
    // Load the Next.js session integration only during request authentication.
    const { getMistyCmsAccess } = await import("../../shared/lib/auth/misty-membership.ts");
    const access = await getMistyCmsAccess();
    const cmsRoles = CMS_ROLES.filter((role) => access?.roles.includes(role));
    if (!access || !cmsRoles.length) return { user: null };

    // Payload preferences and versions need a real account ID. The internal
    // address is derived from the website account, independent of either email.
    const email = `${access.userId}@website-account.invalid`;
    const findUser = () => payload.find({
      collection: "cms-users", where: { email: { equals: email } },
      limit: 1, depth: 0, overrideAccess: true,
    }).then(({ docs }) => docs[0]);
    let user = await findUser();
    if (!user) {
      try {
        user = await payload.create({
          collection: "cms-users", data: { email }, depth: 0, overrideAccess: true,
        });
      } catch (error) {
        // Two initial requests can race on Payload's existing email uniqueness.
        user = await findUser();
        if (!user) throw error;
      }
    }

    const editor = { ...user, collection: "cms-users" as const, _strategy: MISTY_CMS_STRATEGY, cmsRoles };
    return { user: editor };
  },
};

export const PayloadUsers: CollectionConfig = {
  slug: "cms-users",
  admin: { hidden: true, useAsTitle: "email" },
  auth: {
    disableLocalStrategy: { enableFields: true, optionalPassword: true },
    strategies: [mistySession],
  },
  access: {
    admin: ({ req }) => isMistyCmsUser(req.user),
    create: () => false,
    delete: () => false,
    read: ({ req }) => isMistyCmsUser(req.user)
      ? { id: { equals: req.user.id } }
      : false,
    update: () => false,
  },
  fields: [],
};
