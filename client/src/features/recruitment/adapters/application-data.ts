import { createHash } from "node:crypto";
import { z } from "zod";
import {
  ApplicationStage,
  PostingStatus,
  recruitmentId,
  RecruitmentAdapterError,
  RecruitmentErrorCode,
  type CandidateProfile,
  type ReviewerApplicationView,
  type SubmitApplicationInput,
} from "@/features/recruitment/types";
import {
  readGrantedApplications,
  readGrantedReviewPage,
  submitRecruitmentApplication,
} from "@/shared/lib/server";
import type { ReviewQueuePage, ReviewQueueQuery } from "@/features/recruitment/types/review-queue";
import { checkDatabaseError } from "./candidate-posting-data";
import { question } from "./data-schema";

const profile = z
  .object({
    id: z.string().uuid(),
    name: z.string().min(1),
    email: z.string().min(1),
    year: z.string().min(1),
    phone: z.string().default(""),
    education: z
      .object({
        school: z.string().min(1),
        fieldOfStudy: z.string().min(1),
        graduationYear: z.string(),
      })
      .strict(),
  })
  .strict();
const posting = z
  .object({
    id: z.string().uuid(),
    title: z.string(),
    description: z.string(),
    summary: z.string(),
    opensAt: z.string(),
    closesAt: z.string(),
    status: z.literal(PostingStatus.Open),
    applicationUrl: z.null(),
    resumeRequired: z.boolean().optional(),
    questions: z.array(question),
    department: z.object({ id: z.string().uuid(), name: z.string() }).strict(),
  })
  .strict();
const answer = z
  .object({
    questionId: z.string().min(1),
    answer: z
      .string()
      .trim()
      .max(5000)
      .refine((value) => !value.includes("\0")),
  })
  .strict();
export const submission = z
  .object({
    profile,
    posting,
    answers: z.array(answer).max(20),
  })
  .strict()
  .refine(
    ({ posting, answers }) =>
      posting.questions.length === answers.length &&
      posting.questions.every(
        (q, i) =>
          q.id === answers[i].questionId &&
          (!q.required || answers[i].answer.length > 0),
      ),
  );

export const confirmationSnapshot = z.object({
  profile,
  posting,
  answers: z.array(answer),
  hasResume: z.boolean(),
  submittedAt: z.string().datetime({ offset: true }),
});

export async function submitApplication(
  input: SubmitApplicationInput,
  expected: z.infer<typeof submission>,
  pdf: string | null,
) {
  const { data, error } = await submitRecruitmentApplication({
    candidate_id: input.candidateId,
    posting_id: input.postingId,
    expected_profile: expected.profile,
    expected_posting: expected.posting,
    responses: input.answers,
    pdf_base64: pdf,
  });
  if (error?.code === "PT409")
    throw new RecruitmentAdapterError(
      RecruitmentErrorCode.Conflict,
      "Your profile or the position changed. Refresh and review before submitting.",
    );
  if (error?.code === "PT422")
    throw new RecruitmentAdapterError(
      RecruitmentErrorCode.Validation,
      "Attach a PDF résumé to apply for this position.",
    );
  checkDatabaseError(error);
  if (!data?.id || !data.submittedAt)
    throw new RecruitmentAdapterError(
      RecruitmentErrorCode.Unavailable,
      "Submission could not be confirmed.",
    );
  return data;
}

const rowSchema = z.object({
  id: z.string().uuid(),
  submittedAt: z.string().datetime({ offset: true }),
  candidate: profile,
  posting,
  answers: z.array(answer),
  hasResume: z.boolean(),
  note: z.string().nullable(),
  decision: z.enum(["ACCEPTED", "REJECTED", "WAITLISTED"]).nullable(),
  interview: z.enum(["PENDING", "SCHEDULED", "COMPLETED"]),
});

function reviewerView(row: z.infer<typeof rowSchema>): ReviewerApplicationView {
  const { candidate, posting, submittedAt, decision, interview } = row;
  const person: CandidateProfile = {
    ...candidate,
    id: recruitmentId("user", candidate.id),
    education: {
      ...candidate.education,
      graduationMonth: "",
      educationLevel: "",
    },
    resumeUploadedAt: row.hasResume ? submittedAt : undefined,
  };
  const stage =
    decision === "ACCEPTED"
      ? ApplicationStage.Accepted
      : decision === "REJECTED"
        ? ApplicationStage.Rejected
        : decision === "WAITLISTED"
          ? ApplicationStage.Waitlisted
          : interview === "COMPLETED"
            ? ApplicationStage.Interviewed
            : interview === "SCHEDULED"
              ? ApplicationStage.InterviewScheduled
              : ApplicationStage.Applied;
  const postingId = recruitmentId("posting", posting.id);
  const reviewReference = createHash("sha256")
    .update(Buffer.from(row.id.replaceAll("-", ""), "hex"))
    .digest("hex").slice(0, 24);
  return {
    reviewReference: "review-" + reviewReference,
    application: {
      id: recruitmentId("application", row.id),
      stage,
      candidateId: person.id,
      postingId,
      answers: row.answers.map((a) => ({
        ...a,
        questionId: recruitmentId("question", a.questionId),
      })),
      submittedAt,
      updatedAt: submittedAt,
    },
    posting: {
      ...posting,
      id: postingId,
      department: {
        ...posting.department,
        id: recruitmentId("department", posting.department.id),
      },
      questions: posting.questions.map((q) => ({
        ...q,
        id: recruitmentId("question", q.id),
      })),
    },
    candidate: person,
    internalNote: row.note ?? undefined,
    notes: [],
    stageHistory: [],
  };
}

export async function grantedApplications(
  departmentIds: string[],
  filter: { applicationId?: string; exportIds?: string[] } = {},
) {
  const { data, error } = await readGrantedApplications(departmentIds, filter);
  checkDatabaseError(error);
  return z.array(rowSchema).parse(data).map(reviewerView);
}

const queuePage = z.object({
  rows: z.array(rowSchema),
  postings: z.array(z.object({ id: z.string().uuid(), title: z.string(),
    department: z.object({ id: z.string().uuid(), name: z.string() }),
  })),
  total: z.number().int().nonnegative(),
  interview: z.number().int().nonnegative(),
  accepted: z.number().int().nonnegative(),
  page: z.number().int().positive(),
  pages: z.number().int().positive(),
});

export async function grantedReviewPage(
  departmentIds: string[],
  { page, sort, ...filters }: ReviewQueueQuery,
): Promise<ReviewQueuePage> {
  const { data, error } = await readGrantedReviewPage({
    department_ids: departmentIds,
    filters,
    page_number: page,
    oldest_first: sort === "oldest",
  });
  checkDatabaseError(error);
  const { rows, postings, ...counts } = queuePage.parse(data);
  return {
    ...counts,
    rows: rows.map(reviewerView),
    postings: postings.map(({ id, title, department }) => ({
      id: recruitmentId("posting", id),
      title,
      department: { ...department, id: recruitmentId("department", department.id) },
    })),
  };
}
