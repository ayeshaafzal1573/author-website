"use server";

import { invalidate, TAGS } from "@/lib/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { checkbox, fail, guard, intField, ok, optionalText, parseForm, requiredText, slugField, urlOrPath, type ActionResult } from "@/lib/action";
import { requireAdmin } from "@/lib/auth/admin";
import { sanitizeRichText } from "@/lib/sanitize";
import { getPrimaryAuthor } from "@/lib/settings";
import { readingTime, slugify, stripHtml, truncate } from "@/lib/utils";

async function uniqueSlug(base: string, exists: (slug: string) => Promise<boolean>) {
  const root = slugify(base) || "untitled";
  let slug = root;
  for (let i = 2; await exists(slug); i++) slug = `${root}-${i}`;
  return slug;
}

const articleSchema = z.object({
  title: requiredText(200, "Title"),
  slug: slugField,
  excerpt: optionalText(500),
  content: z.string().max(500_000),
  coverImageUrl: urlOrPath,
  coverImageAlt: optionalText(200),
  status: z.enum(["DRAFT", "PUBLISHED", "SCHEDULED"]),
  publishedAt: z.string().optional(),
  visibility: z.enum(["FREE", "MEMBERS"]),
  featured: checkbox,
  categoryId: z.string().optional(),
  tags: z.string().max(500).optional(),
  seoTitle: optionalText(120),
  seoDescription: optionalText(320),
});

export async function saveArticle(id: string | null, _prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  return guard(async () => {
    await requireAdmin("content");
    const { data, error } = parseForm(articleSchema, formData);
    if (error) return error;

    const content = sanitizeRichText(data.content || "");
    if (data.status !== "DRAFT" && !stripHtml(content)) return fail("Add some content before publishing.", { content: ["Content is required to publish"] });

    let publishedAt = data.publishedAt ? new Date(data.publishedAt) : null;
    if (publishedAt && Number.isNaN(publishedAt.getTime())) return fail("Enter a valid publish date.", { publishedAt: ["Invalid date"] });
    let status = data.status;
    if (status === "PUBLISHED" && !publishedAt) publishedAt = new Date();
    if (status === "SCHEDULED") {
      if (!publishedAt) return fail("Choose when this article should be published.", { publishedAt: ["Required for scheduling"] });
      if (publishedAt <= new Date()) status = "PUBLISHED";
    }
    if (status === "PUBLISHED" && publishedAt && publishedAt > new Date()) status = "SCHEDULED";

    const slug = data.slug
      ? data.slug
      : await uniqueSlug(data.title, async (s) => Boolean(await prisma.article.findFirst({ where: { slug: s, NOT: id ? { id } : undefined } })));
    const clash = await prisma.article.findFirst({ where: { slug, NOT: id ? { id } : undefined } });
    if (clash) return fail("Another article already uses this URL slug.", { slug: ["Slug already in use"] });

    const tagNames = Array.from(new Set((data.tags || "").split(",").map((t) => t.trim()).filter(Boolean))).slice(0, 15);
    const tagConnect = tagNames.map((name) => {
      const tagSlug = slugify(name);
      return { where: { slug: tagSlug }, create: { name, slug: tagSlug } };
    }).filter((t) => t.where.slug);

    const author = await getPrimaryAuthor();
    const payload = {
      title: data.title,
      slug,
      excerpt: data.excerpt || truncate(stripHtml(content), 220) || null,
      content,
      coverImageUrl: data.coverImageUrl || null,
      coverImageAlt: data.coverImageAlt,
      status,
      publishedAt,
      visibility: data.visibility,
      featured: data.featured,
      readingTime: readingTime(content),
      seoTitle: data.seoTitle,
      seoDescription: data.seoDescription,
      category: data.categoryId ? { connect: { id: data.categoryId } } : id ? { disconnect: true } : undefined,
    };

    if (id) {
      await prisma.article.update({ where: { id }, data: { ...payload, tags: { set: [], connectOrCreate: tagConnect } } });
      invalidate(TAGS.articles, TAGS.author);
      return ok("Article saved.");
    }
    const created = await prisma.article.create({
      data: { ...payload, author: author ? { connect: { id: author.id } } : undefined, tags: { connectOrCreate: tagConnect } },
    });
    invalidate(TAGS.articles, TAGS.author);
    return ok("Article created.", { redirectTo: `/admin/articles/${created.id}` });
  });
}

export async function deleteArticle(id: string): Promise<ActionResult> {
  return guard(async () => {
    await requireAdmin("content");
    await prisma.article.delete({ where: { id } });
    invalidate(TAGS.articles, TAGS.author);
    return ok("Article deleted.", { redirectTo: "/admin/articles" });
  });
}

export async function setArticleFeatured(id: string, featured: boolean): Promise<ActionResult> {
  return guard(async () => {
    await requireAdmin("content");
    await prisma.article.update({ where: { id }, data: { featured } });
    invalidate(TAGS.articles, TAGS.author);
    return ok(featured ? "Marked as featured." : "Removed from featured.");
  });
}

const categorySchema = z.object({ name: requiredText(80, "Name"), slug: slugField, description: optionalText(300), sortOrder: intField(0, 9999).optional() });

export async function saveCategory(id: string | null, _prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  return guard(async () => {
    await requireAdmin("content");
    const { data, error } = parseForm(categorySchema, formData);
    if (error) return error;
    const slug = data.slug || slugify(data.name);
    if (!slug) return fail("Enter a valid name.");
    const payload = { name: data.name, slug, description: data.description, sortOrder: data.sortOrder ?? 0 };
    if (id) await prisma.articleCategory.update({ where: { id }, data: payload });
    else await prisma.articleCategory.create({ data: payload });
    invalidate(TAGS.articles, TAGS.author);
    return ok(id ? "Category updated." : "Category added.");
  });
}

export async function deleteCategory(id: string): Promise<ActionResult> {
  return guard(async () => {
    await requireAdmin("content");
    await prisma.articleCategory.delete({ where: { id } });
    invalidate(TAGS.articles, TAGS.author);
    return ok("Category deleted. Its articles are now uncategorised.");
  });
}

const tagSchema = z.object({ name: requiredText(60, "Name"), slug: slugField });

export async function saveTag(id: string | null, _prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  return guard(async () => {
    await requireAdmin("content");
    const { data, error } = parseForm(tagSchema, formData);
    if (error) return error;
    const slug = data.slug || slugify(data.name);
    if (!slug) return fail("Enter a valid name.");
    if (id) await prisma.articleTag.update({ where: { id }, data: { name: data.name, slug } });
    else await prisma.articleTag.create({ data: { name: data.name, slug } });
    invalidate(TAGS.articles, TAGS.author);
    return ok(id ? "Tag updated." : "Tag added.");
  });
}

export async function deleteTag(id: string): Promise<ActionResult> {
  return guard(async () => {
    await requireAdmin("content");
    await prisma.articleTag.delete({ where: { id } });
    invalidate(TAGS.articles, TAGS.author);
    return ok("Tag deleted.");
  });
}
