import "server-only";
import { createMistyServerClient } from "./misty";

type PostingDatabase = {
  public: {
    Tables: Record<never, never>;
    Views: Record<never, never>;
    Functions: {
      claim_recruitment_application_confirmation: {
        Args: { candidate_id: string; application_id: string; verified_email: string };
        Returns: unknown;
      };
      mark_recruitment_application_confirmation_sent: {
        Args: { application_id: string };
        Returns: undefined;
      };
      recruitment_posting_link: {
        Args: { posting_key: string; department_ids?: string[] };
        Returns: { id: string; applicationPath: string }[];
      };
      recruitment_review_application_id: {
        Args: { department_ids: string[]; review_key: string };
        Returns: string | null;
      };
      recruitment_receipt: {
        Args: { candidate_id: string; posting_id: string };
        Returns: { id: string; submittedAt: string }[];
      };
      submit_recruitment_application: {
        Args: {
          candidate_id: string;
          posting_id: string;
          expected_profile: object;
          expected_posting: object;
          responses: readonly object[];
          pdf_base64: string | null;
        };
        Returns: { id: string; submittedAt: string; created: boolean }[];
      };
      recruitment_applications: {
        Args: {
          department_ids: string[];
          application_id?: string;
          export_ids?: string[];
        };
        Returns: unknown;
      };
      recruitment_review_page: {
        Args: { department_ids: string[]; filters: object; page_number: number; oldest_first: boolean };
        Returns: unknown;
      };
      recruitment_resume: {
        Args: { department_ids: string[]; application_id: string };
        Returns: string | null;
      };
      recruitment_positions: {
        Args: { department_ids: string[] };
        Returns: Record<string, unknown>;
      };
      create_recruitment_posting: {
        Args: { department_ids: string[]; posting: Record<string, unknown> };
        Returns: { id: string }[];
      };
      edit_recruitment_posting: {
        Args: {
          posting_id: string;
          department_ids: string[];
          patch: Record<string, unknown>;
        };
        Returns: { id: string }[];
      };
    };
  };
};

export async function claimApplicationConfirmation(candidateId: string, applicationId: string, verifiedEmail: string) {
  return createMistyServerClient<PostingDatabase>().rpc("claim_recruitment_application_confirmation", {
    candidate_id: candidateId,
    application_id: applicationId,
    verified_email: verifiedEmail,
  });
}

export async function markApplicationConfirmationSent(applicationId: string) {
  return createMistyServerClient<PostingDatabase>().rpc("mark_recruitment_application_confirmation_sent", {
    application_id: applicationId,
  });
}

export async function readRecruitmentPostingLink(postingKey: string, departmentIds?: string[]) {
  return createMistyServerClient<PostingDatabase>()
    .rpc("recruitment_posting_link", { posting_key: postingKey, department_ids: departmentIds })
    .maybeSingle();
}

export async function readGrantedApplicationId(departmentIds: string[], reviewKey: string) {
  return createMistyServerClient<PostingDatabase>().rpc("recruitment_review_application_id", {
    department_ids: departmentIds,
    review_key: reviewKey,
  });
}

/** Pass only the Recruitment roles returned by Misty for this request. */
export async function editGrantedPosting(
  postingId: string,
  departmentIds: string[],
  patch: Record<string, unknown>,
) {
  return createMistyServerClient<PostingDatabase>()
    .rpc("edit_recruitment_posting", {
      posting_id: postingId,
      department_ids: departmentIds,
      patch,
    })
    .maybeSingle();
}

export async function listGrantedPositions(departmentIds: string[]) {
  return createMistyServerClient<PostingDatabase>().rpc(
    "recruitment_positions",
    {
      department_ids: departmentIds,
    },
  );
}

export async function createGrantedPosting(
  departmentIds: string[],
  posting: Record<string, unknown>,
) {
  return createMistyServerClient<PostingDatabase>()
    .rpc("create_recruitment_posting", {
      department_ids: departmentIds,
      posting,
    })
    .maybeSingle();
}

export async function applicationReceipt(
  candidateId: string,
  postingId: string,
) {
  return createMistyServerClient<PostingDatabase>()
    .rpc("recruitment_receipt", {
      candidate_id: candidateId,
      posting_id: postingId,
    })
    .maybeSingle();
}

export async function submitRecruitmentApplication(
  input: PostingDatabase["public"]["Functions"]["submit_recruitment_application"]["Args"],
) {
  return createMistyServerClient<PostingDatabase>()
    .rpc("submit_recruitment_application", input)
    .single();
}

export async function readGrantedApplications(
  departmentIds: string[],
  filter: { applicationId?: string; exportIds?: string[] },
) {
  return createMistyServerClient<PostingDatabase>().rpc(
    "recruitment_applications",
    {
      department_ids: departmentIds,
      application_id: filter.applicationId,
      export_ids: filter.exportIds,
    },
  );
}

export async function readGrantedResume(
  departmentIds: string[],
  applicationId: string,
) {
  return createMistyServerClient<PostingDatabase>().rpc("recruitment_resume", {
    department_ids: departmentIds,
    application_id: applicationId,
  });
}

export async function readGrantedReviewPage(input: PostingDatabase["public"]["Functions"]["recruitment_review_page"]["Args"]) {
  return createMistyServerClient<PostingDatabase>().rpc("recruitment_review_page", input);
}
