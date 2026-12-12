import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ApplyPage from "@/app/(frontend)/apply/page";
import {
  createFixtureRecruitmentAdapter,
  recruitmentFixtureSeed,
} from "@/features/recruitment/adapters";
import {
  CandidateApplicationFlow,
  DEFAULT_FIXTURE_CANDIDATE_ID,
  DEFAULT_FIXTURE_PREVIEW_NOW,
} from "@/features/recruitment/components/candidate/CandidateApplicationFlow";
import {
  RecruitmentAdapterError,
  RecruitmentErrorCode,
  recruitmentId,
  type RecruitmentAdapter,
} from "@/features/recruitment/types";

function createTestAdapter() {
  return createFixtureRecruitmentAdapter({
    now: () => new Date(DEFAULT_FIXTURE_PREVIEW_NOW),
  });
}

describe("Apply route mode selection", () => {
  const originalVercelEnv = process.env.VERCEL_ENV;

  beforeEach(() => {
    jest.clearAllMocks();
    (global.fetch as jest.Mock)?.mockReset?.();
    global.alert = jest.fn();
    delete process.env.VERCEL_ENV;
  });

  afterAll(() => {
    if (originalVercelEnv === undefined) {
      delete process.env.VERCEL_ENV;
    } else {
      process.env.VERCEL_ENV = originalVercelEnv;
    }
  });

  it("renders the legacy submission form by default and POSTs to /api/apply", async () => {
    (global.fetch as jest.Mock) = jest.fn().mockResolvedValue({ ok: true });
    const element = await ApplyPage({});
    const { container } = render(element);

    expect(
      screen.queryByText(/candidate application preview/i),
    ).not.toBeInTheDocument();

    fireEvent.change(container.querySelector("#firstName")!, {
      target: { value: "Ada" },
    });
    fireEvent.change(container.querySelector("#email")!, {
      target: { value: "a@b.com" },
    });
    fireEvent.click(container.querySelector('button[type="submit"]')!);

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        "/api/apply",
        expect.objectContaining({
          method: "POST",
          headers: { "Content-Type": "application/json" },
        }),
      );
    });
  });

  it("renders the fixture application flow when ?fixture=1 is requested outside production", async () => {
    const element = await ApplyPage({
      searchParams: Promise.resolve({ fixture: "1" }),
    });
    render(element);

    await waitFor(() => {
      expect(screen.getByLabelText(/full name/i)).toHaveValue(
        "Alice Candidate",
      );
    });
    expect(
      screen.getByRole("radio", { name: /platform developer/i }),
    ).toBeInTheDocument();
  });

  it("ignores ?fixture=1 in production deployments and keeps the legacy form", async () => {
    process.env.VERCEL_ENV = "production";
    const element = await ApplyPage({
      searchParams: Promise.resolve({ fixture: "1" }),
    });
    const { container } = render(element);

    expect(container.querySelector("#firstName")).not.toBeNull();
    expect(
      screen.queryByText(/candidate application preview/i),
    ).not.toBeInTheDocument();
  });
});

describe("CandidateApplicationFlow (fixture candidate profile & application UI)", () => {
  it("loads candidate profile, open postings, and candidate-safe applications from the adapter", async () => {
    const adapter = createTestAdapter();
    render(
      <CandidateApplicationFlow
        adapter={adapter}
        candidateId={DEFAULT_FIXTURE_CANDIDATE_ID}
      />,
    );

    expect(
      screen.getByText(/loading candidate profile and open postings/i),
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByLabelText(/full name/i)).toHaveValue(
        "Alice Candidate",
      );
    });

    expect(screen.getByLabelText(/account email/i)).toHaveValue(
      "alice.candidate@example.com",
    );
    expect(
      screen.getByRole("radio", { name: /platform developer/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("radio", { name: /workshop developer/i }),
    ).toBeInTheDocument();
    expect(screen.getByText("Under review")).toBeInTheDocument();
  });

  it("switches postings and updates questions via keyboard arrow keys on the native radio group", async () => {
    const user = userEvent.setup();
    const adapter = createTestAdapter();
    render(
      <CandidateApplicationFlow
        adapter={adapter}
        candidateId={DEFAULT_FIXTURE_CANDIDATE_ID}
      />,
    );

    const platformRadio = await screen.findByRole("radio", {
      name: /platform developer/i,
    });
    const workshopRadio = screen.getByRole("radio", {
      name: /workshop developer/i,
    });

    expect(platformRadio).toHaveAttribute("type", "radio");
    expect(platformRadio).toHaveAttribute("name", "selectedPosting");
    expect(workshopRadio).toHaveAttribute("name", "selectedPosting");

    await user.click(platformRadio);
    expect(platformRadio).toBeChecked();
    expect(
      screen.getByLabelText(/why do you want to join engineering\?/i),
    ).toBeInTheDocument();

    await user.keyboard("{ArrowRight}");
    expect(workshopRadio).toHaveFocus();
    expect(workshopRadio).toBeChecked();
    expect(
      screen.getByLabelText(/what would you like to teach\?/i),
    ).toBeInTheDocument();
  });

  it("enforces required validation for posting, profile fields, phone, and posting questions", async () => {
    const adapter = createTestAdapter();
    const submitSpy = jest.spyOn(adapter, "submitApplication");

    render(
      <CandidateApplicationFlow
        adapter={adapter}
        candidateId={DEFAULT_FIXTURE_CANDIDATE_ID}
      />,
    );

    await screen.findByRole("radio", { name: /workshop developer/i });

    // Clear required profile fields and enter an invalid phone number
    fireEvent.change(screen.getByLabelText(/full name/i), {
      target: { value: "" },
    });
    fireEvent.change(screen.getByLabelText(/phone number/i), {
      target: { value: "41655" },
    });
    fireEvent.change(screen.getByLabelText(/year of study/i), {
      target: { value: "" },
    });
    fireEvent.change(screen.getByLabelText(/school/i), {
      target: { value: "" },
    });
    fireEvent.change(screen.getByLabelText(/field of study/i), {
      target: { value: "" },
    });

    fireEvent.click(
      screen.getByRole("button", { name: /submit application/i }),
    );

    expect(
      screen.getByText(/please select a posting before submitting/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/full name is required/i)).toBeInTheDocument();
    expect(
      screen.getByText(/please enter a valid 10-digit phone number/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/year of study is required/i)).toBeInTheDocument();
    expect(screen.getByText(/school is required/i)).toBeInTheDocument();
    expect(
      screen.getByText(/field of study is required/i),
    ).toBeInTheDocument();
    expect(submitSpy).not.toHaveBeenCalled();

    // Select a posting and leave its required question blank
    fireEvent.click(screen.getByRole("radio", { name: /workshop developer/i }));
    fireEvent.click(
      screen.getByRole("button", { name: /submit application/i }),
    );

    expect(screen.getByText(/this response is required/i)).toBeInTheDocument();
    expect(submitSpy).not.toHaveBeenCalled();
  });

  it("formats phone input and saves edited candidate profile fields through the adapter", async () => {
    const adapter = createTestAdapter();
    render(
      <CandidateApplicationFlow
        adapter={adapter}
        candidateId={DEFAULT_FIXTURE_CANDIDATE_ID}
      />,
    );

    const nameInput = await screen.findByLabelText(/full name/i);
    const phoneInput = screen.getByLabelText(/phone number/i);

    fireEvent.change(nameInput, { target: { value: "Alice Updated" } });
    fireEvent.change(phoneInput, { target: { value: "4165550199" } });
    expect(phoneInput).toHaveValue("416-555-0199");

    fireEvent.click(screen.getByRole("button", { name: /save profile/i }));

    await waitFor(() => {
      expect(screen.getByText(/profile changes saved/i)).toBeInTheDocument();
    });

    const saved = await adapter.getCandidate(DEFAULT_FIXTURE_CANDIDATE_ID);
    expect(saved.name).toBe("Alice Updated");
    expect(saved.phone).toBe("416-555-0199");
  });

  it("submits an application associated with the selected posting and updates the submitted list", async () => {
    const adapter = createTestAdapter();
    const submitSpy = jest.spyOn(adapter, "submitApplication");

    render(
      <CandidateApplicationFlow
        adapter={adapter}
        candidateId={DEFAULT_FIXTURE_CANDIDATE_ID}
      />,
    );

    const workshopRadio = await screen.findByRole("radio", {
      name: /workshop developer/i,
    });
    fireEvent.click(workshopRadio);

    const questionInput = screen.getByLabelText(
      /what would you like to teach\?/i,
    );
    fireEvent.change(questionInput, {
      target: {
        value: "Hands-on PyTorch labs for first-year students.",
      },
    });

    fireEvent.click(
      screen.getByRole("button", { name: /submit application/i }),
    );

    await waitFor(() => {
      expect(
        screen.getByText(/application submitted for/i),
      ).toBeInTheDocument();
    });

    expect(submitSpy).toHaveBeenCalledWith({
      candidateId: DEFAULT_FIXTURE_CANDIDATE_ID,
      postingId: recruitmentId("posting", "workshop-developer"),
      answers: [
        {
          questionId: recruitmentId("question", "academics-motivation"),
          answer: "Hands-on PyTorch labs for first-year students.",
        },
      ],
    });

    // Candidate-safe stage label appears in the submitted list
    expect(screen.getAllByText("Received").length).toBeGreaterThanOrEqual(1);

    const candidateApps = await adapter.listCandidateApplications(
      DEFAULT_FIXTURE_CANDIDATE_ID,
    );
    expect(
      candidateApps.some(
        (app) => app.posting.id === recruitmentId("posting", "workshop-developer"),
      ),
    ).toBe(true);
  });

  it("surfaces conflict errors when submitting a duplicate application for the same posting", async () => {
    const adapter = createTestAdapter();
    render(
      <CandidateApplicationFlow
        adapter={adapter}
        candidateId={DEFAULT_FIXTURE_CANDIDATE_ID}
      />,
    );

    // Alice already has an application for platform-developer in fixture data
    const platformRadio = await screen.findByRole("radio", {
      name: /platform developer/i,
    });
    fireEvent.click(platformRadio);

    fireEvent.change(
      screen.getByLabelText(/why do you want to join engineering\?/i),
      { target: { value: "Submitting again to test conflict handling." } },
    );

    fireEvent.click(
      screen.getByRole("button", { name: /submit application/i }),
    );

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        /already applied to this posting/i,
      );
    });
  });

  it("surfaces unavailable errors when a posting closes before submission", async () => {
    const baseAdapter = createTestAdapter();
    const closingAdapter: RecruitmentAdapter = {
      ...baseAdapter,
      getCandidate: (id) => baseAdapter.getCandidate(id),
      updateCandidate: (id, update) => baseAdapter.updateCandidate(id, update),
      listOpenPostings: () => baseAdapter.listOpenPostings(),
      getPosting: (id) => baseAdapter.getPosting(id),
      listCandidateApplications: (id) =>
        baseAdapter.listCandidateApplications(id),
      listReviewerApplications: (q) => baseAdapter.listReviewerApplications(q),
      getReviewerApplication: (i) => baseAdapter.getReviewerApplication(i),
      addReviewerNote: (i) => baseAdapter.addReviewerNote(i),
      transitionApplication: (i) => baseAdapter.transitionApplication(i),
      listAvailability: (q) => baseAdapter.listAvailability(q),
      publishAvailability: (i) => baseAdapter.publishAvailability(i),
      bookInterview: (i) => baseAdapter.bookInterview(i),
      rescheduleInterview: (i) => baseAdapter.rescheduleInterview(i),
      cancelInterview: (i) => baseAdapter.cancelInterview(i),
      submitApplication: async () => {
        throw new RecruitmentAdapterError(
          RecruitmentErrorCode.Unavailable,
          "This posting closed while you were editing.",
        );
      },
    };

    render(
      <CandidateApplicationFlow
        adapter={closingAdapter}
        candidateId={DEFAULT_FIXTURE_CANDIDATE_ID}
      />,
    );

    fireEvent.click(
      await screen.findByRole("radio", { name: /workshop developer/i }),
    );
    fireEvent.change(
      screen.getByLabelText(/what would you like to teach\?/i),
      { target: { value: "Practical ML fundamentals." } },
    );
    fireEvent.click(
      screen.getByRole("button", { name: /submit application/i }),
    );

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        /this posting closed while you were editing/i,
      );
    });
  });

  it("renders a load error state and recovers when the candidate clicks Try again", async () => {
    const baseAdapter = createTestAdapter();
    let shouldFail = true;

    const flakyAdapter: RecruitmentAdapter = {
      ...baseAdapter,
      getCandidate: async (id) => {
        if (shouldFail) {
          throw new RecruitmentAdapterError(
            RecruitmentErrorCode.Unavailable,
            "Temporary fixture outage",
            { retryable: true },
          );
        }
        return baseAdapter.getCandidate(id);
      },
      updateCandidate: (id, update) => baseAdapter.updateCandidate(id, update),
      listOpenPostings: () => baseAdapter.listOpenPostings(),
      getPosting: (id) => baseAdapter.getPosting(id),
      submitApplication: (i) => baseAdapter.submitApplication(i),
      listCandidateApplications: (id) =>
        baseAdapter.listCandidateApplications(id),
      listReviewerApplications: (q) => baseAdapter.listReviewerApplications(q),
      getReviewerApplication: (i) => baseAdapter.getReviewerApplication(i),
      addReviewerNote: (i) => baseAdapter.addReviewerNote(i),
      transitionApplication: (i) => baseAdapter.transitionApplication(i),
      listAvailability: (q) => baseAdapter.listAvailability(q),
      publishAvailability: (i) => baseAdapter.publishAvailability(i),
      bookInterview: (i) => baseAdapter.bookInterview(i),
      rescheduleInterview: (i) => baseAdapter.rescheduleInterview(i),
      cancelInterview: (i) => baseAdapter.cancelInterview(i),
    };

    render(
      <CandidateApplicationFlow
        adapter={flakyAdapter}
        candidateId={recruitmentFixtureSeed.candidates[0].id}
      />,
    );

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        /temporary fixture outage/i,
      );
    });

    shouldFail = false;
    fireEvent.click(screen.getByRole("button", { name: /try again/i }));

    await waitFor(() => {
      expect(screen.getByLabelText(/full name/i)).toHaveValue(
        "Alice Candidate",
      );
    });
  });
});
