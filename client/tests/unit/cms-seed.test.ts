import {
  PUBLIC_SEED_SOURCES,
  seedSourceData,
} from "@/cms/seed-data";
import {
  seedPublicContent,
  slugify,
  type SeedPayload,
} from "@/cms/seed-public-content";

type StoredRecord = {
  collection: string;
  data: Record<string, unknown>;
};

const createFakePayload = (initialGlobalVersions: unknown[] = []) => {
  const records: StoredRecord[] = [];
  const pageVersions: Array<{
    parent: number | string;
    version: Record<string, unknown>;
  }> = [];
  let settings: Record<string, unknown> = {};
  const globalVersions = [...initialGlobalVersions];

  const payload: SeedPayload = {
    async create({ collection, data }) {
      const id = records.length + 1;
      records.push({ collection, data });
      if (collection === "pages") {
        pageVersions.push({ parent: id, version: data });
      }
      return { id };
    },
    async find({ collection, where }) {
      const [field, condition] = Object.entries(where)[0];
      const match = records.find(
        (record) =>
          record.collection === collection &&
          record.data[field] === condition.equals,
      );
      return {
        docs: match
          ? [{ id: records.indexOf(match) + 1, ...match.data }]
          : [],
      };
    },
    async findVersions({ where, limit }) {
      const parent = where.parent.equals;
      return {
        docs: pageVersions
          .filter((version) => version.parent === parent)
          .slice(0, limit)
          .map(({ version }) => ({ version })),
      };
    },
    async update({ collection, id, data }) {
      const record = records[Number(id) - 1];
      if (!record || record.collection !== collection) {
        throw new Error("Missing seed record");
      }
      record.data = { ...record.data, ...data };
      if (collection === "pages") {
        pageVersions.push({ parent: id, version: record.data });
      }
      return record.data;
    },
    async findGlobalVersions() {
      return { docs: globalVersions.slice(0, 1) };
    },
    async updateGlobal({ data }) {
      settings = data;
      globalVersions.unshift({ version: data });
      return data;
    },
  };

  return {
    payload,
    records,
    pageVersions,
    getGlobalVersions: () => globalVersions,
    getSettings: () => settings,
  };
};

describe("Payload public content seed", () => {
  it("uses only public sources and includes careers and events", () => {
    expect(PUBLIC_SEED_SOURCES).toContain("src/assets/careers.json");
    expect(PUBLIC_SEED_SOURCES).toContain(
      "src/features/events/api/events.ts",
    );
    expect(PUBLIC_SEED_SOURCES.join(" ")).not.toContain("applicants");
    expect(seedSourceData.careers.length).toBeGreaterThan(0);
    expect(seedSourceData.events.length).toBeGreaterThan(0);
  });

  it("creates current public content once without overwriting it", async () => {
    const fake = createFakePayload();

    const first = await seedPublicContent(fake.payload);
    const firstRecords = [...fake.records];
    const second = await seedPublicContent(fake.payload);

    expect(first.created).toBeGreaterThan(100);
    expect(second.created).toBe(0);
    expect(second.skipped).toBe(first.created);
    expect(fake.records).toEqual(firstRecords);
    expect(fake.records.some(({ collection }) => collection === "careers")).toBe(
      true,
    );
    expect(fake.records.some(({ collection }) => collection === "events")).toBe(
      true,
    );
    const featuredEventSlugs = [
      "eigenai",
      "genai-genesis",
      "ai-squared",
      "project-showcase",
    ];
    const featuredEventIds = fake.records.flatMap((record, index) =>
      record.collection === "events" &&
      featuredEventSlugs.includes(String(record.data.slug))
        ? [index + 1]
        : [],
    );
    const eventsPage = fake.records.find(
      ({ collection, data }) =>
        collection === "pages" && data.slug === "events",
    );
    const careersPage = fake.records.find(
      ({ collection, data }) =>
        collection === "pages" && data.slug === "careers",
    );
    const careerIds = fake.records.flatMap((record, index) =>
      record.collection === "careers" ? [index + 1] : [],
    );
    expect(featuredEventIds).toHaveLength(4);
    expect(eventsPage?.data.featuredEvents).toEqual(featuredEventIds);
    expect(careersPage?.data.careerListings).toEqual(careerIds);
    const eventResources = fake.records
      .filter(({ collection }) => collection === "events")
      .flatMap(({ data }) =>
        Array.isArray(data.resources) ? data.resources : [],
      );
    expect(eventResources).not.toEqual(
      expect.arrayContaining([expect.objectContaining({ url: "N/A" })]),
    );
    expect(fake.records.some(({ collection }) => collection === "applicants")).toBe(
      false,
    );
    expect(fake.getSettings()).toMatchObject({
      contactEmail: "utorontomist@gmail.com",
      _status: "published",
      socialLinks: expect.arrayContaining([
        { label: "Discord", url: "https://discord.com/invite/88mSPw8" },
        { label: "Medium", url: "https://medium.com/demistify" },
      ]),
    });
  });

  it("preserves a draft-only Site Settings version", async () => {
    const existingDraft = {
      version: {
        _status: "draft",
        footerText: "Editor-owned draft footer",
        navigation: [{ label: "Draft link", href: "/draft" }],
      },
    };
    const fake = createFakePayload([existingDraft]);

    const result = await seedPublicContent(fake.payload);

    expect(result.skipped).toBe(1);
    expect(fake.getSettings()).toEqual({});
    expect(fake.getGlobalVersions()).toEqual([existingDraft]);
  });

  it("leaves venture partners off Home for an editor to opt in", async () => {
    const fake = createFakePayload();
    await seedPublicContent(fake.payload);

    const partners = fake.records
      .filter(({ collection }) => collection === "partners")
      .map(({ data }) => data);
    expect(partners).toEqual(expect.arrayContaining([
      expect.objectContaining({ slug: "amd", showOnHome: true }),
      expect.objectContaining({ slug: "front-row-ventures", showOnHome: false }),
      expect.objectContaining({ slug: "forum-ventures", showOnHome: false }),
    ]));
  });

  it("backfills the original published Careers seed despite a one-millisecond timestamp difference", async () => {
    const fake = createFakePayload();
    const originalPage = {
      title: "Careers",
      slug: "careers",
      template: "careers",
      introduction: {
        heading: "Careers",
        description: "Help shape the future of AI and ML at UTMIST",
      },
      careerListings: [],
      _status: "published",
      metadata: { title: null, description: null, image: null },
      faq: [],
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.001Z",
    };
    await fake.payload.create({
      collection: "pages",
      data: originalPage,
      draft: false,
      overrideAccess: true,
    });

    const result = await seedPublicContent(fake.payload);
    const careersPage = fake.records.find(
      ({ collection, data }) =>
        collection === "pages" && data.slug === "careers",
    );
    const careerIds = fake.records.flatMap((record, index) =>
      record.collection === "careers" ? [index + 1] : [],
    );

    expect(result.updated).toBe(1);
    expect(careersPage?.data).toMatchObject({
      ...originalPage,
      introduction: {
        heading: "Join the Team",
        description: "Learn, build, and explore the world of machine intelligence with us.",
      },
      careerListings: careerIds,
    });
  });

  it.each([
    ["a custom FAQ", { faq: [{ question: "Hiring?", answer: "Paused." }] }],
    ["metadata", { metadata: { title: "Future opportunities" } }],
    ["a relationship", { featuredEvents: [1] }],
  ] as const)("preserves %s on the first Careers publication", async (_, edit) => {
    for (const target of ["page", "version"]) {
      const fake = createFakePayload();
      const original = {
        title: "Careers",
        slug: "careers",
        template: "careers",
        introduction: {
          heading: "Careers",
          description: "Help shape the future of AI and ML at UTMIST",
        },
        careerListings: [],
        _status: "published",
      };
      await fake.payload.create({
        collection: "pages",
        data: target === "page" ? { ...original, ...edit } : original,
        draft: false,
        overrideAccess: true,
      });
      fake.pageVersions[0].version =
        target === "version" ? { ...original, ...edit } : original;

      const result = await seedPublicContent(fake.payload);

      expect(result.updated).toBe(0);
      expect(fake.records[0].data).toMatchObject(original);
    }
  });

  it("preserves edited Careers pages during relationship backfill", async () => {
    const editedPage = {
      title: "Careers",
      slug: "careers",
      template: "careers",
      introduction: { heading: "Edited title", description: "Edited description" },
      careerListings: [],
      _status: "published",
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    };
    const fake = createFakePayload();
    await fake.payload.create({
      collection: "pages",
      data: editedPage,
      draft: false,
      overrideAccess: true,
    });

    const result = await seedPublicContent(fake.payload);
    const careersPage = fake.records.find(
      ({ collection, data }) =>
        collection === "pages" && data.slug === "careers",
    );

    expect(result.updated).toBe(0);
    expect(careersPage?.data).toMatchObject(editedPage);
  });

  it("preserves an intentionally empty listing on an edited legacy-looking Careers page", async () => {
    const fake = createFakePayload();
    const originalPage = {
      title: "Careers",
      slug: "careers",
      template: "careers",
      introduction: {
        heading: "Careers",
        description: "Help shape the future of AI and ML at UTMIST",
      },
      careerListings: [],
      _status: "published",
    };
    const created = await fake.payload.create({
      collection: "pages",
      data: originalPage,
      draft: false,
      overrideAccess: true,
    });
    await fake.payload.update({
      collection: "pages",
      id: created.id,
      data: { faq: [{ question: "When can I apply?", answer: "Check back soon." }] },
      draft: false,
      overrideAccess: true,
    });

    const result = await seedPublicContent(fake.payload);
    const careersPage = fake.records.find(
      ({ collection, data }) =>
        collection === "pages" && data.slug === "careers",
    );

    expect(result.updated).toBe(0);
    expect(careersPage?.data).toMatchObject({
      ...originalPage,
      careerListings: [],
      faq: [{ question: "When can I apply?", answer: "Check back soon." }],
    });
  });

  it("does not backfill an unpublished Careers draft", async () => {
    const draftPage = {
      title: "Careers",
      slug: "careers",
      template: "careers",
      introduction: { heading: "Draft title", description: "Draft description" },
      careerListings: [],
      _status: "draft",
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    };
    const fake = createFakePayload();
    await fake.payload.create({
      collection: "pages",
      data: draftPage,
      draft: false,
      overrideAccess: true,
    });

    const result = await seedPublicContent(fake.payload);

    expect(result.updated).toBe(0);
    expect(fake.records.find(
      ({ collection, data }) => collection === "pages" && data.slug === "careers",
    )?.data).toMatchObject(draftPage);
  });

  it("seeds the Sponsors redesign alongside the priced packages and preserves editor selections on rerun", async () => {
    const fake = createFakePayload();
    await seedPublicContent(fake.payload);
    const page = fake.records.find(
      ({ collection, data }) => collection === "pages" && data.slug === "sponsors",
    )?.data;
    const content = page?.sponsors as {
      optionGroups: { name: string }[];
      contactEmail: string;
      relatedLinks: { href: string }[];
    };

    expect(content.optionGroups.map(({ name }) => name)).toEqual([
      "Hiring", "Events", "Projects", "Visibility", "Access",
    ]);
    expect(content.relatedLinks.map(({ href }) => href)).toEqual(["/projects", "/events"]);
    expect(page?.sponsorshipPackages).toHaveLength(4);
    expect(page?.partners).toBeUndefined();

    content.contactEmail = "custom@example.com";
    const partners = [{ partner: 123 }];
    Object.assign(page!, { partners });
    await seedPublicContent(fake.payload);
    expect(content.contactEmail).toBe("custom@example.com");
    expect(page?.partners).toEqual(partners);
  });

  it("creates stable kebab-case identifiers", () => {
    expect(slugify("AI Squared & ML: Research!")).toBe(
      "ai-squared-ml-research",
    );
  });
});
