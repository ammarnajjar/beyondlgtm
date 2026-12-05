"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";

export function Navbar(): React.JSX.Element {
  async function handleSignOut(): Promise<void> {
    // TODO: sign-out failure leaves stale cookie (redirect is fire-and-forget)
    await fetch("/api/auth/sign-out", { method: "POST" }).catch(() => {
      // ignore — redirect happens regardless
    });
    window.location.href = "/";
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b border-zinc-200 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-black">
      <nav className="flex max-w-5xl items-center justify-between mx-auto">
        <Link href="/" className="text-base font-bold tracking-tight text-black dark:text-zinc-50">
          BeyondLGTM
        </Link>
        <div className="flex items-center gap-4">
          <Link
            href="/dashboard"
            className="text-sm font-medium text-zinc-600 hover:text-black dark:text-zinc-400 dark:hover:text-zinc-50"
          >
            Dashboard
          </Link>
          <Button variant="ghost" size="sm" className="h-11" onClick={handleSignOut}>
            Logout
          </Button>
        </div>
      </nav>
    </header>
  );
}
