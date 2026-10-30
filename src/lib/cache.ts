import "server-only";
import { unstable_cache, updateTag } from "next/cache";

/*
 * Shared server cache for public, non-personal data (settings, author, articles, books, plans).
 * Admin server actions call invalidate(...) so edits appear immediately.
 * The cache stores JSON, so Dates and Prisma Decimals are packed and revived here.
 * Note: Decimals come back as plain numbers.
 */
export const TAGS = {
  settings: "settings",
  author: "author",
  social: "social",
  articles: "articles",
  books: "books",
  plans: "plans",
} as const;
type Tag = (typeof TAGS)[keyof typeof TAGS];

function isDecimal(v: object): boolean {
  return "toFixed" in v && "d" in v && "e" in v && "s" in v;
}

function pack(value: unknown): unknown {
  if (value instanceof Date) return { __date: value.toISOString() };
  if (Array.isArray(value)) return value.map(pack);
  if (value && typeof value === "object") {
    if (isDecimal(value)) return Number(value.toString());
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, pack(v)]));
  }
  return value;
}

function revive(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(revive);
  if (value && typeof value === "object") {
    const obj = value as Record<string, unknown>;
    if (typeof obj.__date === "string" && Object.keys(obj).length === 1) return new Date(obj.__date);
    return Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, revive(v)]));
  }
  return value;
}

export function cached<A extends unknown[], R>(fn: (...args: A) => Promise<R>, key: string, tags: Tag[], revalidate: number | false = 300) {
  const inner = unstable_cache(async (...args: A) => pack(await fn(...args)), [key], { tags, revalidate });
  return async (...args: A): Promise<R> => revive(await inner(...args)) as R;
}

/** Call from server actions after a mutation. */
export function invalidate(...tags: Tag[]) {
  for (const tag of tags) updateTag(tag);
}
