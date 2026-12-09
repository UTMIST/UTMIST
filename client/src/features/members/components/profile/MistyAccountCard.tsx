"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { MistyMembership } from "@/shared/lib";

const endpoint = "/api/auth/misty";
const unavailable = "Misty verification is temporarily unavailable.";
const inputClass = "w-full rounded-lg border border-gray-300 px-3 py-2";
const buttonClass = "rounded-lg bg-[var(--secondary)] px-4 py-2 font-medium text-white disabled:opacity-50";

async function checkResponse(response: Response) {
  if (response.ok) return;
  const body = await response.json().catch(() => null);
  throw new Error(typeof body?.error === "string" ? body.error : unavailable);
}

export default function MistyAccountCard() {
  const [membership, setMembership] = useState<MistyMembership>();
  const [challengeId, setChallengeId] = useState<string>();
  const [code, setCode] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const codeInput = useRef<HTMLInputElement>(null);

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
    if (challengeId) codeInput.current?.focus();
  }, [challengeId]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const action = membership?.linked ? "unlink" : challengeId ? "confirm" : "start";
    if (action === "unlink" && !window.confirm("Unlink Misty and remove membership verification from this account?")) return;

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
        const result = await response.json();
        setChallengeId(result.challengeId);
      } else {
        setChallengeId(undefined);
        if (action === "confirm") setMembership(await response.json());
        else setMembership({ linked: false, status: membership?.status === "unavailable" ? "unavailable" : "unlinked" });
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
      {error && <p role="alert" className="text-red-700">{error}</p>}

      {membership?.linked ? (
        <form onSubmit={submit}>
          <button type="submit" disabled={pending} className="font-medium text-gray-800 underline disabled:opacity-50">
            {pending ? "Unlinking…" : "Unlink Misty account"}
          </button>
        </form>
      ) : membership?.status === "unlinked" && (
        <form key={challengeId ?? "email"} onSubmit={submit} className="max-w-sm space-y-3">
          {challengeId ? (
            <>
              <p role="status" className="text-gray-600">If the email matches an active Misty account, a code will arrive shortly.</p>
              <label htmlFor="misty-code" className="block font-medium text-gray-800">Six-digit code</label>
              <input ref={codeInput} id="misty-code" name="code" type="text" inputMode="numeric" autoComplete="one-time-code"
                value={code} onChange={(event) => setCode(event.target.value)} pattern="[0-9]{6}" maxLength={6} required className={inputClass} />
            </>
          ) : (
            <>
              <label htmlFor="misty-email" className="block font-medium text-gray-800">Misty email address</label>
              <input id="misty-email" name="email" type="email" autoComplete="email" maxLength={254} required className={inputClass} />
            </>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" disabled={pending} className={buttonClass}>
              {challengeId ? (pending ? "Verifying…" : "Verify and link") : (pending ? "Requesting…" : "Link Misty account")}
            </button>
            {challengeId && (
              <button type="button" disabled={pending} className="text-sm text-gray-800 underline disabled:opacity-50"
                onClick={() => { setChallengeId(undefined); setCode(""); setError(""); }}>
                Request a new code
              </button>
            )}
          </div>
        </form>
      )}
    </section>
  );
}
