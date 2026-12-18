"use client";

import "./candidate-application.css";

import Link from "next/link";
import { useEffect, useState } from "react";
import { postingKeySchema, postingPatch } from "@/features/recruitment/adapters/data-schema";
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

function useOpenRoles(postingId?: string) {
  const [roles, setRoles] = useState<Posting[] | "error">();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let timer: number;
    // The view filters the publication window. Remove roles that close
    // while the candidate is reading the page or editing their profile.
    function showOpenRoles(postings: Posting[]) {
      if (controller.signal.aborted) return;
      const now = Date.now();
      const open = postings.filter(
        (role) =>
          role.status === PostingStatus.Open &&
          Date.parse(role.opensAt) <= now &&
          now < Date.parse(role.closesAt),
      );
      setRoles(open);
      if (open.length) {
        const nextClose = Math.min(
          ...open.map((role) => Date.parse(role.closesAt)),
        );
        timer = window.setTimeout(
          () => showOpenRoles(open),
          Math.min(nextClose - now, 2_147_483_647),
        );
      }
    }

    async function load() {
      try {
        const response = await fetch("/api/recruitment/postings", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!response.ok) throw new Error();
        showOpenRoles(await response.json());
      } catch {
        if (!controller.signal.aborted) setRoles("error");
      }
    }
    void load();
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [attempt, postingId]);

  return {
    roles,
    retry: () => {
      setRoles(undefined);
      setAttempt((value) => value + 1);
    },
  };
}

function OpenRoles({
  roles,
  selected,
  postingId,
  retry,
}: ReturnType<typeof useOpenRoles> & {
  selected?: Posting;
  postingId?: string;
}) {
  if (selected) {
    const link = postingPatch.safeParse({
      applicationUrl: selected.applicationUrl,
    });
    return (
      <>
        <header className="space-y-4 rounded-2xl bg-[var(--recruitment-surface)] p-6 sm:p-8">
          <h1 className="candidate-role-heading ui-hero-heading text-balance">
            {selected.title}
          </h1>
          <p className="ui-section-copy">
            {selected.department.name} department · Closes{" "}
            {deadline.format(new Date(selected.closesAt))}
          </p>
          <div className="flex flex-wrap items-center gap-5">
            {selected.applicationUrl === null ? (
              <PillLink href="#profile-title">Apply on UTMIST</PillLink>
            ) : link.success && link.data.applicationUrl ? (
              <PillLink href={link.data.applicationUrl} target="_blank">
                Open application
              </PillLink>
            ) : (
              <p role="alert">This role’s application link is unavailable.</p>
            )}
            <Link
              href="/apply"
              className="ui-focus font-medium text-secondary underline"
            >
              All open roles
            </Link>
          </div>
        </header>
        <section
          aria-label="Selected posting"
          className="ui-section-copy space-y-3 whitespace-pre-line"
        >
          <p>{selected.summary}</p>
          <p>{selected.description}</p>
        </section>
      </>
    );
  }

  return (
    <header className="space-y-5 rounded-2xl bg-[var(--recruitment-surface)] p-6 sm:p-8">
      <h1 className="candidate-role-heading ui-hero-heading text-balance">
        Apply to UTMIST
      </h1>
      {!roles ? (
        <p role="status">Loading open roles…</p>
      ) : roles === "error" ? (
        <>
          <p role="alert">We couldn’t load the open roles.</p>
          <PillButton type="button" onClick={retry}>
            Retry roles
          </PillButton>
        </>
      ) : (
        <>
          {postingId !== undefined && (
            <p role="alert">This posting is no longer available.</p>
          )}
          {roles.length ? (
            <nav aria-label="Open roles">
              <p className="ui-section-copy pb-3">
                Choose a role to see the details and how to apply.
              </p>
              <ul className="divide-y divide-[var(--recruitment-rule)]">
                {roles.map((role) => role.applicationPath && (
                  <li key={role.id}>
                    <Link
                      href={"/apply/" + role.applicationPath}
                      className="ui-focus block py-4 hover:text-secondary"
                    >
                      <span className="block text-xl font-semibold underline underline-offset-4">
                        {role.title}
                      </span>
                      <span className="mt-2 block text-sm">
                        {role.department.name} · Closes{" "}
                        {deadline.format(new Date(role.closesAt))}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ) : (
            <>
              <p role="status">There are no open roles right now.</p>
              <PillLink href="/careers">Visit Careers</PillLink>
            </>
          )}
        </>
      )}
    </header>
  );
}

export function CandidatePortal({ postingId }: { postingId?: string }) {
  const { user, loading } = useUser();
  const catalog = useOpenRoles(postingId);
  return (
    <CandidatePortalContent
      key={`${user?.id}/${postingId}`}
      catalog={catalog}
      postingId={postingId}
      userId={user?.id}
      loading={loading}
    />
  );
}

function CandidatePortalContent({
  catalog,
  postingId,
  userId,
  loading,
}: {
  catalog: ReturnType<typeof useOpenRoles>;
  postingId?: string;
  userId?: string;
  loading: boolean;
}) {
  const selected = postingId && Array.isArray(catalog.roles)
    ? catalog.roles.find((role) => role.applicationPath === postingId || role.id === postingId)
    : undefined;
  const native = selected?.applicationUrl === null ? selected : undefined;
  const receiptPostingId = postingKeySchema.safeParse(postingId).data;
  const applicationReceipt = useApplicationReceipt(receiptPostingId, userId);
  return (
    <main
      style={recruitmentTheme}
      data-ui-tone="light"
      className="candidate-application mx-auto max-w-6xl space-y-10 px-4 py-8 font-eigen-body sm:px-10"
    >
      <div className="grid items-start gap-6 md:grid-cols-[minmax(0,1fr)_306px] md:gap-x-12 lg:gap-x-20">
        <div className="min-w-0 space-y-6 wrap-anywhere">
          <OpenRoles {...catalog} postingId={postingId} selected={selected} />
        </div>
        <div className="flex min-w-0 justify-center">
          <MistyDeck />
        </div>
      </div>
      {userId && receiptPostingId && catalog.roles && !native && (
        <StandaloneApplicationReceipt
          receipt={applicationReceipt.receipt}
          retry={applicationReceipt.retry}
          title={selected?.title}
        />
      )}
      {(postingId === undefined || native) && (
        <section
          aria-labelledby="profile-title"
          className="space-y-8 rounded-[22px] [&_#profile-title]:scroll-mt-32 bg-[var(--recruitment-surface)] px-3 py-8 min-[360px]:px-5 sm:px-10 lg:px-16 lg:py-14"
        >
          <SectionIntro
            headingId="profile-title"
            title="Candidate profile"
            description={native
              ? "Review your saved details below. Submit your application at the end of this page."
              : "Save your details once, then choose an open role to apply."}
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
