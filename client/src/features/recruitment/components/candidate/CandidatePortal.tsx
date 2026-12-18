"use client";

import "./candidate-application.css";

import { useEffect, useState } from "react";
import { postingPatch } from "@/features/recruitment/adapters/data-schema";
import { recruitmentTheme } from "@/features/recruitment/components/recruitment-theme";
import { PostingStatus, type Posting } from "@/features/recruitment/types";
import { useUser } from "@/shared/lib/client";
import { PillButton, PillLink, SectionIntro } from "@/shared/ui";
import { StandaloneApplicationReceipt, useApplicationReceipt } from "./ApplicationReceipt";
import { CandidateProfileEditor } from "./CandidateProfileEditor";
import { MistyDeck } from "./MistyDeck";

const deadline = new Intl.DateTimeFormat("en-CA", {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "America/Toronto",
  timeZoneName: "short",
});

function useOpenPosting(postingKey: string) {
  const [posting, setPosting] = useState<Posting | null | "error">();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let timer: number;
    // Remove the form if the role closes while the candidate is on the page.
    function showWhileOpen(role: Posting) {
      if (controller.signal.aborted) return;
      const now = Date.now();
      const remaining = Date.parse(role.closesAt) - now;
      if (role.status !== PostingStatus.Open || Date.parse(role.opensAt) > now || !(remaining > 0)) {
        setPosting(null);
        return;
      }
      setPosting(role);
      timer = window.setTimeout(() => showWhileOpen(role), Math.min(remaining, 2_147_483_647));
    }

    async function load() {
      try {
        const response = await fetch("/api/recruitment/postings?posting=" + encodeURIComponent(postingKey), {
          cache: "no-store",
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        if (response.status === 404) {
          setPosting(null);
          return;
        }
        if (!response.ok) throw new Error();
        showWhileOpen(await response.json());
      } catch {
        if (!controller.signal.aborted) setPosting("error");
      }
    }
    void load();
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [attempt, postingKey]);

  return {
    posting,
    retry: () => {
      setPosting(undefined);
      setAttempt((value) => value + 1);
    },
  };
}

function PostingHeader({ posting, retry }: ReturnType<typeof useOpenPosting>) {
  if (posting && posting !== "error") {
    const link = postingPatch.safeParse({
      applicationUrl: posting.applicationUrl,
    });
    return (
      <>
        <header className="space-y-4 rounded-2xl bg-[var(--recruitment-surface)] p-6 sm:p-8">
          <h1 className="candidate-role-heading ui-hero-heading text-balance">
            {posting.title}
          </h1>
          <p className="ui-section-copy">
            {posting.department.name} Department · Closes{" "}
            {deadline.format(new Date(posting.closesAt))}
          </p>
          <div className="flex flex-wrap items-center gap-5">
            {posting.applicationUrl === null ? (
              <PillLink href="#candidate-application" direction="down">Apply on UTMIST</PillLink>
            ) : link.success && link.data.applicationUrl ? (
              <PillLink href={link.data.applicationUrl} target="_blank">
                Apply externally
              </PillLink>
            ) : (
              <p role="alert">This role’s application link is unavailable.</p>
            )}
            <PillLink href="/careers#open-positions" showIcon={false}>All open roles</PillLink>
          </div>
        </header>
        <section
          aria-label="Selected posting"
          className="ui-section-copy space-y-3 whitespace-pre-line"
        >
          <p>{posting.summary}</p>
          <p>{posting.description}</p>
        </section>
      </>
    );
  }

  return (
    <header className="space-y-5 rounded-2xl bg-[var(--recruitment-surface)] p-6 sm:p-8">
      <h1 className="candidate-role-heading ui-hero-heading text-balance">
        Application
      </h1>
      {posting === undefined ? (
        <p role="status">Loading posting…</p>
      ) : posting === "error" ? (
        <>
          <p role="alert">We couldn’t load this posting.</p>
          <PillButton type="button" onClick={retry}>
            Retry posting
          </PillButton>
        </>
      ) : (
        <p role="alert">This posting is no longer available.</p>
      )}
      <PillLink href="/careers#open-positions" showIcon={false}>All open roles</PillLink>
    </header>
  );
}

export function CandidatePortal({ postingKey }: { postingKey: string }) {
  const { user, loading } = useUser();
  return (
    <CandidatePortalContent
      key={`${user?.id}/${postingKey}`}
      postingKey={postingKey}
      userId={user?.id}
      loading={loading}
    />
  );
}

function CandidatePortalContent({
  postingKey,
  userId,
  loading,
}: {
  postingKey: string;
  userId?: string;
  loading: boolean;
}) {
  const postingState = useOpenPosting(postingKey);
  const { posting } = postingState;
  const selected = posting && posting !== "error" ? posting : undefined;
  const native = selected?.applicationUrl === null ? selected : undefined;
  const applicationReceipt = useApplicationReceipt(postingKey, userId);
  return (
    <main
      style={recruitmentTheme}
      data-ui-tone="light"
      className="candidate-application mx-auto max-w-6xl space-y-10 px-4 py-8 font-eigen-body sm:px-10"
    >
      <div className="grid items-start gap-6 md:grid-cols-[minmax(0,1fr)_306px] md:gap-x-12 lg:gap-x-20">
        <div className="min-w-0 space-y-6 wrap-anywhere">
          <PostingHeader {...postingState} />
        </div>
        <div className="flex min-w-0 justify-center">
          <MistyDeck />
        </div>
      </div>
      {userId && posting !== undefined && !native && (
        <StandaloneApplicationReceipt
          receipt={applicationReceipt.receipt}
          title={selected?.title}
        />
      )}
      {native && (
        <section
          id="candidate-application"
          tabIndex={-1}
          aria-labelledby="profile-title"
          className="scroll-mt-32 space-y-8 rounded-[22px] bg-[var(--recruitment-surface)] px-3 py-8 min-[360px]:px-5 sm:px-10 lg:px-16 lg:py-14"
        >
          <SectionIntro
            headingId="profile-title"
            title="Candidate profile"
            description="Review your saved details below. Submit your application at the end of this page."
          />
          {loading ? (
            <p role="status">Loading profile…</p>
          ) : (
            <CandidateProfileEditor
              userId={userId}
              posting={native}
              applicationReceipt={applicationReceipt}
            />
          )}
        </section>
      )}
    </main>
  );
}
