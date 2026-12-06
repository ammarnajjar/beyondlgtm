import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getChallengeBySlug } from "@/lib/challenges";
import { ChallengePageClient } from "./challenge-page-client";

// PPR disabled for Cloudflare Workers compatibility
export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const scenario = await getChallengeBySlug(slug);
  if (!scenario) {
    return { title: "Challenge Not Found" };
  }
  return {
    title: `${scenario.title} | BeyondLGTM`,
    robots: "noindex",
  };
}

export default async function ChallengePage({ params }: PageProps) {
  const { slug } = await params;
  const scenario = await getChallengeBySlug(slug);
  if (!scenario) {
    notFound();
  }
  return <ChallengePageClient scenario={scenario} />;
}
