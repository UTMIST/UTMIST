"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import type { MistyMembership } from "@/shared/lib";
import { Button, NativeSelect } from "@/shared/ui";

const endpoint = "/api/auth/misty";
const unavailable = "Misty verification is temporarily unavailable.";
const inputClass = "w-full rounded-lg border border-gray-300 px-3 py-2";

async function checkResponse(response: Response) {
  if (response.ok) return;
  const body = await response.json().catch(() => null);
  throw new Error(typeof body?.error === "string" ? body.error : unavailable);
}

export default function MistyAccountCard() {
  const [membership, setMembership] = useState<MistyMembership>();
  const [challengeId, setChallengeId] = useState<string>();
  const [requestedCodes, setRequestedCodes] = useState<string[]>([]);
  const [requestingNewCode, setRequestingNewCode] = useState(false);
  const [lastEmail, setLastEmail] = useState("");
  const [code, setCode] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const codeInput = useRef<HTMLInputElement>(null);
  const unlinkDialog = useRef<HTMLDialogElement>(null);
  const enteringCode = Boolean(challengeId) && !requestingNewCode;

  useEffect(() => {
    const controller = new AbortController();
    async function loadMembership() {
      try {
        const response = await fetch(endpoint, { signal: controller.signal, cache: "no-store" });
        await checkResponse(response);
        setMembership(await response.json());
      } catch (error) {
        if (!controller.signal.aborted) setError(error instanceof Error ? error.message : unavailable);
      }
    }
    void loadMembership();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (enteringCode) codeInput.current?.focus();
  }, [enteringCode]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const action = membership?.linked ? "unlink" : enteringCode ? "confirm" : "start";

    const body = action === "start" ? { action, email: new FormData(event.currentTarget).get("email") }
      : action === "confirm" ? { action, challengeId, code }
      : { action };
    if (action === "confirm") setCode("");
    setError("");
    setPending(true);
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      await checkResponse(response);
      if (action === "start") {
        const result: { challengeId: string } = await response.json();
        setRequestedCodes((requests) => [...requests, result.challengeId]);
        setChallengeId(result.challengeId);
        if (typeof body.email === "string") setLastEmail(body.email);
        setCode("");
        setRequestingNewCode(false);
      } else {
        setChallengeId(undefined);
        setRequestedCodes([]);
        setLastEmail("");
        if (action === "confirm") setMembership(await response.json());
        else {
          unlinkDialog.current?.close();
          setMembership({ linked: false, status: membership?.status === "unavailable" ? "unavailable" : "unlinked" });
        }
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : unavailable);
      if (action === "confirm") codeInput.current?.focus();
    } finally {
      setPending(false);
    }
  }

  return (
    <section aria-labelledby="misty-account" className="mb-8 space-y-4 rounded-lg bg-white p-8 shadow-lg">
      <h2 id="misty-account" className="text-2xl font-semibold text-gray-900">Misty account</h2>
      {!membership && !error && <p role="status" className="text-gray-600">Checking Misty verification…</p>}
      {membership?.status === "unavailable" && <p className="text-gray-600">{unavailable}</p>}
      {membership?.status === "active" && <p role="status" className="text-gray-800">UTMIST membership verified.</p>}
      {membership?.status === "inactive" && <p className="text-gray-800">Your linked Misty account is inactive.</p>}
      {error && !membership?.linked && <p role="alert" className="text-red-700">{error}</p>}

      {membership?.linked ? (
        <>
          <div className="flex flex-wrap items-center gap-3">
            {membership.status === "active" && membership.canEditWebsite && (
              <Button asChild className="my-0">
                <Link href="/cms" prefetch={false}>Edit website</Link>
              </Button>
            )}
            <Button type="button" variant="destructive" className="my-0" onClick={() => {
              setError("");
              unlinkDialog.current?.showModal();
            }}>
              Unlink Misty account
            </Button>
          </div>
          <dialog
            ref={unlinkDialog}
            aria-labelledby="misty-unlink-title"
            aria-describedby="misty-unlink-description"
            onCancel={(event) => { if (pending) event.preventDefault(); }}
            className="fixed inset-0 m-auto w-[calc(100%_-_2rem)] max-w-md overscroll-y-none rounded-[15px] border border-[var(--border)] bg-[var(--card)] p-6 text-[var(--card-foreground)] shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm sm:p-8"
          >
            <form onSubmit={submit} className="space-y-4">
              <h3 id="misty-unlink-title" className="text-2xl font-semibold">Unlink Misty account?</h3>
              <p id="misty-unlink-description" className="text-sm text-[var(--muted-foreground)]">
                This removes UTMIST membership verification from your website account. You can link Misty again from your profile.
              </p>
              {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
              <div className="flex flex-wrap justify-end gap-3">
                <Button type="button" variant="outline" disabled={pending} className="my-0" onClick={() => unlinkDialog.current?.close()}>
                  Cancel
                </Button>
                <Button type="submit" variant="destructive" disabled={pending} className="my-0">
                  {pending ? "Unlinking…" : "Unlink account"}
                </Button>
              </div>
            </form>
          </dialog>
        </>
      ) : membership?.status === "unlinked" && (
        <form key={enteringCode ? "code" : "email"} onSubmit={submit} className="max-w-sm space-y-3">
          {enteringCode ? (
            <>
              <p role="status" className="text-gray-600">If the email matches an active Misty account, a code will arrive shortly.</p>
              {requestedCodes.length > 1 && (
                <>
                  <label htmlFor="misty-code-request" className="block font-medium text-gray-800">Code request</label>
                  <NativeSelect
                    id="misty-code-request"
                    containerClassName="block"
                    className="h-auto rounded-lg border-gray-300 py-2"
                    value={challengeId}
                    disabled={pending}
                    onChange={(event) => {
                      setChallengeId(event.target.value);
                      setCode("");
                      setError("");
                    }}
                  >
                    {requestedCodes.map((id, index) => <option key={id} value={id}>Request {index + 1}</option>)}
                  </NativeSelect>
                  <p className="text-sm text-gray-600">If you only received the first email, select Request 1.</p>
                </>
              )}
              <label htmlFor="misty-code" className="block font-medium text-gray-800">Six-digit code</label>
              <input ref={codeInput} id="misty-code" name="code" type="text" inputMode="numeric" autoComplete="one-time-code"
                value={code} onChange={(event) => setCode(event.target.value)} pattern="[0-9]{6}" maxLength={6} required className={inputClass} />
            </>
          ) : (
            <>
              <label htmlFor="misty-email" className="block font-medium text-gray-800">Misty email address</label>
              <input id="misty-email" name="email" type="email" autoComplete="email" maxLength={254} defaultValue={lastEmail} required className={inputClass} />
            </>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" disabled={pending} className="my-0">
              {enteringCode ? (pending ? "Verifying…" : "Verify and link") : (pending ? "Requesting…" : requestingNewCode ? "Send a new code" : "Link Misty account")}
            </Button>
            {challengeId && (
              <Button type="button" variant="outline" disabled={pending} className="my-0"
                onClick={() => { setRequestingNewCode(enteringCode); setError(""); }}>
                {enteringCode ? "Request a new code" : "Use an existing code"}
              </Button>
            )}
          </div>
        </form>
      )}
    </section>
  );
}
