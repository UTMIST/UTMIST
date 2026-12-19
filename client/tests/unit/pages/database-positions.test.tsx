import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { DatabasePositions } from "@/features/recruitment/components/reviewer/DatabasePositions";

const mockSession = jest.fn();
jest.mock("@/shared/lib/client", () => ({ useUser: () => mockSession() }));
jest.mock("next/navigation", () => ({
  ...jest.requireActual("next/navigation"),
  usePathname: () => "/applicants/positions",
}));

const engineering = { id: "dept-1", name: "Engineering" };
const academics = { id: "dept-2", name: "Academics" };
const posting = {
  id: "database-id", title: "Database role", department: engineering, status: "open",
  applicationPath: "engineering/database-role",
  opensAt: "2026-11-01T00:00:00Z", closesAt: "2027-01-01T00:00:00Z",
};
const details = {
  summary: "Current summary", description: "Current description",
  applicationUrl: "https://example.org/current", questions: [], questionsLocked: true,
};
const workspace = {
  now: "2026-12-20T00:00:00Z",
  departments: [engineering, academics],
  positions: [
    { posting, applicantCount: 2, details },
    { posting: { ...posting, id: "other", title: "Second role", department: academics }, applicantCount: 3 },
  ],
};

const originalFetch = global.fetch;
const http = jest.fn();
const response = (data: unknown, status = 200) => ({ ok: status < 400, status, json: async () => data });

beforeEach(() => {
  mockSession.mockReturnValue({ user: { id: "one" } });
  global.fetch = http;
  http.mockReset().mockResolvedValueOnce(response(workspace));
});
afterEach(() => { global.fetch = originalFetch; });

function availableCreateButton() {
  return waitFor(() => {
    const button = screen.getByRole("button", { name: "New position" });
    expect(button).toBeEnabled();
    return button;
  });
}

it("shows only access loading until the session matches, then displays controls while fetching data", async () => {
  const pending = Promise.withResolvers<ReturnType<typeof response>>();
  http.mockReset().mockReturnValueOnce(pending.promise);
  mockSession.mockReturnValue({ user: null, loading: true });

  const { rerender } = render(<DatabasePositions userId="one" />);
  expect(screen.getByRole("status")).toHaveTextContent("Checking department access");
  expect(screen.queryByRole("navigation", { name: "Reviewer workspace" })).not.toBeInTheDocument();
  expect(screen.queryByRole("form")).not.toBeInTheDocument();
  expect(http).not.toHaveBeenCalled();

  mockSession.mockReturnValue({ user: { id: "one" }, loading: false });
  rerender(<DatabasePositions userId="one" />);
  expect(screen.getByRole("status")).toHaveTextContent("Loading positions");
  const nav = within(screen.getByRole("navigation", { name: "Reviewer workspace" }));
  expect(nav.getByRole("link", { name: "Applications" })).toHaveAttribute("href", "/applicants");
  expect(nav.getByRole("link", { name: "Positions" })).toHaveAttribute("aria-current", "page");
  expect(screen.getByRole("form", { name: "Filter By" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "New position" })).toBeDisabled();
  expect(screen.getByRole("tab", { name: /^Open/ })).toBeDisabled();
  expect(screen.queryByRole("table")).not.toBeInTheDocument();

  await act(async () => pending.resolve(response(workspace)));
  expect(screen.getByRole("button", { name: "New position" })).toBeEnabled();
  expect(screen.getByRole("tab", { name: /^Open/ })).toBeEnabled();
  expect(screen.getByRole("link", { name: "View posting for Database role" })).toBeInTheDocument();
});

it("removes the workspace when the first response denies access", async () => {
  http.mockReset().mockResolvedValueOnce(response(null, 403));
  const { container } = render(<DatabasePositions userId="one" />);
  await waitFor(() => expect(container).toBeEmptyDOMElement());
  expect(http).toHaveBeenCalledTimes(1);
});

it("prefills a live posting and saves only the edited fields", async () => {
  render(<DatabasePositions userId="one" />);
  fireEvent.click(await screen.findByRole("button", { name: "Edit posting for Database role" }));
  const form = within(screen.getByRole("form", { name: "Edit Position" }));
  expect(form.getByLabelText("Title")).toHaveValue(posting.title);
  expect(form.getByLabelText("Title")).toHaveFocus();
  expect(form.getByLabelText("Description")).toHaveValue(details.description);
  expect(form.getByLabelText("Application URL")).toHaveValue(details.applicationUrl);
  fireEvent.change(form.getByLabelText("Summary"), { target: { value: "Updated summary" } });
  http.mockResolvedValueOnce(response({ id: posting.id })).mockResolvedValueOnce(response({
    ...workspace, positions: [{ posting, applicantCount: 2, details: { ...details, summary: "Updated summary" } }],
  }));
  fireEvent.click(form.getByRole("button", { name: "Save changes" }));

  await waitFor(() => expect(screen.queryByRole("form", { name: "Edit Position" })).not.toBeInTheDocument());
  expect(http).toHaveBeenNthCalledWith(2, "/api/recruitment/postings/database-id", expect.objectContaining({
    method: "PATCH", body: JSON.stringify({ summary: "Updated summary" }),
  }));
  const edit = screen.getByRole("button", { name: "Edit posting for Database role" });
  expect(edit).toHaveFocus();
  fireEvent.click(edit);
  expect(screen.getByLabelText("Summary")).toHaveValue("Updated summary");
});

it("keeps non-question edits after an application arrives while a recruiter is editing", async () => {
  const native = {
    ...details, applicationUrl: null, questionsLocked: false,
    questions: [{ id: "why", prompt: "Why this role?", required: true }],
  };
  const nativeWorkspace = { ...workspace, positions: [{ posting, applicantCount: 0, details: native }] };
  const locked = { ...nativeWorkspace, positions: [{
    posting, applicantCount: 1, details: { ...native, summary: "Another recruiter's summary", questionsLocked: true },
  }] };
  http.mockReset().mockResolvedValueOnce(response(nativeWorkspace));
  render(<DatabasePositions userId="one" />);
  fireEvent.click(await screen.findByRole("button", { name: "Edit posting for Database role" }));
  const form = within(screen.getByRole("form", { name: "Edit Position" }));
  fireEvent.change(form.getByLabelText("Description"), { target: { value: "Updated description" } });
  expect(form.getByLabelText("Resume")).toHaveValue("optional");
  fireEvent.change(form.getByLabelText("Resume"), { target: { value: "required" } });
  fireEvent.change(form.getByLabelText("Question 1"), { target: { value: "Updated prompt?" } });
  http.mockResolvedValueOnce(response(null, 409)).mockResolvedValueOnce(response(locked));
  fireEvent.click(form.getByRole("button", { name: "Save changes" }));

  expect(await screen.findByRole("alert")).toHaveTextContent(/questions are now locked/i);
  expect(form.getByLabelText("Question 1")).toBeDisabled();
  expect(form.getByLabelText("Question 1")).toHaveValue("Why this role?");
  expect(form.getByLabelText("Description")).toHaveValue("Updated description");
  expect(JSON.parse(http.mock.calls[1][1].body).questions).toEqual([
    { id: "why", prompt: "Updated prompt?", required: true },
  ]);

  http.mockResolvedValueOnce(response({ id: posting.id })).mockResolvedValueOnce(response(locked));
  fireEvent.click(form.getByRole("button", { name: "Save changes" }));
  await waitFor(() => expect(screen.queryByRole("form", { name: "Edit Position" })).not.toBeInTheDocument());
  expect(JSON.parse(http.mock.calls[3][1].body)).toEqual({ description: "Updated description", resumeRequired: true });
});

it("moves positions between the Open and Closed tabs after the server confirms each change", async () => {
  render(<DatabasePositions userId="one" />);
  const status = await screen.findByRole("button", { name: "Close position: Database role" });
  expect(screen.getByRole("link", { name: "View posting for Database role" }))
    .toHaveAttribute("href", "/apply/engineering/database-role");
  expect(screen.getByRole("link", { name: "View applicants for Database role" }))
    .toHaveAttribute("href", "/applicants?posting=engineering%2Fdatabase-role");
  expect(screen.queryByLabelText("Reviewer scope")).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Close position: Second role" })).toBeEnabled();
  expect(screen.getByLabelText("Close date for Second role")).toBeEnabled();
  expect(within(screen.getByRole("region", { name: "Position summary" })).getByText("5")).toBeInTheDocument();
  const pending = Promise.withResolvers<ReturnType<typeof response>>();
  http.mockReturnValueOnce(pending.promise).mockResolvedValueOnce(response({
    ...workspace, positions: [
      { ...workspace.positions[0], posting: { ...posting, status: "closed" } },
      workspace.positions[1],
    ],
  }));
  status.focus();
  fireEvent.click(status);
  expect(status).toBeInTheDocument();
  expect(status).toBeDisabled();
  await act(async () => pending.resolve(response({ id: posting.id })));
  await waitFor(() => expect(screen.queryByRole("button", { name: "Close position: Database role" })).not.toBeInTheDocument());
  const openTab = screen.getByRole("tab", { name: /^Open/, selected: true });
  expect(openTab).toHaveTextContent(/Open\s*1/);
  expect(openTab).toHaveFocus();
  expect(screen.queryByRole("table", { name: "Closed positions" })).not.toBeInTheDocument();
  expect(http).toHaveBeenNthCalledWith(2, "/api/recruitment/postings/database-id", expect.objectContaining({
    method: "PATCH", body: JSON.stringify({ status: "closed" }),
  }));
  expect(http).toHaveBeenNthCalledWith(3, "/api/recruitment/positions", { cache: "no-store", headers: { "X-Expected-User-Id": "one" } });

  fireEvent.keyDown(openTab, { key: "ArrowRight" });
  const closedTab = screen.getByRole("tab", { name: /^Closed/, selected: true });
  expect(closedTab).toHaveFocus();
  const reopen = within(screen.getByRole("table", { name: "Closed positions" }))
    .getByRole("button", { name: "Reopen position: Database role" });
  http.mockResolvedValueOnce(response({ id: posting.id })).mockResolvedValueOnce(response(workspace));
  fireEvent.click(reopen);
  await waitFor(() => expect(reopen).not.toBeInTheDocument());
  expect(closedTab).toHaveAttribute("aria-selected", "true");
  fireEvent.click(openTab);
  expect(screen.getByRole("button", { name: "Close position: Database role" })).toBeInTheDocument();
  expect(http).toHaveBeenNthCalledWith(4, "/api/recruitment/postings/database-id", expect.objectContaining({
    method: "PATCH", body: JSON.stringify({ status: "open" }),
  }));
});

it("removes the workspace and stale positions when an edit detects access revocation", async () => {
  const { container } = render(<DatabasePositions userId="one" />);
  const date = await screen.findByLabelText("Close date for Database role");
  http.mockResolvedValueOnce(response(null, 403));
  fireEvent.change(date, { target: { value: "2027-04-11" } });
  await waitFor(() => expect(container).toBeEmptyDOMElement());
  expect(JSON.parse(http.mock.calls[1][1].body)).toEqual({ closesAt: "2027-04-11T23:59:59.999Z" });
});

it("sends only allowed creation fields and never resubmits a successful insert after refresh fails", async () => {
  render(<DatabasePositions userId="one" />);
  fireEvent.click(await availableCreateButton());
  const form = within(screen.getByRole("form", { name: "New Position" }));
  expect(within(form.getByLabelText("Department")).getAllByRole("option")).toHaveLength(2);
  const method = form.getByRole("switch", { name: "Use an external application form", checked: false });
  expect(form.getByLabelText("Application URL")).toBeDisabled();
  fireEvent.click(method);
  expect(method).toBeChecked();
  expect(form.getByLabelText("Application URL")).toBeInvalid();
  expect(form.queryByRole("button", { name: "Add question" })).not.toBeInTheDocument();
  const fields = {
    Title: "New role", Description: "Details", Summary: "Brief",
    "Application URL": "https://example.org/apply", "Close date (UTC)": "2027-02-01",
  };
  for (const [label, value] of Object.entries(fields))
    fireEvent.change(form.getByLabelText(label), { target: { value } });
  http.mockResolvedValueOnce(response({ id: "created" }, 201))
    .mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce(response(workspace));
  fireEvent.click(form.getByRole("button", { name: "Create position" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(/saved/i);
  expect(JSON.parse(http.mock.calls[1][1].body)).toEqual({
    departmentId: engineering.id, title: "New role", summary: "Brief", description: "Details",
    closesAt: "2027-02-01T23:59:59.999Z", applicationUrl: fields["Application URL"],
  });
  fireEvent.click(screen.getByRole("button", { name: "Reload positions" }));
  await availableCreateButton();
  expect(http.mock.calls.filter(([, init]) => init.method === "POST")).toHaveLength(1);
});

it("keeps a lapsed posting closed when its deadline is extended", async () => {
  const lapsed = { ...workspace, now: "2027-01-02T00:00:00Z" };
  http.mockReset().mockResolvedValueOnce(response(lapsed));
  render(<DatabasePositions userId="one" />);
  await availableCreateButton();
  fireEvent.click(screen.getByRole("tab", { name: /^Closed/ }));
  const date = await screen.findByLabelText("Close date for Database role");
  expect(screen.getByRole("button", { name: "Reopen position: Database role" })).toBeDisabled();
  http.mockResolvedValueOnce(response({ id: posting.id })).mockResolvedValueOnce(response({
    ...lapsed, positions: [{
      posting: { ...posting, closesAt: "2027-04-11T23:59:59.999Z", status: "closed" }, applicantCount: 2,
    }],
  }));
  fireEvent.change(date, { target: { value: "2027-04-11" } });
  expect(JSON.parse(http.mock.calls[1][1].body)).toEqual({ closesAt: "2027-04-11T23:59:59.999Z", status: "closed" });
  await waitFor(() => expect(screen.getByRole("button", { name: "Reopen position: Database role" })).toBeEnabled());
});

it("discards rows and drafts and waits for a new server authorization after an account change", async () => {
  const { rerender } = render(<DatabasePositions userId="one" />);
  fireEvent.click(await availableCreateButton());
  mockSession.mockReturnValue({ user: { id: "two" } });
  rerender(<DatabasePositions userId="one" />);
  expect(screen.queryByText("Database role")).not.toBeInTheDocument();
  expect(screen.queryByRole("form", { name: "New Position" })).not.toBeInTheDocument();
  expect(screen.queryByRole("navigation", { name: "Reviewer workspace" })).not.toBeInTheDocument();
  expect(http).toHaveBeenCalledTimes(1);

  http.mockResolvedValueOnce(response({ ...workspace, positions: [], departments: [academics] }));
  rerender(<DatabasePositions userId="two" />);
  await availableCreateButton();
  expect(http.mock.calls[1][1].headers["X-Expected-User-Id"]).toBe("two");
  mockSession.mockReturnValue({ user: null });
  rerender(<DatabasePositions userId="two" />);
  expect(screen.queryByRole("button", { name: "New position" })).not.toBeInTheDocument();
  expect(http).toHaveBeenCalledTimes(2);
});

it("creates a native position with the remaining prompts and their required flags", async () => {
  render(<DatabasePositions userId="one" />);
  fireEvent.click(await availableCreateButton());
  const form = within(screen.getByRole("form", { name: "New Position" }));
  const fields = { Title: "New role", Description: "Details", Summary: "Brief", "Close date (UTC)": "2027-02-01" };
  for (const [label, value] of Object.entries(fields))
    fireEvent.change(form.getByLabelText(label), { target: { value } });
  expect(form.getByLabelText("Resume")).toHaveValue("optional");
  fireEvent.change(form.getByLabelText("Resume"), { target: { value: "required" } });
  fireEvent.click(form.getByRole("button", { name: "Add question" }));
  fireEvent.click(form.getByRole("button", { name: "Add question" }));
  fireEvent.change(form.getByLabelText("Question 2"), { target: { value: "Portfolio?" } });
  fireEvent.click(form.getAllByLabelText("Required")[1]);
  fireEvent.click(form.getByRole("button", { name: "Remove question 1" }));
  const method = form.getByRole("switch", { name: "Use an external application form", checked: false });
  fireEvent.click(method);
  fireEvent.change(form.getByLabelText("Application URL"), { target: { value: "https://example.org/apply" } });
  fireEvent.click(method);
  expect(form.getByLabelText("Application URL")).toBeDisabled();
  http.mockResolvedValueOnce(response({ id: "created" }, 201)).mockResolvedValueOnce(response(workspace));
  fireEvent.click(form.getByRole("button", { name: "Create position" }));
  await waitFor(() => expect(http).toHaveBeenCalledTimes(3));
  expect(JSON.parse(http.mock.calls[1][1].body)).toMatchObject({
    applicationUrl: null,
    resumeRequired: true,
    questions: [{id: expect.any(String), prompt: "Portfolio?", required: false}],
  });
});
