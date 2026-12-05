"use client";

import { useEffect, useState } from "react";

interface SessionData {
  session: {
    token: string;
    userId: string;
    expiresAt: string;
  } | null;
  user: {
    id: string;
    name: string;
    email: string;
  } | null;
}

export function DashboardContent() {
  const [session, setSession] = useState<SessionData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/get-session", { credentials: "include" })
      .then((r) => {
        if (!r.ok) return null;
        return r.json();
      })
      .then((data) => {
        if (cancelled) return;
        setSession(data);
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setSession(null);
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return <p className="text-zinc-500">Loading...</p>;
  }

  if (session === null || session.user === null) {
    return (
      <div className="flex flex-col items-center gap-4 text-center">
        <p className="text-base text-zinc-600 dark:text-zinc-400">Sign in to view your progress</p>
        <a
          href="/login"
          className="inline-flex h-12 w-full items-center justify-center rounded-lg bg-zinc-900 px-4 text-sm font-medium text-zinc-50 hover:bg-zinc-900/90 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-50/90"
        >
          Sign in
        </a>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-bold text-black dark:text-zinc-50">
        Welcome, {session.user.name ?? "User"}
      </h1>
      <p className="text-base text-zinc-600 dark:text-zinc-400">
        No progress yet. Play a challenge to get started.
      </p>
      <a
        href="/challenge/001-production-regression"
        className="inline-flex h-12 w-full items-center justify-center rounded-lg bg-blue-600 px-4 text-sm font-medium text-white transition-colors hover:bg-blue-700"
      >
        Play your first challenge
      </a>
    </div>
  );
}
