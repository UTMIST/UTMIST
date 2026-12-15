import type { AccessArgs, Payload } from "payload";

import { Pages } from "@/cms/collections/Pages";
import { SPONSORS_DISPLAY_LIMIT } from "@/shared/lib";
import { validateRecordDestination, validateRecordWebsite } from "@/cms/fields";
import { homeSections } from "@/cms/home-sections";
import { validateContentLink } from "@/cms/page-fields";
import { assertLocalSeedTarget, assertTestingSeedTarget, seedHomePage } from "@/cms/seeds/seed-home";
import sponsorsContent from "@/features/public-site/data/sponsors-redesign.json";

jest.mock("payload", () => ({
  ValidationError: class extends Error {
    constructor({ errors }: { errors: Array<{ message: string }> }) {
      super(errors[0].message);
    }
  },
}));

describe("homepage identity", () => {
  const validate = Pages.hooks?.beforeValidate?.[0];
  if (!validate) throw new Error("Missing page identity validation");
  const home = { slug: "home", template: "home" };

  it.each([
    [{ slug: "home-edited" }, home],
    [{ template: "departments" }, home],
    [{ slug: "home-edited", template: "departments" }, home],
    [{ slug: "home", template: "departments" }, undefined],
  ])("rejects mismatched Home identifiers in %j", async (data, originalDoc) => {
    const args = { data, originalDoc } as unknown as Parameters<typeof validate>[0];
    await expect(validate(args)).rejects.toThrow('The homepage must keep "home" as its slug and template.');
  });

  it.each([
    { slug: "academics" },
    { template: "events" },
    { slug: "academics", template: "events" },
    { slug: "sponsors", template: "sponsors" },
  ])("rejects changes to the Academics route identity in %j", async (data) => {
    const originalDoc = { slug: "ml-fundamentals", template: "ml-fundamentals" };
    const args = { data, originalDoc } as unknown as Parameters<typeof validate>[0];
    await expect(validate(args)).rejects.toThrow('The Academics page must keep "ml-fundamentals" as its slug and template.');
  });

  it("allows partial content updates to Home", async () => {
    const data = { title: "Home title" };
    const args = { data, originalDoc: home } as unknown as Parameters<typeof validate>[0];
    await expect(validate(args)).resolves.toBe(data);
  });
});

describe("Sponsors publication", () => {
  const hook = Pages.hooks?.beforeValidate?.[0];
  if (!hook) throw new Error("Missing page validation");
  const originalDoc = { ...sponsorsContent, slug: "sponsors", template: "sponsors", _status: "published",
    sponsorshipPackages: [{ name: "Gold", price: 100, benefits: [] }],
  };
  const validate = (data: Record<string, unknown>) => hook({ data, originalDoc } as unknown as Parameters<typeof hook>[0]);

  it.each(["", "   ", "invalid"])("rejects publishing invalid contact email %j", async (contactEmail) => {
    await expect(validate({ _status: "published", sponsors: { contactEmail } })).rejects.toThrow();
  });
  it("allows incomplete drafts over a published page", async () => {
    await expect(validate({ _status: "draft", sponsors: { contactEmail: "", optionGroups: [] } })).resolves.toBeDefined();
  });
  it("validates existing content on status-only publication and accepts partial valid edits", async () => {
    await expect(validate({ _status: "published" })).resolves.toBeDefined();
    await expect(validate({ sponsors: { contactEmail: "new@example.org" } })).resolves.toBeDefined();
  });
  it.each([
    { sponsorshipPackages: [] },
    { sponsors: { optionGroups: [] } },
    { sponsors: { contactDescription: "   " } },
    { introduction: null },
    { sponsors: null },
  ])("rejects incomplete published content %j", async (data) => {
    await expect(validate({ _status: "published", ...data })).rejects.toThrow();
  });
  it("allows empty optional sections and rejects network copy missing for selected partners", async () => {
    const sponsors = { networkHeading: "", networkDescription: "", relatedLinks: [], flexibleHeading: "", flexibleDescription: "", learnMoreHeading: "" };
    await expect(validate({ sponsors, partners: [] })).resolves.toBeDefined();
    await expect(validate({ sponsors, partners: [{ partner: 1 }] })).rejects.toThrow();
  });
  it.each([
    { slug: "partnerships" },
    { template: "events" },
    { slug: "other", template: "events" },
    { slug: "ml-fundamentals", template: "ml-fundamentals" },
  ])(
    "protects Sponsors route identity for %j", async data => {
      await expect(validate(data)).rejects.toThrow('must keep "sponsors"');
    },
  );
});

describe("page content permissions", () => {
  it.each([null, { id: 1, collection: "members" }])("restricts non-editors to published pages: %j", async (user) => {
    const args = { req: { user } } as unknown as AccessArgs;
    for (const operation of ["create", "update", "delete"] as const) {
      expect(await Pages.access?.[operation]?.(args)).toBe(false);
    }
    expect(await Pages.access?.read?.(args)).toEqual({ _status: { equals: "published" } });
  });

  it("allows CMS editors to manage pages and read drafts", async () => {
    const args = { req: { user: { id: 1, collection: "cms-users", _strategy: "misty-website-session", cmsRoles: ["website-pages"] } } } as unknown as AccessArgs;
    for (const operation of ["create", "read", "update", "delete"] as const) {
      expect(await Pages.access?.[operation]?.(args)).toBe(true);
    }
  });
});

it.each([
  "introduction", "faq", "people", "metadata", "featuredEvents",
  "featuredProjects", "featuredPosts", "careerListings", "startupListings", "partners",
])(
  "shows the generic %s field on other templates and uses the Home sections on Home",
  (name) => {
    const field = Pages.fields.find(field => "name" in field && field.name === name);
    const condition = field?.admin?.condition;
    const context = { user: null, operation: "update" as const, path: [name], blockData: {} };
    expect(condition?.({}, { template: "home" }, context)).toBe(false);
    expect(condition?.({}, { template: "events" }, context)).toBe(true);
    expect(condition?.({}, { template: "ml-fundamentals" }, context)).toBe(
      name === "metadata",
    );
  },
);

it.each(["faq", "featuredEvents", "featuredProjects", "featuredPosts", "careerListings", "startupListings", "people"])(
  "hides %s on Sponsors while retaining it on other pages",
  (name) => {
    const field = Pages.fields.find(field => "name" in field && field.name === name);
    const context = { user: null, operation: "update" as const, path: [name], blockData: {} };
    expect(field?.admin?.condition?.({}, { template: "sponsors" }, context)).toBe(false);
    expect(field?.admin?.condition?.({}, { template: "events" }, context)).toBe(true);
  },
);

it.each(["introduction", "partners", "metadata", "sponsorshipPackages", "sponsors"])(
  "keeps %s visible on Sponsors",
  (name) => {
    const field = Pages.fields.find(field => "name" in field && field.name === name);
    const context = { user: null, operation: "update" as const, path: [name], blockData: {} };
    expect(field?.admin?.condition?.({}, { template: "sponsors" }, context)).toBe(true);
  },
);

it("limits Sponsors partner selections without limiting other page templates", async () => {
  const field = Pages.fields.find(field => "name" in field && field.name === "partners");
  if (field?.type !== "array" || typeof field.validate !== "function") throw new Error("Missing partner validation");
  const validate = field.validate;
  const args = (template: string) => ({ data: { template } }) as unknown as Parameters<typeof validate>[1];
  expect(await validate(Array(SPONSORS_DISPLAY_LIMIT), args("sponsors"))).toBe(true);
  expect(await validate(Array(SPONSORS_DISPLAY_LIMIT + 1), args("sponsors"))).toContain("at most");
  expect(await validate(Array(SPONSORS_DISPLAY_LIMIT + 1), args("events"))).toBe(true);
});

it("shows an alt text field for image artwork within a Home event placement", () => {
  const events = homeSections.find(block => block.slug === "events");
  const placements = events?.fields.find(field => field.type === "array" && field.name === "items");
  if (placements?.type !== "array") throw new Error("Missing Home event placements");
  const alt = placements.fields.find(field => "name" in field && field.name === "imageAlt");
  const context = { user: null, operation: "update" as const, path: ["imageAlt"], blockData: {} };
  expect(alt?.admin?.condition?.({}, { artwork: "ai2" }, context)).toBe(true);
  expect(alt?.admin?.condition?.({}, { artwork: "eigenai" }, context)).toBe(false);
});

describe("content links", () => {
  it.each(["/careers", "/events#upcoming", "https://example.com/event?a=1", "mailto:editor@example.com"])("accepts %s", (href) => {
    expect(validateContentLink(href)).toBe(true);
  });
  it.each(["", "javascript:alert(1)", "data:text/html,test", "//example.com", "/\\example.com", "https://user:pass@example.com", "https://example.com\n", "not a url"])("rejects %s", (href) => {
    expect(validateContentLink(href)).not.toBe(true);
  });
});

describe("shared record links", () => {
  it.each(["http://example.com/with space", "https://example.com/event"])("accepts %s for websites and destinations", (href) => {
    expect(validateRecordWebsite(href)).toBe(true);
    expect(validateRecordDestination(href)).toBe(true);
  });

  it("accepts root-relative paths for event destinations", () => {
    expect(validateRecordDestination("/events/my event#info")).toBe(true);
    expect(validateRecordWebsite("/events/my event#info")).not.toBe(true);
  });

  it.each(["//example.com", "/\\example.com", "/path/..//example.com", "https://user:pass@example.com", "javascript:alert(1)"])(
    "rejects ambiguous or unsafe links such as %s",
    (href) => {
      expect(validateRecordDestination(href)).not.toBe(true);
      expect(validateRecordWebsite(href)).not.toBe(true);
    },
  );
});

describe("homepage seed", () => {
  it("creates missing content as a draft", async () => {
    const find = jest.fn().mockImplementation(async ({ collection }) => ({ docs: collection === "events" ? [{ id: 1 }] : [] }));
    const create = jest.fn().mockResolvedValue({});
    await expect(seedHomePage({ find, create } as unknown as Payload)).resolves.toBe("created");
    expect(create).toHaveBeenCalledWith(expect.objectContaining({
      collection: "pages", data: expect.objectContaining({ slug: "home", template: "home" }),
    }));
  });

  it("preserves existing content, including unpublished editorial changes", async () => {
    const find = jest.fn().mockResolvedValue({ docs: [{ id: 1, status: "draft", title: "Edited home", sections: [{ blockType: "hero" }] }] });
    const create = jest.fn();
    await expect(seedHomePage({ find, create } as unknown as Payload)).resolves.toBe("already-exists");
    expect(find).toHaveBeenCalledWith(expect.objectContaining({
      where: { slug: { equals: "home" } }, overrideAccess: true,
    }));
    expect(create).not.toHaveBeenCalled();
  });

  it("seeds Impact directly on the Home page", async () => {
    const find = jest.fn().mockImplementation(async ({ collection }) => ({ docs: collection === "events" ? [{ id: 1 }] : [] }));
    const create = jest.fn();
    await seedHomePage({ find, create } as unknown as Payload);
    expect(create.mock.calls[0][0].data.sections).toContainEqual(expect.objectContaining({
      blockType: "impact", heading: expect.any(String), statistics: expect.any(Array),
    }));
  });

  it("adds sections as a draft to a pre-existing Home while preserving its other fields", async () => {
    const find = jest.fn().mockResolvedValueOnce({ docs: [{ id: 9, sections: [], title: "Edited" }] })
      .mockResolvedValue({ docs: [{ id: 1 }] });
    const create = jest.fn();
    const update = jest.fn();
    const impact = {
      heading: "Preserved editorial heading",
      description: "Preserved editorial copy",
      statistics: [{ number: "123", description: "Preserved statistic" }],
    };
    await expect(seedHomePage({ find, create, update } as unknown as Payload, async () => impact)).resolves.toBe("added-to-existing");
    expect(update).toHaveBeenCalledWith({
      collection: "pages", id: 9, draft: true, overrideAccess: true,
      data: { sections: expect.arrayContaining([{ blockType: "impact", ...impact }]) },
    });
    expect(create).not.toHaveBeenCalled();
  });

  it("propagates database failures instead of reporting a successful seed", async () => {
    const create = jest.fn();
    await expect(seedHomePage({ find: jest.fn().mockRejectedValue(new Error("unavailable")), create } as unknown as Payload)).rejects.toThrow("unavailable");
    expect(create).not.toHaveBeenCalled();
  });

  it.each(["postgresql://payload@127.0.0.1:5432/payload", "postgres://payload@localhost/payload", "postgresql://payload@[::1]/payload"])("accepts local target %s", (uri) => {
    expect(() => assertLocalSeedTarget(uri, undefined)).not.toThrow();
  });
  it.each([
    undefined, "invalid", "postgresql://payload@project.supabase.co/postgres",
    "postgresql://payload@127.0.0.1/payload?host=remote.example.com", "https://localhost/payload",
  ])("refuses unsafe or absent target %s", (uri) => {
    expect(() => assertLocalSeedTarget(uri, undefined)).toThrow();
  });
  it("refuses hosted invocations even with a loopback target", () => {
    expect(() => assertLocalSeedTarget("postgresql://payload@localhost/payload", "1")).toThrow();
  });

  it("allows an explicit testing import only with the scoped testing CMS login", () => {
    const uri = "postgresql://utmist_payload.lrbvknlviodxhhuautfi:synthetic@aws-0-us-east-2.pooler.supabase.com:5432/postgres";
    expect(() => assertTestingSeedTarget(uri, undefined)).not.toThrow();
    for (const rejected of [
      uri.replace("lrbvknlviodxhhuautfi", "gqqgsvhzonratwkmjiji"),
      uri.replace("utmist_payload.", "postgres."),
      uri + "?host=elsewhere.example.com", uri.replace(":5432", ":6543"),
    ]) expect(() => assertTestingSeedTarget(rejected, undefined)).toThrow();
    expect(() => assertTestingSeedTarget(uri, "1")).toThrow();
  });
});
