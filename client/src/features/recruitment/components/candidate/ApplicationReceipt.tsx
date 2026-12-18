import { useEffect, useState } from "react";
import { PillButton, PillLink } from "@/shared/ui";

export const applicationEndpoint = "/api/recruitment/applications";
type Receipt = { id: string; submittedAt: string };

export function useApplicationReceipt(postingId?: string, userId?: string) {
  const [receipt, setReceipt] = useState<Receipt | "loading" | "unavailable" | null>("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      if (!postingId || !userId) return;
      try {
        const response = await fetch(
          applicationEndpoint + "?posting=" + encodeURIComponent(postingId),
          {
            headers: { "X-Expected-User-Id": userId },
            cache: "no-store",
            signal: controller.signal,
          },
        );
        if (!response.ok) throw new Error();
        const result: Receipt | null = await response.json();
        if (!controller.signal.aborted) setReceipt(result);
      } catch {
        if (!controller.signal.aborted) setReceipt("unavailable");
      }
    }
    void load();
    return () => controller.abort();
  }, [attempt, postingId, userId]);

  return {
    receipt,
    setReceipt,
    retry() {
      setReceipt("loading");
      setAttempt((previous) => previous + 1);
    },
  };
}

export type ApplicationReceiptState = ReturnType<typeof useApplicationReceipt>;

export function ApplicationReceipt({ receipt, title }: { receipt: Receipt; title?: string }) {
  return (
    <section role="status" className="space-y-3 rounded-2xl bg-white p-6 wrap-anywhere">
      <h2 className="ui-section-heading">Application received</h2>
      <p>
        Submitted{title && ` for ${title}`} on {new Date(receipt.submittedAt).toLocaleDateString("en-CA")}.
        Later profile changes won’t affect this submission.
      </p>
      <p className="text-sm text-muted-foreground">Confirmation {receipt.id}</p>
      <PillLink compact href="/apply">All open roles</PillLink>
    </section>
  );
}

export function StandaloneApplicationReceipt({ receipt, retry, title }: Pick<
  ApplicationReceiptState, "receipt" | "retry"
> & { title?: string }) {
  if (receipt === "loading") return <p role="status">Checking application…</p>;
  if (receipt && receipt !== "unavailable") return <ApplicationReceipt receipt={receipt} title={title} />;
  return (
    <div className="space-y-3">
      {receipt === "unavailable" && <p role="alert">We couldn’t check your application.</p>}
      <PillButton compact type="button" onClick={retry}>Check for a submission</PillButton>
    </div>
  );
}
