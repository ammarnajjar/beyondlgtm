import clsxImport from "clsx";
import { twMerge } from "tailwind-merge";

/** Merge class names with Tailwind conflict resolution. */
export function cn(...inputs: Parameters<typeof clsxImport>[0][]) {
  return twMerge(clsxImport(inputs));
}
