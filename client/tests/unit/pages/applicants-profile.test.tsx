import { fireEvent, render, screen } from "@testing-library/react";
import ApplicantProfile from "@/features/recruitment/components/ApplicantProfileClient";
import type { Applicant } from "@/features/recruitment/types/admin";

const applicant: Applicant = {
  id: "1", name: "Synthetic candidate", role: "Intern", notes: "",
  interviewStatus: "Scheduled", applicationStatus: "Pending", questions: [],
  email: "candidate@example.test", phone: "", school: "", major: "", year: "",
};

it("saves notes through the application-specific route", async () => {
  const fetchMock = jest.fn().mockResolvedValue({ ok: true });
  const originalFetch = global.fetch;
  global.fetch = fetchMock;
  try {
    render(<ApplicantProfile applicant={applicant} hasResume={false} />);
    fireEvent.change(screen.getByRole("textbox", { name: "Review notes" }), { target: { value: "Strong candidate" } });
    fireEvent.click(screen.getByRole("button", { name: "Save Notes" }));
    expect(await screen.findByRole("status")).toHaveTextContent("Notes saved.");
    expect(fetchMock).toHaveBeenCalledWith("/api/applications/1", expect.objectContaining({
      method: "PATCH", body: JSON.stringify({ notes: "Strong candidate" }),
    }));
    expect(screen.queryByRole("link", { name: "Download Resume" })).not.toBeInTheDocument();
  } finally {
    global.fetch = originalFetch;
  }
});

it("links to the guarded file endpoint for the selected applicant", () => {
  render(<ApplicantProfile applicant={applicant} hasResume />);
  expect(screen.getByRole("link", { name: "Download Resume" })).toHaveAttribute("href", "/api/applications/1/resume");
});
