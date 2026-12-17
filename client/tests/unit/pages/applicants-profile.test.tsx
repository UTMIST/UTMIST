import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import {
  createFixtureRecruitmentAdapter,
  recruitmentFixtureSeed,
} from "@/features/recruitment/adapters";
import { DEFAULT_REVIEWER_PREVIEW_NOW } from "@/features/recruitment/components/reviewer/reviewer-utils";
import {
  ApplicationStage,
  RecruitmentAdapterError,
  RecruitmentErrorCode,
  type RecruitmentAdapter,
} from "@/features/recruitment/types";

const mockUseParams = jest.fn();

jest.mock("next/navigation", () => ({
  useParams: () => mockUseParams(),
}));

// The route's page.tsx is a server component that enforces requireAdmin();
// these tests cover the client detail view it renders.
import ApplicantProfileClient from "@/features/recruitment/components/ApplicantProfileClient";

function createTestAdapter() {
  return createFixtureRecruitmentAdapter({
    now: () => new Date(DEFAULT_REVIEWER_PREVIEW_NOW),
  });
}

describe("Applicant Profile Page (reviewer detail interactions)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders typed candidate details, posting context, answers, attributed notes, and back link", async () => {
    const adapter = createTestAdapter();
    mockUseParams.mockReturnValue({ profile: "application-alice" });

    render(
      <ApplicantProfileClient
        adapter={adapter}
        reviewerId={recruitmentFixtureSeed.reviewers[0].id}
      />,
    );

    expect(await screen.findByText("Alice Candidate")).toBeInTheDocument();
    expect(screen.getByText("Platform Developer")).toBeInTheDocument();
    expect(screen.getByText("Engineering")).toBeInTheDocument();
    expect(screen.getByText("alice.candidate@example.com")).toBeInTheDocument();
    expect(
      screen.getByText(/why do you want to join engineering\?/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /i want to make dependable tools that help every team\./i,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/strong examples of collaborative debugging\./i),
    ).toBeInTheDocument();
    expect(screen.getByText("Evelyn Engineer")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /back to applicants/i }),
    ).toHaveAttribute("href", "/applicants?reviewer=reviewer-engineering");
  });

  it("preserves the selected reviewer on the return link", async () => {
    mockUseParams.mockReturnValue({ profile: "application-alice" });
    render(<ApplicantProfileClient adapter={createTestAdapter()} />);
    expect(await screen.findByRole("link", { name: /back to applicants/i }))
      .toHaveAttribute("href", "/applicants?reviewer=reviewer-engineering");
  });

  it("preserves the Academics reviewer scope in the Back to applicants link", async () => {
    const adapter = createTestAdapter();
    mockUseParams.mockReturnValue({ profile: "application-bob" });

    render(
      <ApplicantProfileClient
        adapter={adapter}
        reviewerId={recruitmentFixtureSeed.reviewers[1].id}
      />,
    );

    expect(await screen.findByText("Bob Candidate")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /back to applicants/i }),
    ).toHaveAttribute("href", "/applicants?reviewer=reviewer-academics");
  });

  it("transitions application stages through the adapter and locks terminal stages", async () => {
    const adapter = createTestAdapter();
    const transitionSpy = jest.spyOn(adapter, "transitionApplication");
    mockUseParams.mockReturnValue({ profile: "application-alice" });

    render(
      <ApplicantProfileClient
        adapter={adapter}
        reviewerId={recruitmentFixtureSeed.reviewers[0].id}
      />,
    );

    const stagePicker = await screen.findByRole("combobox", { name: "Change stage" });
    fireEvent.keyDown(stagePicker, { key: "w" });
    expect(transitionSpy).not.toHaveBeenCalled();

    fireEvent.keyDown(stagePicker, { key: "Enter" });
    expect(screen.queryByRole("option", { name: "Interview scheduled" })).not.toBeInTheDocument();
    expect(transitionSpy).not.toHaveBeenCalled();
    fireEvent.keyDown(screen.getByRole("option", { name: "Waitlisted" }), { key: "Enter" });

    await waitFor(() => {
      expect(screen.getByText(/stage updated to waitlisted/i)).toBeInTheDocument();
    });
    expect(transitionSpy).toHaveBeenCalledWith({
      reviewerId: recruitmentFixtureSeed.reviewers[0].id,
      applicationId: recruitmentFixtureSeed.applications[0].id,
      stage: ApplicationStage.Waitlisted,
    });

    fireEvent.keyDown(screen.getByRole("combobox", { name: "Change stage" }), { key: "Enter" });
    fireEvent.keyDown(screen.getByRole("option", { name: "Accepted" }), { key: "Enter" });

    await waitFor(() => {
      expect(screen.getByText(/stage updated to accepted/i)).toBeInTheDocument();
    });
    expect(
      screen.getByText(/terminal stage \(accepted\)/i),
    ).toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: "Change stage" })).not.toBeInTheDocument();
  });

  it("validates empty notes and saves attributed free-text reviewer notes", async () => {
    const adapter = createTestAdapter();
    const noteSpy = jest.spyOn(adapter, "addReviewerNote");
    mockUseParams.mockReturnValue({ profile: "application-alice" });

    render(
      <ApplicantProfileClient
        adapter={adapter}
        reviewerId={recruitmentFixtureSeed.reviewers[0].id}
      />,
    );

    await screen.findByText("Alice Candidate");

    fireEvent.click(screen.getByRole("button", { name: /add note/i }));
    expect(screen.getByRole("alert")).toHaveTextContent(
      /please enter a note before saving/i,
    );
    expect(noteSpy).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(/add a reviewer note/i), {
      target: { value: "Clear system design breakdown during follow-up." },
    });
    fireEvent.click(screen.getByRole("button", { name: /add note/i }));

    await waitFor(() => {
      expect(screen.getByText(/reviewer note added/i)).toBeInTheDocument();
    });
    expect(
      screen.getByText(/clear system design breakdown during follow-up\./i),
    ).toBeInTheDocument();
    expect(noteSpy).toHaveBeenCalledWith({
      reviewerId: recruitmentFixtureSeed.reviewers[0].id,
      applicationId: recruitmentFixtureSeed.applications[0].id,
      body: "Clear system design breakdown during follow-up.",
    });
  });

  it("shows a not-found error when the application id does not exist", async () => {
    const adapter = createTestAdapter();
    mockUseParams.mockReturnValue({ profile: "does-not-exist" });

    render(
      <ApplicantProfileClient
        adapter={adapter}
        reviewerId={recruitmentFixtureSeed.reviewers[0].id}
      />,
    );

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        /applicant record not found/i,
      );
    });
  });

  it("shows a forbidden error when the application belongs to another department", async () => {
    const adapter = createTestAdapter();
    // Bob applied to Academics, while reviewer-engineering only owns Engineering
    mockUseParams.mockReturnValue({ profile: "application-bob" });

    render(
      <ApplicantProfileClient
        adapter={adapter}
        reviewerId={recruitmentFixtureSeed.reviewers[0].id}
      />,
    );

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        /outside your department review scope/i,
      );
    });
  });

  it("surfaces stage transition errors returned by the adapter", async () => {
    const baseAdapter = createTestAdapter();
    mockUseParams.mockReturnValue({ profile: "application-alice" });

    const failingTransitionAdapter: RecruitmentAdapter = {
      ...baseAdapter,
      getCandidate: (id) => baseAdapter.getCandidate(id),
      updateCandidate: (id, u) => baseAdapter.updateCandidate(id, u),
      listOpenPostings: () => baseAdapter.listOpenPostings(),
      getPosting: (id) => baseAdapter.getPosting(id),
      submitApplication: (i) => baseAdapter.submitApplication(i),
      listCandidateApplications: (id) =>
        baseAdapter.listCandidateApplications(id),
      listReviewerApplications: (q) => baseAdapter.listReviewerApplications(q),
      getReviewerApplication: (i) => baseAdapter.getReviewerApplication(i),
      addReviewerNote: (i) => baseAdapter.addReviewerNote(i),
      transitionApplication: async () => {
        throw new RecruitmentAdapterError(
          RecruitmentErrorCode.Conflict,
          "Stage was updated by another reviewer.",
        );
      },
      listAvailability: (q) => baseAdapter.listAvailability(q),
      publishAvailability: (i) => baseAdapter.publishAvailability(i),
      bookInterview: (i) => baseAdapter.bookInterview(i),
      rescheduleInterview: (i) => baseAdapter.rescheduleInterview(i),
      cancelInterview: (i) => baseAdapter.cancelInterview(i),
    };

    render(
      <ApplicantProfileClient
        adapter={failingTransitionAdapter}
        reviewerId={recruitmentFixtureSeed.reviewers[0].id}
      />,
    );

    const stagePicker = await screen.findByRole("combobox", { name: "Change stage" });
    fireEvent.keyDown(stagePicker, { key: "Enter" });
    fireEvent.keyDown(screen.getByRole("option", { name: "Waitlisted" }), { key: "Enter" });

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        /stage was updated by another reviewer/i,
      );
    });
    expect(screen.getByRole("combobox", { name: "Change stage" })).toBeEnabled();
  });
});
