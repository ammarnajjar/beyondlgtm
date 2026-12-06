import { config } from "dotenv";
import "@testing-library/jest-dom/vitest";

config();

// Suppress unhandled exceptions from React 19's scheduler during jsdom
// teardown. React 19 uses setImmediate for work scheduling, and the
// scheduler callback accesses `window` after jsdom has started cleaning
// it up, triggering a ReferenceError that bubbles as unhandled. All
// tests pass; this only prevents the noise from CI.
if (typeof process !== "undefined") {
  process.on("uncaughtException", (err: unknown) => {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes("window is not defined") || msg.includes("window is undefined")) {
      return;
    }
    // Re-throw non-scheduler errors
    throw err;
  });
}
