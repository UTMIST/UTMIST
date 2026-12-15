import "server-only";
import { createMistyServerClient } from "./misty";

type PostingDatabase = {
  public: {
    Tables: Record<never, never>;
    Views: Record<never, never>;
    Functions: {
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
