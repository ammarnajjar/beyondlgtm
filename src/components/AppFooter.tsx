import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Badge } from "@/components/ui/badge";

function getVersion(): string {
  try {
    const pkg = JSON.parse(readFileSync(join(process.cwd(), "package.json"), "utf-8"));
    return pkg.version ?? "0.0.0";
  } catch {
    return "0.0.0";
  }
}

export function AppFooter() {
  const version = getVersion();

  return (
    <footer className="flex flex-col items-center gap-2 py-6 text-xs text-muted-foreground">
      <span>© 2026 Ammar Najjar</span>
      <Badge variant="outline" className="rounded-full px-3 py-1 text-xs">
        v{version}
      </Badge>
    </footer>
  );
}
