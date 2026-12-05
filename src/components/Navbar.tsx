"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

interface SessionData {
  user: { id: string; name: string; email: string } | null;
}

export function Navbar(): React.JSX.Element {
  const pathname = usePathname();
  const isDashboard = pathname === "/dashboard";
  const router = useRouter();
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

  function handleSignOut(): void {
    fetch("/api/auth/sign-out", { method: "POST" })
      .finally(() => {
        router.push("/");
        router.refresh();
      })
      .catch(() => {});
  }

  if (loading) {
    return (
      <header className="sticky top-0 z-50 w-full border-b border-zinc-200 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-black">
        <nav className="flex max-w-5xl items-center justify-between mx-auto">
          <span className="text-base font-bold tracking-tight text-black dark:text-zinc-50">
            BeyondLGTM
          </span>
          <span className="h-9 w-16 animate-pulse rounded bg-zinc-200 dark:bg-zinc-800" />
        </nav>
      </header>
    );
  }

  const isAuthenticated = session !== null && session.user !== null;

  return (
    <header className="sticky top-0 z-50 w-full border-b border-zinc-200 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-black">
      <nav className="flex max-w-5xl items-center justify-between mx-auto">
        <Link href="/" className="text-base font-bold tracking-tight text-black dark:text-zinc-50">
          BeyondLGTM
        </Link>
        <div className="flex items-center gap-4">
          <Link
            href="/dashboard"
            className={`text-sm font-medium ${isDashboard ? "text-black dark:text-zinc-50" : "text-zinc-600 hover:text-black dark:text-zinc-400 dark:hover:text-zinc-50"}`}
          >
            Dashboard
          </Link>
          {isAuthenticated ? (
            <Button variant="ghost" className="h-11" onClick={handleSignOut}>
              Logout
            </Button>
          ) : (
            <Link
              href="/login"
              className="inline-flex h-11 items-center text-sm font-medium text-zinc-600 hover:text-black dark:text-zinc-400 dark:hover:text-zinc-50"
            >
              Login
            </Link>
          )}
        </div>
      </nav>
    </header>
  );
}
