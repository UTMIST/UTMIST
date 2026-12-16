import { fireEvent, render, screen, within } from "@testing-library/react";
import { DatabasePositions } from "@/features/recruitment/components/reviewer/DatabasePositions";

const mockSession = jest.fn();
jest.mock("@/shared/lib/client", () => ({ useUser: () => mockSession() }));

const engineering = { id: "dept-1", name: "Engineering", canEdit: true, canReview: false };
const academics = { id: "dept-2", name: "Academics", canEdit: false, canReview: true };
const posting = {
  id: "database-id", title: "Database role", department: engineering, status: "open",
  opensAt: "2026-11-01T00:00:00Z", closesAt: "2027-01-01T00:00:00Z",
};
const workspace = {
  now: "2026-12-20T00:00:00Z",
  departments: [engineering, academics],
  positions: [
    { posting, applicantCount: null },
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

it("shows database positions, keeps read-only grants independent and restores focus after a confirmed edit", async () => {
  render(<DatabasePositions />);
  const status = await screen.findByRole("switch", { name: "Applications open for Database role" });
  expect(screen.getByRole("link", { name: "View posting for Database role" }))
    .toHaveAttribute("href", "/apply?posting=database-id");
  expect(screen.queryByLabelText("Reviewer scope")).not.toBeInTheDocument();
  expect(screen.getByRole("switch", { name: "Applications open for Second role" })).toBeDisabled();
  expect(screen.getByLabelText("Close date for Second role")).toBeDisabled();
  expect(within(screen.getByRole("region", { name: "Position summary" })).getByText("—")).toBeInTheDocument();
  http.mockResolvedValueOnce(response({ id: posting.id })).mockResolvedValueOnce(response({
    ...workspace, positions: [{ posting: { ...posting, status: "closed" }, applicantCount: null }],
  }));
  status.focus();
  fireEvent.click(status);
  const closed = await screen.findByRole("table", { name: "Closed positions" });
  expect(within(closed).getByRole("switch")).toHaveFocus();
  expect(http).toHaveBeenNthCalledWith(2, "/api/recruitment/postings/database-id", expect.objectContaining({
    method: "PATCH", body: JSON.stringify({ status: "closed" }),
  }));
  expect(http).toHaveBeenNthCalledWith(3, "/api/recruitment/positions", { cache: "no-store", headers: { "X-Expected-User-Id": "one" } });
});

it("removes stale positions on revocation and reloads only the remaining permitted roles", async () => {
  render(<DatabasePositions />);
  const date = await screen.findByLabelText("Close date for Database role");
  http.mockResolvedValueOnce(response(null, 403));
  fireEvent.change(date, { target: { value: "2027-04-11" } });
  await screen.findByRole("alert");
  expect(JSON.parse(http.mock.calls[1][1].body)).toEqual({ closesAt: "2027-04-11T23:59:59.999Z" });
  expect(screen.queryByText("Database role")).not.toBeInTheDocument();
  http.mockResolvedValueOnce(response({ ...workspace, departments: [academics], positions: [] }));
  fireEvent.click(screen.getByRole("button", { name: "Reload positions" }));
  expect(await screen.findByRole("button", { name: "New position" })).toBeDisabled();
  expect(screen.queryByRole("switch")).not.toBeInTheDocument();
});

it("sends only allowed creation fields and never resubmits a successful insert after refresh fails", async () => {
  render(<DatabasePositions />);
  fireEvent.click(await screen.findByRole("button", { name: "New position" }));
  const form = within(screen.getByRole("form", { name: "New position" }));
  expect(form.getAllByRole("option")).toHaveLength(1);
  const fields = {
    Title: "New role", Description: "Details", Summary: "Brief",
    "Application URL": "https://example.org/apply", "Close date": "2027-02-01",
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
  await screen.findByRole("button", { name: "New position" });
  expect(http.mock.calls.filter(([, init]) => init.method === "POST")).toHaveLength(1);
});

it("keeps a lapsed posting closed when its deadline is extended", async () => {
  const lapsed = { ...workspace, now: "2027-01-02T00:00:00Z" };
  http.mockReset().mockResolvedValueOnce(response(lapsed));
  render(<DatabasePositions />);
  const date = await screen.findByLabelText("Close date for Database role");
  expect(screen.getByRole("switch", { name: "Applications open for Database role" })).toBeDisabled();
  http.mockResolvedValueOnce(response({ id: posting.id })).mockResolvedValueOnce(response({
    ...lapsed, positions: [{
      posting: { ...posting, closesAt: "2027-04-11T23:59:59.999Z", status: "closed" }, applicantCount: null,
    }],
  }));
  fireEvent.change(date, { target: { value: "2027-04-11" } });
  expect(JSON.parse(http.mock.calls[1][1].body)).toEqual({ closesAt: "2027-04-11T23:59:59.999Z", status: "closed" });
  expect(await screen.findByRole("switch", { name: "Applications open for Database role", checked: false, busy: false })).toBeEnabled();
});

it("discards rows and drafts immediately on account changes and sign-out", async () => {
  const { rerender } = render(<DatabasePositions />);
  fireEvent.click(await screen.findByRole("button", { name: "New position" }));
  mockSession.mockReturnValue({ user: { id: "two" } });
  http.mockResolvedValueOnce(response({ ...workspace, positions: [], departments: [academics] }));
  rerender(<DatabasePositions />);
  expect(screen.queryByText("Database role")).not.toBeInTheDocument();
  expect(screen.queryByRole("form", { name: "New position" })).not.toBeInTheDocument();
  expect(await screen.findByRole("button", { name: "New position" })).toBeDisabled();
  expect(http.mock.calls[1][1].headers["X-Expected-User-Id"]).toBe("two");
  mockSession.mockReturnValue({ user: null });
  rerender(<DatabasePositions />);
  expect(screen.queryByRole("button", { name: "New position" })).not.toBeInTheDocument();
  expect(http).toHaveBeenCalledTimes(2);
});
