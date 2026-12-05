"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export function Navbar(): React.JSX.Element {
  const pathname = usePathname();
  const isDashboard = pathname === "/dashboard";
  const router = useRouter();

  function handleSignOut(): void {
    // Sign out, then refresh to re-fetch auth state (will redirect if still authenticated)
    fetch("/api/auth/sign-out", { method: "POST" })
      .finally(() => {
        router.push("/");
        router.refresh();
      })
      .catch(() => {}); // suppress unhandled rejection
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
            className={`text-sm font-medium ${isDashboard ? "text-black dark:text-zinc-50" : "text-zinc-600 hover:text-black dark:text-zinc-400 dark:hover:text-zinc-50"}`}
          >
            Dashboard
          </Link>
          <Button variant="ghost" className="h-11" onClick={handleSignOut}>
            Logout
          </Button>
        </div>
      </nav>
    </header>
  );
}
