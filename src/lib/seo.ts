import { siteUrl } from "@/lib/utils";

/** Generated social share image for pages without their own picture (see app/og/route.tsx). */
export function ogImage(title: string, subtitle?: string | null) {
  const params = new URLSearchParams({ title: title.slice(0, 120) });
  if (subtitle) params.set("subtitle", subtitle.slice(0, 160));
  return `/og?${params.toString()}`;
}

/** schema.org BreadcrumbList for rich results. */
export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({ "@type": "ListItem", position: i + 1, name: item.name, item: siteUrl(item.path) })),
  };
}
