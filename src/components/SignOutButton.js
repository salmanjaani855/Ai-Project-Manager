"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function SignOutButton() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadMe() {
      try {
        const response = await fetch("/api/auth/me");
        if (!response.ok) return;
        const data = await response.json();
        if (!cancelled && data?.user?.name) {
          setName(data.user.name);
        }
      } catch {
        // Ignore — button still works for logout.
      }
    }

    loadMe();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleLogout() {
    setPending(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } catch {
      setPending(false);
    }
  }

  return (
    <div className="flex items-center gap-3 text-sm">
      <span className="text-muted">
        {name ? `Signed in as ${name}` : "Signed in"}
      </span>
      <button
        type="button"
        onClick={handleLogout}
        disabled={pending}
        className="rounded  bg-surface-raised px-3 py-1 shadow-neu-sm disabled:opacity-60"
      >
        {pending ? "Logging out…" : "Log out"}
      </button>
    </div>
  );
}
