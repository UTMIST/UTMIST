import "server-only";
import { createMistyServerClient } from "./misty";

type PostingDatabase = {
  public: {
    Tables: Record<never, never>;
    Views: Record<never, never>;
    Functions: {
      recruitment_positions: {
        Args: { review_ids: string[]; management_ids: string[] };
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

/** Pass only the posting-management grants returned by Misty for this request. */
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

export async function listGrantedPositions(reviewIds: string[], managementIds: string[]) {
  return createMistyServerClient<PostingDatabase>().rpc("recruitment_positions", {
    review_ids: reviewIds,
    management_ids: managementIds,
  });
}

export async function createGrantedPosting(
  departmentIds: string[],
  posting: Record<string, unknown>,
) {
  return createMistyServerClient<PostingDatabase>()
    .rpc("create_recruitment_posting", { department_ids: departmentIds, posting })
    .maybeSingle();
}
