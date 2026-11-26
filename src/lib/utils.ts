export { cn } from "cn";

/**
 * Extracts a single string value from Next.js App Router `searchParams` entries.
 */
export function getSingleSearchParam(
  value: string | string[] | undefined
): string | null {
  if (typeof value === "string") {
    return value;
  }
  if (Array.isArray(value) && typeof value[0] === "string") {
    return value[0];
  }
  return null;
}
