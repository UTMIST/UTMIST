import type { ApplicationStage, DepartmentSummary, PostingId, ReviewerApplicationView } from "./contracts";

export const REVIEW_PAGE_SIZE = 25;

export interface ReviewQueueQuery {
  departmentId?: string;
  postingId?: string;
  stage?: ApplicationStage;
  search: string;
  program: string;
  years: string[];
  hasResume: boolean;
  page: number;
  sort: "oldest" | "newest";
}

export interface ReviewQueuePage {
  rows: ReviewerApplicationView[];
  postings: { id: PostingId; title: string; department: DepartmentSummary }[];
  total: number;
  interview: number;
  accepted: number;
  page: number;
  pages: number;
}
