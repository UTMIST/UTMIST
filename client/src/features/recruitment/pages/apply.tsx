"use client";

import React from "react";
import {
  CandidateApplicationFlow,
  type CandidateApplicationFlowProps,
} from "@/features/recruitment/components/candidate/CandidateApplicationFlow";

export default function ApplyPage(props: CandidateApplicationFlowProps) {
  return <CandidateApplicationFlow {...props} />;
}
