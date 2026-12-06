import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AppFooter } from "@/components/AppFooter";
import { auth } from "@/lib/auth";
import type { JsonLdOrganization, JsonLdWebSite } from "@/lib/seo";
import { JsonLd, siteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Engineering Judgment Practice — Interactive Technical Challenges | BeyondLGTM",
  description:
    "BeyondLGTM helps practicing engineers sharpen their decision-making " +
    "with realistic, interactive technical scenarios. Incident response, " +
    "debugging, and architecture challenges designed by senior engineers.",
  alternates: {
    canonical: "/",
  },
};

const organizationData: JsonLdOrganization = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "BeyondLGTM",
  url: siteUrl(),
  logo: "/icon-512.png",
  sameAs: [],
  description: "Engineering judgment practice through realistic technical challenges.",
};

const websiteData: JsonLdWebSite = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "BeyondLGTM",
  url: siteUrl(),
};

export default async function Home() {
  const cookieStore = await cookies();
  const headers = new Headers();
  for (const { name, value } of cookieStore.getAll()) {
    headers.set("cookie", `${name}=${value}`);
  }

  const session = await auth.api.getSession({ headers });

  if (session) {
    redirect("/dashboard");
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-50 font-sans dark:bg-black">
      <main className="flex flex-1 w-full max-w-3xl flex-col items-center justify-center py-32 px-6 sm:px-16 text-center">
        <h1 className="text-4xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50 sm:text-5xl">
          BeyondLGTM
        </h1>
        <p className="mt-6 max-w-lg text-lg leading-8 text-zinc-600 dark:text-zinc-400">
          Engineering judgment practice through realistic technical challenges.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <a
            href="/challenge/001-production-regression"
            className="inline-flex h-12 items-center justify-center rounded-lg bg-primary px-8 text-base font-medium text-primary-foreground transition-colors hover:bg-primary/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50"
          >
            Play a free challenge
          </a>
          <a
            href="/login"
            className="inline-flex h-12 items-center justify-center rounded-lg border border-zinc-200 bg-white px-8 text-base font-medium text-zinc-900 transition-colors hover:bg-zinc-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100 dark:hover:bg-zinc-900"
          >
            Sign in
          </a>
        </div>
      </main>
      <AppFooter />
      <JsonLd data={organizationData} />
      <JsonLd data={websiteData} />
    </div>
  );
}
