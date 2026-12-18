"use client";

import { useEffect, useState } from "react";
import type { DepartmentSummary } from "@/features/recruitment/types";
import { useUser } from "@/shared/lib/client";
import { PillButton } from "@/shared/ui";
import { PositionsWorkspace, type PositionRow } from "./PositionsPageClient";

interface Snapshot {
  now: string;
  departments: DepartmentSummary[];
  positions: PositionRow[];
}

async function readPositions(userId: string): Promise<Snapshot> {
  const response = await fetch("/api/recruitment/positions", {
    cache: "no-store",
    headers: { "X-Expected-User-Id": userId },
  });
  if (!response.ok) throw new Error("Unable to load positions.");
  return response.json();
}

export function DatabasePositions() {
  const { user, loading } = useUser();
  if (loading) return <p role="status" className="col-span-full p-6">Checking access…</p>;
  if (!user) return <p role="alert" className="col-span-full p-6">Sign in to see positions.</p>;
  // Drop all rows and pending edits as soon as the browser account changes.
  return <StaffPositions key={user.id} userId={user.id} />;
}

function StaffPositions({ userId }: { userId: string }) {
  const [snapshot, setSnapshot] = useState<Snapshot>();
  const [failure, setFailure] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    readPositions(userId).then(
      (data) => { if (current) setSnapshot(data); },
      () => { if (current) setFailure("Unable to load positions. Check your department access and try again."); },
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
        setSnapshot(await readPositions(userId));
      } catch {
        setSnapshot(undefined);
        setFailure("Could not reload the position. Check your department access and try again.");
        return;
      }
      throw new Error("Applications have arrived. Questions are now locked. Save your other changes again.");
    }
    if (!result?.ok) {
      // An expired session or revoked grant must not leave stale rows editable.
      setSnapshot(undefined);
      setFailure(result && [401, 403, 404].includes(result.status)
        ? "This position or your access has changed. Reload positions."
        : "Could not confirm the change. Reload positions before trying again.");
      return;
    }

    // Re-read stored values and current grants. Never retry a successful insert.
    try {
      setSnapshot(await readPositions(userId));
    } catch {
      setSnapshot(undefined);
      setFailure("Position saved. Reload to see the updated list.");
    }
  }

  if (failure) return (
    <div role="alert" className="col-span-full space-y-3 p-6">
      <p>{failure}</p>
      <PillButton onClick={() => { setFailure(""); setAttempt(attempt + 1); }}>Reload positions</PillButton>
    </div>
  );
  if (!snapshot) return <p role="status" className="col-span-full p-6">Loading positions…</p>;
  if (!snapshot.departments.length)
    return <p className="col-span-full p-6">No matching hiring departments.</p>;

  return (
    <PositionsWorkspace
      key={JSON.stringify(snapshot.departments)}
      now={Date.parse(snapshot.now)}
      departments={snapshot.departments}
      editableDepartmentIds={snapshot.departments.map((d) => d.id)}
      positions={snapshot.positions}
      onCreate={(fields) => save(fields)}
      onChange={(id, changes) => save(changes, id)}
    />
  );
}
