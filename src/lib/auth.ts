import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "./db";
import { user, session, account, verification } from "@/drizzle/schema";

const isDev = process.env.DEV_DISABLE_EMAIL === "true";

export function getTrustedOrigins(): string[] {
  const url = process.env.BETTER_AUTH_URL;
  if (url) return [url];
  // Dev fallback — Better Auth throws 500 if trustedOrigins is empty and origin doesn't match
  return ["http://localhost:3000"];
}

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "sqlite",
    schema: { user, session, account, verification },
  }),
  secret: process.env.BETTER_AUTH_SECRET,
  emailAndPassword: { enabled: false },
  trustedOrigins: getTrustedOrigins(),
  advanced: {
    useSecureCookies: process.env.NODE_ENV === "production",
  },
  magicLink: {
    disabled: false,
    sendMagicLink: async ({
      email,
      url,
      token: _token,
    }: {
      email: string;
      url: string;
      token: string;
    }): Promise<void> => {
      if (isDev) {
        console.log(`Magic Link for ${email}: ${url}`);
        return;
      }
      const apiKey = process.env.RESEND_API_KEY;
      if (!apiKey) return;

      try {
        await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            from: "BeyondLGTM <noreply@beyondlgtm.com>",
            to: [email],
            subject: "Your BeyondLGTM login link",
            html: `<p>Click to sign in: <a href="${url}">${url}</a></p>`,
          }),
        });
      } catch (error) {
        console.error("Failed to send magic link email:", error);
      }
    },
    expiresIn: 900,
  },
});
