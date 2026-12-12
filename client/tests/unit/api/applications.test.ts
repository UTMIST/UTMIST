/** @jest-environment node */

import { GET } from "@/app/(frontend)/api/applications/route";
import { PATCH } from "@/app/(frontend)/api/applications/[profile]/route";
import { GET as getResume } from "@/app/(frontend)/api/applications/[profile]/resume/route";
import ApplicantProfilePage from "@/features/recruitment/pages/applicant-profile";
import type { RecruitmentApplicants } from "@/features/recruitment/server/applicants";
import type { Applicant } from "@/features/recruitment/types/admin";

const mockGetAdminUser = jest.fn();
const mockDepartments = jest.fn();
const mockRepository = jest.fn();
const mockRequireAdmin = jest.fn();

jest.mock("@/shared/lib/server", () => ({
  getAdminUser: () => mockGetAdminUser(),
  requireAdmin: () => mockRequireAdmin(),
  getMistyRecruitmentDepartments: (id: string) => mockDepartments(id),
  ...jest.requireActual("@/shared/lib/auth/website-origin"),
}));
jest.mock("@/features/recruitment/server/applicants", () => ({
  recruitmentApplicants: () => mockRepository(),
}));
jest.mock("next/navigation", () => ({ notFound: () => { throw Error("not found"); } }));

function applicant(id: string, name: string): Applicant {
  return {
    id, name, role: "Intern", interviewStatus: "Pending", applicationStatus: "Pending",
    questions: [], notes: "", email: "candidate@example.test", phone: "", school: "", major: "", year: "",
  };
}

const research = applicant("1", "Synthetic research candidate");
const engineering = applicant("2", "Synthetic engineering candidate");
const admin = { id: "website-admin", admin: true };
const profile = (id: string) => ({ params: Promise.resolve({ profile: id }) });

function request(id = "", body?: object, origin = "https://website.example.test") {
  return new Request(`https://website.example.test/api/applications${id}`, {
    method: body ? "PATCH" : "GET",
    headers: { Host: "website.example.test", Origin: origin, "Content-Type": "application/json" },
    body: body && JSON.stringify(body),
  });
}

beforeEach(() => {
  jest.resetAllMocks();
  mockGetAdminUser.mockResolvedValue(admin);
  mockRequireAdmin.mockResolvedValue(admin);
  mockDepartments.mockResolvedValue(["research"]);

  const records = new Map([
    [research.id, { department: "research", data: { ...research } }],
    [engineering.id, { department: "engineering", data: { ...engineering } }],
  ]);
  const scoped = (departments: string[], id: string) => {
    const row = records.get(id);
    return row && departments.includes(row.department) ? row.data : null;
  };
  const repository: RecruitmentApplicants = {
    list: async (departments) => {
      const applications = [...records.values()].filter(row => departments.includes(row.department)).map(
        ({ data: { id, name, role, interviewStatus, applicationStatus } }) =>
          ({ id, name, role, interviewStatus, applicationStatus }),
      );
      return { applications, total: applications.length };
    },
    get: async (departments, id) => {
      const data = scoped(departments, id);
      return data && { applicant: data, hasResume: true };
    },
    saveNotes: async (departments, id, notes) => {
      const data = scoped(departments, id);
      if (!data) return false;
      data.notes = notes;
      return true;
    },
    downloadResume: async (departments, id) =>
      scoped(departments, id) ? new Response("synthetic resume").body : null,
  };
  mockRepository.mockReturnValue(repository);
});

it("denies ordinary members before grant resolution or database access", async () => {
  mockGetAdminUser.mockResolvedValue(null);
  mockRequireAdmin.mockRejectedValue(new Error("admin required"));
  expect((await GET(request())).status).toBe(403);
  expect((await PATCH(request("/1", { notes: "new" }), profile("1"))).status).toBe(403);
  expect((await getResume(request("/1/resume"), profile("1"))).status).toBe(403);
  await expect(ApplicantProfilePage(profile("1"))).rejects.toThrow("admin required");
  expect(mockDepartments).not.toHaveBeenCalled();
  expect(mockRepository).not.toHaveBeenCalled();
});

it("denies website admins with no verified department grant", async () => {
  mockDepartments.mockResolvedValue([]);
  expect((await GET(request())).status).toBe(403);
  expect((await PATCH(request("/1", { notes: "new" }), profile("1"))).status).toBe(403);
  expect((await getResume(request("/1/resume"), profile("1"))).status).toBe(403);
  await expect(ApplicantProfilePage(profile("1"))).rejects.toThrow("not found");
  expect(mockRepository).not.toHaveBeenCalled();
});

it("scopes lists and detail to approved departments regardless of request parameters", async () => {
  const response = await GET(request("?department=engineering&limit=1"));
  expect(response.headers.get("cache-control")).toBe("private, no-store");
  const body = await response.json();
  expect(body).toMatchObject({ applications: [{ id: "1" }], total: 1, totalPages: 1 });
  expect(JSON.stringify(body)).not.toMatch(/candidate@example\.test|engineering/);
  await expect(ApplicantProfilePage(profile("1"))).resolves.toMatchObject({ props: { applicant: research } });
  await expect(ApplicantProfilePage(profile("2"))).rejects.toThrow("not found");
});

it("locks down notes updates and resume downloads to the same posting department", async () => {
  expect((await PATCH(request("/1", { notes: "new" }, "https://elsewhere.example.test"), profile("1"))).status).toBe(403);
  expect((await PATCH(request("/1", { notes: "new", department_id: "engineering" }), profile("1"))).status).toBe(400);
  expect((await PATCH(request("/2", { notes: "new" }), profile("2"))).status).toBe(404);
  expect((await PATCH(request("/1", { notes: "new" }), profile("1"))).status).toBe(204);
  await expect(ApplicantProfilePage(profile("1"))).resolves.toMatchObject({
    props: { applicant: { id: "1", notes: "new" } },
  });

  expect((await getResume(request("/2/resume"), profile("2"))).status).toBe(404);
  const attachment = await getResume(request("/1/resume"), profile("1"));
  expect(attachment.headers.get("cache-control")).toBe("private, no-store");
  expect(attachment.headers.get("location")).toBeNull();
  expect(await attachment.text()).toBe("synthetic resume");
  mockDepartments.mockResolvedValue([]);
  expect((await getResume(request("/1/resume"), profile("1"))).status).toBe(403);
});
