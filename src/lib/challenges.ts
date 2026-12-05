import { eq } from "drizzle-orm";
import { challenges } from "@/drizzle/schema";
import { db } from "@/lib/db";
import type { Scenario } from "@/lib/scenario-types";

export async function getChallengeBySlug(slug: string): Promise<Scenario | null> {
  const rows = await db.select().from(challenges).where(eq(challenges.slug, slug));
  if (rows.length === 0) return null;

  const row = rows[0];
  try {
    return JSON.parse(row.jsonContent) as Scenario;
  } catch {
    return null;
  }
}
