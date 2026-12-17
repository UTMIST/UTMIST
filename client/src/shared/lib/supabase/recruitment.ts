import "server-only";
import { createMistyServerClient } from "./misty";

type PostingDatabase = {
  public: {
    Tables: Record<never, never>;
    Views: Record<never, never>;
    Functions: {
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
