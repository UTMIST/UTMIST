/** @jest-environment node */

import { recruitmentApplicants } from "@/features/recruitment/server/applicants";

jest.mock("server-only", () => ({}), { virtual: true });

const resume = "1/58cbeb30-c17f-4391-b7f0-86ee030629ae.pdf";
const summary = {
  id: "1", name: "Synthetic candidate", role: "Intern",
  application_status: "Pending", interview_status: "Pending",
};
const originalEnv = process.env;

beforeEach(() => {
  process.env = {
    ...originalEnv,
    NEXT_PUBLIC_SUPABASE_URL: "https://supabase.example.test",
    SUPABASE_MISTY_SECRET_KEY: "test-secret",
  };
});

afterEach(() => {
  process.env = originalEnv;
  jest.restoreAllMocks();
});

it("sends grant filters with list, detail and resume lookups and scopes notes in the RPC", async () => {
  const fetchMock = jest.spyOn(global, "fetch").mockImplementation(async (input, init) => {
    const request = new Request(input, init);
    const url = new URL(request.url);
    expect(request.headers.get("apikey")).toBe("test-secret");
    expect(request.cache).toBe("no-store");

    if (url.pathname.endsWith("/rpc/recruitment_save_notes")) {
      expect(await request.json()).toEqual({
        application_id: "1", allowed_departments: ["research"], new_notes: "Reviewed",
      });
      return Response.json(true);
    }
    if (url.pathname.startsWith("/storage/v1/")) {
      expect(url.pathname).toMatch(new RegExp(`/recruitment-resumes/${resume}$`));
      return new Response("synthetic PDF");
    }
    expect(url.pathname).toBe("/rest/v1/recruitment_staff_applications");
    expect(url.searchParams.get("department_id")).toBe("in.(research)");

    const id = url.searchParams.get("id");
    if (id === "eq.2") return Response.json([]);
    if (id === "eq.1") {
      if (url.searchParams.get("select") === "resume_object_key") return Response.json([{ resume_object_key: resume }]);
      return Response.json([{
        ...summary, email: "", phone: "", school: "", major: "", year: "",
        notes: "", questions: [], resume_object_key: resume,
      }]);
    }
    expect(url.searchParams.get("limit")).toBe("1");
    expect(url.searchParams.get("select")).not.toContain("email");
    return Response.json([summary], { headers: { "Content-Range": "0-0/1" } });
  });

  const store = recruitmentApplicants();
  const grants = ["research"];
  expect(await store.list(grants, {
    page: 1, limit: 1, name: "", role: "", interviewStatus: "All", applicationStatus: "All",
  })).toMatchObject({ applications: [{ id: "1" }], total: 1 });
  const detail = await store.get(grants, "1");
  expect(detail).toMatchObject({ applicant: { id: "1" }, hasResume: true });
  expect(JSON.stringify(detail)).not.toContain(resume);
  expect(await store.saveNotes(grants, "1", "Reviewed")).toBe(true);
  expect(await store.get(grants, "2")).toBeNull();
  expect(await store.downloadResume(grants, "2")).toBeNull();
  expect(fetchMock).toHaveBeenCalledTimes(5);
  const pdf = await store.downloadResume(grants, "1");
  expect(await new Response(pdf).text()).toBe("synthetic PDF");
});
