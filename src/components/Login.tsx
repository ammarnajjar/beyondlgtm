"use client";

import { createContext, useContext, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const LoginContext = createContext<{ isDev: boolean }>({ isDev: false });

export function useLogin() {
  return useContext(LoginContext);
}

export function Login({ isDev: propIsDev, email: propEmail }: { isDev?: boolean; email?: string }) {
  const ctx = useLogin();
  const isDev = propIsDev ?? ctx.isDev;

  const [email, setEmail] = useState(propEmail ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent): Promise<void> {
    e.preventDefault();
    if (loading) return; // loading guard
    setError(null);
    setSuccess(null);

    if (!email) {
      setError("Email is required");
      return;
    }

    setLoading(true);

    if (isDev) {
      // Dev: bypass email format validation, set session cookie directly
      // dev-login is GET and returns 302 redirect; fetch follows it silently
      await fetch(`/api/auth/dev-login?email=${encodeURIComponent(email)}`);
      window.location.href = "/dashboard";
      return; // abort remaining form logic
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError("Enter a valid email address");
      setLoading(false);
      return;
    }

    try {
      const resp = await fetch("/api/auth/sign-in/magic-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, callbackURL: "/dashboard" }),
        credentials: "include",
      });

      if (!resp.ok) {
        const data = await resp.json().catch(() => null);
        throw new Error(data?.message ?? "Failed to send magic link");
      }

      // Better Auth magic-link redirects on email click, not on submission.
      // Browser stays on page; user checks email for the link.
      setSuccess("Check your email for the sign-in link.");
      setEmail("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-xl font-bold text-black dark:text-zinc-50">Sign in to BeyondLGTM</h2>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="email" className="text-base font-medium">
            Email address
          </Label>
          <Input
            id="email"
            type="email"
            placeholder="you@example.com"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={loading}
            className="h-12 text-base"
          />
        </div>

        <Button type="submit" className="h-12 text-base w-full" disabled={loading}>
          {loading ? "Sending..." : "Send magic link"}
        </Button>

        {success && <p className="text-sm text-zinc-600 dark:text-zinc-400">{success}</p>}

        {error && (
          <p className="text-sm text-red-600 dark:text-red-400" role="alert">
            {error}
          </p>
        )}
      </form>
    </div>
  );
}
