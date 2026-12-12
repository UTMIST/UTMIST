import React from "react";
import LegacyApplicationForm from "@/features/recruitment/components/LegacyApplicationForm";
import { CandidateApplicationFlow } from "@/features/recruitment/components/candidate/CandidateApplicationFlow";

export interface ApplyPageProps {
  searchParams?: Promise<{ fixture?: string | string[] }>;
}

function isFixturePreviewRequested(
  searchParams: { fixture?: string | string[] } | undefined,
): boolean {
  if (process.env.VERCEL_ENV === "production") {
    return false;
  }
  const value = searchParams?.fixture;
  return Array.isArray(value) ? value.includes("1") : value === "1";
}

export default async function ApplyPage({ searchParams }: ApplyPageProps = {}) {
  const resolvedSearchParams = searchParams ? await searchParams : undefined;

  if (isFixturePreviewRequested(resolvedSearchParams)) {
    return <CandidateApplicationFlow />;
  }

  return <LegacyApplicationForm />;
}
