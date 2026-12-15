import { recruitmentFixtureSeed } from "@/features/recruitment/adapters";

// The URL can select only among the synthetic reviewers in scope. Live
// applicants must be filtered by posting department in the data query.
export function fixtureReviewers(
  departmentIds: string[],
  requested?: string | string[],
) {
  const reviewers = recruitmentFixtureSeed.reviewers.filter(
    (reviewer) =>
      reviewer.departmentIds.length > 0 &&
      reviewer.departmentIds.every((department) =>
        departmentIds.includes(department),
      ),
  );
  const requestedId = Array.isArray(requested) ? requested[0] : requested;
  const selected =
    reviewers.find((reviewer) => reviewer.id === requestedId) ?? reviewers[0];
  return { reviewers, selected };
}
