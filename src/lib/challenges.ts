import { eq } from "drizzle-orm";
import { challenges } from "@/drizzle/schema";
import { db } from "@/lib/db";
import type { Scenario } from "@/lib/scenario-types";

export async function getChallengeBySlug(slug: string): Promise<Scenario | null> {
  try {
    const dbUrl = process.env.DATABASE_URL ?? "not set";
    if (process.env.NODE_ENV === "production") {
      console.log(`[getChallengeBySlug] slug=${slug} dbUrl=${dbUrl}`);
    }
  } catch {}
  try {
    const rows = await db.select().from(challenges).where(eq(challenges.slug, slug));
    if (rows.length === 0) return null;

    const row = rows[0];
    try {
      return JSON.parse(row.jsonContent) as Scenario;
    } catch {
      return null;
    }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`[getChallengeBySlug] db error for ${slug}: ${msg}`);
    throw err;
  }
}
