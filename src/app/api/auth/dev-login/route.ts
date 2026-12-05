import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { authSession, authUser } from "@/drizzle/schema";
import { signCookieValue } from "@/lib/cookie-signing";
import { db } from "@/lib/db";

// Dev-only: bypass email, set session cookie directly.
// Usage: GET /api/auth/dev-login?email=user@example.com
// Guarded by NODE_ENV — not an env var, so it can't be accidentally enabled in production.
export async function GET(request: Request) {
  // Dev-only: bypass email, set session cookie directly.
  // NODE_ENV is checked at runtime; TypeScript literal narrowing here
  // would incorrectly flag the production check below as dead code.
  const env = process.env.NODE_ENV as string;
  if (env !== "development") {
    return NextResponse.json({ error: "Unavailable" }, { status: 404 });
  }

  const { searchParams } = new URL(request.url);
  const email = searchParams.get("email");

  if (!email) {
    return NextResponse.json({ error: "Missing email" }, { status: 400 });
  }

  const now = new Date();
  const expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000); // 7 days

  // Upsert user
  const existing = await db.select().from(authUser).where(eq(authUser.email, email)).limit(1);

  let userId: string;
  if (existing.length > 0) {
    userId = existing[0].id;
  } else {
    userId = crypto.randomUUID();
    await db.insert(authUser).values({
      id: userId,
      name: email.split("@")[0],
      email,
      emailVerified: true,
      createdAt: now,
      updatedAt: now,
    });
  }

  // Create session
  const token = crypto.randomUUID();
  await db.insert(authSession).values({
    id: crypto.randomUUID(),
    userId,
    token,
    expiresAt,
    createdAt: now,
    updatedAt: now,
  });

  // Generate Better Auth signed session cookie (HMAC-SHA256)
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret) {
    throw new Error(
      "BETTER_AUTH_SECRET is not set. This must never happen — dev-login should be blocked by the NODE_ENV check above.",
    );
  }
  const cookieValue = await signCookieValue(token, secret);

  const cookieStore = await cookies();
  cookieStore.set("better-auth.session_token", cookieValue, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 7 * 24 * 60 * 60,
  });

  return NextResponse.redirect(new URL("/dashboard", request.url));
}
