import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: siteUrl(),
      lastModified: getLastModified(),
      changeFrequency: "weekly",
      priority: 1,
    },
  ];
}

function getLastModified(): Date {
  const scenariosDir = join(process.cwd(), "scenarios");
  try {
    const files = readdirSync(scenariosDir).filter((f) => f.endsWith(".json"));
    let latest = new Date("2026-01-01");
    for (const file of files) {
      const stat = statSync(join(scenariosDir, file));
      if (stat.mtime > latest) latest = stat.mtime;
    }
    return latest;
  } catch {
    return new Date("2026-01-01");
  }
}
