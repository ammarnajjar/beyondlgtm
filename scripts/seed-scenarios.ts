import { eq } from "drizzle-orm";
import { courses, challenges } from "@/drizzle/schema";
import { db } from "@/lib/db";
import { z } from "zod";

const EvidenceItemSchema = z.object({
  type: z.enum(["metric", "log", "alert", "deployment", "chart", "note"]),
  title: z.string().min(1),
  content: z.string().min(1),
  timestamp: z.string().optional(),
  severity: z.enum(["info", "warning", "critical"]).optional(),
});

const ChoiceSchema = z.object({
  id: z.string(),
  text: z.string(),
  expected_score: z.number().optional(),
});

const AIEvaluationSchema = z.object({
  rubric: z.array(
    z.object({
      criterion: z.string(),
      weight: z.number(),
    })
  ),
  system_prompt: z.string(),
  temperature: z.number().optional(),
});

const StepSchema = z.object({
  step_number: z.number(),
  layer: z.enum(["technical", "architectural", "human"]),
  title: z.string().min(1),
  evidence: z.array(EvidenceItemSchema),
  choices: z.array(ChoiceSchema).optional(),
  analysis_prompt: z.string().optional(),
  ai_evaluation: AIEvaluationSchema.optional(),
});

const ScenarioSchema = z.object({
  title: z.string().min(1),
  category: z.string(),
  difficulty: z.enum(["junior", "mid", "senior"]),
  course: z.string(),
  level: z.number(),
  steps: z.array(StepSchema).min(1),
});

async function seedScenarios(): Promise<void> {
  const fs = await import("node:fs");
  const path = await import("node:path");

  const scenariosDir = path.default.join(process.cwd(), "scenarios");
  if (!fs.existsSync(scenariosDir)) {
    console.log("No scenarios directory found, skipping seed.");
    return;
  }

  const files = fs.readdirSync(scenariosDir).filter((f: string) => f.endsWith(".json"));
  const courseMap = new Map<string, number>(); // slug -> id
  let courseCount = 0;
  let challengeCount = 0;

  for (const file of files) {
    const filePath = path.default.join(scenariosDir, file);
    const raw = fs.readFileSync(filePath, "utf-8");
    const data = JSON.parse(raw) as z.infer<typeof ScenarioSchema>;
    const result = ScenarioSchema.safeParse(data);
    if (!result.success) {
      const errors = result.error.issues.map((e) => `${e.path.join(".")}: ${e.message}`).join("; ");
      throw new Error(`Validation failed for ${file}: ${errors}`);
    }

    // Upsert course, capture its id
    const courseSlug = data.course;
    const courseTitle = data.course
      .split("_")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");
    const courseSortOrder = data.level;

    await db
      .insert(courses)
      .values({
        slug: courseSlug,
        title: courseTitle,
        sortOrder: courseSortOrder,
        isFree: true,
      })
      .onConflictDoUpdate({
        target: courses.slug,
        set: { title: courseTitle, sortOrder: courseSortOrder, isFree: true },
      });

    // Query the course id after upsert
    const courseRows = await db.select({ id: courses.id }).from(courses).where(eq(courses.slug, courseSlug));
    const courseId = courseRows[0]?.id;
    if (!courseId) {
      throw new Error(`Could not find course id for slug: ${courseSlug}`);
    }
    courseMap.set(courseSlug, courseId);
    courseCount++;

    // Upsert challenge
    const slug = file.replace(/\.json$/, "");
    await db
      .insert(challenges)
      .values({
        slug,
        title: data.title,
        category: data.category,
        difficulty: data.difficulty,
        levelNumber: data.level,
        jsonContent: JSON.stringify(data),
        courseId,
        createdAt: new Date().toISOString(),
      })
      .onConflictDoUpdate({
        target: challenges.slug,
        set: {
          title: data.title,
          category: data.category,
          difficulty: data.difficulty,
          levelNumber: data.level,
          jsonContent: JSON.stringify(data),
          courseId,
        },
      });
    challengeCount++;
  }

  console.log(`Seeded ${courseCount} courses, ${challengeCount} challenges`);
}

// Run if invoked directly
if (import.meta.main) {
  await seedScenarios();
}
