import type { MetadataRoute } from "next";
import { publishedArticleWhere } from "@/lib/content";
import { prisma } from "@/lib/db";
import { siteUrl } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [articles, books] = await Promise.all([
    prisma.article.findMany({ where: publishedArticleWhere(), select: { slug: true, updatedAt: true } }),
    prisma.book.findMany({ where: { isPublished: true }, select: { slug: true, updatedAt: true } }),
  ]);
  const staticPages = ["", "/about", "/articles", "/books", "/membership", "/contact"].map((p) => ({ url: siteUrl(p || "/"), changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.7 }));
  return [
    ...staticPages,
    ...articles.map((a) => ({ url: siteUrl(`/articles/${a.slug}`), lastModified: a.updatedAt, priority: 0.6 })),
    ...books.map((b) => ({ url: siteUrl(`/books/${b.slug}`), lastModified: b.updatedAt, priority: 0.8 })),
  ];
}
