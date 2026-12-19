import { ReviewerLoadingStatus } from "./ReviewerLoadingStatus";

export function PositionsAccessLoading() {
  return (
    <div data-reviewer-view="positions" className="px-5 py-8 lg:col-start-2 lg:row-start-2 lg:px-9 xl:px-[68px]">
      <ReviewerLoadingStatus>Checking department access…</ReviewerLoadingStatus>
    </div>
  );
}
