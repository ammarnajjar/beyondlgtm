import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getChallengeBySlug } from "@/lib/challenges";
import type { JsonLdCourse } from "@/lib/seo";
import { JsonLd } from "@/lib/seo";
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
  const courseData: JsonLdCourse = {
    "@context": "https://schema.org",
    "@type": "Course",
    name: scenario.title,
    description: `Engineering judgment challenge: ${scenario.category} (${scenario.difficulty}). Practice with realistic technical scenarios.`,
    provider: {
      "@type": "Organization",
      name: "BeyondLGTM",
    },
    courseMode: "self-paced",
    educationalLevel: scenario.difficulty === "senior" ? "Upper-Intermediate" : "Intermediate",
  };
  return (
    <>
      <ChallengePageClient scenario={scenario} />
      <JsonLd data={courseData} />
    </>
  );
}
