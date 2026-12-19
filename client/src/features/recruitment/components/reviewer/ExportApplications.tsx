import { useState } from "react";
import { PillButton } from "@/shared/ui";
import type { ReviewerApplicationView } from "@/features/recruitment/types";

export function ExportApplications({
  userId,
  rows,
  onFailure,
}: {
  userId: string;
  rows: readonly ReviewerApplicationView[];
  onFailure: () => void;
}) {
  const [pending, setPending] = useState(false);
  async function download() {
    setPending(true);
    try {
      const response = await fetch("/api/recruitment/reviews/export", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Expected-User-Id": userId,
        },
        body: JSON.stringify(rows.map((row) => row.application.id)),
      });
      if (
        !response.ok ||
        !response.headers.get("Content-Type")?.startsWith("text/csv")
      )
        throw new Error();
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = "applications.csv";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      onFailure();
    } finally {
      setPending(false);
    }
  }
  return (
    <PillButton
      compact
      type="button"
      onClick={download}
      disabled={!rows.length || pending}
    >
      {pending ? "Exporting…" : "Export CSV"}
    </PillButton>
  );
}
