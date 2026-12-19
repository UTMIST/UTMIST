import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import ApplyPage from "@/app/(frontend)/apply/page";
import PostingPage from "@/app/(frontend)/apply/[posting]/page";
import PostingByPathPage from "@/app/(frontend)/apply/[posting]/[job]/page";

const mockPostingLink = jest.fn();
const mockRedirect = jest.fn((path: string) => { throw new Error("redirect to " + path); });
jest.mock("next/navigation", () => ({
  ...jest.requireActual("next/navigation"),
  redirect: (path: string) => mockRedirect(path),
}));

jest.mock("@/shared/lib/server", () => ({
  isRecruitmentPreviewEnabled: async () => true,
  readRecruitmentPostingLink: (key: string) => mockPostingLink(key),

}));
const mockSession = jest.fn();
jest.mock("@/shared/lib/client", () => ({ useUser: () => mockSession() }));

const role = {
  id: "00000000-0000-4000-8000-00000000000a",
  title: "Research assistant",
  applicationPath: "research/research-assistant",
  department: { id: "dept", name: "Research" },
  status: "open",
  opensAt: "2020-01-01T00:00:00Z",
  closesAt: "2099-01-01T00:00:00Z",
  summary: "Support researchers.",
  description: "Run experiments.",
  questions: [{ id: "why", prompt: "Why research?", required: true }],
  applicationUrl: "https://example.org/form?team=research",
};
const nativeRole = { ...role, applicationUrl: null };
const postingRequest = `/api/recruitment/postings?posting=${encodeURIComponent(role.applicationPath)}`;
const candidate = {
  id: "member-a",
  name: "Robin Example",
  email: "robin@example.org",
  year: "3",
  phone: "416-555-0142",
  education: {
    school: "Example University",
    fieldOfStudy: "Statistics",
    educationLevel: "BSc",
    graduationMonth: "May",
    graduationYear: "2028",
  },
};
const postings = jest.fn();
const profile = jest.fn();
const patch = jest.fn();
const response = (data: unknown, status = 200) => ({
  status,
  ok: status === 200,
  json: async () => data,
});
const page = (path = role.applicationPath) => {
  const [posting, job] = path.split("/");
  return PostingByPathPage({ params: Promise.resolve({ posting, job }) });
};
const save = () =>
  fireEvent.click(screen.getByRole("button", { name: /save profile/i }));

beforeEach(() => {
  jest.clearAllMocks();
  mockSession.mockReturnValue({ user: { id: candidate.id }, loading: false });
  postings.mockResolvedValue(response(nativeRole));
  profile.mockResolvedValue(response(candidate));
  patch.mockResolvedValue(response(candidate));
  global.fetch = jest.fn((path, init) => {
    if (path === postingRequest) return postings();
    if (String(path).startsWith("/api/recruitment/applications?")) return Promise.resolve(response(null));
    if (path === "/api/recruitment/profile")
      return init?.method === "PATCH" ? patch(init) : profile();
    throw new Error("Unexpected request");
  });
});

it("redirects /apply to open positions on Careers", () => {
  expect(() => ApplyPage()).toThrow("redirect");
  expect(mockRedirect).toHaveBeenCalledWith("/careers#open-positions");
  expect(postings).not.toHaveBeenCalled();
});

it("loads only the requested posting and hands off to its external application", async () => {
  postings.mockResolvedValue(response(role));
  const { container } = render(await page(role.applicationPath.toUpperCase()));
  const link = await screen.findByRole("link", { name: /apply externally/i });
  expect(screen.getByRole("heading", { name: role.title, level: 1 })).toBeInTheDocument();
  expect(global.fetch).toHaveBeenCalledWith(postingRequest, expect.anything());
  expect(screen.queryByRole("navigation", { name: "Open roles" })).not.toBeInTheDocument();
  expect(screen.getByRole("link", { name: "All open roles" })).toHaveAttribute("href", "/careers#open-positions");
  expect(link).toHaveAttribute("href", role.applicationUrl);
  expect(link).toHaveAttribute("target", "_blank");
  expect(screen.queryByRole("region", { name: "Candidate Profile" })).not.toBeInTheDocument();
  await waitFor(() => expect(screen.queryByText("Checking application…")).not.toBeInTheDocument());
  expect(screen.queryByRole("button", { name: "Check for a submission" })).not.toBeInTheDocument();
  expect(container.querySelector("form")).toBeNull();
  expect(profile).not.toHaveBeenCalled();
});

it("keeps the public destination available to signed-out visitors", async () => {
  postings.mockResolvedValue(response(role));
  mockSession.mockReturnValue({ user: null, loading: false });
  render(await page(role.applicationPath));
  expect(
    await screen.findByRole("link", { name: /apply externally/i }),
  ).toHaveAttribute("href", role.applicationUrl);
  expect(screen.queryByRole("link", { name: /sign in/i })).not.toBeInTheDocument();
  expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  expect(profile).not.toHaveBeenCalled();
  expect(global.fetch).not.toHaveBeenCalledWith(
    expect.stringContaining("/api/recruitment/applications"), expect.anything(),
  );
});

it("shows a saved UTMIST receipt even when the role now uses an external form", async () => {
  postings.mockResolvedValue(response(role));
  const existing = global.fetch;
  const receipt = jest.fn().mockResolvedValue(response({
    id: "prior-utm-receipt", submittedAt: "2026-12-17T10:00:00Z",
  }));
  global.fetch = jest.fn((path, init) => {
    if (String(path).startsWith("/api/recruitment/applications?")) return receipt(path, init);
    return existing(path, init);
  });
  render(await page(role.applicationPath));

  expect(await screen.findByText("Application Received")).toBeInTheDocument();
  expect(screen.queryByText(/prior-utm-receipt/)).not.toBeInTheDocument();
  expect(screen.getByRole("link", { name: /apply externally/i })).toHaveAttribute("href", role.applicationUrl);
  expect(receipt).toHaveBeenCalledWith(`/api/recruitment/applications?posting=${encodeURIComponent(role.applicationPath)}`,
    expect.objectContaining({ headers: { "X-Expected-User-Id": candidate.id } }));
  expect(profile).not.toHaveBeenCalled();
});

it("discards private fields if the session expires during a save", async () => {
  patch.mockResolvedValueOnce(response({}, 401));
  render(await page());
  await screen.findByDisplayValue(candidate.email);
  save();
  expect(await screen.findByRole("link", { name: /sign in/i })).toHaveAttribute(
    "href",
    "/auth",
  );
  expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
});

it("removes the destination when the selected role closes and links to Careers", async () => {
  jest.useFakeTimers({ now: new Date("2026-01-01T00:00:00Z") });
  try {
    postings.mockResolvedValue(
      response({ ...role, closesAt: "2026-01-01T00:01:00Z" }),
    );
    render(await page(role.applicationPath));
    expect(
      await screen.findByRole("link", { name: /apply externally/i }),
    ).toHaveAttribute("href", role.applicationUrl);
    await act(async () => jest.advanceTimersByTime(60_000));
    expect(
      screen.queryByRole("link", { name: /apply externally/i }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "All open roles" })).toHaveAttribute(
      "href",
      "/careers#open-positions",
    );
  } finally {
    jest.useRealTimers();
  }
});

it.each([
  "http://example.org/apply",
  "javascript:alert(1)",
  "https://user@example.org/",
])("withholds unsafe application link %s", async (applicationUrl) => {
  postings.mockResolvedValue(response({ ...role, applicationUrl }));
  const { container } = render(await page(role.applicationPath));
  expect(await screen.findByRole("alert")).toBeInTheDocument();
  expect(container.querySelector("a[target='_blank']")).toBeNull();
});

it("retries the selected posting and its candidate profile independently", async () => {
  postings
    .mockRejectedValueOnce(new Error("offline"))
    .mockResolvedValueOnce(response(nativeRole));
  profile.mockResolvedValueOnce(response({}, 503));
  render(await page());
  const retryPosting = await screen.findByRole("button", { name: /retry posting/i });
  expect(profile).not.toHaveBeenCalled();
  fireEvent.click(retryPosting);
  const retryProfile = await screen.findByRole("button", { name: /reload profile/i });
  expect(profile).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  expect(
    screen.queryByRole("link", { name: /apply externally/i }),
  ).not.toBeInTheDocument();
  fireEvent.click(retryProfile);
  expect(await screen.findByLabelText(/first name/i)).toHaveValue("Robin");
  expect(screen.getByLabelText(/last name/i)).toHaveValue("Example");
  expect(postings).toHaveBeenCalledTimes(2);
});

it("validates edits, clears the saved phone, and sends only profile fields with the member year code", async () => {
  render(await page());
  expect(await screen.findByDisplayValue(candidate.email)).toHaveAttribute(
    "readonly",
  );
  expect(screen.getByRole("radio", { name: /third year/i })).toBeChecked();
  const phone = screen.getByLabelText(/phone number/i);
  fireEvent.change(phone, { target: { value: "123" } });
  save();
  expect(phone).toBeInvalid();
  expect(patch).not.toHaveBeenCalled();

  fireEvent.change(phone, { target: { value: "" } });
  const firstName = screen.getByLabelText(/first name/i);
  const lastName = screen.getByLabelText(/last name/i);
  fireEvent.change(firstName, { target: { value: " " } });
  save();
  expect(firstName).toBeInvalid();
  expect(patch).not.toHaveBeenCalled();

  fireEvent.change(firstName, { target: { value: " Robin Anne " } });
  fireEvent.change(lastName, { target: { value: " van Example " } });
  fireEvent.click(screen.getByRole("radio", { name: /master/i }));
  patch.mockResolvedValueOnce(
    response({
      ...candidate, name: "Robin Anne van Example", firstName: "Robin Anne", lastName: "van Example",
      phone: "", year: "masters",
    }),
  );
  save();
  expect(await screen.findByText("Profile changes saved.")).toHaveAttribute("role", "status");
  expect(firstName).toHaveValue("Robin Anne");
  expect(lastName).toHaveValue("van Example");
  expect(screen.getByRole("radio", { name: /master/i })).toBeChecked();
  expect(phone).toHaveValue("");
  const [request] = patch.mock.calls[0];
  expect(request.headers["X-Expected-User-Id"]).toBe(candidate.id);
  expect(JSON.parse(request.body)).toEqual({
    year: "masters",
    name: "Robin Anne van Example",
    firstName: "Robin Anne",
    lastName: "van Example",
    phone: "",
    education: candidate.education,
  });
});

it("lets an applicant with a single name save their profile", async () => {
  const singleName = { ...candidate, name: "Robin" };
  profile.mockResolvedValueOnce(response(singleName));
  patch.mockResolvedValueOnce(response({ ...singleName, firstName: "Robin", lastName: "" }));
  render(await page());
  expect(await screen.findByLabelText(/first name/i)).toHaveValue("Robin");
  expect(screen.getByLabelText(/last name/i)).toHaveValue("");
  save();
  await screen.findByText("Profile changes saved.");
  expect(JSON.parse(patch.mock.calls[0][0].body)).toMatchObject({
    name: "Robin", firstName: "Robin", lastName: "",
  });
});

it("saves PEY/ASIP as its own year and restores the selection from the saved profile", async () => {
  render(await page());
  const coOp = await screen.findByRole("radio", { name: /PEY\/ASIP/i });
  fireEvent.click(coOp);
  patch.mockResolvedValueOnce(response({ ...candidate, year: "PEY" }));
  save();

  expect(await screen.findByText("Profile changes saved.")).toHaveAttribute("role", "status");
  expect(JSON.parse(patch.mock.calls[0][0].body)).toMatchObject({
    year: "PEY",
    education: candidate.education,
  });
  expect(coOp).toBeChecked();
});

it("preserves the draft on a save outage and clears it on an account conflict", async () => {
  patch
    .mockResolvedValueOnce(response({}, 503))
    .mockResolvedValueOnce(response({}, 409));
  render(await page());
  fireEvent.change(await screen.findByLabelText(/first name/i), {
    target: { value: "Draft Name" },
  });
  save();
  expect(await screen.findByRole("alert")).toBeInTheDocument();
  expect(screen.getByDisplayValue("Draft Name")).toBeEnabled();
  expect(JSON.parse(patch.mock.calls[0][0].body).year).toBe("3");
  expect(screen.queryByText("Profile changes saved.")).not.toBeInTheDocument();
  save();
  await screen.findByRole("button", { name: /reload profile/i });
  expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
});

it("drops a previous account’s in-flight save when the session changes", async () => {
  const pending = Promise.withResolvers<ReturnType<typeof response>>();
  patch.mockReturnValueOnce(pending.promise);
  const { rerender } = render(await page());
  const name = await screen.findByLabelText(/first name/i);
  save();
  expect(name).toBeDisabled();
  const next = {
    ...candidate,
    id: "member-b",
    name: "New Member",
    email: "new@example.org",
  };
  mockSession.mockReturnValue({ user: { id: next.id }, loading: false });
  profile.mockResolvedValue(response(next));
  rerender(await page());
  await screen.findByDisplayValue(next.email);
  await act(async () => pending.resolve(response(candidate)));
  expect(screen.getByLabelText(/first name/i)).toHaveValue("New");
  expect(screen.getByLabelText(/last name/i)).toHaveValue("Member");
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
  save();
  await waitFor(() =>
    expect(patch.mock.calls[1][0].headers["X-Expected-User-Id"]).toBe(next.id),
  );
  await screen.findByRole("button", { name: /reload profile/i });
  expect(screen.queryByLabelText(/first name/i)).not.toBeInTheDocument();
});

it("submits saved fields and answers once, preserving the draft through a failed write", async () => {
  const existing = global.fetch;
  const submit = jest.fn()
    .mockResolvedValueOnce(response({ error: "private failure" }, 503))
    .mockResolvedValueOnce(response({ id: "receipt", submittedAt: "2026-12-17T10:00:00Z" }));
  global.fetch = jest.fn((path, init) => {
    if (String(path).startsWith("/api/recruitment/applications"))
      return init?.method === "POST" ? submit(init) : Promise.resolve(response(null));
    return existing(path, init);
  });
  render(await page(role.applicationPath));
  const button = await screen.findByRole("button", { name: "Submit application" });
  const apply = screen.getByRole("link", { name: "Apply on UTMIST" });
  const profilePanel = screen.getByRole("region", { name: "Candidate Profile" });
  expect(apply).toHaveAttribute("href", `#${profilePanel.id}`);
  expect(profilePanel).toHaveAttribute("tabindex", "-1");
  expect(screen.getByLabelText(/resume/i)).not.toBeRequired();
  expect(screen.queryByRole("link", { name: /apply externally/i })).not.toBeInTheDocument();
  const name = screen.getByLabelText(/first name/i);
  fireEvent.change(name, { target: { value: "Unsaved name" } });
  expect(button).toBeDisabled();
  fireEvent.change(name, { target: { value: "Robin" } });
  const answer = screen.getByRole("textbox", { name: /why research/i });
  fireEvent.change(answer, { target: { value: "My answer" } });
  fireEvent.click(button);
  expect(await screen.findByRole("alert")).toHaveTextContent(/try again/i);
  expect(answer).toHaveValue("My answer");
  expect(screen.queryByText("Application Received")).toBeNull();
  fireEvent.click(button);
  await screen.findByText("Application Received");
  expect(screen.queryByRole("button", { name: "Submit application" })).toBeNull();
  const init = submit.mock.calls[1][0];
  expect(init.headers["X-Expected-User-Id"]).toBe(candidate.id);
  const body = JSON.parse(init.body.get("application"));
  expect(body.profile).toEqual({
    id: candidate.id, name: candidate.name, phone: candidate.phone, year: candidate.year,
    email: candidate.email, education: {school: "Example University", fieldOfStudy: "Statistics", graduationYear: "2028"},
  });
  expect(body.answers).toEqual([{questionId: "why", answer: "My answer"}]);
  expect(body.posting).toEqual(expect.objectContaining({ id: nativeRole.id, applicationUrl: null }));
  expect(body.posting).not.toHaveProperty("applicationPath");
  expect(init.body.has("resume")).toBe(false);
});

it("requires a PDF when the posting makes a resume mandatory", async () => {
  postings.mockResolvedValue(response({ ...nativeRole, resumeRequired: true }));
  render(await page(role.applicationPath));
  const button = await screen.findByRole("button", { name: "Submit application" });
  expect(screen.getByLabelText(/resume \(required pdf/i)).toBeRequired();
  fireEvent.change(screen.getByRole("textbox", { name: /why research/i }), {
    target: { value: "My answer" },
  });
  fireEvent.submit(button.closest("form")!);
  expect(await screen.findByRole("alert")).toHaveTextContent("Attach a PDF resume");
  expect(global.fetch).not.toHaveBeenCalledWith("/api/recruitment/applications", expect.objectContaining({ method: "POST" }));
});

it("recovers a saved receipt for a closed posting without showing a submission form", async () => {
  postings.mockResolvedValue(response(null, 404));
  const existing = global.fetch;
  const receipt = jest.fn().mockResolvedValue(response({
    id: "closed-role-receipt",
    submittedAt: "2026-12-17T10:00:00Z",
  }));
  global.fetch = jest.fn((path, init) => {
    if (String(path).startsWith("/api/recruitment/applications?")) return receipt(path, init);
    return existing(path, init);
  });
  render(await page(role.applicationPath));
  expect(await screen.findByText("Application Received")).toBeInTheDocument();
  expect(screen.queryByText(/closed-role-receipt/)).not.toBeInTheDocument();
  expect(receipt).toHaveBeenCalledWith(`/api/recruitment/applications?posting=${encodeURIComponent(role.applicationPath)}`,
    expect.objectContaining({ headers: { "X-Expected-User-Id": candidate.id } }));
  expect(screen.queryByRole("button", { name: "Submit application" })).not.toBeInTheDocument();
  expect(profile).not.toHaveBeenCalled();
});

it("shows the receipt when an in-flight submission succeeds after the role closes", async () => {
  jest.useFakeTimers({ now: new Date("2026-01-01T00:00:00Z") });
  try {
    postings.mockResolvedValue(response({ ...nativeRole, closesAt: "2026-01-01T00:01:00Z" }));
    const pending = Promise.withResolvers<Response>();
    const existing = global.fetch;
    global.fetch = jest.fn((path, init) => {
      if (path === "/api/recruitment/applications" && init?.method === "POST")
        return pending.promise;
      return existing(path, init);
    });
    render(await page(role.applicationPath));
    const button = await screen.findByRole("button", { name: "Submit application" });
    fireEvent.change(screen.getByRole("textbox", { name: /why research/i }), {
      target: { value: "My answer" },
    });
    fireEvent.click(button);
    expect(screen.getByRole("button", { name: /submitting/i })).toBeDisabled();

    await act(async () => jest.advanceTimersByTime(60_000));
    expect(screen.queryByRole("button", { name: /submitting/i })).not.toBeInTheDocument();
    expect(screen.queryByText("Application Received")).not.toBeInTheDocument();

    await act(async () => pending.resolve(response({
      id: "deadline-receipt", submittedAt: "2026-01-01T00:00:59Z",
    }) as Response));
    expect(screen.getByText("Application Received")).toBeInTheDocument();
    expect(screen.queryByText(/deadline-receipt/)).not.toBeInTheDocument();
  } finally {
    jest.useRealTimers();
  }
});

it("redirects existing posting UUID URLs to the published path", async () => {
  mockPostingLink.mockResolvedValueOnce({ data: { id: role.id, applicationPath: role.applicationPath } });
  await expect(PostingPage({ params: Promise.resolve({ posting: role.id }) })).rejects.toThrow("redirect");
  expect(mockRedirect).toHaveBeenCalledWith("/apply/" + role.applicationPath);
  expect(mockPostingLink).toHaveBeenCalledWith(role.id);
});
