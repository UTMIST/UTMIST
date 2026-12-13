"use client";

import { ArrowRightOnRectangleIcon } from "@heroicons/react/24/outline";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { logout } from "@/shared/lib/client";

export function MistyCmsLogout() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function handleLogout() {
    setPending(true);
    setFailed(false);
    try {
      await logout();
    } catch {
      setFailed(true);
      setPending(false);
      return;
    }
    router.replace("/auth");
    router.refresh();
  }

  return (
    <>
      <button
        type="button"
        className="nav__log-out"
        aria-label="Log out"
        title="Log out"
        disabled={pending}
        onClick={handleLogout}
      >
        <ArrowRightOnRectangleIcon aria-hidden="true" width={20} height={20} />
      </button>
      {failed && <p role="alert">Could not log out. Please try again.</p>}
    </>
  );
}
