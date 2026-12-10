/** @jest-environment node */
import { z } from "zod";

import { payloadCareersPageReader } from "@/shared/lib/content/payload";

const mockGetPayload = jest.fn(async () => ({ find: mockFind }));
const mockFind = jest.fn();

jest.mock("server-only", () => ({}), { virtual: true });
jest.mock("payload", () => ({
  getPayload: () => mockGetPayload(),
}));
jest.mock("../../payload.config", () => ({ __esModule: true, default: {} }));

describe("published Careers page reader", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetPayload.mockResolvedValue({ find: mockFind });
  });

  it("returns published relationships in the page's configured order", async () => {
    mockFind
      .mockResolvedValueOnce({
        docs: [{
          slug: "careers",
          template: "careers",
          introduction: { heading: "Careers", description: "Join UTMIST" },
          careerListings: [3, 1, 2],
        }],
      })
      .mockResolvedValueOnce({
        docs: [
          { id: 1, title: "First", _status: "published" },
          { id: 3, title: "Third", _status: "published" },
        ],
      });

    const result = await payloadCareersPageReader.read({
      key: "careers",
      schema: z.object({
        slug: z.string(),
        careerListings: z.array(z.object({ id: z.number(), title: z.string() })),
      }),
    });

    expect(mockGetPayload).toHaveBeenCalledTimes(1);
    expect(mockFind).toHaveBeenCalledTimes(2);
    expect(result).toEqual({
      status: "found",
      content: {
        slug: "careers",
        careerListings: [
          { id: 3, title: "Third" },
          { id: 1, title: "First" },
        ],
      },
    });
    expect(mockFind).toHaveBeenNthCalledWith(1, expect.objectContaining({
      collection: "pages",
      draft: false,
      overrideAccess: false,
      depth: 0,
    }));
    expect(mockFind).toHaveBeenNthCalledWith(2, expect.objectContaining({
      collection: "careers",
      where: {
        and: [
          { id: { in: [3, 1, 2] } },
          { _status: { equals: "published" } },
        ],
      },
      draft: false,
      overrideAccess: false,
      depth: 0,
    }));
  });
});
