import path from "node:path";
import { defineConfig } from "vitest/config";

// Suppress @dotenvx/dotenvx (transitive dep of shadcn) marketing tips in test output
process.env.DOTENVX_QUIET = "1";

export default defineConfig({
  test: {
    environment: "jsdom",
    exclude: ["**/node_modules/**", "**/.agents/**", "**/.serena/**", "**/.next/**", "**/e2e/**"],
    setupFiles: ["./src/test-setup.ts"],
  },
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
});
