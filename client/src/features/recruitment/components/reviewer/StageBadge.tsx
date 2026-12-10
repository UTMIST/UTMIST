"use client";

import React from "react";
import type { ApplicationStage } from "@/features/recruitment/types";
import {
  APPLICATION_STAGE_LABELS,
  APPLICATION_STAGE_STYLES,
} from "./reviewer-utils";

interface StageBadgeProps {
  stage: ApplicationStage;
}

export function StageBadge({ stage }: StageBadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${APPLICATION_STAGE_STYLES[stage]}`}
    >
      {APPLICATION_STAGE_LABELS[stage]}
    </span>
  );
}
