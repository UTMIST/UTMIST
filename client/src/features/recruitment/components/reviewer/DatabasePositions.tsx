"use client";

import { useEffect, useState } from "react";
import type { DepartmentSummary } from "@/features/recruitment/types";
import { useUser } from "@/shared/lib/client";
import { PillButton } from "@/shared/ui";
import { PositionsAccessLoading } from "./PositionsAccessLoading";
import { PositionsWorkspace, type PositionRow } from "./PositionsPageClient";
import { ReviewerWorkspaceNav } from "./ReviewerWorkspaceNav";

interface Snapshot {
  now: string;
  departments: DepartmentSummary[];
  positions: PositionRow[];
}

type LoadResult = { status: "ready"; snapshot: Snapshot } | { status: "denied" };
type LoadState = LoadResult | { status: "loading" } | { status: "error"; message: string };

async function readPositions(userId: string): Promise<LoadResult> {
  const response = await fetch("/api/recruitment/positions", {
    cache: "no-store",
    headers: { "X-Expected-User-Id": userId },
  });
  if ([401, 403, 404].includes(response.status)) return { status: "denied" };
  if (!response.ok) throw new Error("Unable to load positions.");
  return { status: "ready", snapshot: await response.json() };
}

export function DatabasePositions({ userId }: { userId: string }) {
  const { user, loading } = useUser();
  if (loading) return <PositionsAccessLoading />;
  // A new browser account needs its own server authorization.
  if (user?.id !== userId) return null;
  return <StaffPositions key={userId} userId={userId} />;
}

function StaffPositions({ userId }: { userId: string }) {
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    readPositions(userId).then(
      (result) => { if (current) setState(result); },
      () => {
        if (current) setState({ status: "error", message: "Unable to load positions. Check your department access and try again." });
      },
    );
    return () => { current = false; };
  }, [attempt, userId]);

  async function save(fields: object, id?: string) {
    const path = "/api/recruitment/postings" + (id ? "/" + id : "");
    const result = await fetch(path, {
      method: id ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json", "X-Expected-User-Id": userId },
      body: JSON.stringify(fields),
    }).catch(() => null);

    if (result?.status === 400)
      throw new Error("Check the posting fields, questions and closing date.");
    if (result?.status === 409) {
      try {
        const refreshed = await readPositions(userId);
        setState(refreshed);
        if (refreshed.status === "denied") return;
      } catch {
        setState({ status: "error", message: "Could not reload the position. Check your department access and try again." });
        return;
      }
      throw new Error("Applications have arrived. Questions are now locked. Save your other changes again.");
    }
    if (!result?.ok) {
      if (result?.status === 401 || result?.status === 403) {
        setState({ status: "denied" });
      } else {
        setState({ status: "error", message: "Could not confirm the change. Reload positions before trying again." });
      }
      return;
    }

    // Re-read stored values and current grants. Never retry a successful insert.
    try {
      setState(await readPositions(userId));
    } catch {
      setState({ status: "error", message: "Position saved. Reload to see the updated list." });
    }
  }

  if (state.status === "denied") return null;
  if (state.status === "error") return (
    <div role="alert" className="col-span-full space-y-3 p-6">
      <p>{state.message}</p>
      <PillButton onClick={() => { setState({ status: "loading" }); setAttempt(attempt + 1); }}>Reload positions</PillButton>
    </div>
  );
  const snapshot = state.status === "ready" ? state.snapshot : undefined;
  if (snapshot && !snapshot.departments.length)
    return <p className="col-span-full p-6">No matching hiring departments.</p>;

  return (
    <>
      <ReviewerWorkspaceNav positionsAuthorized />
      <PositionsWorkspace
        key={JSON.stringify(snapshot?.departments ?? [])}
        loading={!snapshot}
        now={snapshot ? Date.parse(snapshot.now) : 0}
        departments={snapshot?.departments ?? []}
        editableDepartmentIds={snapshot?.departments.map((d) => d.id) ?? []}
        positions={snapshot?.positions ?? []}
        onCreate={(fields) => save(fields)}
        onChange={(id, changes) => save(changes, id)}
      />
    </>
  );
}
