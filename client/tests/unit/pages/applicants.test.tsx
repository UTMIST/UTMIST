import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import ApplicantsLayout from "@/app/(frontend)/applicants/layout";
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

// The route's page.tsx is a server component that enforces requireAdmin();
// these tests cover the client dashboard it renders.
import ApplicantsDashboard from "@/features/recruitment/components/ApplicantsPageClient";

const mockPathname = jest.fn(() => "/applicants");

jest.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => mockPathname(),
}));

function createTestAdapter() {
  return createFixtureRecruitmentAdapter({
    now: () => new Date(DEFAULT_REVIEWER_PREVIEW_NOW),
  });
}

describe("Applicants Dashboard Page (reviewer list interactions)", () => {
  beforeEach(() => mockPathname.mockReturnValue("/applicants"));

  it("shows reviewer links in the workspace below the site navigation", async () => {
    render(<ApplicantsLayout><ApplicantsDashboard adapter={createTestAdapter()} /></ApplicantsLayout>);
    await screen.findByRole("link", { name: "Alice Candidate" });

    const workspace = screen.getByRole("main");
    expect(within(workspace).getByRole("heading", { level: 1, name: "Applications" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Applicants" })).not.toBeInTheDocument();
    const nav = screen.getByRole("navigation", { name: "Reviewer workspace" });
    expect(within(nav).getByRole("link", { name: "Applications" })).toHaveAttribute("aria-current", "page");
    expect(within(nav).getByRole("link", { name: "Positions" })).toHaveAttribute("href", "/applicants/positions");
    expect(screen.queryByRole("navigation", { name: "Main navigation" })).not.toBeInTheDocument();
  });

  it("keeps the workspace navigation mounted when switching tabs", () => {
    const { rerender } = render(<ApplicantsLayout>Application content</ApplicantsLayout>);
    const nav = screen.getByRole("navigation", { name: "Reviewer workspace" });
    expect(within(nav).getByRole("link", { name: "Applications" })).toHaveAttribute("aria-current", "page");

    mockPathname.mockReturnValue("/applicants/positions");
    rerender(<ApplicantsLayout>Position content</ApplicantsLayout>);
    expect(screen.getByRole("navigation", { name: "Reviewer workspace" })).toBe(nav);
    expect(within(nav).getByRole("link", { name: "Positions" })).toHaveAttribute("aria-current", "page");
  });

  it("preserves the selected reviewer on detail links", async () => {
    render(<ApplicantsDashboard showReviewerSwitcher />);
    const link = await screen.findByRole("link", { name: "Alice Candidate" });
    expect(link).toHaveAttribute("href", "/applicants/application-alice?reviewer=reviewer-engineering");
  });

  it("hides and restores the sidebar without resetting applied filters", async () => {
    render(<ApplicantsDashboard adapter={createTestAdapter()} />);
    await screen.findByText("Casey Candidate");
    const search = screen.getByLabelText("Search candidate or posting");
    fireEvent.change(search, { target: { value: "Alice" } });
    fireEvent.click(screen.getByRole("button", { name: "Apply filters" }));
    await screen.findByText("Alice Candidate");

    fireEvent.click(screen.getByRole("button", { name: "Hide filters" }));
    expect(screen.queryByRole("form", { name: "Filter by" })).not.toBeInTheDocument();
    expect(screen.queryByText("Casey Candidate")).not.toBeInTheDocument();

    const show = screen.getByRole("button", { name: "Show filters" });
    expect(show).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(show);
    expect(search).toBeVisible();
    expect(search).toHaveValue("Alice");
  });

  it.each([["3", "Third Year"], ["masters", "Master’s"], ["phd", "PhD"]])(
    "matches stored profile year %s against its filter",
    async (year, label) => {
      const adapter = createFixtureRecruitmentAdapter({
        seed: {
          ...recruitmentFixtureSeed,
          candidates: recruitmentFixtureSeed.candidates.map((candidate, index) =>
            index === 0 ? { ...candidate, year } : candidate,
          ),
        },
        now: () => new Date(DEFAULT_REVIEWER_PREVIEW_NOW),
      });
      render(<ApplicantsDashboard adapter={adapter} />);
      await screen.findByText("Alice Candidate");
      fireEvent.click(screen.getByText("More filters"));
      fireEvent.click(screen.getByLabelText(label));
      fireEvent.click(screen.getByRole("button", { name: /apply filters/i }));
      expect(await screen.findByText("Alice Candidate")).toBeInTheDocument();
      expect(screen.queryByText("Casey Candidate")).not.toBeInTheDocument();
      expect(screen.getByText("More filters (1)")).toBeInTheDocument();
    },
  );

  it("loads department-scoped synthetic applications for the active reviewer", async () => {
    const adapter = createTestAdapter();
    render(<ApplicantsDashboard adapter={adapter} />);

    expect(screen.getByRole("status")).toHaveTextContent("Checking department access");
    expect(screen.queryByRole("main")).not.toBeInTheDocument();

    expect(await screen.findByText("Alice Candidate")).toBeInTheDocument();
    expect(screen.getByText("Casey Candidate")).toBeInTheDocument();
    // Bob belongs to Academics, outside Evelyn Engineer's Engineering scope
    expect(screen.queryByText("Bob Candidate")).not.toBeInTheDocument();

    expect(
      screen.queryByLabelText(/reviewer scope/i),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Alice Candidate" }),
    ).toHaveAttribute(
      "href",
      "/applicants/application-alice?reviewer=reviewer-engineering",
    );
  });

  it("keeps summary counts scoped to the filtered applications", async () => {
    render(<ApplicantsDashboard adapter={createTestAdapter()} />);
    await screen.findByText("Alice Candidate");
    const summary = screen.getByRole("region", { name: "Application summary" });
    const countCard = (label: string) =>
      within(summary).getByText(label).parentElement?.parentElement;
    expect(countCard("Total applications")).toHaveTextContent("2");
    expect(countCard("Interview")).toHaveTextContent("1");

    fireEvent.change(screen.getByLabelText(/search candidate or posting/i), {
      target: { value: "Alice" },
    });
    fireEvent.click(screen.getByRole("button", { name: /apply filters/i }));
    await waitFor(() => {
      expect(screen.queryByText("Casey Candidate")).not.toBeInTheDocument();
      expect(countCard("Matching applications")).toHaveTextContent("1");
    });
    expect(countCard("Interview")).toHaveTextContent("0");
  });

  it("switches department scope when selecting another preview reviewer", async () => {
    const adapter = createTestAdapter();
    render(<ApplicantsDashboard showReviewerSwitcher adapter={adapter} />);

    await screen.findByText("Alice Candidate");

    const scope = screen.getByRole("combobox", { name: /reviewer scope/i });
    expect(scope).toHaveAccessibleDescription("Engineering");
    fireEvent.change(scope, {
      target: { value: recruitmentFixtureSeed.reviewers[1].id },
    });

    expect(await screen.findByText("Bob Candidate")).toBeInTheDocument();
    expect(scope).toHaveAccessibleDescription("Academics");
    expect(screen.queryByText("Alice Candidate")).not.toBeInTheDocument();
    expect(
      within(screen.getByRole("table")).getByText("Waitlisted"),
    ).toBeInTheDocument();
  });

  it("filters applications by search query and stage through the adapter", async () => {
    const adapter = createTestAdapter();
    const listSpy = jest.spyOn(adapter, "listReviewerApplications");

    render(<ApplicantsDashboard adapter={adapter} />);
    await screen.findByText("Alice Candidate");

    fireEvent.change(screen.getByLabelText(/search candidate or posting/i), {
      target: { value: "Casey" },
    });
    fireEvent.change(screen.getByLabelText(/^stage$/i), {
      target: { value: ApplicationStage.InterviewScheduled },
    });
    fireEvent.click(screen.getByRole("button", { name: /apply filters/i }));

    await waitFor(() => {
      expect(listSpy).toHaveBeenLastCalledWith(
        expect.objectContaining({
          reviewerId: recruitmentFixtureSeed.reviewers[0].id,
          search: "Casey",
          stages: [ApplicationStage.InterviewScheduled],
        }),
      );
    });

    expect(screen.getByText("Casey Candidate")).toBeInTheDocument();
    expect(screen.queryByText("Alice Candidate")).not.toBeInTheDocument();
  });

  it("keeps applicant rows visible when Apply filters is clicked twice with identical values", async () => {
    const adapter = createTestAdapter();
    render(<ApplicantsDashboard adapter={adapter} />);

    expect(await screen.findByText("Alice Candidate")).toBeInTheDocument();

    // Clicking Apply filters on the unchanged default filters must not stick on Loading
    fireEvent.click(screen.getByRole("button", { name: /apply filters/i }));
    expect(screen.getByText("Alice Candidate")).toBeInTheDocument();
    expect(screen.queryByText(/loading applications/i)).not.toBeInTheDocument();

    // Applying a search once, then clicking Apply filters a second time with the same search
    fireEvent.change(screen.getByLabelText(/search candidate or posting/i), {
      target: { value: "Casey" },
    });
    fireEvent.click(screen.getByRole("button", { name: /apply filters/i }));
    expect(await screen.findByText("Casey Candidate")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /apply filters/i }));
    expect(screen.getByText("Casey Candidate")).toBeInTheDocument();
    expect(screen.queryByText(/loading applications/i)).not.toBeInTheDocument();
  });

  it("initializes the queue from initialReviewerId so returning from detail preserves department scope", async () => {
    const adapter = createTestAdapter();
    render(
      <ApplicantsDashboard
        adapter={adapter}
        initialReviewerId={recruitmentFixtureSeed.reviewers[1].id}
      />,
    );

    expect(await screen.findByText("Bob Candidate")).toBeInTheDocument();
    expect(screen.queryByText("Alice Candidate")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Bob Candidate" })).toHaveAttribute(
      "href",
      "/applicants/application-bob?reviewer=reviewer-academics",
    );
  });

  it("renders the empty state for unmatched filters and restores results on Clear filters", async () => {
    const adapter = createTestAdapter();
    render(<ApplicantsDashboard adapter={adapter} />);
    await screen.findByText("Alice Candidate");

    fireEvent.change(screen.getByLabelText(/search candidate or posting/i), {
      target: { value: "NoSuchCandidate" },
    });
    fireEvent.click(screen.getByRole("button", { name: /apply filters/i }));

    expect(
      await screen.findByText(/no applications match your current filters/i),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /clear filters/i }));

    expect(await screen.findByText("Alice Candidate")).toBeInTheDocument();
  });

  it("applies year and program together and resets them when changing reviewer", async () => {
    render(
      <ApplicantsDashboard
        showReviewerSwitcher
        adapter={createTestAdapter()}
      />,
    );
    await screen.findByText("Alice Candidate");
    fireEvent.click(screen.getByLabelText(/fourth year/i));
    fireEvent.change(screen.getByLabelText("Discipline / program"), {
      target: { value: "computer" },
    });
    fireEvent.click(screen.getByRole("button", { name: /apply filters/i }));
    expect(
      await screen.findByText(/no applications match/i),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText("Third Year"));
    fireEvent.click(screen.getByRole("button", { name: /apply filters/i }));
    expect(await screen.findByText("Alice Candidate")).toBeInTheDocument();
    expect(screen.queryByText("Casey Candidate")).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/reviewer scope/i), {
      target: { value: recruitmentFixtureSeed.reviewers[1].id },
    });
    expect(await screen.findByText("Bob Candidate")).toBeInTheDocument();
    expect(screen.getByLabelText("Third Year")).not.toBeChecked();
    expect(screen.getByLabelText("Discipline / program")).toHaveValue("");
  });

  it("regroups stage changes and sorts the resulting group by submission time", async () => {
    const adapter = createTestAdapter();
    render(<ApplicantsDashboard adapter={adapter} />);
    const alice = await screen.findByLabelText(
      "Change status for Alice Candidate",
    );
    expect(
      within(alice).queryByRole("option", { name: "Interview scheduled" }),
    ).toBeNull();
    fireEvent.change(
      screen.getByLabelText("Change status for Casey Candidate"),
      {
        target: { value: ApplicationStage.InReview },
      },
    );
    await waitFor(() =>
      expect(
        screen.getByLabelText("Change status for Casey Candidate"),
      ).toHaveValue(ApplicationStage.InReview),
    );
    const table = screen.getByRole("table", { name: "In Review applications" });
    const firstRow = () => within(table).getAllByRole("row")[1];
    expect(firstRow()).toHaveTextContent("Casey Candidate");
    fireEvent.change(screen.getByLabelText("Sort by submission date"), {
      target: { value: "newest" },
    });
    expect(firstRow()).toHaveTextContent("Alice Candidate");
    expect(
      await adapter.listReviewerApplications({
        reviewerId: recruitmentFixtureSeed.reviewers[0].id,
        stages: [ApplicationStage.InReview],
      }),
    ).toHaveLength(2);
  });

  it("keeps the original stage when an inline change fails and allows a retry", async () => {
    const adapter = createTestAdapter();
    jest
      .spyOn(adapter, "transitionApplication")
      .mockRejectedValueOnce(
        new RecruitmentAdapterError(
          RecruitmentErrorCode.Conflict,
          "Stage changed elsewhere",
        ),
      );
    render(<ApplicantsDashboard adapter={adapter} />);
    const alice = await screen.findByLabelText(
      "Change status for Alice Candidate",
    );
    fireEvent.change(alice, { target: { value: ApplicationStage.Accepted } });
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Stage changed elsewhere",
    );
    expect(alice).toHaveValue(ApplicationStage.InReview);
    fireEvent.change(alice, { target: { value: ApplicationStage.Accepted } });
    const accepted = await screen.findByRole("table", {
      name: "Accepted applications",
    });
    expect(
      within(accepted).getByLabelText("Change status for Alice Candidate"),
    ).toBeDisabled();
  });

  it("shows an error alert when loading fails and recovers on Try again", async () => {
    const baseAdapter = createTestAdapter();
    let shouldFail = true;

    const flakyAdapter: RecruitmentAdapter = {
      ...baseAdapter,
      getCandidate: (id) => baseAdapter.getCandidate(id),
      updateCandidate: (id, u) => baseAdapter.updateCandidate(id, u),
      listOpenPostings: () => baseAdapter.listOpenPostings(),
      getPosting: (id) => baseAdapter.getPosting(id),
      submitApplication: (i) => baseAdapter.submitApplication(i),
      listCandidateApplications: (id) =>
        baseAdapter.listCandidateApplications(id),
      listReviewerApplications: async (query) => {
        if (shouldFail) {
          throw new RecruitmentAdapterError(
            RecruitmentErrorCode.Unavailable,
            "Reviewer queue temporarily unavailable",
            { retryable: true },
          );
        }
        return baseAdapter.listReviewerApplications(query);
      },
      getReviewerApplication: (i) => baseAdapter.getReviewerApplication(i),
      addReviewerNote: (i) => baseAdapter.addReviewerNote(i),
      transitionApplication: (i) => baseAdapter.transitionApplication(i),
      listAvailability: (q) => baseAdapter.listAvailability(q),
      publishAvailability: (i) => baseAdapter.publishAvailability(i),
      bookInterview: (i) => baseAdapter.bookInterview(i),
      rescheduleInterview: (i) => baseAdapter.rescheduleInterview(i),
      cancelInterview: (i) => baseAdapter.cancelInterview(i),
    };

    render(<ApplicantsDashboard adapter={flakyAdapter} />);

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        /reviewer queue temporarily unavailable/i,
      );
    });

    shouldFail = false;
    fireEvent.click(screen.getByRole("button", { name: /try again/i }));

    expect(await screen.findByText("Alice Candidate")).toBeInTheDocument();
  });

  it("links uploaded resumes to their download route when the queue is read-only", async () => {
    const fixture = createTestAdapter();
    render(<ApplicantsDashboard adapter={{
      listReviewerApplications: async (query) =>
        (await fixture.listReviewerApplications(query)).map((view) => ({
          ...view,
          candidate: {
            ...view.candidate,
            resumeUploadedAt: view.candidate.name === "Alice Candidate" ? view.application.submittedAt : undefined,
          },
        })),
    }} />);

    const alice = (await screen.findByText("Alice Candidate")).closest("tr")!;
    expect(within(alice).getByRole("link", { name: /download resume for Alice Candidate/ }))
      .toHaveAttribute("href", "/api/recruitment/reviews/application-alice/resume");

    const casey = screen.getByText("Casey Candidate").closest("tr")!;
    expect(within(casey).getByText("No file")).toBeInTheDocument();
    expect(within(casey).queryByRole("link", { name: /download resume/ })).not.toBeInTheDocument();
  });
});
