import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "./db";

const isDev = process.env.DEV_DISABLE_EMAIL === "true";

export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: "sqlite" }),
  secret: process.env.BETTER_AUTH_SECRET,
  emailAndPassword: { enabled: false },
  trustedOrigins: ["http://localhost:3000"],
  advanced: {
    useSecureCookies: process.env.NODE_ENV === "production",
  },
  magicLink: {
    disabled: false,
    sendMagicLink: async ({ email, url }: { email: string; url: string }) => {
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
