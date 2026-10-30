import "server-only";
import { cached, TAGS } from "@/lib/cache";
import { prisma } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";

/** Visible = not a draft, and its publish time has arrived (this is what makes scheduling work). */
export function publishedArticleWhere(): Prisma.ArticleWhereInput {
  return { status: { in: ["PUBLISHED", "SCHEDULED"] }, publishedAt: { lte: new Date() } };
}

// Article lists re-check every minute so scheduled articles appear on time.
const ARTICLE_TTL = 60;

export const articleCardSelect = {
  id: true,
  title: true,
  slug: true,
  excerpt: true,
  coverImageUrl: true,
  coverImageAlt: true,
  publishedAt: true,
  readingTime: true,
  visibility: true,
  featured: true,
  category: { select: { name: true, slug: true } },
} satisfies Prisma.ArticleSelect;

export type ArticleCardData = Prisma.ArticleGetPayload<{ select: typeof articleCardSelect }>;

export const listArticles = cached(
  (opts: { take: number; skip?: number; where?: Prisma.ArticleWhereInput }) =>
    prisma.article.findMany({
      where: { AND: [publishedArticleWhere(), opts.where ?? {}] },
      orderBy: { publishedAt: "desc" },
      take: opts.take,
      skip: opts.skip,
      select: articleCardSelect,
    }),
  "list-articles",
  [TAGS.articles],
  ARTICLE_TTL,
);

export const searchArticles = cached(
  async (params: { q: string; category: string; tag: string; page: number; perPage: number }) => {
    const filters: Prisma.ArticleWhereInput[] = [publishedArticleWhere()];
    if (params.category) filters.push({ category: { slug: params.category } });
    if (params.tag) filters.push({ tags: { some: { slug: params.tag } } });
    if (params.q) {
      filters.push({
        OR: [
          { title: { contains: params.q, mode: "insensitive" } },
          { excerpt: { contains: params.q, mode: "insensitive" } },
          { content: { contains: params.q, mode: "insensitive" } },
        ],
      });
    }
    const where: Prisma.ArticleWhereInput = { AND: filters };
    const [categories, total, articles, activeTag] = await Promise.all([
      prisma.articleCategory.findMany({ where: { articles: { some: publishedArticleWhere() } }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
      prisma.article.count({ where }),
      prisma.article.findMany({ where, orderBy: { publishedAt: "desc" }, take: params.perPage, skip: (params.page - 1) * params.perPage, select: articleCardSelect }),
      params.tag ? prisma.articleTag.findUnique({ where: { slug: params.tag } }) : null,
    ]);
    return { categories, total, articles, activeTag };
  },
  "search-articles",
  [TAGS.articles],
  ARTICLE_TTL,
);

export const getArticleBySlug = cached(
  (slug: string) =>
    prisma.article.findUnique({
      where: { slug },
      include: { category: true, tags: true, author: { select: { name: true } } },
    }),
  "article-by-slug",
  [TAGS.articles],
  ARTICLE_TTL,
);

export const getRelatedArticles = cached(
  (articleId: string, categoryId: string | null, tagIds: string[]) =>
    prisma.article.findMany({
      where: {
        AND: [
          publishedArticleWhere(),
          { id: { not: articleId } },
          { OR: [...(categoryId ? [{ categoryId }] : []), { tags: { some: { id: { in: tagIds } } } }] },
        ],
      },
      orderBy: { publishedAt: "desc" },
      take: 3,
      select: articleCardSelect,
    }),
  "related-articles",
  [TAGS.articles],
  ARTICLE_TTL,
);

export const bookCardSelect = {
  id: true,
  title: true,
  slug: true,
  subtitle: true,
  shortDescription: true,
  coverImageUrl: true,
  price: true,
  compareAtPrice: true,
  stock: true,
  purchasable: true,
  featured: true,
  author: { select: { name: true } },
} satisfies Prisma.BookSelect;

export type BookCardData = Prisma.BookGetPayload<{ select: typeof bookCardSelect }>;

export const listBooks = cached(
  (opts: { take?: number; where?: Prisma.BookWhereInput } = {}) =>
    prisma.book.findMany({
      where: { isPublished: true, ...(opts.where ?? {}) },
      orderBy: [{ featured: "desc" }, { sortOrder: "asc" }, { createdAt: "desc" }],
      take: opts.take,
      select: bookCardSelect,
    }),
  "list-books",
  [TAGS.books],
);

export const getBookBySlug = cached(
  (slug: string) =>
    prisma.book.findFirst({
      where: { slug, isPublished: true },
      include: { images: { orderBy: { sortOrder: "asc" } }, author: true },
    }),
  "book-by-slug",
  [TAGS.books],
);

export const getFeaturedBook = cached(
  () =>
    prisma.book.findFirst({
      where: { isPublished: true, featured: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      select: { ...bookCardSelect, description: true, insideText: true },
    }),
  "featured-book",
  [TAGS.books],
);

export const getActivePlans = cached(
  () => prisma.membershipPlan.findMany({ where: { isActive: true }, orderBy: [{ sortOrder: "asc" }, { price: "asc" }] }),
  "active-plans",
  [TAGS.plans],
);

export type Availability = { label: string; canBuy: boolean; tone: "ok" | "low" | "none" };

export function bookAvailability(book: { stock: number; purchasable: boolean }): Availability {
  if (!book.purchasable) return { label: "Not available for purchase", canBuy: false, tone: "none" };
  if (book.stock <= 0) return { label: "Out of stock", canBuy: false, tone: "none" };
  if (book.stock <= 5) return { label: `Only ${book.stock} left`, canBuy: true, tone: "low" };
  return { label: "In stock", canBuy: true, tone: "ok" };
}
