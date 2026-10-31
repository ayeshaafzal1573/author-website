export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

export function slugify(input: string) {
  return input
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

type Numeric = number | string | { toString(): string };

export function toNumber(value: Numeric | null | undefined) {
  if (value === null || value === undefined) return 0;
  return typeof value === "number" ? value : Number(value.toString());
}

export function formatMoney(value: Numeric | null | undefined, currency = "USD") {
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(toNumber(value));
  } catch {
    return `${currency} ${toNumber(value).toFixed(2)}`;
  }
}

export function formatDate(date: Date | string | null | undefined, opts: Intl.DateTimeFormatOptions = { dateStyle: "long" }) {
  if (!date) return "";
  return new Intl.DateTimeFormat("en-US", opts).format(new Date(date));
}

export function formatDateTime(date: Date | string | null | undefined) {
  return formatDate(date, { dateStyle: "medium", timeStyle: "short" });
}

export function stripHtml(html: string) {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&[a-z]+;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function readingTime(html: string) {
  const words = stripHtml(html).split(" ").filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

export function truncate(text: string, length: number) {
  return text.length > length ? `${text.slice(0, length).trimEnd()}…` : text;
}

/**
 * Absolute site URL. Uses NEXT_PUBLIC_SITE_URL when set; on Vercel it falls back to the
 * production domain Vercel provides, so canonical links and the sitemap never point at localhost.
 */
export function siteUrl(path = "") {
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
  const base = (process.env.NEXT_PUBLIC_SITE_URL || (vercel ? `https://${vercel}` : "http://localhost:3000")).replace(/\/$/, "");
  return `${base}${path}`;
}

/** Makes a stored image path absolute (structured data and some crawlers require full URLs). */
export function absoluteUrl(url: string | null | undefined) {
  if (!url) return undefined;
  return /^https?:\/\//i.test(url) ? url : siteUrl(url.startsWith("/") ? url : `/${url}`);
}

/** Only allow relative paths or http(s) URLs for admin-configured links. */
export function safeHref(href: string | null | undefined) {
  if (!href) return "#";
  const value = href.trim();
  if (value.startsWith("/") && !value.startsWith("//")) return value;
  if (value.startsWith("#")) return value;
  if (/^(https?:|mailto:|tel:)/i.test(value)) return value;
  return "#";
}

export function isExternal(href: string) {
  return /^https?:\/\//i.test(href);
}

export function pageCount(total: number, perPage: number) {
  return Math.max(1, Math.ceil(total / perPage));
}

export function parsePage(value: string | string[] | undefined) {
  const page = Number(Array.isArray(value) ? value[0] : value);
  return Number.isInteger(page) && page > 0 ? page : 1;
}

export function firstParam(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value)?.trim() || "";
}
